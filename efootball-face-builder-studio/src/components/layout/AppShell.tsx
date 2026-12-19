import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Icon, type IconName } from '@/components/ui/Icon'

const ITEMS: Array<{ to: string; label: string; icon: IconName; end?: boolean }> = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/projects', label: 'Projects', icon: 'folder' },
  { to: '/new', label: 'New', icon: 'plus' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
]

export function AppShell() {
  const { pathname } = useLocation()
  // The project workspace uses the whole screen for the 3D viewer, so it hides the bottom bar.
  const immersive = pathname.startsWith('/project/')

  return (
    <div className="mx-auto flex h-full max-w-xl flex-col bg-ink-950">
      <main
        className="flex-1 overflow-y-auto overscroll-contain"
        style={{ paddingTop: 'var(--safe-top)', paddingBottom: immersive ? 0 : 'calc(5rem + var(--safe-bottom))' }}
      >
        <Outlet />
      </main>
      {!immersive && (
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-xl border-t border-ink-600 bg-ink-900/95 backdrop-blur"
          style={{ paddingBottom: 'var(--safe-bottom)' }}
        >
          <ul className="grid grid-cols-4">
            {ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors',
                      isActive ? 'text-volt-400' : 'text-mute-500 active:text-mute-300',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          'grid h-8 w-14 place-items-center rounded-full transition-colors',
                          isActive && 'bg-volt-500/15',
                        )}
                      >
                        <Icon name={item.icon} size={22} />
                      </span>
                      {item.label}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  )
}
