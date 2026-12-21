import type { CreateBookInput, UpdateBookInput } from '../schemas/bookSchema.js'
import type { Book, BookStats, ListBooksQuery } from '../types/book.js'

export interface BooksRepository {
  list(query: ListBooksQuery): Promise<Book[]>
  findById(id: string): Promise<Book | null>
  getStats(): Promise<BookStats>
  create(input: CreateBookInput): Promise<Book>
  update(id: string, input: UpdateBookInput): Promise<Book | null>
  delete(id: string): Promise<boolean>
}
