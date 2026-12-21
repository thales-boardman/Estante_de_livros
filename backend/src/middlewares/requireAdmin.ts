import type { RequestHandler } from 'express'
import jwt from 'jsonwebtoken'

export const requireAdmin: RequestHandler = (request, response, next) => {
  const secret = process.env.JWT_SECRET

  if (!secret || secret.length < 32) {
    response
      .status(503)
      .json({ error: 'Autenticação administrativa não configurada.' })
    return
  }

  const [scheme, token] = (request.get('authorization') ?? '').split(' ')
  if (scheme !== 'Bearer' || !token) {
    response.status(401).json({ error: 'Autenticação necessária.' })
    return
  }

  try {
    const payload = jwt.verify(token, secret, {
      algorithms: ['HS256'],
      issuer: 'biblioteca-pessoal',
      audience: 'biblioteca-admin',
    })
    if (typeof payload === 'string' || payload.role !== 'admin') {
      response.status(401).json({ error: 'Token administrativo inválido.' })
      return
    }
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      response.status(401).json({ error: 'Token administrativo inválido.' })
      return
    }

    next(error)
    return
  }

  next()
}
