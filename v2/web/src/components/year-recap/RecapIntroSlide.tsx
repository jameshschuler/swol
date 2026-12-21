import { RecapSlide } from './RecapSlide'
import { slideHeadingClass } from './year-recap-styles'

export function RecapIntroSlide({ year }: { year: number }) {
  return (
    <RecapSlide tone="main">
      <p className={slideHeadingClass}>Your year in the gym</p>
      <p className="font-heading text-[7rem] leading-none tabular-nums">
        {year}
      </p>
      <p className="text-lg">Tap to see how it went.</p>
    </RecapSlide>
  )
}
