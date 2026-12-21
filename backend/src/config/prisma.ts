import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client.js'
import { HttpError } from '../types/httpError.js'

let prisma: PrismaClient | undefined

export function getPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL

  if (!connectionString) {
    throw new HttpError(503, 'Banco de dados não configurado.')
  }

  if (!prisma) {
    const adapter = new PrismaPg({
      connectionString,
      connectionTimeoutMillis: 5_000,
      max: 10,
    })
    prisma = new PrismaClient({ adapter })
  }

  return prisma
}
