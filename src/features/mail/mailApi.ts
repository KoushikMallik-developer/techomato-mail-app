import { createApi, type BaseQueryFn } from '@reduxjs/toolkit/query/react'
import axios, { type AxiosRequestConfig } from 'axios'
import { showToast } from '@/features/ui/toastSlice'
import { api, errorCode, errorMessage } from '@/lib/api'

export type FolderRole = 'inbox' | 'sent' | 'drafts' | 'junk' | 'trash' | 'archive'

export interface Folder {
  name: string
  role: FolderRole | null
  delimiter: string | null
  total: number
  unread: number
  /** Bytes; 0 when the server doesn't report STATUS=SIZE */
  size?: number
}

export interface Address {
  name: string
  email: string
}

export interface MessageSummary {
  uid: number
  subject: string
  from: Address[]
  to: Address[]
  cc: Address[]
  date: string | null
  size: number
  snippet: string
  seen: boolean
  flagged: boolean
  answered: boolean
  has_attachments: boolean
}

export interface MessagePage {
  messages: MessageSummary[]
  total: number
  offset: number
  next_cursor: number | null
}

export interface Attachment {
  index: number
  filename: string
  content_type: string
  size: number
}

export interface MessageDetail extends MessageSummary {
  folder: string
  /** Only on your own drafts and sent copies */
  bcc: Address[]
  reply_to: Address[]
  message_id: string
  references: string
  /** Sanitised by the API; still only ever rendered inside the sandboxed MessageFrame. */
  html: string
  has_remote_content: boolean
  attachments: Attachment[]
}

export interface SearchHit extends MessageSummary {
  folder: string
}

export interface SearchResult {
  messages: SearchHit[]
  total: number
}

export interface Contact {
  id: string
  email: string
  name: string
  times_used: number
}

export interface Limits {
  sent_today: number
  daily_limit: number
  undo_seconds: number
  max_message_size_mb: number
  max_recipients: number
}

export interface ListArgs {
  folder: string
  before?: number
  limit?: number
  flagged?: boolean
}

export interface Selection {
  folder: string
  uids: number[]
}

export interface QueryError {
  status?: number
  code?: string
  message: string
}

/** RTK Query on top of the shared Axios instance, so cookies, CSRF and the 401→refresh flow apply. */
const axiosBaseQuery: BaseQueryFn<{ url: string; method?: AxiosRequestConfig['method']; data?: unknown; params?: object }, unknown, QueryError> = async ({
  url,
  method = 'get',
  data,
  params,
}) => {
  try {
    return { data: (await api.request({ url, method, data, params })).data }
  } catch (e) {
    return { error: { status: axios.isAxiosError(e) ? e.response?.status : undefined, code: errorCode(e), message: errorMessage(e) } }
  }
}

export const attachmentUrl = (folder: string, uid: number, index: number) =>
  `${api.defaults.baseURL}/mail/messages/${uid}/attachments/${index}?folder=${encodeURIComponent(folder)}`

export const sourceUrl = (folder: string, uid: number) => `${api.defaults.baseURL}/mail/messages/${uid}/source?folder=${encodeURIComponent(folder)}`

