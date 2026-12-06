import { formatDuration } from '#/lib/format'
import type { HistoryItem } from '#/lib/history'
import { programDayTag } from '#/lib/program-days'
import { elapsedSeconds } from '#/lib/sessions'
import { HistoryTile } from './HistoryTile'

export function HistoryTiles({ items }: { items: HistoryItem[] }) {
  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-7">
      {items.map((item) => {
        if (item.type === 'session') {
          return (
            <HistoryTile
              key={item.session.id}
              at={item.at}
              sessionId={item.session.id}
              programDay={programDayTag(item.session)}
              detail={
                item.session.kind === 'check_in'
                  ? 'Check-in'
                  : formatDuration(elapsedSeconds(item.session, Date.now()))
              }
            />
          )
        }
        return (
          <HistoryTile
            key={`v1-${item.checkIn.id}`}
            at={item.at}
            detail="Check-in"
          />
        )
      })}
    </div>
  )
}
