import { z } from 'zod'

const optionalText = (maxLength: number) =>
  z.preprocess(
    (value) => (value === '' ? null : value),
    z.string().trim().max(maxLength).nullable().optional(),
  )

const optionalNumber = (schema: z.ZodNumber) =>
  z.preprocess(
    (value) => (value === '' ? null : typeof value === 'string' ? Number(value) : value),
    schema.nullable().optional(),
  )

const optionalCoverKey = z.preprocess(
  (value) => (value === '' ? null : value),
  z
    .string()
    .regex(/^covers\/[0-9a-f-]{36}\.(jpg|png|webp)$/i)
    .nullable()
    .optional(),
)

export const createBookSchema = z.object({
  title: z.string().trim().min(1).max(180),
  author: z.string().trim().min(1).max(160),
  genre: optionalText(80),
  publicationYear: optionalNumber(z.number().int().min(1000).max(9999)),
  coverUrl: optionalText(2048),
  coverKey: optionalCoverKey,
  readingFinishedAt: z.preprocess(
    (value) => (value === '' ? null : value),
    z.iso.date().nullable().optional(),
  ),
  rating: optionalNumber(
    z
      .number()
      .min(0)
      .max(5)
      .refine((value) => Number.isInteger(value * 10), 'Use até uma casa decimal.'),
  ),
  review: optionalText(20_000),
  favoritePart: optionalText(4_000),
  notes: optionalText(4_000),
  isFavorite: z.preprocess(
    (value) => (value === 'true' ? true : value === 'false' ? false : value),
    z.boolean().optional(),
  ),
})

export const updateBookSchema = createBookSchema
  .partial()
  .refine((book) => Object.keys(book).length > 0, 'Informe ao menos um campo.')

export const bookIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(30),
})

export const listBooksQuerySchema = z.object({
  search: z.string().trim().min(1).max(120).optional(),
  genre: z.string().trim().min(1).max(80).optional(),
  minRating: z.coerce.number().finite().min(0).max(5).optional(),
  sort: z.enum(['recent', 'title', 'rating']).default('recent'),
})

export type CreateBookInput = z.infer<typeof createBookSchema>
export type UpdateBookInput = z.infer<typeof updateBookSchema>