export const mailApi = createApi({
  reducerPath: 'mailApi',
  baseQuery: axiosBaseQuery,
  tagTypes: ['Folders', 'List', 'Contacts', 'Limits'],
  refetchOnFocus: true,
  refetchOnReconnect: true,
  endpoints: (b) => ({
    folders: b.query<Folder[], void>({
      query: () => ({ url: '/mail/folders' }),
      transformResponse: (r: { folders: Folder[] }) => r.folders,
      providesTags: ['Folders'],
    }),
    messages: b.query<MessagePage, ListArgs>({
      query: ({ folder, before, limit, flagged }) => ({ url: '/mail/messages', params: { folder, before, limit, flagged: flagged || undefined } }),
      providesTags: ['List'],
    }),
    message: b.query<MessageDetail, { folder: string; uid: number }>({
      query: ({ folder, uid }) => ({ url: `/mail/messages/${uid}`, params: { folder } }),
      // Opening a message marks it read on the server; reflect that in the lists and counts.
      async onQueryStarted({ folder, uid }, { dispatch, getState, queryFulfilled }) {
        try {
          await queryFulfilled
        } catch {
          return
        }
        patchLists(dispatch, getState, folder, (page) => page.messages.forEach((m) => m.uid === uid && (m.seen = true)))
        dispatch(mailApi.util.invalidateTags(['Folders']))
      },
    }),
    setFlags: b.mutation<void, Selection & { seen?: boolean; flagged?: boolean }>({
      query: (data) => ({ url: '/mail/messages/flags', method: 'post', data }),
      async onQueryStarted({ folder, uids, seen, flagged }, { dispatch, getState, queryFulfilled }) {
        const apply = (m: MessageSummary) => {
          if (!uids.includes(m.uid)) return
          if (seen !== undefined) m.seen = seen
          if (flagged !== undefined) m.flagged = flagged
        }
        const undoLists = patchLists(dispatch, getState, folder, (page) => page.messages.forEach(apply))
        const undoMessages = uids.map((uid) => dispatch(mailApi.util.updateQueryData('message', { folder, uid }, apply)))
        await settle(queryFulfilled, dispatch, () => {
          undoLists()
          undoMessages.forEach((p) => p.undo())
        })
      },
      invalidatesTags: (_r, error) => (error ? [] : ['Folders', 'List']),
    }),
    /** Returns the messages' new UIDs in `to`, for Undo (empty if the server didn't report them). */
    move: b.mutation<{ uids: number[] }, Selection & { to: string }>({
      query: (data) => ({ url: '/mail/messages/move', method: 'post', data }),
      onQueryStarted: ({ folder, uids }, ctx) => removeOptimistically(folder, uids, ctx),
      invalidatesTags: ['Folders', 'List'],
    }),
    /** When trashed, `folder` (Trash) and `uids` say where Undo moves the messages back from. */
    deleteMessages: b.mutation<{ result: 'trashed' | 'deleted'; folder: string | null; uids: number[] }, Selection>({
      query: (data) => ({ url: '/mail/messages/delete', method: 'post', data }),
      onQueryStarted: ({ folder, uids }, ctx) => removeOptimistically(folder, uids, ctx),
      invalidatesTags: ['Folders', 'List'],
    }),
    search: b.query<SearchResult, string>({
      query: (q) => ({ url: '/mail/search', params: { q } }),
      providesTags: ['List'],
    }),
    createFolder: b.mutation<void, string>({
      query: (name) => ({ url: '/mail/folders', method: 'post', data: { name } }),
      invalidatesTags: (_r, e) => (e ? [] : ['Folders']),
    }),
    renameFolder: b.mutation<void, { name: string; new_name: string }>({
      query: (data) => ({ url: '/mail/folders', method: 'patch', data }),
      invalidatesTags: (_r, e) => (e ? [] : ['Folders', 'List']),
    }),
    deleteFolder: b.mutation<void, string>({
      query: (name) => ({ url: '/mail/folders', method: 'delete', params: { name } }),
      invalidatesTags: (_r, e) => (e ? [] : ['Folders', 'List']),
    }),
    emptyFolder: b.mutation<{ deleted: number }, string>({
      query: (name) => ({ url: '/mail/folders/empty', method: 'post', data: { name } }),
      invalidatesTags: ['Folders', 'List'],
    }),
    contacts: b.query<Contact[], { q?: string; limit?: number }>({
      query: (params) => ({ url: '/contacts', params }),
      providesTags: ['Contacts'],
    }),
    addContact: b.mutation<Contact, { email: string; name: string }>({
      query: (data) => ({ url: '/contacts', method: 'post', data }),
      invalidatesTags: ['Contacts'],
    }),
    deleteContact: b.mutation<void, string>({
      query: (id) => ({ url: `/contacts/${id}`, method: 'delete' }),
      invalidatesTags: ['Contacts'],
    }),
    limits: b.query<Limits, void>({
      query: () => ({ url: '/mail/limits' }),
      providesTags: ['Limits'],
    }),
  }),
})

type Dispatch = (action: unknown) => { undo(): void }
type ApiState = Parameters<typeof mailApi.util.selectInvalidatedBy>[0]

/** Applies `fn` to every cached page of `folder`; returns an undo. */
function patchLists(dispatch: unknown, getState: () => unknown, folder: string, fn: (page: MessagePage) => void) {
  const patches = mailApi.util
    .selectInvalidatedBy(getState() as ApiState, ['List'])
    .filter((e) => e.endpointName === 'messages' && (e.originalArgs as ListArgs).folder === folder)
    .map((e) => (dispatch as Dispatch)(mailApi.util.updateQueryData('messages', e.originalArgs as ListArgs, fn)))
  return () => patches.forEach((p) => p.undo())
}

async function settle(done: Promise<unknown>, dispatch: unknown, undo: () => void) {
  try {
    await done
  } catch (e) {
    undo()
    const message = (e as { error?: QueryError }).error?.message ?? "Couldn't update your mailbox."
    ;(dispatch as (a: unknown) => void)(showToast(message, 'error'))
  }
}

function removeOptimistically(
  folder: string,
  uids: number[],
  { dispatch, getState, queryFulfilled }: { dispatch: unknown; getState: () => unknown; queryFulfilled: Promise<unknown> },
) {
  const undo = patchLists(dispatch, getState, folder, (page) => {
    const before = page.messages.length
    page.messages = page.messages.filter((m) => !uids.includes(m.uid))
    page.total -= before - page.messages.length
  })
  return settle(queryFulfilled, dispatch, undo)
}

export const {
  useSearchQuery,
  useCreateFolderMutation,
  useRenameFolderMutation,
  useDeleteFolderMutation,
  useEmptyFolderMutation,
  useContactsQuery,
  useAddContactMutation,
  useDeleteContactMutation,
  useLimitsQuery,
  useFoldersQuery,
  useMessagesQuery,
  useMessageQuery,
  useSetFlagsMutation,
  useMoveMutation,
  useDeleteMessagesMutation,
} = mailApi
