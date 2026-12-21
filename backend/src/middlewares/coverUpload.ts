import multer from 'multer'
import { HttpError } from '../types/httpError.js'

const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

export const coverUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(new HttpError(400, 'Envie uma imagem JPEG, PNG ou WebP.'))
      return
    }

    callback(null, true)
  },
})
