import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { app as productionApp, createApp } from '../app.js'
import type { BooksRepository } from '../repositories/booksRepository.js'
import { BooksService } from '../services/booksService.js'
import type { CreateBookInput, UpdateBookInput } from '../schemas/bookSchema.js'
import type { Book, BookStats, ListBooksQuery } from '../types/book.js'

const sampleBook: Book = {
  id: 'book-123',
  title: 'Jane Eyre',
  author: 'Charlotte Brontë',
  genre: 'Clássico',
  publicationYear: 1847,
  coverUrl: null,
  coverKey: null,
  readingFinishedAt: new Date('2025-08-21T00:00:00.000Z'),
  rating: 5,
  review: null,
  favoritePart: null,
  notes: null,
  isFavorite: true,
  createdAt: new Date('2025-08-24T12:00:00.000Z'),
  updatedAt: new Date('2025-08-24T12:00:00.000Z'),
}

const sampleStats: BookStats = {
  totalBooks: 1,
  averageRating: 5,
  favoriteBooks: 1,
  genres: [{ genre: 'Clássico', count: 1 }],
  booksAddedByYear: [{ year: 2025, count: 1 }],
}

class FakeBooksRepository implements BooksRepository {
  lastQuery: ListBooksQuery | undefined
  createCalls = 0

  async list(query: ListBooksQuery) {
    this.lastQuery = query
    return [sampleBook]
  }

  async findById(id: string) {
    return id === sampleBook.id ? sampleBook : null
  }

  async getStats() {
    return sampleStats
  }

  async create(input: CreateBookInput) {
    this.createCalls += 1
    return {
      ...sampleBook,
      id: 'book-created',
      title: input.title,
      author: input.author,
      isFavorite: input.isFavorite ?? false,
    }
  }

  async update(id: string, _input: UpdateBookInput) {
    return id === sampleBook.id ? sampleBook : null
  }

  async delete(id: string) {
    return id === sampleBook.id
  }
}

function createTestApp(repository = new FakeBooksRepository()) {
  return { app: createApp(new BooksService(repository)), repository }
}

async function withAdminToken(action: (token: string) => Promise<void>) {
  const previousSecret = process.env.JWT_SECRET
  const secret = 'test-secret-with-at-least-32-characters'
  process.env.JWT_SECRET = secret

  try {
    const token = jwt.sign({ role: 'admin' }, secret, {
      algorithm: 'HS256',
      expiresIn: '1m',
      issuer: 'biblioteca-pessoal',
      audience: 'biblioteca-admin',
    })
    await action(token)
  } finally {
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET
    } else {
      process.env.JWT_SECRET = previousSecret
    }
  }
}

describe('GET /api/books', () => {
  it('valida e encaminha filtros de busca e ordenação', async () => {
    const { app, repository } = createTestApp()
    const response = await request(app)
      .get('/api/books')
      .query({ search: 'Jane', genre: 'Clássico', minRating: 4, sort: 'title' })
      .expect(200)

    assert.equal(response.body.data[0].id, sampleBook.id)
    assert.deepEqual(repository.lastQuery, {
      search: 'Jane',
      genre: 'Clássico',
      minRating: 4,
      sort: 'title',
    })
  })

  it('rejeita parâmetros de filtro fora dos limites', async () => {
    const { app } = createTestApp()
    const response = await request(app)
      .get('/api/books')
      .query({ minRating: 6 })
      .expect(400)

    assert.equal(response.body.error, 'Dados inválidos.')
    assert.equal(response.body.issues[0].path[0], 'minRating')
  })
})

describe('GET /api/books/:id', () => {
  it('retorna 404 quando o livro não existe', async () => {
    const { app } = createTestApp()
    const response = await request(app)
      .get('/api/books/livro-inexistente')
      .expect(404)

    assert.equal(response.body.error, 'Livro não encontrado.')
  })
})

describe('GET /api/books/stats', () => {
  it('retorna as estatísticas do serviço', async () => {
    const { app } = createTestApp()
    const response = await request(app).get('/api/books/stats').expect(200)

    assert.deepEqual(response.body.data.genres, sampleStats.genres)
    assert.equal(response.body.data.totalBooks, 1)
  })
})

