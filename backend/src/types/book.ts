export type Book = {
  id: string
  title: string
  author: string
  genre: string | null
  publicationYear: number | null
  coverUrl: string | null
  coverKey: string | null
  readingFinishedAt: Date | null
  rating: number | null
  review: string | null
  favoritePart: string | null
  notes: string | null
  isFavorite: boolean
  createdAt: Date
  updatedAt: Date
}

export type ListBooksQuery = {
  search?: string
  genre?: string
  minRating?: number
  sort: 'recent' | 'title' | 'rating'
}

export type BookStats = {
  totalBooks: number
  averageRating: number
  favoriteBooks: number
  genres: Array<{ genre: string; count: number }>
  booksAddedByYear: Array<{ year: number; count: number }>
}
