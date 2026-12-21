import {
  Prisma,
  type Book as PrismaBook,
} from '../generated/prisma/client.js'
import { getPrismaClient } from '../config/prisma.js'
import type { BooksRepository } from './booksRepository.js'
import type { CreateBookInput, UpdateBookInput } from '../schemas/bookSchema.js'
import type { Book, BookStats, ListBooksQuery } from '../types/book.js'

function toBook(record: PrismaBook): Book {
  return {
    ...record,
    rating: record.rating === null ? null : Number(record.rating),
  }
}

function toCreateData(input: CreateBookInput): Prisma.BookUncheckedCreateInput {
  return {
    title: input.title,
    author: input.author,
    genre: input.genre ?? null,
    publicationYear: input.publicationYear ?? null,
    coverUrl: input.coverUrl ?? null,
    coverKey: input.coverKey ?? null,
    readingFinishedAt: input.readingFinishedAt
      ? new Date(`${input.readingFinishedAt}T00:00:00.000Z`)
      : null,
    rating: input.rating ?? null,
    review: input.review ?? null,
    favoritePart: input.favoritePart ?? null,
    notes: input.notes ?? null,
    isFavorite: input.isFavorite ?? false,
  }
}

function toUpdateData(input: UpdateBookInput): Prisma.BookUpdateInput {
  return {
    ...(input.title !== undefined && { title: input.title }),
    ...(input.author !== undefined && { author: input.author }),
    ...(input.genre !== undefined && { genre: input.genre }),
    ...(input.publicationYear !== undefined && {
      publicationYear: input.publicationYear,
    }),
    ...(input.coverUrl !== undefined && { coverUrl: input.coverUrl }),
    ...(input.coverKey !== undefined && { coverKey: input.coverKey }),
    ...(input.readingFinishedAt !== undefined && {
      readingFinishedAt: input.readingFinishedAt
        ? new Date(`${input.readingFinishedAt}T00:00:00.000Z`)
        : null,
    }),
    ...(input.rating !== undefined && { rating: input.rating }),
    ...(input.review !== undefined && { review: input.review }),
    ...(input.favoritePart !== undefined && {
      favoritePart: input.favoritePart,
    }),
    ...(input.notes !== undefined && { notes: input.notes }),
    ...(input.isFavorite !== undefined && { isFavorite: input.isFavorite }),
  }
}

export class PrismaBooksRepository implements BooksRepository {
  async list(query: ListBooksQuery): Promise<Book[]> {
    const where: Prisma.BookWhereInput = {
      ...(query.search && {
        OR: [
          { title: { contains: query.search, mode: 'insensitive' } },
          { author: { contains: query.search, mode: 'insensitive' } },
        ],
      }),
      ...(query.genre && { genre: query.genre }),
      ...(query.minRating !== undefined && {
        rating: { gte: query.minRating },
      }),
    }

    const orderBy: Prisma.BookOrderByWithRelationInput =
      query.sort === 'title'
        ? { title: 'asc' }
        : query.sort === 'rating'
          ? { rating: { sort: 'desc', nulls: 'last' } }
          : { createdAt: 'desc' }

    const records = await getPrismaClient().book.findMany({ where, orderBy })
    return records.map(toBook)
  }

  async findById(id: string): Promise<Book | null> {
    const record = await getPrismaClient().book.findUnique({ where: { id } })
    return record ? toBook(record) : null
  }

  async getStats(): Promise<BookStats> {
    const client = getPrismaClient()
    const [totalBooks, average, favoriteBooks, genreGroups, records] =
      await Promise.all([
        client.book.count(),
        client.book.aggregate({ _avg: { rating: true } }),
        client.book.count({ where: { isFavorite: true } }),
        client.book.groupBy({
          by: ['genre'],
          where: { genre: { not: null } },
          _count: { _all: true },
        }),
        client.book.findMany({ select: { createdAt: true } }),
      ])

    const booksByYear = new Map<number, number>()
    for (const record of records) {
      const year = record.createdAt.getUTCFullYear()
      booksByYear.set(year, (booksByYear.get(year) ?? 0) + 1)
    }

    return {
      totalBooks,
      averageRating: Number(Number(average._avg.rating ?? 0).toFixed(2)),
      favoriteBooks,
      genres: genreGroups
        .flatMap(({ genre, _count }) =>
          genre ? [{ genre, count: _count._all }] : [],
        )
        .sort(
          (a, b) => b.count - a.count || a.genre.localeCompare(b.genre, 'pt-BR'),
        ),
      booksAddedByYear: [...booksByYear.entries()]
        .map(([year, count]) => ({ year, count }))
        .sort((a, b) => a.year - b.year),
    }
  }

  async create(input: CreateBookInput): Promise<Book> {
    const record = await getPrismaClient().book.create({
      data: toCreateData(input),
    })
    return toBook(record)
  }

  async update(id: string, input: UpdateBookInput): Promise<Book | null> {
    try {
      const record = await getPrismaClient().book.update({
        where: { id },
        data: toUpdateData(input),
      })
      return toBook(record)
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return null
      }

      throw error
    }
  }

  async delete(id: string): Promise<boolean> {
    const result = await getPrismaClient().book.deleteMany({ where: { id } })
    return result.count > 0
  }
}
