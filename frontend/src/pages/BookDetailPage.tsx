import { useEffect, useState } from 'react'
import { ArrowLeft, CalendarDays, Heart, LibraryBig } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { RatingStars } from '../components/RatingStars'
import { ApiError, getBook } from '../services/booksApi'
import type { Book } from '../types/book'

type BookLoadState =
  | { key: string; status: 'loading' }
  | { key: string; status: 'notFound' }
  | { key: string; status: 'error'; message: string }
  | { key: string; status: 'success'; book: Book }

function formatDate(date: string | null) {
  if (!date) return 'Não informado'

  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${date.slice(0, 10)}T12:00:00`))
}

export function BookDetailPage() {
  const { id } = useParams()
  const [reloadKey, setReloadKey] = useState(0)
  const requestKey = `${id ?? ''}:${reloadKey}`
  const [loadState, setLoadState] = useState<BookLoadState>({
    key: '',
    status: 'loading',
  })
  const isCurrentState = loadState.key === requestKey
  const loading =
    !isCurrentState || loadState.status === 'loading'
  const book =
    isCurrentState && loadState.status === 'success' ? loadState.book : null
  const error =
    isCurrentState && loadState.status === 'error' ? loadState.message : null
  const notFound = isCurrentState && loadState.status === 'notFound'

  useEffect(() => {
    if (!id) return

    let isCurrent = true

    getBook(id)
      .then((loadedBook) => {
        if (isCurrent) {
          setLoadState({ key: requestKey, status: 'success', book: loadedBook })
        }
      })
      .catch((cause: unknown) => {
        if (!isCurrent) return
        if (cause instanceof ApiError && cause.status === 404) {
          setLoadState({ key: requestKey, status: 'notFound' })
          return
        }
        setLoadState({
          key: requestKey,
          status: 'error',
          message:
            cause instanceof Error
              ? cause.message
              : 'Não foi possível carregar os detalhes do livro.',
        })
      })

    return () => {
      isCurrent = false
    }
  }, [id, reloadKey, requestKey])

  if (!id || notFound) {
    return (
      <main className="detail-page page-width">
        <Link className="back-link" to="/#estante">
          <ArrowLeft aria-hidden="true" size={15} />
          Voltar para a estante
        </Link>
        <div className="not-found">
          <span className="eyebrow">ESTA PÁGINA ESTÁ EM BRANCO</span>
          <h1>Livro não encontrado.</h1>
          <p>Talvez ele ainda esteja esperando para entrar na estante.</p>
        </div>
      </main>
    )
  }

  if (loading) {
    return (
      <main className="detail-page page-width">
        <Link className="back-link" to="/#estante">
          <ArrowLeft aria-hidden="true" size={15} />
          Voltar para a estante
        </Link>
        <div className="empty-state" role="status">
          <LibraryBig aria-hidden="true" size={22} />
          <h3>Consultando o livro...</h3>
          <p>Um instante enquanto buscamos os detalhes.</p>
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="detail-page page-width">
        <Link className="back-link" to="/#estante">
          <ArrowLeft aria-hidden="true" size={15} />
          Voltar para a estante
        </Link>
        <div className="empty-state" role="alert">
          <LibraryBig aria-hidden="true" size={22} />
          <h3>Não foi possível carregar este livro.</h3>
          <p>{error}</p>
          <button
            className="text-button"
            onClick={() => setReloadKey((key) => key + 1)}
            type="button"
          >
            Tentar novamente
          </button>
        </div>
      </main>
    )
  }

  if (!book) {
    return (
      <main className="detail-page page-width">
        <Link className="back-link" to="/#estante">
          <ArrowLeft aria-hidden="true" size={15} />
          Voltar para a estante
        </Link>
        <div className="not-found">
          <span className="eyebrow">ESTA PÁGINA ESTÁ EM BRANCO</span>
          <h1>Livro não encontrado.</h1>
          <p>Talvez ele ainda esteja esperando para entrar na estante.</p>
        </div>
      </main>
    )
  }

  return (
    <main className="detail-page page-width">
      <Link className="back-link" to="/#estante">
        <ArrowLeft aria-hidden="true" size={15} />
        Voltar para a estante
      </Link>

      <article className="book-detail">
        <aside className="book-detail__visual">
          <div className="book-detail__cover-frame">
            {book.coverUrl ? (
              <img
                alt={`Capa de ${book.title}`}
                className="book-detail__cover"
                src={book.coverUrl}
              />
            ) : (
              <div className="book-detail__cover-placeholder">
                <LibraryBig aria-hidden="true" size={32} strokeWidth={1.2} />
                <span>CAPA NÃO INFORMADA</span>
              </div>
            )}
          </div>
          <div className="book-detail__shelf-caption">
            <LibraryBig aria-hidden="true" size={15} />
            <span>CATALOGADO NA BIBLIOTECA PESSOAL</span>
          </div>
        </aside>

        <div className="book-detail__content">
          <div className="eyebrow">
            <span className="eyebrow__line" />
            {(book.genre ?? 'Sem gênero').toLocaleUpperCase('pt-BR')}
          </div>
          <h1>{book.title}</h1>
          <p className="book-detail__author">por {book.author}</p>
          <div className="book-detail__rating">
            <RatingStars rating={book.rating} />
            <span>avaliação pessoal</span>
          </div>

          <div className="book-detail__facts">
            <div>
              <span>PUBLICAÇÃO</span>
              <strong>{book.publicationYear ?? 'Não informado'}</strong>
            </div>
            <div>
              <span>LEITURA CONCLUÍDA</span>
              <strong>{formatDate(book.readingFinishedAt)}</strong>
            </div>
          </div>

          <section className="book-detail__section">
            <span className="book-detail__section-label">MINHAS IMPRESSÕES</span>
            <p>{book.review ?? 'Nenhuma resenha pessoal cadastrada ainda.'}</p>
          </section>

          {book.favoritePart && (
            <section className="book-detail__section book-detail__favorite-part">
              <Heart aria-hidden="true" size={16} />
              <div>
                <span className="book-detail__section-label">O QUE MAIS GOSTEI</span>
                <p>{book.favoritePart}</p>
              </div>
            </section>
          )}

          {book.notes && (
            <section className="book-detail__section book-detail__notes">
              <span className="book-detail__section-label">NOTAS DE LEITURA</span>
              <p>{book.notes}</p>
            </section>
          )}

          <div className="book-detail__endnote">
            <CalendarDays aria-hidden="true" size={14} />
            <span>Uma história guardada, uma memória que permanece.</span>
          </div>
        </div>
      </article>
    </main>
  )
}
