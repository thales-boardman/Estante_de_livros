import { Star } from 'lucide-react'

type RatingStarsProps = {
  rating: number | null
  showValue?: boolean
}

export function RatingStars({ rating, showValue = true }: RatingStarsProps) {
  if (rating === null) {
    return (
      <span className="rating rating--empty" aria-label="Sem avaliação">
        Sem avaliação
      </span>
    )
  }

  const fullStars = Math.floor(rating)
  const hasHalfStar = rating % 1 >= 0.5

  return (
    <span
      className="rating"
      aria-label={`Avaliação: ${rating.toLocaleString('pt-BR')} de 5`}
    >
      <span className="rating__stars" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => (
          <Star
            key={index}
            className={[
              'rating__star',
              index < fullStars
                ? 'rating__star--full'
                : index === fullStars && hasHalfStar
                  ? 'rating__star--half'
                  : '',
            ].join(' ')}
          />
        ))}
      </span>
      {showValue && <span className="rating__value">{rating.toFixed(1)}</span>}
    </span>
  )
}
