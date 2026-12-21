import { Bar, BarChart, XAxis } from 'recharts'
import { ChartContainer } from '#/components/ui/chart'
import type { ChartConfig } from '#/components/ui/chart'

export interface RecapVisitBar {
  label: string
  value: number
}

const config = {
  value: { label: 'Visits', color: 'var(--background)' },
  highlight: { label: 'Most visits', color: 'var(--main)' },
} satisfies ChartConfig

export function RecapVisitsChart({
  bars,
  highlight,
}: {
  bars: RecapVisitBar[]
  highlight: number
}) {
  const data = bars.map(({ label, value }, i) => ({
    label,
    value: i === highlight ? 0 : value,
    highlight: i === highlight ? value : 0,
  }))

  return (
    <ChartContainer config={config} className="aspect-auto h-48 w-full">
      <BarChart data={data} margin={{ left: 0, right: 0, top: 4 }}>
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval={0} />
        {(['value', 'highlight'] as const).map((key) => (
          <Bar
            key={key}
            dataKey={key}
            stackId="visits"
            fill={`var(--color-${key})`}
            stroke="var(--border)"
            strokeWidth={2}
            radius={4}
            animationBegin={200}
            animationDuration={600}
          />
        ))}
      </BarChart>
    </ChartContainer>
  )
}
