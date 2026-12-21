export type Book = {
  id: string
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
  createdAt: string
  updatedAt: string
}

export type BookStats = {
  totalBooks: number
  averageRating: number
  favoriteBooks: number
  genres: Array<{ genre: string; count: number }>
  booksAddedByYear: Array<{ year: number; count: number }>
}
