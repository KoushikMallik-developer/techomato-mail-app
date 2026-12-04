import { Check, Paperclip, Search, Undo2 } from 'lucide-react'

const chip = 'absolute flex items-center gap-3 rounded-xl bg-white p-3 text-left text-ink shadow-float motion-safe:animate-float'

/**
 * The landing banner's artwork: the brand envelope arriving along its route, with three things the app does floating
 * around it. Illustrative only. Like ProductPreview, it keeps fixed colours because it always sits on ink.
 */
export function HeroArt() {
  return (
    <div aria-hidden className="pointer-events-none relative mx-auto aspect-[6/5] w-full max-w-[560px] select-none">
      <svg viewBox="0 0 480 400" fill="none" className="absolute inset-0 size-full overflow-visible">
        <defs>
          <radialGradient id="hero-glow">
            <stop offset="0" stopColor="#e0573c" stopOpacity=".75" />
            <stop offset=".45" stopColor="#c93d24" stopOpacity=".28" />
            <stop offset="1" stopColor="#c93d24" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="hero-flap" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ec6a50" />
            <stop offset="1" stopColor="#c93d24" />
          </linearGradient>
        </defs>
        <circle cx="250" cy="200" r="230" fill="url(#hero-glow)" />
        <circle cx="250" cy="200" r="150" stroke="#fff" strokeOpacity=".08" />
        <circle cx="250" cy="200" r="200" stroke="#fff" strokeOpacity=".05" strokeDasharray="3 10" />
        <path d="M-60 372C40 360 70 300 130 282s70-8 96-40" stroke="#ff9f87" strokeOpacity=".7" strokeWidth="2.5" strokeDasharray="2 10" strokeLinecap="round" className="motion-safe:animate-route" />
        <circle cx="20" cy="352" r="5" fill="#ff9f87" />

        <g className="motion-safe:animate-float [animation-duration:7s]">
          <g transform="rotate(-13 250 200)">
            <rect x="128" y="112" width="250" height="168" rx="18" stroke="#fff" strokeOpacity=".18" strokeWidth="2" />
          </g>
          <g transform="rotate(-5 250 200)">
            <rect x="122" y="116" width="258" height="174" rx="18" fill="#2a323b" stroke="#fff" strokeOpacity=".14" />
            <path d="M130 126l121 92 121-92" stroke="#fff" strokeOpacity=".2" strokeWidth="2" strokeLinejoin="round" />
          </g>
          <g transform="rotate(5 250 220)">
            <rect x="112" y="136" width="274" height="184" rx="21" fill="#fff" />
            <path d="M112 157a21 21 0 0 1 21-21h232a21 21 0 0 1 21 21L249 257z" fill="url(#hero-flap)" />
            <path d="M120 304l93-66m165 66l-93-66" stroke="#e2e5e9" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="378" cy="141" r="23" fill="#ff9f87" stroke="#1c2229" strokeWidth="7" />
            <circle cx="378" cy="141" r="7" fill="#1c2229" />
          </g>
        </g>

        <path d="M96 78l6 15 15 6-15 6-6 15-6-15-15-6 15-6z" fill="#fff" fillOpacity=".9" className="motion-safe:animate-pulse" />
        <path d="M434 300l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#ff9f87" className="motion-safe:animate-pulse" />
        <circle cx="180" cy="40" r="3" fill="#fff" fillOpacity=".4" />
        <circle cx="470" cy="190" r="4" fill="#ff9f87" fillOpacity=".6" />
      </svg>

      <div className={`${chip} right-0 top-[4%] w-[58%] max-w-64`}>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#6b3fa0] text-sm font-semibold text-white">P</span>
        <span className="min-w-0 flex-1 text-xs leading-snug">
          <span className="flex justify-between gap-2 font-bold">
            Priya Sharma <span className="font-semibold text-[#c93d24]">now</span>
          </span>
          <span className="flex items-center gap-1 text-ink/70">
            <Paperclip className="size-3 shrink-0" /> <span className="truncate">Project kickoff notes</span>
          </span>
        </span>
      </div>
      <div className={`${chip} left-0 top-[34%] text-xs font-semibold [animation-delay:-2s] max-sm:hidden`}>
        <Search className="size-4 text-[#c93d24]" />
        <span className="rounded-md bg-[#fbe3dc] px-1.5 py-0.5">from:priya</span>
        <span className="rounded-md bg-[#fbe3dc] px-1.5 py-0.5">has:attachment</span>
      </div>
      <div className={`${chip} bottom-[3%] right-[8%] bg-[#2a323b]! py-2.5 text-sm text-white! ring-1 ring-white/10 [animation-delay:-4s]`}>
        <span className="flex size-6 items-center justify-center rounded-full bg-[#1d7a46]">
          <Check className="size-3.5" />
        </span>
        Message sent
        <span className="ml-2 flex items-center gap-1 font-semibold text-[#ff9f87]">
          <Undo2 className="size-3.5" /> Undo
        </span>
      </div>
    </div>
  )
}
