import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  Heart,
  Search,
  Sparkles,
} from 'lucide-react'
import { BookCard } from '../components/BookCard'
import { getBookStats, getBooks } from '../services/booksApi'
import type { Book, BookStats } from '../types/book'

type SortOption = 'recent' | 'title' | 'rating'
type HomeLoadState =
  | { status: 'loading' }
  | { status: 'success'; key: number; books: Book[]; stats: BookStats }
  | { status: 'error'; key: number; message: string }

const EMPTY_BOOKS: Book[] = []

function formatShortDate(date: string) {
  const localDate = `${date.slice(0, 10)}T12:00:00`
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(localDate))
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Não foi possível carregar os dados da biblioteca.'
}

export function HomePage() {
  const [query, setQuery] = useState('')
  const [genreFilter, setGenreFilter] = useState('todos')
  const [ratingFilter, setRatingFilter] = useState('todos')
  const [sortBy, setSortBy] = useState<SortOption>('recent')
  const [loadState, setLoadState] = useState<HomeLoadState>({
    status: 'loading',
  })
  const [reloadKey, setReloadKey] = useState(0)
  const loading =
    loadState.status === 'loading' ||
    ('key' in loadState && loadState.key !== reloadKey)
  const books =
    loadState.status === 'success' && loadState.key === reloadKey
      ? loadState.books
      : EMPTY_BOOKS
  const stats =
    loadState.status === 'success' && loadState.key === reloadKey
      ? loadState.stats
      : null
  const error =
    loadState.status === 'error' && loadState.key === reloadKey
      ? loadState.message
      : null

  useEffect(() => {
    let isCurrent = true

    Promise.all([getBooks(), getBookStats()])
      .then(([loadedBooks, loadedStats]) => {
        if (!isCurrent) return
        setLoadState({
          status: 'success',
          key: reloadKey,
          books: loadedBooks,
          stats: loadedStats,
        })
      })
      .catch((cause: unknown) => {
        if (isCurrent) {
          setLoadState({
            status: 'error',
            key: reloadKey,
            message: getErrorMessage(cause),
          })
        }
      })

    return () => {
      isCurrent = false
    }
  }, [reloadKey])

  const favorites = books.filter((book) => book.isFavorite)
  const genres = [
    ...new Set(
      books.flatMap((book) => (book.genre ? [book.genre] : [])),
    ),
  ].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const featuredBook = favorites[0] ?? books[0]
  const secondaryBook = books.find((book) => book.id !== featuredBook?.id)
  const latestBook = books[0]

  const filteredBooks = useMemo(() => {
    const searchTerm = query.trim().toLocaleLowerCase('pt-BR')
    const minimumRating = ratingFilter === 'todos' ? null : Number(ratingFilter)

    return books
      .filter((book) => {
        const matchesSearch =
          !searchTerm ||
          book.title.toLocaleLowerCase('pt-BR').includes(searchTerm) ||
          book.author.toLocaleLowerCase('pt-BR').includes(searchTerm)
        const matchesGenre =
          genreFilter === 'todos' || book.genre === genreFilter
        const matchesRating =
          minimumRating === null ||
          (book.rating !== null && book.rating >= minimumRating)

        return matchesSearch && matchesGenre && matchesRating
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title, 'pt-BR')
        if (sortBy === 'rating') {
          return (b.rating ?? -1) - (a.rating ?? -1)
        }
        return b.createdAt.localeCompare(a.createdAt)
      })
  }, [books, genreFilter, query, ratingFilter, sortBy])

  return (
    <main>
      <section aria-labelledby="hero-title" className="hero-section" id="sobre">
        <div aria-hidden="true" className="hero-section__ornament">
          <span>EX LIBRIS</span>
          <span>✳</span>
        </div>
        <div className="hero-section__inner page-width">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow__line" />
              UM ACERVO DE HISTÓRIAS VIVIDAS
            </div>
            <h1 id="hero-title">
              Algumas histórias
              <br />
              <em>ficam com a gente.</em>
            </h1>
            <p className="hero-copy__intro">
              Uma biblioteca pessoal feita de páginas marcadas, ideias que
              voltam e livros que merecem ser lembrados.
            </p>
            <a className="button button--primary" href="#estante">
              <span>Explore a estante</span>
              <ArrowDown aria-hidden="true" size={15} />
            </a>
            <p className="hero-copy__caption">
              <Sparkles aria-hidden="true" size={13} />
              Leituras, impressões e pequenos achados.
            </p>
          </div>

          <div aria-label="Uma seleção de livros do acervo" className="hero-display">
            <div className="hero-display__halo" />
            <div className="hero-display__stamp">
              <span>ACERVO PESSOAL</span>
              <span className="hero-display__stamp-star">✳</span>
              <span>LEITURA & MEMÓRIA</span>
            </div>
            {secondaryBook?.coverUrl && (
              <div className="hero-display__book hero-display__book--back">
                <img src={secondaryBook.coverUrl} alt="" />
              </div>
            )}
            {featuredBook?.coverUrl && (
              <div className="hero-display__book hero-display__book--front">
                <img src={featuredBook.coverUrl} alt="" />
              </div>
            )}
            {!featuredBook?.coverUrl && (
              <div className="hero-display__empty-book" aria-hidden="true">
                <BookOpen size={36} strokeWidth={1.1} />
                <span>
                  {featuredBook
                    ? 'CAPA NÃO INFORMADA'
                    : 'UMA NOVA HISTÓRIA COMEÇA AQUI'}
                </span>
              </div>
            )}
            <div className="hero-display__label">
              <span>DESTAQUE DA ESTANTE</span>
              <strong>{featuredBook?.title ?? 'A estante em formação'}</strong>
              <span>{featuredBook?.author ?? 'Seus livros aparecerão aqui'}</span>
            </div>
            <div aria-hidden="true" className="hero-display__spark hero-display__spark--one">
              ✳
            </div>
            <div aria-hidden="true" className="hero-display__spark hero-display__spark--two">
              ·
            </div>
          </div>
        </div>
        <div className="hero-rule page-width">
          <span>UMA COLEÇÃO EM CONSTANTE LEITURA</span>
          <span>ROLE PARA DESCOBRIR ↓</span>
        </div>
      </section>

      <section aria-label="Resumo da biblioteca" className="library-stats page-width">
        <div className="library-stat">
          <span className="library-stat__label">NA ESTANTE</span>
          <strong>
            {stats ? String(stats.totalBooks).padStart(2, '0') : '—'}
          </strong>
          <span>{loading ? 'consultando acervo' : 'livros cadastrados'}</span>
        </div>
        <div className="library-stat">
          <span className="library-stat__label">ENTRE GÊNEROS</span>
          <strong>{stats ? String(stats.genres.length).padStart(2, '0') : '—'}</strong>
          <span>universos explorados</span>
        </div>
        <div className="library-stat library-stat--average">
          <span className="library-stat__label">AVALIAÇÃO MÉDIA</span>
          <strong>
            {stats && books.some((book) => book.rating !== null)
              ? stats.averageRating.toLocaleString('pt-BR', {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })
              : '—'}
          </strong>
          <span>de 5 estrelas</span>
        </div>
        <div className="library-stat library-stat--latest">
          <span className="library-stat__label">CHEGOU POR ÚLTIMO</span>
          <strong>
            {latestBook?.title ??
              (loading ? 'Consultando...' : error ? 'Indisponível' : 'Estante vazia')}
          </strong>
          <span>
            {latestBook
              ? `adicionado em ${formatShortDate(latestBook.createdAt)}`
              : error
                ? 'Não foi possível consultar o catálogo.'
                : 'O próximo livro começa uma nova história.'}
          </span>
        </div>
      </section>

      <section aria-labelledby="favorites-title" className="favorites-section" id="favoritos">
        <div className="section-heading page-width">
          <div>
            <div className="eyebrow">
              <Heart aria-hidden="true" size={13} />
              OS QUE FICARAM
            </div>
            <h2 id="favorites-title">
              Queridos <em>de verdade.</em>
            </h2>
          </div>
          <p>
            {stats
              ? `${stats.favoriteBooks} ${stats.favoriteBooks === 1 ? 'livro favorito guardado' : 'livros favoritos guardados'}.`
              : 'Há livros que a gente fecha.'}
            <br />
            E há aqueles que continuam abertos por dentro.
          </p>
        </div>

        {favorites.length > 0 ? (
          <div className="favorites-grid page-width">
            {favorites.map((book, index) => (
              <div
                className={`favorite-item favorite-item--${index + 1}`}
                key={book.id}
              >
                <span className="favorite-item__number">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <BookCard book={book} featured />
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state page-width" role="status">
            <Heart aria-hidden="true" size={22} />
            <h3>
              {loading
                ? 'Consultando os favoritos...'
                : error
                  ? 'Não foi possível carregar os favoritos.'
                  : 'Ainda não há favoritos.'}
            </h3>
            <p>
              {error ??
                'Os livros marcados como favoritos aparecerão nesta seleção.'}
            </p>
          </div>
        )}
      </section>

      <section aria-labelledby="shelf-title" className="shelf-section page-width" id="estante">
        <div className="section-heading section-heading--shelf">
          <div>
            <div className="eyebrow">
              <span className="eyebrow__line" />
              CATÁLOGO DE LEITURAS
            </div>
            <h2 id="shelf-title">
              A <em>estante.</em>
            </h2>
          </div>
          <span className="shelf-count">
            {loading ? '—' : String(filteredBooks.length).padStart(2, '0')} /{' '}
            {String(books.length).padStart(2, '0')} volumes
          </span>
        </div>

        <div aria-label="Pesquisar e filtrar livros" className="filter-bar">
          <label className="search-field">
            <Search aria-hidden="true" size={17} />
            <span className="sr-only">Pesquisar por título ou autor</span>
            <input
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Título ou autor..."
              type="search"
              value={query}
            />
          </label>

          <label className="filter-select">
            <span className="sr-only">Filtrar por gênero</span>
            <select
              onChange={(event) => setGenreFilter(event.target.value)}
              value={genreFilter}
            >
              <option value="todos">Todos os gêneros</option>
              {genres.map((genre) => (
                <option key={genre} value={genre}>
                  {genre}
                </option>
              ))}
            </select>
          </label>

          <label className="filter-select">
            <span className="sr-only">Filtrar por avaliação mínima</span>
            <select
              onChange={(event) => setRatingFilter(event.target.value)}
              value={ratingFilter}
            >
              <option value="todos">Qualquer avaliação</option>
              <option value="5">5 estrelas</option>
              <option value="4">4 estrelas ou mais</option>
              <option value="3">3 estrelas ou mais</option>
            </select>
          </label>

          <label className="filter-select filter-select--sort">
            <span className="sr-only">Ordenar livros</span>
            <select
              onChange={(event) => setSortBy(event.target.value as SortOption)}
              value={sortBy}
            >
              <option value="recent">Mais recentes</option>
              <option value="title">Título: A a Z</option>
              <option value="rating">Melhor avaliados</option>
            </select>
          </label>
        </div>

        {error ? (
          <div className="empty-state" role="alert">
            <BookOpen aria-hidden="true" size={22} />
            <h3>Não foi possível abrir a estante.</h3>
            <p>{error}</p>
            <button
              className="text-button"
              onClick={() => setReloadKey((key) => key + 1)}
              type="button"
            >
              Tentar novamente <ArrowUpRight aria-hidden="true" size={14} />
            </button>
          </div>
        ) : loading ? (
          <div className="empty-state" role="status">
            <BookOpen aria-hidden="true" size={22} />
            <h3>Consultando a biblioteca...</h3>
            <p>Um instante enquanto buscamos os livros cadastrados.</p>
          </div>
        ) : filteredBooks.length > 0 ? (
          <div className="book-grid">
            {filteredBooks.map((book) => (
              <BookCard book={book} key={book.id} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Search aria-hidden="true" size={22} />
            {books.length === 0 ? (
              <>
                <h3>Sua estante ainda está em formação.</h3>
                <p>Os livros cadastrados aparecerão aqui.</p>
              </>
            ) : (
              <>
                <h3>Nenhum livro encontrado.</h3>
                <p>Tente outro título, autor, gênero ou avaliação.</p>
                <button
                  className="text-button"
                  onClick={() => {
                    setQuery('')
                    setGenreFilter('todos')
                    setRatingFilter('todos')
                  }}
                  type="button"
                >
                  Limpar filtros <ArrowUpRight aria-hidden="true" size={14} />
                </button>
              </>
            )}
          </div>
        )}
      </section>

      <footer className="site-footer">
        <div className="site-footer__inner page-width">
          <div className="footer-brand">
            <BookOpen aria-hidden="true" size={17} />
            <span>Biblioteca Pessoal</span>
          </div>
          <p>Feito de livros, lembranças e tempo.</p>
          <span className="footer-edition">ACERVO PESSOAL</span>
        </div>
      </footer>
    </main>
  )
}
