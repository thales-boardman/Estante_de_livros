import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  BookOpen,
  Heart,
  ImagePlus,
  LogOut,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { Book, BookStats } from '../types/book'
import {
  clearAdminToken,
  deleteAdminBook,
  getAdminBooks,
  getAdminStats,
  saveAdminBook,
  type AdminBookInput,
} from '../services/adminApi'

type BookFormState = {
  title: string
  author: string
  genre: string
  publicationYear: string
  coverUrl: string | null
  coverKey: string | null
  readingFinishedAt: string
  rating: string
  review: string
  favoritePart: string
  notes: string
  isFavorite: boolean
}

const EMPTY_FORM: BookFormState = {
  title: '',
  author: '',
  genre: '',
  publicationYear: '',
  coverUrl: null,
  coverKey: null,
  readingFinishedAt: '',
  rating: '',
  review: '',
  favoritePart: '',
  notes: '',
  isFavorite: false,
}

function toFormState(book: Book): BookFormState {
  return {
    title: book.title,
    author: book.author,
    genre: book.genre ?? '',
    publicationYear: book.publicationYear?.toString() ?? '',
    coverUrl: book.coverUrl,
    coverKey: book.coverKey,
    readingFinishedAt: book.readingFinishedAt?.slice(0, 10) ?? '',
    rating: book.rating?.toString() ?? '',
    review: book.review ?? '',
    favoritePart: book.favoritePart ?? '',
    notes: book.notes ?? '',
    isFavorite: book.isFavorite,
  }
}

function toBookInput(form: BookFormState): AdminBookInput {
  return {
    title: form.title.trim(),
    author: form.author.trim(),
    genre: form.genre.trim() || null,
    publicationYear: form.publicationYear ? Number(form.publicationYear) : null,
    coverUrl: form.coverUrl,
    coverKey: form.coverKey,
    readingFinishedAt: form.readingFinishedAt || null,
    rating: form.rating ? Number(form.rating) : null,
    review: form.review.trim() || null,
    favoritePart: form.favoritePart.trim() || null,
    notes: form.notes.trim() || null,
    isFavorite: form.isFavorite,
  }
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Não foi possível concluir a operação.'
}

