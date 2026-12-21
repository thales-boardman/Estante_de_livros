import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <main className="detail-page page-width">
      <Link className="back-link" to="/">
        <ArrowLeft aria-hidden="true" size={15} />
        Voltar à página inicial
      </Link>
      <div className="not-found">
        <span className="eyebrow">ESTA PÁGINA ESTÁ EM BRANCO</span>
        <h1>Endereço não encontrado.</h1>
        <p>Volte à biblioteca e escolha uma história da estante.</p>
      </div>
    </main>
  )
}
