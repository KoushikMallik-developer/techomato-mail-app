import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useAppDispatch } from '@/app/store'
import { isValidEmail } from '@/components/compose/RecipientInput'
import { Avatar } from '@/components/ui/Avatar'
import { Button, IconButton } from '@/components/ui/Button'
import { useAddContactMutation, useContactsQuery, useDeleteContactMutation } from '@/features/mail/mailApi'
import { showToast } from '@/features/ui/toastSlice'

const input = 'h-10 rounded border border-outline bg-surface px-3 text-sm text-fg outline-none focus:border-primary'

/** People you write to are remembered automatically; they appear as suggestions in the To field. */
export function ContactsTab() {
  const dispatch = useAppDispatch()
  const [q, setQ] = useState('')
  const { data: contacts = [], isLoading } = useContactsQuery({ q, limit: 500 })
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

  return (
    <div className="px-6 py-5">
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <input aria-label="Name" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} className={`${input} w-48`} />
        <input aria-label="Email" placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${input} w-64`} />
        <Button type="submit" variant="tonal" disabled={adding || !email.trim()}>
          Add contact
        </Button>
        <input aria-label="Search contacts" type="search" placeholder="Search contacts" value={q} onChange={(e) => setQ(e.target.value)} className={`${input} ml-auto w-56`} />
      </form>

      {isLoading ? (
        <p className="py-6 text-sm text-fg-muted">Loading…</p>
      ) : contacts.length === 0 ? (
        <p className="py-6 text-sm text-fg-muted">{q ? 'No contacts match your search.' : 'No contacts yet. People you send mail to are added here automatically.'}</p>
      ) : (
        <ul className="mt-4 divide-y divide-divider border-y border-divider">
          {contacts.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-2">
              <Avatar name={c.name || c.email} className="size-9 text-base" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-fg">{c.name || c.email}</p>
                {c.name && <p className="truncate text-xs text-fg-muted">{c.email}</p>}
              </div>
              <span className="hidden text-xs text-fg-muted sm:inline">{c.times_used ? `emailed ${c.times_used}×` : 'added manually'}</span>
              <IconButton label={`Delete ${c.email}`} onClick={() => remove(c.id)}>
                <Trash2 className="size-[18px]" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
