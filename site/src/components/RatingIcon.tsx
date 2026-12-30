import SojuGlassIcon from './SojuGlassIcon'

interface Props {
  rating: number
  max?: number
  width?: number
  height?: number
  emptyClassName?: string
}

export default function RatingIcon({
  rating,
  max = 3,
  width,
  height,
  emptyClassName = 'text-gray-300',
}: Props) {
  return (
    <span className="inline-flex gap-1" role="img" aria-label={`평점 ${rating}/${max}`}>
      {Array.from({length: max}, (_, i) => (
        <SojuGlassIcon
          key={i}
          filled={i < rating}
          width={width}
          height={height}
          className={i < rating ? 'text-accent' : emptyClassName}
        />
      ))}
    </span>
  )
}
