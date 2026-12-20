import { Bar, BarChart, XAxis } from 'recharts'
import { ChartContainer } from '#/components/ui/chart'
import type { ChartConfig } from '#/components/ui/chart'
import { formatMonthName } from '#/lib/format'
import type { VisitCount } from '#/lib/stats'

const config = {
  visits: { label: 'Visits', color: 'var(--background)' },
  busiest: { label: 'Busiest month', color: 'var(--main)' },
} satisfies ChartConfig

export function RecapMonthsChart({
  visitsByMonth,
  busiestMonth,
}: {
  visitsByMonth: VisitCount[]
  busiestMonth: number
}) {
  const data = visitsByMonth.map(({ start, visits }, month) => ({
    label: formatMonthName(start, 'narrow'),
    visits: month === busiestMonth ? 0 : visits,
    busiest: month === busiestMonth ? visits : 0,
  }))

  return (
    <ChartContainer config={config} className="aspect-auto h-48 w-full">
      <BarChart data={data} margin={{ left: 0, right: 0, top: 4 }}>
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval={0} />
        {(['visits', 'busiest'] as const).map((key) => (
          <Bar
            key={key}
            dataKey={key}
            stackId="month"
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
