export default function DashboardSkeleton() {
  return (
    <div className="pageSkeleton" aria-busy="true" aria-label="Carregando painel">
      <div className="skeletonLine" style={{ width: 170, height: 42, borderRadius: 21 }} />
      <div className="skeletonLine" style={{ width: 130, marginTop: 34 }} />
      <div className="skeletonLine" style={{ width: 'min(380px, 90%)', height: 72, marginTop: 12, borderRadius: 16 }} />
      <div className="skeletonLine" style={{ height: 170, marginTop: 90, borderRadius: 26 }} />
      <div className="dashGrid">
        <div className="skeletonLine" style={{ height: 320, borderRadius: 20 }} />
        <div className="skeletonLine" style={{ height: 320, borderRadius: 20 }} />
      </div>
    </div>
  )
}
