import { useConfirm } from '@/components/ui/ConfirmDialog'
import { LoadError } from '@/components/ui/LoadError'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useAppDispatch } from '@/app/store'
import { isValidEmail } from '@/components/compose/RecipientInput'
import { Avatar } from '@/components/ui/Avatar'
import { Button, IconButton } from '@/components/ui/Button'
import { useAddContactMutation, useContactsQuery, useDeleteContactMutation } from '@/features/mail/mailApi'
import { showToast } from '@/features/ui/toastSlice'
import { fieldClass } from '@/components/ui/TextField'


/** People you write to are remembered automatically; they appear as suggestions in the To field. */
export function ContactsTab() {
  const dispatch = useAppDispatch()
  const [q, setQ] = useState('')
  const { data: contacts = [], currentData, isLoading, error, refetch } = useContactsQuery({ q, limit: 500 })
  const { ask, dialog } = useConfirm()
  const [add, { isLoading: adding }] = useAddContactMutation()
  const [remove] = useDeleteContactMutation()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')

  const submit = async () => {
    if (!isValidEmail(email.trim())) return dispatch(showToast('Please enter a valid email address.', 'error'))
    const r = await add({ email: email.trim(), name: name.trim() })
    if ('error' in r) return dispatch(showToast((r.error as { message: string }).message, 'error'))
    setName('')
    setEmail('')
    dispatch(showToast('Contact saved.'))
  }

  const del = async (id: Parameters<typeof remove>[0], address: string) => {
    if (!(await ask({ title: 'Delete contact?', body: `${address} will be removed from your contacts.`, confirm: 'Delete', danger: true }))) return
    const r = await remove(id)
    dispatch('error' in r ? showToast((r.error as { message: string }).message, 'error') : showToast('Contact deleted.'))
  }

  return (
    <>
      {dialog}
      <form
        aria-label="Add contact"
        className="rounded-xl border border-divider bg-surface flex flex-wrap items-end gap-2 p-4"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <label className="flex flex-col gap-1 text-xs font-semibold text-fg-muted">
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} className={`${fieldClass} w-48 font-normal`} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-fg-muted">
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${fieldClass} w-64 font-normal`} />
        </label>
        <Button type="submit" variant="tonal" disabled={adding || !email.trim()}>
          Add contact
        </Button>
      </form>
      <input aria-label="Search contacts" type="search" placeholder="Search contacts" value={q} onChange={(e) => setQ(e.target.value)} className={`${fieldClass} w-full`} />

      {error && !currentData ? (
        <LoadError what="your contacts" onRetry={refetch} />
      ) : isLoading ? (
        <p className="py-2 text-sm text-fg-muted">Loading…</p>
      ) : contacts.length === 0 ? (
        <p className="py-2 text-sm text-fg-muted">{q ? 'No contacts match your search.' : 'No contacts yet. People you send mail to are added here automatically.'}</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {contacts.map((c) => (
            <li key={c.id} className="rounded-xl border border-divider bg-surface flex items-center gap-3 py-2.5 pl-3 pr-1">
              <Avatar name={c.name || c.email} className="size-9 text-base" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-fg">{c.name || c.email}</p>
                {c.name && <p className="truncate text-xs text-fg-muted">{c.email}</p>}
              </div>
              <span className="hidden shrink-0 text-xs text-fg-muted lg:inline">{c.times_used ? `emailed ${c.times_used}×` : 'added manually'}</span>
              <IconButton label={`Delete ${c.email}`} onClick={() => del(c.id, c.email)}>
                <Trash2 className="size-[18px]" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
