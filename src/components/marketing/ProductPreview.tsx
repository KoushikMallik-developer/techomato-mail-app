import {
  Archive, ChevronLeft, ChevronRight, CircleHelp, Contact, File, Forward, Inbox, Mail, Menu, Paperclip, Pencil, Plus, Reply,
  RotateCw, Search, Send, Settings, ShieldAlert, Square, Star, Trash2, X,
} from 'lucide-react'
import { Avatar, HUES } from '@/components/ui/Avatar'
import { LogoMark } from '@/components/ui/Logo'

// Illustrative content only: not real mail or real people.
const ROWS = [
  { from: 'Priya Sharma', subject: 'Project kickoff notes', snippet: 'Sharing the agenda for Monday…', time: '9:41 AM', unread: true, star: true, clip: true },
  { from: 'Techomato Team', subject: 'Welcome to Techomato Email', snippet: 'Your new address is ready to use.', time: '8:02 AM', unread: true },
  { from: 'Arjun Das', subject: 'Re: Weekend plans', snippet: 'Sounds great, see you there!', time: 'Yesterday' },
  { from: 'Billing', subject: 'Your invoice for November', snippet: 'Thanks for your payment.', time: 'Yesterday', clip: true },
  { from: 'Meera Iyer', subject: 'Design review', snippet: 'Left a few comments on the…', time: 'Mon', star: true },
]
const FOLDERS = [
  { l: 'Inbox', i: Inbox, n: 2 },
  { l: 'Starred', i: Star },
  { l: 'Sent', i: Send },
  { l: 'Drafts', i: File },
  { l: 'Archive', i: Archive },
  { l: 'Spam', i: ShieldAlert },
  { l: 'Trash', i: Trash2 },
]
const LABELS = [
  { l: 'Projects', c: HUES.ocean },
  { l: 'Clients', c: HUES.teal },
]

/** A static, illustrative Techomato Email window for the landing page, drawn after the real app shell. Its colours are fixed
 *  on purpose: it always shows the light theme, whatever theme the visitor uses. */
