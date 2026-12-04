import { Button } from './Button'

/** A request failed: say so, instead of showing an empty list or loading forever. */
export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-6 py-8 text-center text-sm text-fg-muted">
      <p>Couldn't load {what}.</p>
      <Button variant="outlined" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}
