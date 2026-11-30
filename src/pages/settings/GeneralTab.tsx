import { useState } from 'react'
import { Editor } from '@/components/compose/Editor'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { Button } from '@/components/ui/Button'
import { authApi } from '@/features/auth/authApi'
import { userUpdated } from '@/features/auth/authSlice'
import type { Profile } from '@/features/auth/types'
import { showToast } from '@/features/ui/toastSlice'
import { errorMessage } from '@/lib/api'
import { SettingRow } from './SettingsPage'

const TIMEZONES: string[] = (Intl as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? ['UTC']
// shortcut: English only until the UI is translated; add entries here when a locale ships.
const LANGUAGES = [{ value: 'en', label: 'English' }]

const selectClass = 'h-10 w-full max-w-xs rounded border border-outline bg-surface px-3 text-sm text-fg'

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
    <div>
      <SettingRow label="Language">
        <select aria-label="Language" className={selectClass} value={draft.language} onChange={(e) => set('language', e.target.value)}>
          {LANGUAGES.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </select>
      </SettingRow>
      <SettingRow label="Time zone">
        <select aria-label="Time zone" className={selectClass} value={draft.timezone} onChange={(e) => set('timezone', e.target.value)}>
          {TIMEZONES.map((tz) => (
            <option key={tz}>{tz}</option>
          ))}
        </select>
      </SettingRow>
      <SettingRow label="Theme">
        <div className="flex flex-wrap gap-4">
          {(['system', 'light', 'dark'] as const).map((t) => (
            <label key={t} className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="theme" className="size-[18px] accent-primary" checked={draft.theme === t} onChange={() => set('theme', t)} />
              {t === 'system' ? 'Device default' : t[0].toUpperCase() + t.slice(1)}
            </label>
          ))}
        </div>
      </SettingRow>
      <SettingRow label="Maximum page size">
        <label className="flex items-center gap-2">
          Show
          <select aria-label="Conversations per page" className="h-10 rounded border border-outline bg-surface px-3 text-sm text-fg" value={draft.page_size} onChange={(e) => set('page_size', Number(e.target.value) as Profile['page_size'])}>
            {[25, 50, 100].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          conversations per page
        </label>
      </SettingRow>
      <SettingRow label="Signature">
        <p className="mb-2 text-fg-muted">Appended at the end of all outgoing messages.</p>
        <div className="flex min-h-[180px] max-w-2xl flex-col rounded border border-outline">
          <Editor key={resetKey} label="Signature" initialHtml={profile.signature_html ?? ''} onChange={(html) => set('signature_html', html.replace(/<br>$/, '') || null)} />
        </div>
      </SettingRow>
      <SettingRow label="Density">
        <div className="flex flex-wrap gap-4">
          {(['default', 'comfortable', 'compact'] as const).map((d) => (
            <label key={d} className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="density" className="size-[18px] accent-primary" checked={draft.density === d} onChange={() => set('density', d)} />
              {d[0].toUpperCase() + d.slice(1)}
            </label>
          ))}
        </div>
      </SettingRow>
      <div className="flex justify-center gap-2 px-6 py-6">
        <Button onClick={save} disabled={!dirty || saving}>
          Save changes
        </Button>
        <Button variant="outlined" onClick={() => (setDraft(profile), setResetKey((k) => k + 1))} disabled={!dirty || saving}>
          Cancel
        </Button>
      </div>
    </div>
  )
}
