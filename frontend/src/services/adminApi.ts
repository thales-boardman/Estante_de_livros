import type { Book, BookStats } from '../types/book'

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'
).replace(/\/+$/, '')
const TOKEN_KEY = 'biblioteca-admin-token'

type DataResponse<T> = {
  data: T
}

type ErrorResponse = {
  error: string
}

export type AdminBookInput = {
  title: string
  author: string
  genre: string | null
  publicationYear: number | null
  coverUrl: string | null
  coverKey: string | null
  readingFinishedAt: string | null
  rating: number | null
  review: string | null
  favoritePart: string | null
  notes: string | null
  isFavorite: boolean
}

export class AdminApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'AdminApiError'
    this.status = status
  }
}

function isDataResponse<T>(payload: unknown): payload is DataResponse<T> {
  return typeof payload === 'object' && payload !== null && 'data' in payload
}

function isErrorResponse(payload: unknown): payload is ErrorResponse {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'error' in payload &&
    typeof payload.error === 'string'
  )
}

export function getAdminToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY)
}

export function clearAdminToken(): void {
  sessionStorage.removeItem(TOKEN_KEY)
}

async function requestData<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers)
  const token = getAdminToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers })
  } catch (error) {
    const reason = error instanceof Error ? ` (${error.message})` : ''
    throw new Error(`Não foi possível conectar à API${reason}.`)
  }

  if (response.status === 204) return undefined as T

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new AdminApiError('A API retornou uma resposta inválida.', response.status)
  }

  if (!response.ok) {
    const message = isErrorResponse(payload)
      ? payload.error
      : `A API respondeu com o status ${response.status}.`
    throw new AdminApiError(message, response.status)
  }

  if (!isDataResponse<T>(payload)) {
    throw new AdminApiError('A API retornou uma resposta inválida.', response.status)
  }

  return payload.data
}

export async function loginAdmin(password: string): Promise<void> {
  const result = await requestData<{ token: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  })
  sessionStorage.setItem(TOKEN_KEY, result.token)
}

export function verifyAdminSession(): Promise<{ authenticated: boolean }> {
  return requestData('/auth/session')
}

export function getAdminBooks(): Promise<Book[]> {
  return requestData('/books?sort=recent')
}

export function getAdminStats(): Promise<BookStats> {
  return requestData('/books/stats')
}

export function saveAdminBook(
  input: Partial<AdminBookInput>,
  bookId?: string,
  cover?: File | null,
): Promise<Book> {
  const formData = new FormData()
  for (const [key, value] of Object.entries(input)) {
    formData.set(key, value === null ? '' : String(value))
  }
  if (cover) formData.set('cover', cover)

  return requestData(bookId ? `/books/${encodeURIComponent(bookId)}` : '/books', {
    method: bookId ? 'PUT' : 'POST',
    body: formData,
  })
}

export function deleteAdminBook(bookId: string): Promise<void> {
  return requestData(`/books/${encodeURIComponent(bookId)}`, {
    method: 'DELETE',
  })
}
