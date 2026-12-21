import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { HttpError } from '../types/httpError.js'

export class AdminAuthService {
  async login(password: string): Promise<string | null> {
    const passwordHash = process.env.ADMIN_PASSWORD_HASH
    const secret = process.env.JWT_SECRET

    if (!passwordHash || !secret || secret.length < 32) {
      throw new HttpError(503, 'Autenticação administrativa não configurada.')
    }

    if (!(await bcrypt.compare(password, passwordHash))) {
      return null
    }

    return jwt.sign({ role: 'admin' }, secret, {
      algorithm: 'HS256',
      audience: 'biblioteca-admin',
      expiresIn: '8h',
      issuer: 'biblioteca-pessoal',
    })
  }
}
