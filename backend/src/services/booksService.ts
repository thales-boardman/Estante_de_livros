import type { BooksRepository } from '../repositories/booksRepository.js'
import type { CreateBookInput, UpdateBookInput } from '../schemas/bookSchema.js'
import type { Book, BookStats, ListBooksQuery } from '../types/book.js'

export class BooksService {
  constructor(private readonly repository: BooksRepository) {}

  list(query: ListBooksQuery): Promise<Book[]> {
    return this.repository.list(query)
  }

  findById(id: string): Promise<Book | null> {
    return this.repository.findById(id)
  }

  getStats(): Promise<BookStats> {
    return this.repository.getStats()
  }

  create(input: CreateBookInput): Promise<Book> {
    return this.repository.create(input)
  }

  update(id: string, input: UpdateBookInput): Promise<Book | null> {
    return this.repository.update(id, input)
  }

  delete(id: string): Promise<boolean> {
    return this.repository.delete(id)
  }
}
