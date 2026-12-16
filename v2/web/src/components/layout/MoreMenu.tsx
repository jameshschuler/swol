import { Fragment } from 'react'
import { Link, useMatchRoute } from '@tanstack/react-router'
import { LogOut, Menu } from 'lucide-react'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { useSignOut } from '#/hooks/useSignOut'
import { cn } from '#/lib/utils'
import { utilityGroups, utilityItems } from './nav-items'

export function MoreMenu() {
  const matchRoute = useMatchRoute()
  const { signOut, pending } = useSignOut()
  const current = utilityItems.find(({ to }) => matchRoute({ to, fuzzy: true }))

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant={current ? 'default' : 'neutral'}
            size="icon"
            aria-label="More"
            title="More"
            className="[&_svg]:size-5"
          />
        }
      >
        <Menu />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        {utilityGroups.map((group, index) => (
          <Fragment key={group[0].to}>
            {index > 0 && <DropdownMenuSeparator />}
            {group.map(({ to, label, icon: Icon }) => (
              <DropdownMenuItem
                key={to}
                render={<Link to={to} />}
                className={cn('py-2', current?.to === to && 'font-heading')}
              >
                <Icon />
                <span className="min-w-0 truncate">{label}</span>
              </DropdownMenuItem>
            ))}
          </Fragment>
        ))}
        <DropdownMenuItem className="py-2" disabled={pending} onClick={signOut}>
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
