import type { Request, Response } from 'express'
import {
  bookIdParamsSchema,
  createBookSchema,
  listBooksQuerySchema,
  updateBookSchema,
} from '../schemas/bookSchema.js'
import { BookCoversStorage, type UploadedCover } from '../services/bookCoversStorage.js'
import { BooksService } from '../services/booksService.js'
import { HttpError } from '../types/httpError.js'

async function discardUploadedCover(
  storage: BookCoversStorage,
  uploaded: UploadedCover,
  originalError: unknown,
): Promise<never> {
  try {
    await storage.delete(uploaded.key)
  } catch (cleanupError) {
    throw new AggregateError(
      [originalError, cleanupError],
      'A capa enviada não pôde ser removida após a falha ao salvar o livro.',
    )
  }

  throw originalError
}

async function removeStoredCover(
  storage: BookCoversStorage,
  key: string | null,
  savedAction: string,
): Promise<void> {
  if (!key) return

  try {
    await storage.delete(key)
  } catch (error) {
    console.error(`O livro foi ${savedAction}, mas a capa não foi removida.`, error)
    throw new HttpError(
      502,
      `O livro foi ${savedAction}, mas a capa antiga não pôde ser excluída.`,
    )
  }
}

export function createBooksController(
  booksService: BooksService,
  coversStorage = new BookCoversStorage(),
) {
  return {
    getBooks: async (request: Request, response: Response) => {
      const query = listBooksQuerySchema.parse(request.query)
      response.json({ data: await booksService.list(query) })
    },

    getBook: async (request: Request, response: Response) => {
      const { id } = bookIdParamsSchema.parse(request.params)
      const book = await booksService.findById(id)

      if (!book) {
        throw new HttpError(404, 'Livro não encontrado.')
      }

      response.json({ data: book })
    },

    getStats: async (_request: Request, response: Response) => {
      response.json({ data: await booksService.getStats() })
    },

    createBook: async (request: Request, response: Response) => {
      const input = createBookSchema.parse(request.body)
      const uploaded = request.file
        ? await coversStorage.upload(request.file)
        : undefined

      if (uploaded) {
        input.coverKey = uploaded.key
        input.coverUrl = uploaded.url
      }

      let book
      try {
        book = await booksService.create(input)
      } catch (error) {
        if (uploaded) {
          await discardUploadedCover(coversStorage, uploaded, error)
        }
        throw error
      }

      response.status(201).json({ data: book })
    },

    updateBook: async (request: Request, response: Response) => {
      const { id } = bookIdParamsSchema.parse(request.params)
      const input = updateBookSchema.parse(request.body)
      const currentBook = await booksService.findById(id)
      if (!currentBook) {
        throw new HttpError(404, 'Livro não encontrado.')
      }

      const uploaded = request.file
        ? await coversStorage.upload(request.file)
        : undefined

      if (uploaded) {
        input.coverKey = uploaded.key
        input.coverUrl = uploaded.url
      }

      let book
      try {
        book = await booksService.update(id, input)
      } catch (error) {
        if (uploaded) {
          await discardUploadedCover(coversStorage, uploaded, error)
        }
        throw error
      }

      if (!book) {
        throw new HttpError(404, 'Livro não encontrado.')
      }

      if (currentBook.coverKey !== book.coverKey) {
        await removeStoredCover(coversStorage, currentBook.coverKey, 'atualizado')
      }

      response.json({ data: book })
    },

    deleteBook: async (request: Request, response: Response) => {
      const { id } = bookIdParamsSchema.parse(request.params)
      const currentBook = await booksService.findById(id)
      if (!currentBook) {
        throw new HttpError(404, 'Livro não encontrado.')
      }

      const deleted = await booksService.delete(id)

      if (!deleted) {
        throw new HttpError(404, 'Livro não encontrado.')
      }

      await removeStoredCover(coversStorage, currentBook.coverKey, 'removido')
      response.status(204).end()
    },
  }
}
