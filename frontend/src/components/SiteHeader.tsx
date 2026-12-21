import { BookOpen, MoveUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link aria-label="Biblioteca Pessoal — página inicial" className="brand" to="/">
          <span className="brand__mark">
            <BookOpen aria-hidden="true" size={18} strokeWidth={1.5} />
          </span>
          <span className="brand__name">
            <strong>Biblioteca</strong>
            <span>Pessoal</span>
          </span>
        </Link>

        <nav aria-label="Navegação principal" className="site-nav">
          <Link to="/#sobre">A biblioteca</Link>
          <Link to="/#favoritos">Favoritos</Link>
          <Link to="/#estante">A estante</Link>
        </nav>

        <Link className="header-note" to="/admin/login">
          <span>Área administrativa</span>
          <MoveUpRight aria-hidden="true" size={14} />
        </Link>
      </div>
    </header>
  )
}
