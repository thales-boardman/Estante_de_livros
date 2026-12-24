import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom'
import './App.css'
import { AdminRoute } from './components/AdminRoute'
import { SiteHeader } from './components/SiteHeader'
import { AdminLoginPage } from './pages/AdminLoginPage'
import { AdminPage } from './pages/AdminPage'
import { BookDetailPage } from './pages/BookDetailPage'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'

function App() {
  const navigate = useNavigate()

  useEffect(() => {
    const saved = sessionStorage.getItem('rspa_redirect_path')
    if (saved) {
      sessionStorage.removeItem('rspa_redirect_path')
      navigate(saved, { replace: true })
    }
  }, [navigate])

  return (
    <BrowserRouter>
      <SiteHeader />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/livro/:id" element={<BookDetailPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminPage />
            </AdminRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
