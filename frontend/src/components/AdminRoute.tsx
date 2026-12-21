import { useEffect, useState, type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import {
  AdminApiError,
  clearAdminToken,
  getAdminToken,
  verifyAdminSession,
} from '../services/adminApi'

type AdminRouteProps = {
  children: ReactNode
}

export function AdminRoute({ children }: AdminRouteProps) {
  const [status, setStatus] = useState<'checking' | 'authorized' | 'unauthorized' | 'error'>(
    getAdminToken() ? 'checking' : 'unauthorized',
  )
  const [errorMessage, setErrorMessage] = useState('')
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    if (!getAdminToken()) {
      return
    }

    let active = true
    verifyAdminSession()
      .then(() => {
        if (active) setStatus('authorized')
      })
      .catch((error: unknown) => {
        if (!active) return
        if (error instanceof AdminApiError && error.status === 401) {
          clearAdminToken()
          setStatus('unauthorized')
          return
        }
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Não foi possível verificar a sessão administrativa.',
        )
        setStatus('error')
      })

    return () => {
      active = false
    }
  }, [retryKey])

  if (status === 'unauthorized') {
    return <Navigate replace to="/admin/login" />
  }

  if (status === 'error') {
    function retrySession() {
      setStatus('checking')
      setRetryKey((key) => key + 1)
    }

    return (
      <main className="admin-login page-width">
        <div className="admin-login__panel">
          <div className="eyebrow">
            <span className="eyebrow__line" />
            ACESSO RESTRITO
          </div>
          <h1>Não foi possível validar sua sessão.</h1>
          <p role="alert">{errorMessage}</p>
          <button
            className="button button--primary"
            onClick={retrySession}
            type="button"
          >
            Tentar novamente
          </button>
        </div>
      </main>
    )
  }

  if (status === 'checking') {
    return (
      <main className="admin-login page-width" role="status">
        <p>Verificando acesso administrativo...</p>
      </main>
    )
  }

  return children
}
