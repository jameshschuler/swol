import {
  CartesianGrid,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
} from '#/components/ui/chart'
import type { ChartConfig } from '#/components/ui/chart'
import { truncateText } from '#/lib/format'
import type { MilestoneTimeline } from '#/lib/recap'
import type { WeightUnit } from '#/types/api'
import { RecapMilestoneTooltip } from './RecapMilestoneTooltip'

const config = {
  records: { label: 'PR', color: 'var(--main)' },
  others: {
    label: 'Milestone',
    color:
      'color-mix(in oklch, var(--foreground) 25%, var(--secondary-background))',
  },
} satisfies ChartConfig

const rowHeight = 32
const dayTicks = [1, 8, 15, 22, 29]
const maxLabelLength = 16

export function RecapMilestonesChart({
  timeline,
  unit,
}: {
  timeline: MilestoneTimeline
  unit: WeightUnit
}) {
  const { exercises, daysInMonth, days } = timeline
  const series = {
    records: days.filter((day) => day.hasRecord),
    others: days.filter((day) => !day.hasRecord),
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Milestones</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={config}
          className="aspect-auto w-full"
          style={{ height: exercises.length * rowHeight + 72 }}
        >
          <ScatterChart margin={{ left: 0, right: 12, top: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              type="number"
              dataKey="day"
              domain={[0.5, daysInMonth + 0.5]}
              ticks={dayTicks}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              type="number"
              dataKey="row"
              domain={[-0.5, exercises.length - 0.5]}
              ticks={exercises.map((_, row) => row)}
              tickFormatter={(row: number) =>
                truncateText(exercises[row] ?? '', maxLabelLength)
              }
              interval={0}
              reversed
              width={128}
              tickLine={false}
              axisLine={false}
            />
            <ZAxis range={[90, 90]} />
            <ChartTooltip
              cursor={false}
              content={({ payload }) => (
                <RecapMilestoneTooltip
                  day={payload.at(0)?.payload}
                  unit={unit}
                />
              )}
            />
            <ChartLegend content={<ChartLegendContent />} />
            {(['records', 'others'] as const).map((key) => (
              <Scatter
                key={key}
                name={key}
                data={series[key]}
                fill={`var(--color-${key})`}
                stroke="var(--border)"
                strokeWidth={2}
                isAnimationActive={false}
              />
            ))}
          </ScatterChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
