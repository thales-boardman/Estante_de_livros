import type { ErrorRequestHandler } from 'express'
import multer from 'multer'
import { ZodError } from 'zod'
import { HttpError } from '../types/httpError.js'

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof multer.MulterError) {
    const statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
    const message =
      error.code === 'LIMIT_FILE_SIZE'
        ? 'A capa deve ter no máximo 5 MB.'
        : 'Não foi possível processar o arquivo enviado.'
    response.status(statusCode).json({ error: message })
    return
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      error: 'Dados inválidos.',
      issues: error.issues.map((issue) => ({
        path: issue.path,
        message: issue.message,
      })),
    })
    return
  }

  if (error instanceof HttpError) {
    response.status(error.statusCode).json({ error: error.message })
    return
  }

  console.error(error)
  response.status(500).json({ error: 'Erro interno do servidor.' })
}
