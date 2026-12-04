import { Outlet } from 'react-router-dom'
import { useAppSelector } from '@/app/store'
import { ComposeWindow } from './ComposeWindow'

/** Gmail's compose windows, docked bottom-right; the newest sits rightmost. */
export function ComposeDock() {
  const windows = useAppSelector((s) => s.compose)
  if (!windows.length) return null
  return (
    <div className="pointer-events-none fixed bottom-0 right-0 z-40 flex items-end gap-4 sm:pr-4 [&>*]:pointer-events-auto">
      {windows.map((w) => (
        <ComposeWindow key={w.key} w={w} />
      ))}
    </div>
  )
}

/** Keeps messages being written on screen while moving between mail, settings and admin. */
export default function ComposeLayout() {
  return (
    <>
      <Outlet />
      <ComposeDock />
    </>
  )
}
