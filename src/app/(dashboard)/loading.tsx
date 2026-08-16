export default function DashboardLoading() {
  return <div className="animate-pulse space-y-8" aria-label="Loading dashboard" role="status">
    <div className="space-y-3"><div className="h-4 w-28 rounded-full bg-gela-green/20" /><div className="h-10 w-72 max-w-full rounded-2xl bg-slate-200" /><div className="h-4 w-96 max-w-full rounded-full bg-slate-100" /></div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="h-32 rounded-3xl bg-white shadow-sm" />)}</div>
    <div className="grid gap-6 lg:grid-cols-3"><div className="h-80 rounded-3xl bg-white shadow-sm lg:col-span-2" /><div className="h-80 rounded-3xl bg-white shadow-sm" /></div>
  </div>;
}
