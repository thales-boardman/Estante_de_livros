import { ArrowUpRight, BookOpen, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Book } from '../types/book'
import { RatingStars } from './RatingStars'

type BookCardProps = {
  book: Book
  featured?: boolean
}

export function BookCard({ book, featured = false }: BookCardProps) {
  return (
    <article className={`book-card${featured ? ' book-card--featured' : ''}`}>
      <Link
        aria-label={`Ver detalhes de ${book.title}`}
        className="book-card__link"
        to={`/livro/${book.id}`}
      >
        <div className="book-card__cover-wrap">
          {book.coverUrl ? (
            <img
              alt={`Capa de ${book.title}`}
              className="book-card__cover"
              loading="lazy"
              src={book.coverUrl}
            />
          ) : (
            <div className="book-card__cover-placeholder" aria-hidden="true">
              <BookOpen size={24} strokeWidth={1.2} />
              <span>CAPA NÃO INFORMADA</span>
            </div>
          )}
          {book.isFavorite && (
            <span aria-label="Favorito" className="book-card__favorite">
              <Heart aria-hidden="true" fill="currentColor" size={14} />
            </span>
          )}
          <span aria-hidden="true" className="book-card__open">
            <ArrowUpRight size={17} />
          </span>
        </div>

        <div className="book-card__details">
          <span className="book-card__genre">{book.genre ?? 'Sem gênero'}</span>
          <h3>{book.title}</h3>
          <p className="book-card__author">{book.author}</p>
          <RatingStars rating={book.rating} />
        </div>
      </Link>
    </article>
  )
}
