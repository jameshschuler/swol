import { MoreMenu } from './MoreMenu'

export function MobileHeader() {
  return (
    <header className="sticky top-0 z-40 flex items-center justify-between border-b-2 border-border bg-secondary-background px-4 pt-[env(safe-area-inset-top)] md:hidden">
      <p className="py-3 text-2xl font-heading">SWOL</p>
      <MoreMenu />
    </header>
  )
}