export function ProductPreview() {
  return (
    <div aria-hidden className="pointer-events-none select-none overflow-hidden rounded-xl border border-black/10 bg-[#eceff2] text-left text-[#1c2229] shadow-hero">
      {/* Top bar */}
      <div className="flex items-center gap-2 bg-ink px-2.5 py-2 text-white">
        <div className="flex shrink-0 items-center gap-2 sm:w-[184px]">
          <Menu className="size-3.5 text-white/80" />
          <LogoMark className="size-5" />
          <span className="text-xs font-semibold">Techomato Email</span>
        </div>
        <span className="flex h-6 max-w-md flex-1 items-center gap-2 rounded-md bg-white/10 px-2 text-2xs text-white/60">
          <Search className="size-3" /> Search mail
        </span>
        <span className="ml-auto flex items-center gap-2.5 text-white/80">
          <CircleHelp className="size-3.5 max-sm:hidden" />
          <Settings className="size-3.5 max-sm:hidden" />
          <span className="size-5 rounded-full" style={{ backgroundColor: HUES.rose }} />
        </span>
      </div>

      <div className="flex text-[11px]">
        {/* App rail */}
        <div className="hidden w-11 shrink-0 flex-col items-center gap-2 pt-2.5 text-[9px] text-[#4b5561] md:flex">
          {[
            { l: 'Mail', i: Mail, on: true },
            { l: 'Contacts', i: Contact },
            { l: 'Settings', i: Settings },
          ].map(({ l, i: I, on }) => (
            <div key={l} className="flex flex-col items-center gap-0.5">
              <span className={`flex h-5 w-8 items-center justify-center rounded-md ${on ? 'bg-[#fbe3dc] text-[#c93d24]' : ''}`}>
                <I className="size-3.5" />
              </span>
              <span className={on ? 'font-semibold text-[#1c2229]' : ''}>{l}</span>
            </div>
          ))}
        </div>

        {/* Folders and labels */}
        <div className="hidden w-36 shrink-0 space-y-0.5 py-2 pr-2 sm:block max-md:pl-2">
          <div className="mb-2 flex h-7 items-center justify-center gap-1.5 rounded-md bg-[#c93d24] font-semibold text-white shadow-cta">
            <Pencil className="size-3" /> Compose
          </div>
          <p className="px-2 pb-0.5 pt-1 text-2xs font-semibold text-[#4b5561]">Folders</p>
          {FOLDERS.map(({ l, i: I, n }, k) => (
            <div key={l} className={`flex items-center gap-2 rounded-md px-2 py-[3px] ${k === 0 ? 'bg-[#fbe3dc] font-semibold' : 'text-[#4b5561]'}`}>
              <I className={`size-3 ${k === 0 ? 'text-[#c93d24]' : ''}`} />
              <span className="flex-1">{l}</span>
              {n && <span className="font-bold text-[#c93d24]">{n}</span>}
            </div>
          ))}
          <p className="flex items-center justify-between px-2 pb-0.5 pt-2 text-2xs font-semibold text-[#4b5561]">
            Labels <Plus className="size-3" />
          </p>
          {LABELS.map(({ l, c }) => (
            <div key={l} className="flex items-center gap-2 rounded-md px-2 py-[3px] text-[#4b5561]">
              <span className="flex size-3 items-center justify-center">
                <span className="size-2 rounded-full" style={{ backgroundColor: c }} />
              </span>
              {l}
            </div>
          ))}
        </div>

        {/* Work surface: list and reading pane */}
        <div className="my-1.5 mr-1.5 flex min-w-0 flex-1 overflow-hidden rounded-lg border border-[#e2e5e9] bg-white shadow-pane max-sm:ml-1.5">
          <div className="w-full shrink-0 md:w-[46%] md:border-r md:border-[#e2e5e9]">
            <div className="flex items-center gap-2 px-3 pb-1.5 pt-2">
              <span className="text-[13px] font-semibold">Inbox</span>
              <span className="text-2xs font-semibold text-[#af321b]">2 unread</span>
              <span className="ml-auto flex gap-1 text-[9px] font-semibold">
                {['All', 'Unread', 'Starred'].map((f, i) => (
                  <span key={f} className={`rounded-full px-2 py-0.5 ${i === 0 ? 'bg-[#1c2229] text-white' : 'bg-[#f1f3f5] text-[#4b5561]'}`}>
                    {f}
                  </span>
                ))}
              </span>
            </div>
            <div className="flex items-center gap-2.5 border-b border-[#e2e5e9] px-3 py-1 text-[#4b5561]">
              <Square className="size-3" />
              <RotateCw className="size-3" />
              <span className="ml-auto text-2xs tabular-nums">1–5 of 5</span>
              <ChevronLeft className="size-3 opacity-40" />
              <ChevronRight className="size-3 opacity-40" />
            </div>
            <div className="border-b border-[#e2e5e9] bg-[#f7f8f9] px-3 py-0.5 text-2xs font-semibold text-[#4b5561]">Today</div>
            {ROWS.map((r, i) => (
              <div key={r.subject} className={`relative flex gap-2 border-b border-[#e2e5e9] py-2 pl-3 pr-2 ${i === 0 ? 'bg-[#fbe3dc]/70' : r.unread ? '' : 'bg-[#f7f8f9]/60'}`}>
                {r.unread && <span className="absolute left-1 top-1/2 size-1 -translate-y-1/2 rounded-full bg-[#c93d24]" />}
                <Avatar name={r.from} className="size-6 text-2xs" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className={`flex-1 truncate ${r.unread ? 'font-bold' : ''}`}>{r.from}</span>
                    {r.clip && <Paperclip className="size-2.5 text-[#69737e]" />}
                    <span className={`text-2xs ${r.unread ? 'font-bold text-[#af321b]' : 'text-[#4b5561]'}`}>{r.time}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="min-w-0 flex-1 truncate">
                      <span className={r.unread ? 'font-bold' : ''}>{r.subject}</span> <span className="text-[#4b5561]">— {r.snippet}</span>
                    </span>
                    {r.star && <Star className="size-2.5 fill-[#e0a100] text-[#e0a100]" />}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden min-w-0 flex-1 flex-col md:flex">
            <div className="flex items-center gap-2.5 border-b border-[#e2e5e9] px-3 py-1.5 text-[#4b5561]">
              <X className="size-3" />
              <span className="h-3 w-px bg-[#e2e5e9]" />
              <Reply className="size-3" /> <Forward className="size-3" />
              <span className="h-3 w-px bg-[#e2e5e9]" />
              <Archive className="size-3" /> <Trash2 className="size-3" /> <ShieldAlert className="size-3" /> <Mail className="size-3" />
            </div>
            <div className="space-y-2 p-3">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                Project kickoff notes
                <span className="rounded bg-[#f1f3f5] px-1.5 py-px text-[9px] font-medium text-[#4b5561]">Inbox</span>
              </p>
              <div className="flex items-start gap-2 border-y border-[#e2e5e9] py-2">
                <Avatar name="Priya Sharma" className="size-6 text-2xs" />
                <div className="min-w-0 flex-1">
                  <p>
                    <span className="font-bold">Priya Sharma</span> <span className="text-2xs text-[#4b5561]">&lt;priya@example.com&gt;</span>
                  </p>
                  <p className="text-2xs text-[#4b5561]">to me</p>
                </div>
                <span className="text-2xs text-[#4b5561]">9:41 AM</span>
                <Star className="size-3 fill-[#e0a100] text-[#e0a100]" />
              </div>
              <div className="space-y-2 pl-8">
                {[92, 100, 76, 88, 40].map((w, i) => (
                  <span key={i} className="block h-1.5 rounded-sm bg-[#e2e5e9]" style={{ width: `${w}%` }} />
                ))}
                <div className="flex gap-2 pt-1">
                  <span className="flex items-center gap-1.5 rounded-md border border-[#e2e5e9] px-2 py-1.5">
                    <span className="size-4 rounded bg-[#c93d24]/15" /> agenda.pdf
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