export function AdminPage() {
  const navigate = useNavigate()
  const [books, setBooks] = useState<Book[]>([])
  const [stats, setStats] = useState<BookStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState<BookFormState>(EMPTY_FORM)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [busyBookId, setBusyBookId] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    Promise.all([getAdminBooks(), getAdminStats()])
      .then(([loadedBooks, loadedStats]) => {
        if (!active) return
        setBooks(loadedBooks)
        setStats(loadedStats)
      })
      .catch((error: unknown) => {
        if (active) setLoadError(getErrorMessage(error))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  const filePreview = useMemo(
    () => (coverFile ? URL.createObjectURL(coverFile) : null),
    [coverFile],
  )

  useEffect(() => {
    return () => {
      if (filePreview) URL.revokeObjectURL(filePreview)
    }
  }, [filePreview])

  const coverPreview = filePreview ?? form.coverUrl
  const genres = useMemo(
    () => stats?.genres.slice(0, 5) ?? [],
    [stats],
  )

  function reloadLibrary() {
    setIsLoading(true)
    setLoadError('')
    setReloadKey((key) => key + 1)
  }

  function updateField<K extends keyof BookFormState>(
    key: K,
    value: BookFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function resetForm() {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setCoverFile(null)
  }

  function handleCoverChange(event: ChangeEvent<HTMLInputElement>) {
    setCoverFile(event.target.files?.[0] ?? null)
  }

  async function refreshStats() {
    try {
      setStats(await getAdminStats())
    } catch (error) {
      setLoadError(`Os dados foram salvos, mas as estatísticas não atualizaram: ${getErrorMessage(error)}`)
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setActionError('')
    setNotice('')
    setIsSaving(true)

    try {
      const savedBook = await saveAdminBook(
        toBookInput(form),
        editingId ?? undefined,
        coverFile,
      )
      setBooks((current) =>
        editingId
          ? current.map((book) => (book.id === savedBook.id ? savedBook : book))
          : [savedBook, ...current],
      )
      setNotice(editingId ? 'Livro atualizado.' : 'Livro adicionado à estante.')
      resetForm()
      await refreshStats()
    } catch (error) {
      setActionError(getErrorMessage(error))
      reloadLibrary()
    } finally {
      setIsSaving(false)
    }
  }

  async function handleFavorite(book: Book) {
    setBusyBookId(book.id)
    setActionError('')
    setNotice('')

    try {
      const updatedBook = await saveAdminBook(
        { isFavorite: !book.isFavorite },
        book.id,
      )
      setBooks((current) =>
        current.map((entry) => (entry.id === updatedBook.id ? updatedBook : entry)),
      )
      setNotice(
        updatedBook.isFavorite
          ? `${updatedBook.title} marcado como favorito.`
          : `${updatedBook.title} removido dos favoritos.`,
      )
      await refreshStats()
    } catch (error) {
      setActionError(getErrorMessage(error))
    } finally {
      setBusyBookId(null)
    }
  }

  async function handleDelete(book: Book) {
    if (!window.confirm(`Excluir “${book.title}” da biblioteca?`)) return

    setBusyBookId(book.id)
    setActionError('')
    setNotice('')
    try {
      await deleteAdminBook(book.id)
      setBooks((current) => current.filter((entry) => entry.id !== book.id))
      setNotice('Livro removido da biblioteca.')
      await refreshStats()
    } catch (error) {
      setActionError(getErrorMessage(error))
      reloadLibrary()
    } finally {
      setBusyBookId(null)
    }
  }

  function handleEdit(book: Book) {
    setEditingId(book.id)
    setForm(toFormState(book))
    setCoverFile(null)
    setActionError('')
    setNotice('')
    document.getElementById('admin-book-form')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  function handleLogout() {
    clearAdminToken()
    navigate('/admin/login', { replace: true })
  }

  return (
    <main className="admin-page page-width">
      <header className="admin-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow__line" />
            CUIDADO DO ACERVO
          </div>
          <h1>Administração.</h1>
          <p>Uma sala reservada para organizar as histórias da sua estante.</p>
        </div>
        <button className="admin-logout" onClick={handleLogout} type="button">
          <LogOut aria-hidden="true" size={15} />
          Sair
        </button>
      </header>

      {loadError && (
        <div className="admin-message admin-message--error" role="alert">
          {loadError}
          <button onClick={reloadLibrary} type="button">
            Recarregar
          </button>
        </div>
      )}
      {actionError && (
        <p className="admin-message admin-message--error" role="alert">
          {actionError}
        </p>
      )}
      {notice && (
        <p className="admin-message admin-message--success" role="status">
          {notice}
        </p>
      )}

      <section aria-label="Estatísticas da biblioteca" className="admin-stats">
        <article className="admin-stat">
          <span>Livros cadastrados</span>
          <strong>{stats?.totalBooks ?? '—'}</strong>
        </article>
        <article className="admin-stat">
          <span>Média das avaliações</span>
          <strong>
            {stats
              ? stats.averageRating.toLocaleString('pt-BR', {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })
              : '—'}
            <small> / 5</small>
          </strong>
        </article>
        <article className="admin-stat">
          <span>Favoritos</span>
          <strong>{stats?.favoriteBooks ?? '—'}</strong>
        </article>
        <article className="admin-stat admin-stat--genres">
          <span>Gêneros mais frequentes</span>
          <strong>
            {genres.length > 0
              ? genres.map(({ genre, count }) => `${genre} (${count})`).join(' · ')
              : 'Ainda sem gêneros'}
          </strong>
        </article>
      </section>

      <section className="admin-columns">
        <section aria-labelledby="admin-book-list-title" className="admin-panel">
          <div className="admin-panel__heading">
            <div>
              <span className="eyebrow">CATÁLOGO</span>
              <h2 id="admin-book-list-title">Livros da estante</h2>
            </div>
            <span className="admin-count">{books.length} volumes</span>
          </div>

          {isLoading ? (
            <p className="admin-empty" role="status">
              Consultando o acervo...
            </p>
          ) : books.length === 0 ? (
            <div className="admin-empty">
              <BookOpen aria-hidden="true" size={23} />
              <h3>A estante ainda está vazia.</h3>
              <p>Adicione o primeiro livro usando o formulário.</p>
            </div>
          ) : (
            <div className="admin-book-list">
              {books.map((book) => (
                <article className="admin-book-row" key={book.id}>
                  {book.coverUrl ? (
                    <img alt="" className="admin-book-row__cover" src={book.coverUrl} />
                  ) : (
                    <div className="admin-book-row__cover admin-book-row__cover--empty">
                      <BookOpen aria-hidden="true" size={19} />
                    </div>
                  )}
                  <div className="admin-book-row__info">
                    <strong>{book.title}</strong>
                    <span>{book.author}</span>
                    <small>
                      {[book.genre, book.rating === null ? null : `${book.rating}/5`]
                        .filter(Boolean)
                        .join(' · ') || 'Sem gênero ou avaliação'}
                    </small>
                  </div>
                  <div className="admin-book-row__actions">
                    <button
                      aria-label={book.isFavorite ? 'Remover dos favoritos' : 'Marcar como favorito'}
                      className={book.isFavorite ? 'is-favorite' : ''}
                      disabled={busyBookId === book.id}
                      onClick={() => void handleFavorite(book)}
                      title={book.isFavorite ? 'Remover favorito' : 'Marcar favorito'}
                      type="button"
                    >
                      <Heart aria-hidden="true" fill={book.isFavorite ? 'currentColor' : 'none'} size={15} />
                    </button>
                    <button
                      aria-label={`Editar ${book.title}`}
                      disabled={busyBookId === book.id}
                      onClick={() => handleEdit(book)}
                      title="Editar livro"
                      type="button"
                    >
                      <Pencil aria-hidden="true" size={15} />
                    </button>
                    <button
                      aria-label={`Excluir ${book.title}`}
                      className="admin-book-row__delete"
                      disabled={busyBookId === book.id}
                      onClick={() => void handleDelete(book)}
                      title="Excluir livro"
                      type="button"
                    >
                      <Trash2 aria-hidden="true" size={15} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="admin-book-form-title" className="admin-panel" id="admin-book-form">
          <div className="admin-panel__heading">
            <div>
              <span className="eyebrow">{editingId ? 'REVISÃO' : 'NOVA ENTRADA'}</span>
              <h2 id="admin-book-form-title">
                {editingId ? 'Editar livro' : 'Adicionar livro'}
              </h2>
            </div>
            {editingId && (
              <button
                aria-label="Cancelar edição"
                className="admin-icon-button"
                onClick={resetForm}
                type="button"
              >
                <X aria-hidden="true" size={17} />
              </button>
            )}
          </div>

          <form className="admin-form admin-book-form" onSubmit={handleSave}>
            <div className="admin-form__row">
              <label className="admin-field">
                <span>Título *</span>
                <input
                  maxLength={180}
                  onChange={(event) => updateField('title', event.target.value)}
                  required
                  value={form.title}
                />
              </label>
              <label className="admin-field">
                <span>Autor *</span>
                <input
                  maxLength={160}
                  onChange={(event) => updateField('author', event.target.value)}
                  required
                  value={form.author}
                />
              </label>
            </div>

            <div className="admin-form__row admin-form__row--three">
              <label className="admin-field">
                <span>Gênero</span>
                <input
                  maxLength={80}
                  onChange={(event) => updateField('genre', event.target.value)}
                  value={form.genre}
                />
              </label>
              <label className="admin-field">
                <span>Ano de publicação</span>
                <input
                  max={9999}
                  min={1000}
                  onChange={(event) => updateField('publicationYear', event.target.value)}
                  type="number"
                  value={form.publicationYear}
                />
              </label>
              <label className="admin-field">
                <span>Avaliação</span>
                <input
                  max={5}
                  min={0}
                  onChange={(event) => updateField('rating', event.target.value)}
                  step={0.1}
                  type="number"
                  value={form.rating}
                />
              </label>
            </div>

            <div className="admin-form__row">
              <label className="admin-field">
                <span>Concluí a leitura em</span>
                <input
                  onChange={(event) => updateField('readingFinishedAt', event.target.value)}
                  type="date"
                  value={form.readingFinishedAt}
                />
              </label>
              <label className="admin-field admin-favorite-toggle">
                <input
                  checked={form.isFavorite}
                  onChange={(event) => updateField('isFavorite', event.target.checked)}
                  type="checkbox"
                />
                <span>Marcar como favorito</span>
              </label>
            </div>

            <div className="admin-cover-field">
              <div className="admin-cover-field__preview">
                {coverPreview ? (
                  <img alt="Prévia da capa do livro" src={coverPreview} />
                ) : (
                  <ImagePlus aria-hidden="true" size={24} />
                )}
              </div>
              <div className="admin-cover-field__controls">
                <label className="admin-field">
                  <span>Capa do livro</span>
                  <input
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleCoverChange}
                    type="file"
                  />
                </label>
                <small>JPEG, PNG ou WebP · até 5 MB</small>
                {(form.coverUrl || coverFile) && (
                  <button
                    className="admin-text-button"
                    onClick={() => {
                      setCoverFile(null)
                      updateField('coverUrl', null)
                      updateField('coverKey', null)
                    }}
                    type="button"
                  >
                    Remover capa
                  </button>
                )}
              </div>
            </div>

            <label className="admin-field">
              <span>Resenha pessoal</span>
              <textarea
                maxLength={20_000}
                onChange={(event) => updateField('review', event.target.value)}
                rows={4}
                value={form.review}
              />
            </label>
            <label className="admin-field">
              <span>O que mais gostei</span>
              <textarea
                maxLength={4_000}
                onChange={(event) => updateField('favoritePart', event.target.value)}
                rows={3}
                value={form.favoritePart}
              />
            </label>
            <label className="admin-field">
              <span>Observações adicionais</span>
              <textarea
                maxLength={4_000}
                onChange={(event) => updateField('notes', event.target.value)}
                rows={3}
                value={form.notes}
              />
            </label>

            <div className="admin-form__actions">
              {editingId ? (
                <button className="admin-secondary-button" onClick={resetForm} type="button">
                  Cancelar
                </button>
              ) : null}
              <button
                className="button button--primary admin-submit"
                disabled={isSaving}
                type="submit"
              >
                {isSaving ? (
                  'Salvando...'
                ) : editingId ? (
                  <>
                    <Save aria-hidden="true" size={15} />
                    Salvar alterações
                  </>
                ) : (
                  <>
                    <Plus aria-hidden="true" size={16} />
                    Adicionar à estante
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      </section>

      {stats && stats.booksAddedByYear.length > 0 && (
        <section aria-labelledby="admin-years-title" className="admin-years">
          <span className="eyebrow">MEMÓRIA DO ACERVO</span>
          <h2 id="admin-years-title">Livros adicionados por ano</h2>
          <div className="admin-years__list">
            {stats.booksAddedByYear.map(({ year, count }) => (
              <span key={year}>
                <strong>{year}</strong>
                {count} {count === 1 ? 'livro' : 'livros'}
              </span>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
