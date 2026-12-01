import { Archive, File, Inbox, Paperclip, Pencil, Reply, Search, Send, Star, Trash2 } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { LogoMark } from '@/components/ui/Logo'

// Illustrative content only: not real mail or real people.
const ROWS = [
  { from: 'Priya Sharma', subject: 'Project kickoff notes', snippet: 'Sharing the agenda for Monday…', time: '9:41 AM', unread: true, star: true, clip: true },
  { from: 'Techomato Team', subject: 'Welcome to TMail', snippet: 'Your new address is ready to use.', time: '8:02 AM', unread: true },
  { from: 'Arjun Das', subject: 'Re: Weekend plans', snippet: 'Sounds great, see you there!', time: 'Yesterday' },
  { from: 'Billing', subject: 'Your invoice for November', snippet: 'Thanks for your payment.', time: 'Yesterday', clip: true },
  { from: 'Meera Iyer', subject: 'Design review', snippet: 'Left a few comments on the…', time: 'Mon', star: true },
]

/** A static, illustrative TMail window for the landing and sign-in pages. Its colours are fixed on purpose:
 *  it always shows the light theme, whatever theme the visitor uses. */
export function ProductPreview({ compact = false }: { compact?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none select-none overflow-hidden rounded-xl border border-black/10 bg-[#eceff2] text-left text-[#1c2229] shadow-hero">
      <div className="flex items-center gap-3 bg-ink px-3 py-2">
        <LogoMark className="size-5" />
        <span className="text-xs font-semibold text-white">TMail</span>
        <span className="ml-3 flex h-6 flex-1 items-center gap-2 rounded-md bg-white/10 px-2 text-2xs text-white/60">
          <Search className="size-3" /> Search mail
        </span>
        <span className="size-5 rounded-full bg-[#9c3b5a]" />
      </div>
      <div className="flex text-[11px]">
        <div className={`${compact ? 'hidden' : 'hidden sm:block'} w-36 shrink-0 space-y-0.5 p-2`}>
          <div className="mb-2 flex h-7 items-center justify-center gap-1.5 rounded-md bg-[#c93d24] font-semibold text-white">
            <Pencil className="size-3" /> Compose
          </div>
          {[
            { l: 'Inbox', i: Inbox, n: 2 },
            { l: 'Starred', i: Star },
            { l: 'Sent', i: Send },
            { l: 'Drafts', i: File },
          ].map(({ l, i: I, n }, k) => (
            <div key={l} className={`flex items-center gap-2 rounded-md px-2 py-1 ${k === 0 ? 'bg-[#fbe3dc] font-semibold' : 'text-[#4b5561]'}`}>
              <I className={`size-3 ${k === 0 ? 'text-[#c93d24]' : ''}`} />
              <span className="flex-1">{l}</span>
              {n && <span className="font-bold text-[#c93d24]">{n}</span>}
            </div>
          ))}
        </div>
        <div className="my-1.5 mr-1.5 flex min-w-0 flex-1 overflow-hidden rounded-lg border border-[#e2e5e9] bg-white max-sm:ml-1.5">
          <div className={`${compact ? 'w-full' : 'w-full md:w-[46%]'} shrink-0 md:border-r md:border-[#e2e5e9]`}>
            <div className="flex items-center gap-2 px-3 pb-1 pt-2">
              <span className="text-[13px] font-semibold">Inbox</span>
              <span className="text-2xs font-semibold text-[#c93d24]">2 unread</span>
            </div>
            <div className="border-y border-[#e2e5e9] bg-[#f7f8f9] px-3 py-0.5 text-2xs font-semibold text-[#4b5561]">Today</div>
            {ROWS.map((r, i) => (
              <div key={r.subject} className={`relative flex gap-2 border-b border-[#e2e5e9] py-2 pl-3 pr-2 ${i === 0 ? 'bg-[#fbe3dc]/70' : r.unread ? '' : 'bg-[#f7f8f9]/60'}`}>
                {r.unread && <span className="absolute left-1 top-1/2 size-1 -translate-y-1/2 rounded-full bg-[#c93d24]" />}
                <Avatar name={r.from} className="size-6 text-2xs" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className={`flex-1 truncate ${r.unread ? 'font-bold' : ''}`}>{r.from}</span>
                    {r.clip && <Paperclip className="size-2.5 text-[#69737e]" />}
                    <span className={`text-2xs ${r.unread ? 'font-bold text-[#c93d24]' : 'text-[#4b5561]'}`}>{r.time}</span>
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
          {!compact && (
            <div className="hidden min-w-0 flex-1 flex-col md:flex">
              <div className="flex items-center gap-3 border-b border-[#e2e5e9] px-3 py-1.5 text-[#4b5561]">
                <Reply className="size-3" /> <Archive className="size-3" /> <Trash2 className="size-3" />
              </div>
              <div className="space-y-2 p-3">
                <p className="text-sm font-semibold">Project kickoff notes</p>
                <div className="flex items-center gap-2 border-y border-[#e2e5e9] py-2">
                  <Avatar name="Priya Sharma" className="size-6 text-2xs" />
                  <div>
                    <p className="font-bold">Priya Sharma</p>
                    <p className="text-2xs text-[#4b5561]">to me</p>
                  </div>
                </div>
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
          )}
        </div>
      </div>
    </div>
  )
}
