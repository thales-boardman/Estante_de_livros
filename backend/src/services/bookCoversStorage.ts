import { randomUUID } from 'node:crypto'
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { HttpError } from '../types/httpError.js'

type ImageFormat = {
  contentType: string
  extension: 'jpg' | 'png' | 'webp'
}

export type UploadedCover = {
  key: string
  url: string
}

function getImageFormat(buffer: Buffer): ImageFormat | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { contentType: 'image/jpeg', extension: 'jpg' }
  }

  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return { contentType: 'image/png', extension: 'png' }
  }

  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { contentType: 'image/webp', extension: 'webp' }
  }

  return null
}

export class BookCoversStorage {
  private client: S3Client | undefined

  async upload(file: Express.Multer.File): Promise<UploadedCover> {
    const format = getImageFormat(file.buffer)
    if (!format || format.contentType !== file.mimetype) {
      throw new HttpError(400, 'Envie uma imagem JPEG, PNG ou WebP válida.')
    }

    const { bucket, client, endpoint } = this.getConfiguration()
    const key = `covers/${randomUUID()}.${format.extension}`

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: file.buffer,
        ContentType: format.contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    )

    return { key, url: this.getPublicUrl(endpoint, bucket, key) }
  }

  async delete(key: string): Promise<void> {
    const { bucket, client } = this.getConfiguration()

    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    )
  }

  private getConfiguration() {
    const bucket = process.env.BOOK_COVERS_BUCKET
    const endpoint = process.env.AWS_ENDPOINT_URL_S3
    const region = process.env.AWS_REGION
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY

    if (!bucket || !endpoint || !region || !accessKeyId || !secretAccessKey) {
      throw new HttpError(503, 'Armazenamento de capas não configurado.')
    }

    if (!this.client) {
      this.client = new S3Client({
        region,
        endpoint,
        forcePathStyle: true,
        credentials: { accessKeyId, secretAccessKey },
      })
    }

    return { bucket, client: this.client, endpoint }
  }

  private getPublicUrl(endpoint: string, bucket: string, key: string): string {
    const encodedKey = key.split('/').map(encodeURIComponent).join('/')
    return `${endpoint.replace(/\/+$/, '')}/${encodeURIComponent(bucket)}/${encodedKey}`
  }
}
