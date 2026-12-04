import { useState } from 'react'
import { Editor } from '@/components/compose/Editor'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { Button } from '@/components/ui/Button'
import { TextField, fieldClass } from '@/components/ui/TextField'
import { authApi } from '@/features/auth/authApi'
import { userUpdated } from '@/features/auth/authSlice'
import { SIGNATURE_STYLES, buildSignature, type SignatureFields, type SignatureStyle } from '@/features/compose/signatureTemplates'
import type { Profile } from '@/features/auth/types'
import { showToast } from '@/features/ui/toastSlice'
import { errorMessage } from '@/lib/api'
import { SettingRow } from './SettingsPage'

const TIMEZONES: string[] = (Intl as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? ['UTC']
// shortcut: English only until the UI is translated; add entries here when a locale ships.
const LANGUAGES = [{ value: 'en', label: 'English' }]
// Signatures travel inside sent mail, so their logos load from the public address, not whichever one this tab is open on.
const LOGO_ORIGIN = 'https://email.techomato.com'

/** A miniature of the app in a theme, for the theme picker. */
function ThemeSwatch({ theme }: { theme: 'system' | 'light' | 'dark' }) {
  const pane = (dark: boolean) => (
    <span className={`flex h-full flex-1 flex-col ${dark ? 'bg-[#0f1317]' : 'bg-[#eceff2]'}`}>
      <span className={`h-2.5 ${dark ? 'bg-[#0f1317] border-b border-[#2b333b]' : 'bg-[#1c2229]'}`} />
      <span className="flex flex-1 gap-1 p-1">
        <span className="w-3 space-y-1 pt-0.5">
          <span className="block h-1.5 rounded-sm bg-[#c93d24]" />
          <span className={`block h-1 rounded-sm ${dark ? 'bg-[#2b333b]' : 'bg-[#cfd4da]'}`} />
        </span>
        <span className={`flex-1 space-y-1 rounded-sm p-1 ${dark ? 'bg-[#181d23]' : 'bg-white'}`}>
          {[0, 1, 2].map((i) => (
            <span key={i} className={`block h-1 rounded-sm ${dark ? 'bg-[#2b333b]' : 'bg-[#e2e5e9]'}`} />
          ))}
        </span>
      </span>
    </span>
  )
  return (
    <span aria-hidden className="flex h-16 w-full overflow-hidden rounded-md border border-divider">
      {theme === 'system' ? (
        <>
          {pane(false)}
          {pane(true)}
        </>
      ) : (
        pane(theme === 'dark')
      )}
    </span>
  )
}

const tile = (on: boolean) =>
  `flex cursor-pointer flex-col gap-2 rounded-lg border p-2 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary ${
    on ? 'border-primary bg-primary-container/50 font-semibold' : 'border-divider hover:border-outline'
  }`

/** Fills the signature from a ready-made design with the user's own name and job title. */
function SignatureTemplate({ onUse }: { onUse: (html: string) => void }) {
  const user = useAppSelector((s) => s.auth.user!)
  const [style, setStyle] = useState<SignatureStyle>('email')
  const [f, setF] = useState<SignatureFields>({ name: user.profile.display_name || user.full_name, title: '', company: '', location: '' })
  const field = (k: keyof SignatureFields, label: string) => (
    <TextField label={label} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
  )
  return (
    <details className="mb-3 max-w-2xl rounded-lg border border-divider px-4 py-2 open:pb-4">
      <summary className="cursor-pointer py-1 font-semibold text-fg">Create from a template</summary>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {SIGNATURE_STYLES.map((s) => (
          <label key={s.id} className={tile(style === s.id)}>
            <span className="flex items-center gap-2">
              <input type="radio" name="sig-style" className="sr-only" checked={style === s.id} onChange={() => setStyle(s.id)} />
              {s.label}
            </span>
          </label>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {field('name', 'Name')}
        {field('title', 'Job title')}
        {field('company', 'Company')}
        {field('location', 'Location')}
      </div>
      <Button variant="tonal" className="mt-4" disabled={!f.name.trim()} onClick={() => onUse(buildSignature(style, f, LOGO_ORIGIN))}>
        Use this signature
      </Button>
    </details>
  )
}

export function GeneralTab() {
  const profile = useAppSelector((s) => s.auth.user!.profile)
  const dispatch = useAppDispatch()
  const [draft, setDraft] = useState<Profile>(profile)
  const [saving, setSaving] = useState(false)
  const [resetKey, setResetKey] = useState(0) // remounts the signature editor on Cancel
  const dirty = JSON.stringify(draft) !== JSON.stringify(profile)
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setDraft((d) => ({ ...d, [k]: v }))

  const save = async () => {
    setSaving(true)
    try {
      const { display_name: _skip, ...prefs } = draft
      dispatch(userUpdated(await authApi.updateMe(prefs)))
      dispatch(showToast('Settings saved.'))
    } catch (e) {
      dispatch(showToast(errorMessage(e), 'error'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <SettingRow label="Language">
        <select aria-label="Language" className={`${fieldClass} w-full max-w-xs`} value={draft.language} onChange={(e) => set('language', e.target.value)}>
          {LANGUAGES.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </select>
      </SettingRow>
      <SettingRow label="Time zone">
        <select aria-label="Time zone" className={`${fieldClass} w-full max-w-xs`} value={draft.timezone} onChange={(e) => set('timezone', e.target.value)}>
          {/* the browser's list has no "UTC" (the default) and only one spelling of renamed zones */}
          {[...new Set(['UTC', draft.timezone, ...TIMEZONES])].map((tz) => (
            <option key={tz}>{tz}</option>
          ))}
        </select>
      </SettingRow>
      <SettingRow label="Theme">
        <div className="grid max-w-md grid-cols-3 gap-2">
          {(['system', 'light', 'dark'] as const).map((t) => (
            <label key={t} className={tile(draft.theme === t)}>
              <ThemeSwatch theme={t} />
              <span className="flex items-center gap-2">
                <input type="radio" name="theme" className="sr-only" checked={draft.theme === t} onChange={() => set('theme', t)} />
                {t === 'system' ? 'Device default' : t[0].toUpperCase() + t.slice(1)}
              </span>
            </label>
          ))}
        </div>
      </SettingRow>
      <SettingRow label="Maximum page size">
        <label className="flex items-center gap-2">
          Show
          <select aria-label="Conversations per page" className={fieldClass} value={draft.page_size} onChange={(e) => set('page_size', Number(e.target.value) as Profile['page_size'])}>
            {[25, 50, 100].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          conversations per page
        </label>
      </SettingRow>
      <SettingRow label="Signature">
        <p className="mb-2 text-fg-muted">Appended at the end of all outgoing messages.</p>
        <SignatureTemplate onUse={(html) => (set('signature_html', html), setResetKey((k) => k + 1))} />
        <div className="flex min-h-[180px] max-w-2xl flex-col overflow-hidden rounded-lg border border-divider">
          <Editor key={resetKey} label="Signature" initialHtml={draft.signature_html ?? ''} onChange={(html) => set('signature_html', html.replace(/<br>$/, '') || null)} />
        </div>
      </SettingRow>
      <SettingRow label="Density">
        <div className="grid max-w-md grid-cols-3 gap-2">
          {(['default', 'comfortable', 'compact'] as const).map((d) => (
            <label key={d} className={tile(draft.density === d)}>
              <span aria-hidden className="flex h-16 flex-col justify-center gap-1 rounded-md border border-divider bg-surface-3 px-2">
                {Array.from({ length: d === 'compact' ? 4 : d === 'comfortable' ? 2 : 3 }, (_, i) => (
                  <span key={i} className="flex items-center gap-1">
                    {d !== 'compact' && <span className="size-2 shrink-0 rounded-full bg-fg-subtle/50" />}
                    <span className={`block flex-1 rounded-sm bg-fg-subtle/30 ${d === 'comfortable' ? 'h-2.5' : 'h-1.5'}`} />
                  </span>
                ))}
              </span>
              <span>
                <input type="radio" name="density" className="sr-only" checked={draft.density === d} onChange={() => set('density', d)} />
                {d[0].toUpperCase() + d.slice(1)}
              </span>
            </label>
          ))}
        </div>
      </SettingRow>
      <div className={`sticky bottom-0 flex items-center justify-end gap-2 rounded-xl border border-divider bg-surface/95 px-5 py-3 shadow-up ${dirty ? '' : 'hidden'}`}>
        <span className="mr-auto text-sm text-fg-muted">You have unsaved changes</span>
        <Button onClick={save} disabled={!dirty || saving}>
          Save changes
        </Button>
        <Button variant="outlined" onClick={() => (setDraft(profile), setResetKey((k) => k + 1))} disabled={!dirty || saving}>
          Cancel
        </Button>
      </div>
    </>
  )
}
