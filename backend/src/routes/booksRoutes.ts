import { Router } from 'express'
import { createBooksController } from '../controllers/booksController.js'
import { coverUpload } from '../middlewares/coverUpload.js'
import { requireAdmin } from '../middlewares/requireAdmin.js'
import { BooksService } from '../services/booksService.js'

export function createBooksRouter(booksService: BooksService) {
  const router = Router()
  const controller = createBooksController(booksService)

  router.get('/stats', controller.getStats)
  router.get('/', controller.getBooks)
  router.get('/:id', controller.getBook)
  router.post('/', requireAdmin, coverUpload.single('cover'), controller.createBook)
  router.put(
    '/:id',
    requireAdmin,
    coverUpload.single('cover'),
    controller.updateBook,
  )
  router.delete('/:id', requireAdmin, controller.deleteBook)

  return router
}
