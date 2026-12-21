import type { Book, BookStats } from '../types/book'

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'
).replace(/\/+$/, '')

type DataResponse<T> = {
  data: T
}

type ErrorResponse = {
  error: string
}

export class ApiError extends Error {
  readonly status: number

  constructor(
    message: string,
    status: number,
  ) {
    super(message)
    this.status = status
    this.name = 'ApiError'
  }
}

function isDataResponse<T>(payload: unknown): payload is DataResponse<T> {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'data' in payload
  )
}

function isErrorResponse(payload: unknown): payload is ErrorResponse {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'error' in payload &&
    typeof payload.error === 'string'
  )
}

async function getData<T>(path: string): Promise<T> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}${path}`)
  } catch (error) {
    const reason = error instanceof Error ? ` (${error.message})` : ''
    throw new Error(`Não foi possível conectar à API${reason}.`)
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new ApiError('A API retornou uma resposta inválida.', response.status)
  }

  if (!response.ok) {
    const message = isErrorResponse(payload)
      ? payload.error
      : `A API respondeu com o status ${response.status}.`
    throw new ApiError(message, response.status)
  }

  if (!isDataResponse<T>(payload)) {
    throw new ApiError('A API retornou uma resposta inválida.', response.status)
  }

  return payload.data
}

export function getBooks(): Promise<Book[]> {
  return getData<Book[]>('/books?sort=recent')
}

export function getBook(id: string): Promise<Book> {
  return getData<Book>(`/books/${encodeURIComponent(id)}`)
}

export function getBookStats(): Promise<BookStats> {
  return getData<BookStats>('/books/stats')
}
