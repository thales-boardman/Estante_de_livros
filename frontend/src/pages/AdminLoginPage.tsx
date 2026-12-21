import { useState, type FormEvent } from 'react'
import { ArrowUpRight, LockKeyhole } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { loginAdmin } from '../services/adminApi'

export function AdminLoginPage() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      await loginAdmin(password)
      navigate('/admin', { replace: true })
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível iniciar a sessão administrativa.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="admin-login page-width">
      <section aria-labelledby="admin-login-title" className="admin-login__panel">
        <div className="eyebrow">
          <LockKeyhole aria-hidden="true" size={13} />
          ACESSO DO PROPRIETÁRIO
        </div>
        <h1 id="admin-login-title">A chave da biblioteca.</h1>
        <p>Entre para organizar as leituras e cuidar do seu acervo.</p>

        <form className="admin-form" onSubmit={handleSubmit}>
          <label className="admin-field">
            <span>Senha administrativa</span>
            <input
              autoComplete="current-password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>
          {error && (
            <p className="admin-message admin-message--error" role="alert">
              {error}
            </p>
          )}
          <button
            className="button button--primary admin-submit"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? 'Verificando...' : 'Entrar na biblioteca'}
            <ArrowUpRight aria-hidden="true" size={15} />
          </button>
        </form>

        <Link className="admin-login__back" to="/">
          Voltar à biblioteca
        </Link>
      </section>
    </main>
  )
}
