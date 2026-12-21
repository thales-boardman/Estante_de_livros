import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { errorHandler } from './middlewares/errorHandler.js'
import { createAuthRouter } from './routes/authRoutes.js'
import { createBooksRouter } from './routes/booksRoutes.js'
import { PrismaBooksRepository } from './repositories/prismaBooksRepository.js'
import { AdminAuthService } from './services/adminAuthService.js'
import { BooksService } from './services/booksService.js'

export function createApp(
  booksService = new BooksService(new PrismaBooksRepository()),
  authService = new AdminAuthService(),
) {
  const app = express()

  app.use(helmet())
  app.use(cors({ origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173' }))
  app.use(express.json({ limit: '100kb' }))

  app.get('/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  app.use('/api/books', createBooksRouter(booksService))
  app.use('/api/auth', createAuthRouter(authService))

  app.use((_request, response) => {
    response.status(404).json({ error: 'Rota não encontrada.' })
  })

  app.use(errorHandler)

  return app
}

export const app = createApp()
