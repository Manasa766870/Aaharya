import { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation, Link } from 'react-router-dom'
import Home from './pages/public/Home'
import About from './pages/public/About'
import HowItWorks from './pages/public/HowItWorks'
import ExploreDonations from './pages/public/ExploreDonations'
import DonationDetails from './pages/public/DonationDetails'
import Impact from './pages/public/Impact'
import Contact from './pages/public/Contact'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import AppRoutes from './routes/AppRoutes'
import { ToastProvider } from './context/ToastContext'
import Seo from './components/common/Seo'

function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F6EF] px-4">
      <Seo title="Page Not Found | AAHARYA" description="The page you requested could not be found." noindex />
      <div className="card max-w-md p-10 text-center space-y-4">
        <p className="text-sm font-bold tracking-widest text-[#C97952]">404</p>
        <h1 className="text-3xl font-extrabold">Page not found</h1>
        <p className="text-sm text-[#788078]">The link may be outdated or the page may have moved.</p>
        <Link to="/" className="btn-primary">Return to Home</Link>
      </div>
    </div>
  )
}

export default function App() {
  const location = useLocation()
  useEffect(() => {
    const privateRoute = ['/login', '/register'].some((path) => window.location.pathname === path)
      || window.location.pathname.startsWith('/dashboard')
    if (privateRoute) {
      let robots = document.querySelector('meta[name="robots"]')
      if (!robots) {
        robots = document.createElement('meta')
        robots.setAttribute('name', 'robots')
        document.head.appendChild(robots)
      }
      robots.setAttribute('content', 'noindex,nofollow')
    }
  }, [location.pathname])

  return (
    <ToastProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/explore" element={<ExploreDonations />} />
        <Route path="/donations/:id" element={<DonationDetails />} />
        <Route path="/impact" element={<Impact />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard/*" element={<AppRoutes />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </ToastProvider>
  )
}
