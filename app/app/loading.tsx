export default function AppLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading workspace"
      className="space-y-6"
    >
      <div className="h-36 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-80 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] lg:col-span-7" />
        <div className="space-y-6 lg:col-span-5">
          <div className="h-56 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
          <div className="h-44 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="h-40 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
        <div className="h-40 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
        <div className="h-40 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      </div>
    </div>
  );
}
