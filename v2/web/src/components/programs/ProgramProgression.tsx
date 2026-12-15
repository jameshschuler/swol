import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { useProgramBuilderContext } from '#/contexts/program-builder-context'
import { hasProgression } from '#/lib/program-plan'

export function ProgramProgression() {
  const { shown } = useProgramBuilderContext()

  if (!hasProgression(shown.plan)) {
    return null
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Progression</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="font-heading">
            <tr>
              <th className="py-1 pr-3">Week</th>
              <th className="py-1 pr-3">Top set</th>
              <th className="py-1 pr-3">Back-offs</th>
              <th className="py-1">Focus</th>
            </tr>
          </thead>
          <tbody>
            {shown.plan.progression.map((week, index) => (
              <tr key={index} className="border-t-2 border-border">
                <td className="py-1 pr-3 tabular-nums">{index + 1}</td>
                <td className="py-1 pr-3 whitespace-nowrap">{week.topSet}</td>
                <td className="py-1 pr-3 whitespace-nowrap">{week.backOff}</td>
                <td className="py-1">{week.focus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}
