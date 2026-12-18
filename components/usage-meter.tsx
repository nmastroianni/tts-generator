import type { Usage } from '@/lib/usage'

export type UsageBand = 'ok' | 'near' | 'over'

export function usageBand(usage: Usage): UsageBand {
  if (usage.used > usage.limit) return 'over'
  if (usage.used >= usage.limit * 0.9) return 'near'
  return 'ok'
}

const fmt = (n: number) => n.toLocaleString('en-US')

export function UsageMeter({ usage }: { usage: Usage }) {
  const band = usageBand(usage)
  const percent = Math.min(100, Math.floor((usage.used / usage.limit) * 100))
  const fill =
    band === 'over'
      ? 'bg-red-700'
      : band === 'near'
        ? 'bg-amber-700'
        : 'bg-gray-700'

  return (
    <section
      aria-labelledby="usage-heading"
      className="space-y-2 rounded-lg border p-4"
    >
      <h2 id="usage-heading" className="text-base font-semibold text-gray-800">
        Usage this month (estimate)
      </h2>
      <p className="text-sm text-gray-800">
        {fmt(usage.used)} of {fmt(usage.limit)} characters ({percent}%)
      </p>
      {/* The text above carries the information; the bar is decoration. */}
      <div
        aria-hidden="true"
        className="h-2 w-full overflow-hidden rounded-full bg-gray-200"
      >
        <div className={`h-full ${fill}`} style={{ width: `${percent}%` }} />
      </div>
      {band === 'near' && (
        <p className="text-sm font-medium text-amber-800">
          Warning: you are close to the free monthly allowance.
        </p>
      )}
      {band === 'over' && (
        <p className="text-sm font-medium text-red-800">
          Warning: the estimate is over the free monthly allowance. Azure may
          stop the service.
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        Counts only what this app on this computer sent, per calendar month
        (UTC). Check the Azure portal for the exact figure.
      </p>
    </section>
  )
}