describe('autenticação administrativa', () => {
  it('emite uma sessão de curta duração somente para a senha configurada', async () => {
    const previousHash = process.env.ADMIN_PASSWORD_HASH
    const previousSecret = process.env.JWT_SECRET
    const password = 'senha-de-teste-segura'
    const secret = 'test-secret-with-at-least-32-characters'
    process.env.ADMIN_PASSWORD_HASH = await bcrypt.hash(password, 4)
    process.env.JWT_SECRET = secret

    try {
      const { app } = createTestApp()
      const rejected = await request(app)
        .post('/api/auth/login')
        .send({ password: 'senha-incorreta' })
        .expect(401)
      assert.equal(rejected.body.error, 'Senha incorreta.')

      const accepted = await request(app)
        .post('/api/auth/login')
        .send({ password })
        .expect(200)
      const token = accepted.body.data.token as string
      const payload = jwt.verify(token, secret, {
        algorithms: ['HS256'],
        issuer: 'biblioteca-pessoal',
        audience: 'biblioteca-admin',
      })
      assert.equal(typeof payload, 'object')
      assert.equal((payload as jwt.JwtPayload).role, 'admin')

      await request(app)
        .get('/api/auth/session')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
    } finally {
      if (previousHash === undefined) delete process.env.ADMIN_PASSWORD_HASH
      else process.env.ADMIN_PASSWORD_HASH = previousHash
      if (previousSecret === undefined) delete process.env.JWT_SECRET
      else process.env.JWT_SECRET = previousSecret
    }
  })

  it('rejeita senhas fora do formato esperado', async () => {
    const { app } = createTestApp()
    const response = await request(app)
      .post('/api/auth/login')
      .send({ password: '' })
      .expect(400)

    assert.equal(response.body.error, 'Dados inválidos.')
  })
})

describe('rotas administrativas de livros', () => {
  it('recusa operações sem autenticação válida', async () => {
    const { app } = createTestApp()
    await withAdminToken(async () => {
      const response = await request(app)
        .post('/api/books')
        .send({ title: 'Livro', author: 'Autoria' })
        .expect(401)

      assert.equal(response.body.error, 'Autenticação necessária.')
    })
  })

  it('valida os dados antes de persistir e cria o livro autenticado', async () => {
    const repository = new FakeBooksRepository()
    const { app } = createTestApp(repository)

    await withAdminToken(async (token) => {
      const invalidResponse = await request(app)
        .post('/api/books')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Livro', author: 'Autoria', rating: 6 })
        .expect(400)

      assert.equal(invalidResponse.body.error, 'Dados inválidos.')
      assert.equal(repository.createCalls, 0)

      const response = await request(app)
        .post('/api/books')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Livro novo', author: 'Autoria', isFavorite: true })
        .expect(201)

      assert.equal(response.body.data.id, 'book-created')
      assert.equal(repository.createCalls, 1)
    })

    it('rejeita conteúdo que não corresponda a uma imagem válida', async () => {
      const { app } = createTestApp()

      await withAdminToken(async (token) => {
        const response = await request(app)
          .post('/api/books')
          .set('Authorization', `Bearer ${token}`)
          .field('title', 'Livro')
          .field('author', 'Autoria')
          .attach('cover', Buffer.from('not an image'), {
            filename: 'cover.png',
            contentType: 'image/png',
          })
          .expect(400)

        assert.equal(
          response.body.error,
          'Envie uma imagem JPEG, PNG ou WebP válida.',
        )
      })
    })
  })
})

describe('configuração do banco de dados', () => {
  it('retorna indisponibilidade explícita quando DATABASE_URL não existe', async () => {
    const previousUrl = process.env.DATABASE_URL
    delete process.env.DATABASE_URL

    try {
      const response = await request(productionApp)
        .get('/api/books')
        .expect(503)

      assert.equal(response.body.error, 'Banco de dados não configurado.')
    } finally {
      if (previousUrl !== undefined) {
        process.env.DATABASE_URL = previousUrl
      }
    }
  })
})
