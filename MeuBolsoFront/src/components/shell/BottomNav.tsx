import { useRef } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useLiquidGlass } from '../../lib/liquidGlass'
import { useEnvironment } from '../../services/useEnvironment'
import { IconCharts, IconDashboard, IconGoals, IconTx } from './SidebarIcons'

const GLASS = { radius: 28, bezel: 18, depth: 30, dispersion: 4, blur: 3 }

function Item({ to, label, icon, end }: { to: string; label: string; icon: ReactNode; end?: boolean }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `bottomNavItem${isActive ? ' bottomNavItemActive' : ''}`}>
      {icon}
      <span>{label}</span>
    </NavLink>
  )
}

export default function BottomNav() {
  const { canEdit } = useEnvironment()
  const ref = useRef<HTMLElement>(null)
  useLiquidGlass(ref, GLASS)
  return (
    <nav ref={ref} className="bottomNav liquid" aria-label="Atalhos">
      <Item to="/" end label="Início" icon={<IconDashboard />} />
      <Item to="/transacoes" label="Transações" icon={<IconTx />} />
      {canEdit ? (
        <Link to="/transacoes?nova=1" className="bottomNavAdd" aria-label="Nova transação">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </Link>
      ) : null}
      <Item to="/objetivos" label="Metas" icon={<IconGoals />} />
      <Item to="/graficos" label="Gráficos" icon={<IconCharts />} />
    </nav>
  )
}
