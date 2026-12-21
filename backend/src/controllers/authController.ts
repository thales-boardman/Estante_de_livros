import type { Request, Response } from 'express'
import { adminLoginSchema } from '../schemas/authSchema.js'
import { AdminAuthService } from '../services/adminAuthService.js'
import { HttpError } from '../types/httpError.js'

export function createAuthController(authService: AdminAuthService) {
  return {
    login: async (request: Request, response: Response) => {
      const { password } = adminLoginSchema.parse(request.body)
      const token = await authService.login(password)

      if (!token) {
        throw new HttpError(401, 'Senha incorreta.')
      }

      response.json({ data: { token } })
    },

    session: (_request: Request, response: Response) => {
      response.json({ data: { authenticated: true } })
    },
  }
}
