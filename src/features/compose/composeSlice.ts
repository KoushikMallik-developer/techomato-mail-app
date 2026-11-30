import { createSlice, isAnyOf, type PayloadAction } from '@reduxjs/toolkit'
import { logout, sessionExpired } from '@/features/auth/authSlice'
import type { Address } from '@/features/mail/mailApi'

export interface MessageRef {
  folder: string
  uid: number
}

export interface ComposeAttachment {
  key: string
  filename: string
  size: number
  status: 'uploading' | 'done' | 'error'
  /** Fresh upload (POST /mail/attachments) */
  uploadId?: string
  /** Part of an existing message: forwarded mail, or this draft's own saved copy */
  ref?: MessageRef & { index: number }
}

export interface ComposeWindow {
  key: string
  to: Address[]
  cc: Address[]
  bcc: Address[]
  subject: string
  /** Editor HTML. `initialHtml` seeds the editor once; `html` tracks what the user typed. */
  html: string
  initialHtml: string
  attachments: ComposeAttachment[]
  draftRef: MessageRef | null
  replyRef: MessageRef | null
  inReplyTo: string | null
  references: string | null
  showCc: boolean
  showBcc: boolean
  minimized: boolean
  maximized: boolean
  saveState: 'idle' | 'saving' | 'saved' | 'error'
  /** Bumped on every user edit; autosave compares it with the last saved revision. */
  revision: number
}

export type ComposeInit = Partial<Omit<ComposeWindow, 'key' | 'initialHtml' | 'revision' | 'saveState'>>

let nextKey = 1
const MAX_OPEN = 3 // like Gmail, older windows minimise first; beyond this the oldest is closed (its draft is saved)

const composeSlice = createSlice({
  name: 'compose',
  initialState: [] as ComposeWindow[],
  reducers: {
    openCompose: {
      reducer(state, action: PayloadAction<ComposeWindow>) {
        // Re-opening a draft that is already open just focuses it.
        const existing = action.payload.draftRef && state.find((w) => w.draftRef?.uid === action.payload.draftRef?.uid && w.draftRef?.folder === action.payload.draftRef?.folder)
        if (existing) {
          existing.minimized = false
          return
        }
        state.forEach((w) => (w.minimized = true))
        state.push(action.payload)
        if (state.length > MAX_OPEN) state.shift()
      },
      prepare(init: ComposeInit = {}) {
        const html = init.html ?? ''
        return {
          payload: {
            to: [], cc: [], bcc: [], subject: '', attachments: [], draftRef: null, replyRef: null, inReplyTo: null, references: null,
            minimized: false, maximized: false,
            ...init,
            showCc: init.showCc ?? !!init.cc?.length,
            showBcc: init.showBcc ?? !!init.bcc?.length,
            key: `c${nextKey++}`,
            html,
            initialHtml: html,
            saveState: 'idle' as const,
            revision: 0,
          },
        }
      },
    },
    /** A user edit: marks the window dirty for autosave. */
    editCompose(state, action: PayloadAction<{ key: string; changes: Partial<ComposeWindow> }>) {
      const w = state.find((x) => x.key === action.payload.key)
      if (!w) return
      Object.assign(w, action.payload.changes)
      w.revision += 1
    },
    /** UI-only changes (minimise, show Cc) that don't need a save. */
    setComposeUi(state, action: PayloadAction<{ key: string; changes: Partial<Pick<ComposeWindow, 'minimized' | 'maximized' | 'showCc' | 'showBcc' | 'saveState'>> }>) {
      const w = state.find((x) => x.key === action.payload.key)
      if (w) Object.assign(w, action.payload.changes)
    },
    updateAttachment(state, action: PayloadAction<{ key: string; attachmentKey: string; changes: Partial<ComposeAttachment> }>) {
      const a = state.find((x) => x.key === action.payload.key)?.attachments.find((x) => x.key === action.payload.attachmentKey)
      if (a) Object.assign(a, action.payload.changes)
    },
    /** After a draft save: the draft now holds every attachment, so point them at it (uploads expire after a day). */
    draftSaved(state, action: PayloadAction<{ key: string; draftRef: MessageRef; order: string[] }>) {
      const w = state.find((x) => x.key === action.payload.key)
      if (!w) return
      w.draftRef = action.payload.draftRef
      action.payload.order.forEach((attachmentKey, index) => {
        const a = w.attachments.find((x) => x.key === attachmentKey)
        if (a) {
          a.ref = { ...action.payload.draftRef, index }
          a.uploadId = undefined
        }
      })
    },
    closeCompose(state, action: PayloadAction<string>) {
      return state.filter((w) => w.key !== action.payload)
    },
  },
  // Unsent mail must not survive into someone else's session on a shared computer.
  extraReducers: (b) => b.addMatcher(isAnyOf(logout.fulfilled, logout.rejected, sessionExpired), () => []),
})

export const { openCompose, editCompose, setComposeUi, updateAttachment, draftSaved, closeCompose } = composeSlice.actions
export default composeSlice.reducer
