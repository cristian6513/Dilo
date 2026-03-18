import { useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import axios from 'axios'
import { Button } from "@/components/ui/button"
import { Suspense, lazy } from 'react'

// LAZY LOADED PAGES (Code Splitting for Performance)
const Dashboard = lazy(() => import('./Dashboard'));
const LandingPage = lazy(() => import('./LandingPage'));
const AdminPanel = lazy(() => import('./AdminPanel'));
const Login = lazy(() => import('./Login'));
const ResetPassword = lazy(() => import('./ResetPassword'));
const SuperAdminPanel = lazy(() => import('./SuperAdminPanel'));
const EmbedChat = lazy(() => import('./EmbedChat'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
const FAQPage = lazy(() => import('./pages/FAQPage'));
const BlogPage = lazy(() => import('./pages/BlogPage'));
const BlogPostPage = lazy(() => import('./pages/BlogPostPage'));
const { RestaurantePage, BellezaPage, SaludPage, ServiciosPage, TiendaPage } = {
  RestaurantePage: lazy(() => import('./pages/industries/index').then(m => ({ default: m.RestaurantePage }))),
  BellezaPage:     lazy(() => import('./pages/industries/index').then(m => ({ default: m.BellezaPage }))),
  SaludPage:       lazy(() => import('./pages/industries/index').then(m => ({ default: m.SaludPage }))),
  ServiciosPage:   lazy(() => import('./pages/industries/index').then(m => ({ default: m.ServiciosPage }))),
  TiendaPage:      lazy(() => import('./pages/industries/index').then(m => ({ default: m.TiendaPage }))),
};
import CompleteProfileModal from './components/CompleteProfileModal'
import ErrorBoundary from './components/ErrorBoundary'

// --- 1. INTERCEPTOR (CONFIGURACIÓN GLOBAL DE AXIOS) ---
// Cada vez que React haga una petición, este código se ejecuta antes.
axios.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
}, error => Promise.reject(error));

// Response interceptor: handle expired tokens
axios.interceptors.response.use(
  response => response,
  error => {
    // If server returns 401/403, redirect to login
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      // Skip redirect for the login endpoint itself to avoid infinite loop
      if (error.config.url.includes('/api/login')) {
        return Promise.reject(error);
      }

      // Clear expired token and redirect
      localStorage.removeItem('token');
      localStorage.removeItem('role');

      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
// ----------------------------------------------------

// Route guard: redirect to login if no token
const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" />;
};

function App() {
  const [showCookiesBanner, setShowCookiesBanner] = useState(() => !localStorage.getItem('cookiesAccepted'));

  const acceptCookies = () => {
    localStorage.setItem('cookiesAccepted', 'true');
    setShowCookiesBanner(false);
  };

  return (
    <ErrorBoundary>
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-50"><div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin"></div></div>}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/app" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/login" element={<Login />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* PROTEGEMOS EL ADMIN PANEL */}
          <Route path="/admin" element={
            <PrivateRoute>
              <AdminPanel />
            </PrivateRoute>
          } />

          {/* RUTA SUPER ADMIN */}
          <Route path="/super-admin" element={
            <PrivateRoute>
              <SuperAdminPanel />
            </PrivateRoute>
          } />

          {/* RUTA PÚBLICA PARA WIDGET (IFRAME) */}
          <Route path="/embed/:businessId" element={<EmbedChat />} />

          {/* SEO: /precios redirects to landing pricing section */}
          <Route path="/precios" element={<Navigate to="/#precios" replace />} />

          {/* --- PÁGINAS LEGALES --- */}
          <Route path="/legal/terminos" element={<TermsPage />} />
          <Route path="/legal/privacy" element={<PrivacyPage />} />
          <Route path="/faq" element={<FAQPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="/para-restaurantes" element={<RestaurantePage />} />
          <Route path="/para-salones-de-belleza" element={<BellezaPage />} />
          <Route path="/para-clinicas" element={<SaludPage />} />
          <Route path="/para-servicios-profesionales" element={<ServiciosPage />} />
          <Route path="/para-tiendas" element={<TiendaPage />} />
        </Routes>
      </Suspense>

      {/* COOKIES BANNER */}
      {showCookiesBanner && (
        <div className="fixed bottom-0 left-0 w-full bg-slate-900 text-white p-4 z-[60] flex flex-col md:flex-row items-center justify-center gap-4 text-center shadow-lg border-t border-slate-700">
          <p className="text-sm text-slate-300">
            Usamos cookies para mejorar tu experiencia. Al continuar, aceptas nuestra
            <a href="/legal/privacy" className="text-blue-400 hover:underline ml-1">Política de Privacidad</a>.
          </p>
          <Button onClick={acceptCookies} size="sm" className="bg-blue-600 hover:bg-blue-500 text-white border-none">
            Aceptar
          </Button>
        </div>
      )}

      {/* MODAL DE PERFIL (Solo si hay usuario logueado) */}
      {
        localStorage.getItem('token') && (
          <CompleteProfileModal userId={localStorage.getItem('user_id')} />
        )
      }
    </ErrorBoundary>
  )
}

export default App