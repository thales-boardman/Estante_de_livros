import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { createAuthController } from '../controllers/authController.js'
import { requireAdmin } from '../middlewares/requireAdmin.js'
import { AdminAuthService } from '../services/adminAuthService.js'

export function createAuthRouter(authService = new AdminAuthService()) {
  const router = Router()
  const controller = createAuthController(authService)
  const loginRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Muitas tentativas. Aguarde antes de tentar novamente.' },
  })

  router.post('/login', loginRateLimit, controller.login)
  router.get('/session', requireAdmin, controller.session)

  return router
}
