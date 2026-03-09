import React, { useEffect, useRef, useState, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import PageMeta from './components/PageMeta';
import SchemaOrg from './components/SchemaOrg';
import {
  ArrowRight, Mic, Zap, BarChart3, ShieldCheck,
  Play, Menu, X, Sparkles, Cpu, MessageSquare, Clock, Star
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import DiloMascot from './components/DiloMascot';
import WorkflowAnimation from './components/WorkflowAnimation';
import ScrollReveal from './components/ScrollReveal';
import SubtleParticles from './components/SubtleParticles';

// Lazy-load below-the-fold sections to reduce initial bundle
const ProblemSectionFinal = lazy(() => import('./components/ProblemSectionFinal'));
const ComparisonSection = lazy(() => import('./components/ComparisonSection'));
const UseCasesSection = lazy(() => import('./components/UseCasesSection'));
const LiveDemoSection = lazy(() => import('./components/LiveDemoSection'));
const PricingSection = lazy(() => import('./components/Billing/PricingSection'));
const DiloJourneySection = lazy(() => import('./components/DiloJourneySection'));

// Lazy GSAP import for performance
let gsapModule = null;
let ScrollTriggerModule = null;
const loadGSAP = async () => {
  if (!gsapModule) {
    const [g, st] = await Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
    ]);
    gsapModule = g.default || g.gsap;
    ScrollTriggerModule = st.ScrollTrigger;
    gsapModule.registerPlugin(ScrollTriggerModule);
  }
  return { gsap: gsapModule, ScrollTrigger: ScrollTriggerModule };
};

// --- Kinetic Reveal Hook (IntersectionObserver — no GSAP dependency) ---
function useKineticReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Check reduced motion preference
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.classList.add('revealed');
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('revealed');
          observer.unobserve(el);
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return ref;
}

// Reusable wrapper
function KineticReveal({ children, direction = 'from-below', delay = '', className = '' }) {
  const ref = useKineticReveal();
  return (
    <div ref={ref} className={`kinetic-reveal ${direction} ${delay} ${className}`}>
      {children}
    </div>
  );
}

// --- Animated Counter ---
function AnimatedCounter({ target, suffix = '', prefix = '', decimals = 0 }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        const duration = 1500;
        const startTime = performance.now();
        const animate = (now) => {
          const elapsed = now - startTime;
          const progress = Math.min(elapsed / duration, 1);
          // Ease out cubic
          const eased = 1 - Math.pow(1 - progress, 3);
          const val = eased * target;
          setCount(decimals > 0 ? val.toFixed(decimals) : Math.round(val));
          if (progress < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
        observer.unobserve(el);
      }
    }, { threshold: 0.5 });
    observer.observe(el);
    return () => observer.disconnect();
  }, [target, decimals]);

  return <span ref={ref}>{prefix}{count}{suffix}</span>;
}


const MASCOT_IMAGES = [
  '/mascot.webp',
  '/dilo_comidas.png',
  '/Dilo_carrito_compras.png',
  '/dilo_citas.png',
  '/Dilo_empresarial.png'
];
const GLITCH_IMAGE = '/Dilo-sinseñal.png';

// ─── Live Widget Preview (landing page) ───────────────────────────────────────
const DILO_BIZ_ID = '4';

function DiloWidgetPreview() {
  const [bizId, setBizId] = useState(() => sessionStorage.getItem('dilo_preview_biz') || DILO_BIZ_ID);
  const [panelOpen, setPanelOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [inputVal, setInputVal] = useState('');
  const [inputError, setInputError] = useState('');
  const [copied, setCopied] = useState(false);

  const isCustom = bizId !== DILO_BIZ_ID;
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://solodilo.cloud';
  const embedUrl = `${origin}/embed/${bizId}?mode=chat`;
  const snippet = `<script src="${origin}/widget.js"\n  data-business-id="${DILO_BIZ_ID}"></script>`;

  function applyInput() {
    const val = inputVal.trim();
    const match = val.match(/data-business-id=["']?(\d+)["']?/) || (/^\d+$/.test(val) ? [null, val] : null);
    if (!match) { setInputError('No se encontró ID válido. Pega el script completo o solo el número de tu negocio.'); return; }
    const id = match[1];
    setBizId(id);
    sessionStorage.setItem('dilo_preview_biz', id);
    setPanelOpen(false);
    setChatOpen(true);
    setInputError('');
  }

  function reset() {
    setBizId(DILO_BIZ_ID);
    sessionStorage.removeItem('dilo_preview_biz');
    setChatOpen(false);
    setPanelOpen(false);
    setInputVal('');
    setInputError('');
  }

  function copySnippet() {
    navigator.clipboard.writeText(snippet).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="fixed bottom-5 right-5 z-[99999] flex flex-col items-end gap-3">
      {/* Mobile close button — floats above full-screen iframe on small screens */}
      {chatOpen && (
        <button
          onClick={() => setChatOpen(false)}
          className="fixed top-4 right-4 z-[100001] sm:hidden w-10 h-10 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center text-white shadow-lg"
          aria-label="Cerrar chat"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      )}

      {/* Chat iframe — mobile: full screen overlay, desktop: 380×600 */}
      <div
        className={[
          'transition-all duration-300 origin-bottom-right',
          chatOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none absolute translate-y-4 scale-95',
          // mobile full-screen when open
          chatOpen
            ? 'fixed inset-0 sm:relative sm:inset-auto sm:w-[380px] sm:h-[600px] sm:max-h-[80vh]'
            : 'w-[380px] h-[600px]',
        ].join(' ')}
      >
        <iframe
          src={embedUrl}
          className="w-full h-full border-none sm:rounded-t-xl shadow-2xl"
          allowTransparency="true"
          title="Dilo chatbot preview"
        />
      </div>

      {/* Code panel */}
      {panelOpen && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-5 w-80">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">Así se ve en tu sitio web 👇</p>
          <p className="text-xs text-slate-400 mb-3">Copia este código y pégalo en el <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded">&lt;body&gt;</code> de tu página.</p>
          <div className="relative">
            <pre className="bg-slate-50 dark:bg-slate-800 rounded-xl p-3 text-[11px] text-slate-600 dark:text-slate-300 overflow-x-auto border border-slate-100 dark:border-slate-700 leading-relaxed pr-14">
              {snippet}
            </pre>
            <button
              onClick={copySnippet}
              className="absolute top-2 right-2 text-[10px] font-semibold px-2 py-1 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
            >
              {copied ? '✓ Copiado' : 'Copiar'}
            </button>
          </div>
          <div className="border-t border-slate-100 dark:border-slate-700 my-4" />
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">¿Ya tienes cuenta? Prueba el tuyo aquí:</p>
          <div className="flex gap-2">
            <input
              value={inputVal}
              onChange={e => { setInputVal(e.target.value); setInputError(''); }}
              onKeyDown={e => e.key === 'Enter' && applyInput()}
              placeholder="Pega tu script o ID de negocio"
              className="flex-1 text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            <button
              onClick={applyInput}
              className="px-3 py-2 bg-primary text-white rounded-lg text-xs font-bold hover:bg-primary/90 transition-colors"
            >
              Probar
            </button>
          </div>
          {inputError && <p className="text-[11px] text-red-500 mt-1.5">{inputError}</p>}
          <p className="text-[10px] text-slate-400 mt-3 text-center">
            ¿No tienes cuenta?{' '}
            <a href="/login" className="text-primary hover:underline font-semibold">Crear gratis →</a>
          </p>
        </div>
      )}

      {/* Chip: "Quieres probar el tuyo?" or "↺ Volver al de DILO" */}
      {isCustom ? (
        <button
          onClick={reset}
          className="flex items-center gap-1.5 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium px-3 py-1.5 rounded-full shadow-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
        >
          <span className="text-base leading-none">↺</span> Volver al de DILO
        </button>
      ) : (
        <button
          onClick={() => { setPanelOpen(p => !p); if (chatOpen) setChatOpen(false); }}
          className="flex items-center gap-1.5 bg-white dark:bg-slate-900 text-primary text-xs font-semibold px-3.5 py-2 rounded-full shadow-lg border border-primary/25 hover:bg-primary/5 transition-colors"
          style={{ boxShadow: '0 4px 20px rgba(249,115,22,0.15)' }}
        >
          <span>✨</span> ¿Quieres probar el tuyo?
        </button>
      )}

      {/* Main toggle button */}
      <button
        onClick={() => { setChatOpen(p => !p); setPanelOpen(false); }}
        className="w-14 h-14 rounded-full bg-primary flex items-center justify-center hover:scale-105 hover:brightness-105 transition-all border-none cursor-pointer"
        style={{ boxShadow: '0 4px 20px rgba(249,115,22,0.45)' }}
        aria-label={chatOpen ? 'Cerrar chat' : 'Abrir chat'}
      >
        {chatOpen
          ? <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          : <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        }
      </button>
    </div>
  );
}

export default function LandingPage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const [mascotIndex, setMascotIndex] = useState(0);
  const [isGlitching, setIsGlitching] = useState(false);

  // Cinematic Preloader Logic
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  // Mascot Glitch Logic
  useEffect(() => {
    if (loading) return;
    const interval = setInterval(() => {
      setIsGlitching(true);
      setTimeout(() => {
        setMascotIndex((prev) => (prev + 1) % MASCOT_IMAGES.length);
        setIsGlitching(false);
      }, 150); // Glitch duration
    }, 8000); // Change every 8s — no compite con lectura del copy
    return () => clearInterval(interval);
  }, [loading]);

  // GSAP hero entrance animation (lazy loaded)
  useEffect(() => {
    let ctx;
    (async () => {
      const { gsap } = await loadGSAP();
      ctx = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        tl.fromTo('.hero-badge', { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6 });
        // GSAP Hero animations removed in favor of Framer Motion
        // .fromTo('.hero-title', ... )
      }, heroRef);
    })();
    return () => ctx?.revert();
  }, []);

  // Scroll listener
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Smooth scroll handler
  const handleSmoothScroll = (e, targetId) => {
    e.preventDefault();
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
      setIsMenuOpen(false); // Close mobile menu if open
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div ref={heroRef} className="grain-overlay min-h-screen bg-[#03040B] text-slate-200 font-sans selection:bg-primary/30 overflow-x-hidden">
        <PageMeta
          title={null}
          description="Dilo es tu asistente IA 24/7 para WhatsApp, Telegram y tu web. Toma pedidos, agenda citas y cotiza automáticamente en toda Latinoamérica. Sin instalar apps. Listo en minutos."
          canonical="https://solodilo.cloud/"
          ogTitle="Dilo — El Chatbot IA que Vende por Ti 24/7"
          ogDescription="Tu IA vende por ti en WhatsApp, Telegram y tu web — en toda Latinoamérica. Toma pedidos, agenda citas y cotiza 24/7. Pruébalo gratis."
        />
        <SchemaOrg schema={[
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            'url': 'https://solodilo.cloud',
            'name': 'Dilo',
            'inLanguage': 'es',
            'description': 'Plataforma de chatbot IA para pequeños negocios en toda Latinoamérica y el mundo hispanohablante.',
          },
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            'name': 'Dilo',
            'url': 'https://solodilo.cloud',
            'logo': 'https://solodilo.cloud/dilo-icon-512.png',
            'description': 'Crea tu chatbot de IA en minutos. Cotiza, toma pedidos y agenda citas automáticamente 24/7 en WhatsApp, Telegram y tu web.',
            'areaServed': ['CO', 'MX', 'AR', 'CL', 'PE', 'VE', 'EC', 'BO', 'PY', 'UY', 'CR', 'PA', 'DO', 'GT', 'HN', 'SV', 'NI', 'ES'],
            'contactPoint': {
              '@type': 'ContactPoint',
              'contactType': 'customer support',
              'availableLanguage': 'Spanish',
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            'name': 'Dilo',
            'applicationCategory': 'BusinessApplication',
            'operatingSystem': 'Web',
            'url': 'https://solodilo.cloud',
            'screenshot': 'https://solodilo.cloud/og-image.webp',
            'description': 'Chatbot de IA para pequeños negocios en Latinoamérica. Cotiza, toma pedidos, agenda citas y responde preguntas automáticamente 24/7 en WhatsApp, Telegram y tu web.',
            'inLanguage': 'es',
            'areaServed': 'Latin America',
            'offers': [
              {
                '@type': 'Offer',
                'name': 'Plan BASIC',
                'price': '59000',
                'priceCurrency': 'COP',
                'description': '500 mensajes/mes, IA completa, productos ilimitados.',
              },
              {
                '@type': 'Offer',
                'name': 'Plan PRO',
                'price': '116000',
                'priceCurrency': 'COP',
                'description': '2000 mensajes/mes, marca propia, imágenes en catálogo, embed widget.',
              },
              {
                '@type': 'Offer',
                'name': 'Plan ENTERPRISE',
                'price': '200000',
                'priceCurrency': 'COP',
                'description': '5000 mensajes/mes, analíticas avanzadas, soporte VIP.',
              },
            ],
          },
        ]} />
        {/* Cinematic Preloader */}
        <AnimatePresence>
          {loading && (
            <motion.div
              key="preloader"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="fixed inset-0 z-[100] bg-[#03040B] flex items-center justify-center"
            >
              <div className="flex flex-col items-center gap-4">
                <div className="w-48 h-48 md:w-64 md:h-64 relative flex items-center justify-center animate-pulse">
                  <div className="absolute inset-0 bg-orange-500/20 rounded-full blur-xl" />
                  <picture>
                    <source srcSet="/mascot.webp" type="image/webp" />
                    <motion.img
                      src="/mascot.png"
                      alt="Dilo Mascot"
                      className="w-full h-full object-contain relative z-10"
                      fetchPriority="high"
                      width="512"
                      height="512"
                      animate={{ scale: [1, 1.05, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    />
                  </picture>
                </div>
                <motion.span
                  initial={{ opacity: 1, scale: 1 }}
                  exit={{ scale: 1.5, opacity: 0 }}
                  transition={{ duration: 0.5 }}
                  className="text-6xl font-bold font-display bg-clip-text text-transparent bg-gradient-to-r from-orange-500 to-amber-500 tracking-tighter"
                >
                  DILO
                </motion.span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Skip to content */}
        <a href="#how-it-works" onClick={(e) => handleSmoothScroll(e, 'how-it-works')} className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-primary focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:outline-none">Saltar al contenido</a>

        {/* ═══════════════ NAVBAR — Floating Pill ═══════════════ */}
        <nav className={`fixed top-6 left-1/2 -translate-x-1/2 w-[95%] max-w-5xl z-50 transition-all duration-500 rounded-full border border-white/10 ${scrolled ? 'bg-[#03040B]/80 backdrop-blur-md shadow-2xl shadow-orange-500/10' : 'bg-[#03040B]/60 backdrop-blur-sm'}`}>
          <div className="px-6 h-14 md:h-16 flex items-center justify-between">
            <div className="flex items-center gap-2.5 font-display font-bold text-xl tracking-tighter cursor-pointer group" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              <div className="w-8 h-8 bg-gradient-to-tr from-orange-500 to-red-500 rounded-full flex items-center justify-center shadow-lg shadow-orange-500/20 group-hover:shadow-orange-500/40 transition-shadow">
                <Mic size={16} className="text-white" />
              </div>
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">Dilo.</span>
            </div>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300" role="navigation" aria-label="Navegación principal">
              <a href="#how-it-works" onClick={(e) => handleSmoothScroll(e, 'how-it-works')} className="hover:text-white hover:underline transition-colors duration-300">Cómo funciona</a>
              <a href="#use-cases" onClick={(e) => handleSmoothScroll(e, 'use-cases')} className="hover:text-white hover:underline transition-colors duration-300">Casos de uso</a>
              <a href="#demo" onClick={(e) => handleSmoothScroll(e, 'demo')} className="hover:text-white hover:underline transition-colors duration-300">Demo</a>
              <a href="#pricing" onClick={(e) => handleSmoothScroll(e, 'pricing')} className="hover:text-white hover:underline transition-colors duration-300">Precios</a>
            </div>

            <div className="flex items-center gap-4">
              {/* Mobile Menu */}
              <div className="md:hidden">
                <button
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className="text-slate-200 p-2 hover:bg-white/5 rounded-full transition-colors"
                  aria-expanded={isMenuOpen}
                  aria-label="Menú principal"
                >
                  {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
                {isMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" onClick={() => setIsMenuOpen(false)} />
                    <div className="absolute top-16 right-0 w-64 bg-[#0c1222] border border-white/10 rounded-2xl p-4 shadow-2xl flex flex-col gap-2 z-50" role="menu" aria-label="Menú de navegación">
                      <a href="#how-it-works" role="menuitem" onClick={(e) => handleSmoothScroll(e, 'how-it-works')} className="text-slate-300 hover:text-white p-3 hover:bg-white/5 rounded-xl transition-all block">Cómo funciona</a>
                      <a href="#use-cases" role="menuitem" onClick={(e) => handleSmoothScroll(e, 'use-cases')} className="text-slate-300 hover:text-white p-3 hover:bg-white/5 rounded-xl transition-all block">Casos de uso</a>
                      <a href="#demo" role="menuitem" onClick={(e) => handleSmoothScroll(e, 'demo')} className="text-slate-300 hover:text-white p-3 hover:bg-white/5 rounded-xl transition-all block">Demo</a>
                      <a href="#pricing" role="menuitem" onClick={(e) => handleSmoothScroll(e, 'pricing')} className="text-slate-300 hover:text-white p-3 hover:bg-white/5 rounded-xl transition-all block">Precios</a>
                      <div className="h-px bg-white/10 my-2" />
                      <button role="menuitem" onClick={() => navigate('/login')} className="text-center text-white bg-primary p-3 rounded-xl font-bold w-full">Ingresar</button>
                    </div>
                  </>
                )}
              </div>

              <button onClick={() => navigate('/login')} className="hidden md:block text-sm font-medium text-slate-400 hover:text-white transition-colors duration-300">
                Ingresar
              </button>
              <Button
                onClick={() => navigate('/login')}
                className="bg-white text-black hover:bg-slate-200 rounded-full px-6 font-bold shadow-lg shadow-white/10 transition-all duration-300"
              >
                Comenzar
              </Button>
            </div>
          </div>
        </nav>

        {/* ═══════════════ HERO — KINETIC ENTERPRISE REDESIGN ═══════════════ */}
        <section className="relative pt-32 pb-20 md:pt-48 md:pb-32 overflow-hidden bg-[#03040B]">

          {/* Atmosphere & Particles */}
          <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#0c1222] via-[#03040B] to-[#03040B]" />

          {/* Animated Grid */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

          {/* Pulsing Orbs */}
          <motion.div
            animate={{ opacity: [0.3, 0.5, 0.3], scale: [1, 1.1, 1] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-blue-500/8 rounded-full blur-[120px] pointer-events-none"
          />
          <motion.div
            animate={{ opacity: [0.2, 0.4, 0.2], scale: [1, 1.2, 1] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="absolute bottom-[10%] right-[-5%] w-[500px] h-[500px] bg-amber-500/5 rounded-full blur-[100px] pointer-events-none"
          />

          <div className="absolute inset-0 z-0 pointer-events-none">
            <SubtleParticles />
          </div>

          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center relative z-10">

            {/* Left: Copy & CTA */}
            <div className="space-y-8 text-center lg:text-left">

              {/* Premium Badge */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 1.8 }}
                className="flex justify-center lg:justify-start"
              >
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md shadow-[0_0_15px_-3px_rgba(255,255,255,0.1)]">
                  <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                  <span className="text-[11px] font-mono uppercase tracking-widest text-slate-300">Potenciado por IA Avanzada</span>
                </div>
              </motion.div>

              <motion.h1
                initial={{ opacity: 1, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0 }}
                className="font-display text-5xl sm:text-6xl md:text-7xl lg:text-[5.5rem] font-bold leading-[1.0] tracking-tight text-white mb-6"
              >
                El chatbot IA <br className="hidden sm:block" />
                que vende por tu <span className="text-transparent bg-clip-text bg-gradient-to-br from-white via-slate-200 to-slate-500">negocio</span><br />
                las 24 horas.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 2.1 }}
                className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto lg:mx-0 leading-relaxed"
              >
                Convierte tu negocio en una experiencia conversacional con IA. Setup en 5 minutos, sin código.
              </motion.p>

              {/* Irresistible Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 2.3 }}
                className="flex flex-col sm:flex-row gap-5 justify-center lg:justify-start pt-4"
              >
                {/* Primary "Enterprise" Button */}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => navigate('/login')}
                  className="group relative h-14 px-8 rounded-full bg-[#0c1222] text-white font-bold text-lg overflow-hidden border border-white/5"
                >
                  {/* Moving Gradient Border Effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-orange-500/20 via-purple-500/20 to-orange-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="absolute inset-0 rounded-full border border-white/10 group-hover:border-orange-500/50 transition-colors duration-300" />

                  {/* Button Content */}
                  <span className="relative z-10 flex items-center gap-2 group-hover:text-orange-50 transition-colors">
                    Empezar Gratis <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                  </span>

                  {/* Internal Glow */}
                  <div className="absolute inset-0 bg-gradient-to-r from-orange-600/20 to-purple-600/20 blur-xl opacity-0 group-hover:opacity-50 transition-opacity" />
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02, backgroundColor: "rgba(255,255,255,0.05)" }}
                  whileTap={{ scale: 0.98 }}
                  onClick={(e) => { e.preventDefault(); document.getElementById('demo')?.scrollIntoView({ behavior: 'smooth' }); }}
                  className="h-14 px-8 rounded-full border border-white/10 text-slate-300 font-medium text-lg flex items-center gap-2 transition-colors"
                >
                  <Play size={18} className="fill-current" /> Probar Demo
                </motion.button>
              </motion.div>

              {/* Trust Badges */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6, duration: 0.8 }}
                className="pt-8 flex flex-wrap items-center justify-center lg:justify-start gap-x-8 gap-y-4 text-sm text-slate-500"
              >
                <div className="flex items-center gap-2">
                  <Cpu size={14} /> <span>IA Avanzada</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck size={14} /> <span>Datos Seguros</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span className="text-emerald-500/80">Lanzamiento Beta 2026</span>
                </div>
              </motion.div>
            </div>

            {/* Right: The "Tech Incubator" Container */}
            <motion.div
              initial={{ opacity: 0, y: -40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 1.2, delay: 2.0, type: "spring", bounce: 0.4 }}
              className="relative mx-auto lg:mx-0 w-[300px] h-[300px] sm:w-[420px] sm:h-[420px] lg:w-[500px] lg:h-[500px] xl:w-[550px] xl:h-[550px]"
            >
              {/* Glass Cube Container */}
              <div className="absolute inset-0 bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-[3rem] shadow-2xl overflow-hidden z-0">
                {/* Internal Ambience */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-orange-500/10 blur-[80px]" />
                <div className="absolute top-0 right-0 w-[200px] h-[200px] bg-orange-500/8 blur-[80px]" />

                {/* Tech Grid Overlay inside the box */}
                <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:2rem_2rem] opacity-30" />
              </div>

              {/* Floating Mascot */}
              <motion.div
                animate={{ y: [-15, 10, -15] }}
                transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
                className="relative z-10 w-full h-full flex items-center justify-center p-8 sm:p-12"
              >
                <div className="relative w-full h-full">
                  <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/20 to-orange-500/10 rounded-full blur-[60px] transform scale-75" />
                  <motion.img
                    key={isGlitching ? 'glitch' : 'normal'}
                    src={isGlitching ? GLITCH_IMAGE : MASCOT_IMAGES[mascotIndex]}
                    alt="Dilo Mascot"
                    className="w-full h-full object-contain relative z-10 drop-shadow-2xl"
                    fetchPriority="high"
                    width="600"
                    height="600"
                    animate={{
                      opacity: isGlitching ? [0.8, 1, 0.5, 1] : 1,
                      x: isGlitching ? [-2, 2, -2, 2, 0] : 0
                    }}
                    transition={{
                      opacity: { duration: 0.15 },
                      x: { duration: 0.15 }
                    }}
                  />
                </div>
              </motion.div>

              {/* Decorative Elements on the Cube */}
              <div className="absolute top-6 right-6 flex gap-2 z-20 opacity-50">
                <div className="w-1.5 h-1.5 rounded-full bg-white/30" />
                <div className="w-1.5 h-1.5 rounded-full bg-white/30" />
              </div>
              <div className="absolute bottom-6 left-6 z-20">
                <div className="text-[10px] font-mono text-white/30 tracking-widest">SYS.OINA.26</div>
              </div>
            </motion.div>

          </div>
        </section>

        {/* ═══════════ SOCIAL PROOF COUNTER BAR — Bento Style ═══════════ */}
        <KineticReveal direction="from-below" className="max-w-5xl mx-auto px-6 -mt-4 mb-12 relative z-20">
          <div className="grid grid-cols-1 md:grid-cols-3 bg-[#0c1222]/80 backdrop-blur-xl rounded-3xl border border-white/5 px-2 py-2 shadow-2xl shadow-orange-500/5">
            {/* Card 1 */}
            <div className="group relative p-6 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-primary/30 transition-all duration-300">
              <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="text-center">
                <span className="inline-block px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-mono tracking-widest uppercase mb-2 border border-primary/20">Velocidad</span>
                <p className="text-3xl md:text-5xl font-bold text-white tracking-tight">
                  <AnimatedCounter target={30} suffix="s" />
                </p>
                <p className="text-sm text-slate-400 mt-1 font-medium">vs 3 min con formularios</p>
              </div>
            </div>

            {/* Card 2 */}
            <div className="group relative p-6 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-amber-500/30 transition-all duration-300">
              <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-amber-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="text-center">
                <span className="inline-block px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 text-[10px] font-mono tracking-widest uppercase mb-2 border border-amber-500/20">Eficiencia</span>
                <p className="text-3xl md:text-5xl font-bold text-white tracking-tight">
                  <AnimatedCounter target={5} suffix=" min" />
                </p>
                <p className="text-sm text-slate-400 mt-1 font-medium">setup completo</p>
              </div>
            </div>

            {/* Card 3 */}
            <div className="group relative p-6 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-emerald-500/30 transition-all duration-300">
              <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="text-center">
                <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 text-[10px] font-mono tracking-widest uppercase mb-2 border border-emerald-500/20">Costo Inicial</span>
                <p className="text-3xl md:text-5xl font-bold text-white tracking-tight">
                  <AnimatedCounter target={0} prefix="$" />
                </p>
                <p className="text-sm text-slate-400 mt-1 font-medium">para empezar</p>
              </div>
            </div>
          </div>
        </KineticReveal>

        {/* ═══════════════ SECTION DIVIDER ═══════════════ */}
        <div className="section-divider" />

        <Suspense fallback={<div className="h-24" />}>
          {/* ═══════════ PROBLEM SECTION ═══════════ */}
          <KineticReveal direction="from-left">
            <ProblemSectionFinal />
          </KineticReveal>

          <div className="section-divider" />

          {/* ═══════════ DILO JOURNEY (HORIZONTAL SCROLL) ═══════════ */}
          <DiloJourneySection />

          <div className="section-divider" />

          {/* ═══════════ COMPARISON ═══════════ */}
          <KineticReveal direction="from-right">
            <ComparisonSection />
          </KineticReveal>

          <div className="section-divider" />

          {/* ═══════════════ HOW IT WORKS — Kinetic Steps ═══════════════ */}
          <section id="how-it-works" className="py-24 bg-[#0c1222]/50 relative">
            <div className="max-w-7xl mx-auto px-6">
              <KineticReveal direction="scale-in">
                <div className="text-center mb-16">
                  <Badge variant="outline" className="border-primary/30 text-primary py-1 px-3 bg-primary/10 mb-4 backdrop-blur-sm">
                    ⚡ Proceso Simplificado
                  </Badge>
                  <h2 className="font-display text-4xl md:text-6xl font-bold mb-4">¿Cómo funciona?</h2>
                  <p className="text-slate-400 text-lg max-w-2xl mx-auto">De la voz del cliente a tu sistema en 3 simples pasos</p>
                </div>
              </KineticReveal>

              <WorkflowAnimation />

              {/* Customer Flow — 3 cards with kinetic connectors */}
              <div className="mt-14">
                <KineticReveal direction="from-below">
                  <h3 className="text-2xl font-bold mb-8 text-center">¿Cómo lo usan tus clientes?</h3>
                </KineticReveal>
                <div className="grid md:grid-cols-5 gap-0 items-center">
                  <KineticReveal direction="from-left" delay="kinetic-delay-1">
                    <div className="kinetic-card p-6">
                      <div className="w-10 h-10 bg-primary/20 text-primary rounded-lg flex items-center justify-center mb-4 text-xl">📱</div>
                      <h4 className="font-bold mb-2 text-white">Escanean el QR</h4>
                      <p className="text-slate-400 text-sm">Desde la mesa o el mostrador. Sin descargar apps.</p>
                    </div>
                  </KineticReveal>

                  <KineticReveal direction="from-below" delay="kinetic-delay-2">
                    <div className="kinetic-connector justify-center py-4 md:py-0">
                      <div className="kinetic-connector-line animated" />
                    </div>
                  </KineticReveal>

                  <KineticReveal direction="from-below" delay="kinetic-delay-3">
                    <div className="kinetic-card p-6">
                      <div className="w-10 h-10 bg-primary/20 text-primary rounded-lg flex items-center justify-center mb-4 text-xl">💬</div>
                      <h4 className="font-bold mb-2 text-white">Conversan con la IA</h4>
                      <p className="text-slate-400 text-sm">"Quiero una pizza grande sin cebolla y una coca-cola".</p>
                    </div>
                  </KineticReveal>

                  <KineticReveal direction="from-below" delay="kinetic-delay-4">
                    <div className="kinetic-connector justify-center py-4 md:py-0">
                      <div className="kinetic-connector-line animated" />
                    </div>
                  </KineticReveal>

                  <KineticReveal direction="from-right" delay="kinetic-delay-5">
                    <div className="kinetic-card p-6">
                      <div className="w-10 h-10 bg-emerald-500/20 text-emerald-300 rounded-lg flex items-center justify-center mb-4 text-xl">✅</div>
                      <h4 className="font-bold mb-2 text-white">Listo</h4>
                      <p className="text-slate-400 text-sm">El pedido llega a tu cocina o agenda al instante.</p>
                    </div>
                  </KineticReveal>
                </div>
              </div>
            </div>
          </section>

          <div className="section-divider" />

          {/* ═══════════ USE CASES ═══════════ */}
          <KineticReveal direction="from-below">
            <UseCasesSection />
          </KineticReveal>

          <div className="section-divider" />

          {/* ═══════════════ FEATURES — Kinetic Cards ═══════════════ */}
          <section id="features" className="py-24 relative">
            <div className="max-w-7xl mx-auto px-6">
              <KineticReveal direction="scale-in">
                <div className="text-center mb-16">
                  <h2 className="font-display text-4xl md:text-6xl font-bold mb-4">De 3 Minutos a <span className="text-primary">30 Segundos</span></h2>
                  <p className="text-slate-300 text-lg max-w-2xl mx-auto">DILO elimina la fricción de los formularios. Tus clientes chatean, la IA entiende y tu negocio recibe la información lista.</p>
                </div>
              </KineticReveal>

              <div className="grid md:grid-cols-3 gap-8">
                <KineticReveal direction="from-below" delay="kinetic-delay-1">
                  <div className="kinetic-card p-8 group">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-6 transition-all group-hover:bg-primary/20 group-hover:rotate-3">
                      <Zap className="text-primary transition-colors" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">6x Más Rápido</h3>
                    <p className="text-slate-400 text-sm leading-relaxed">De 3 minutos con formularios a 30 segundos con IA. Solo chatear y confirmar. Sin campos, sin errores.</p>
                  </div>
                </KineticReveal>
                <KineticReveal direction="from-below" delay="kinetic-delay-2">
                  <div className="kinetic-card p-8 group">
                    <div className="w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center mb-6 transition-all group-hover:bg-blue-500/20 group-hover:rotate-3">
                      <ShieldCheck className="text-blue-400 transition-colors" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">Instalación en 1 Clic</h3>
                    <p className="text-slate-400 text-sm leading-relaxed">Tus clientes no instalan nada. Genera un QR para la mesa o un link para WhatsApp y empieza a vender.</p>
                  </div>
                </KineticReveal>
                <KineticReveal direction="from-below" delay="kinetic-delay-3">
                  <div className="kinetic-card p-8 group">
                    <div className="w-12 h-12 rounded-lg bg-amber-500/10 flex items-center justify-center mb-6 transition-all group-hover:bg-amber-500/20 group-hover:rotate-3">
                      <BarChart3 className="text-amber-400 group-hover:text-amber-300 transition-colors" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">Panel de Control Total</h3>
                    <p className="text-slate-400 text-sm leading-relaxed">Gestiona productos, pedidos y citas. Métricas en tiempo real desde cualquier dispositivo.</p>
                  </div>
                </KineticReveal>
              </div>
            </div>
          </section>

          <div className="section-divider" />

          {/* ═══════════ LIVE DEMO ═══════════ */}
          <KineticReveal direction="from-below">
            <LiveDemoSection />
          </KineticReveal>

          <div className="section-divider" />

          {/* ═══════════ PRICING (kept static per user feedback — no over-animation) ═══════════ */}
          <PricingSection />
        </Suspense>

        {/* ═══════════════ FAQ ═══════════════ */}
        <section id="faq" className="py-20 bg-[#03040B]">
          <div className="max-w-3xl mx-auto px-6">
            <h2 className="text-3xl font-extrabold text-white text-center mb-3" style={{ fontFamily: 'Syne, sans-serif' }}>
              Preguntas frecuentes
            </h2>
            <p className="text-slate-400 text-center text-sm mb-10" style={{ fontFamily: 'DM Sans, sans-serif' }}>
              Las más comunes. Para más detalles visita nuestra{' '}
              <a href="/faq" className="text-primary underline underline-offset-2 hover:text-primary/80 transition-colors">página de ayuda completa</a>.
            </p>
            {[
              { q: '¿Necesito conocimientos técnicos para configurarlo?', a: 'No. En menos de 5 minutos describes tu negocio, subes tu catálogo y listo. Dilo hace todo lo demás — sin código, sin servidores, sin complicaciones.' },
              { q: '¿Necesito tarjeta de crédito para crear una cuenta?', a: 'No. El plan de prueba es completamente gratis y no requiere datos de pago. Solo necesitarás una tarjeta cuando decidas actualizar a un plan de pago.' },
              { q: '¿Puedo usarlo si no estoy en Colombia?', a: 'Sí. Dilo funciona en toda Latinoamérica y España. Los pagos se procesan en COP pero se aceptan tarjetas internacionales (Visa, Mastercard, Amex).' },
              { q: '¿Qué canales soporta Dilo?', a: 'Tu página web (widget embebido), Telegram (Mini App con tienda visual) y WhatsApp Business API (plan PRO/Enterprise). Todos los canales comparten el mismo catálogo y bandeja de pedidos.' },
              { q: '¿Qué pasa cuando se acaban mis mensajes?', a: 'El bot avisa amablemente a tus clientes y deja de responder hasta que recargues. Puedes comprar paquetes adicionales de mensajes desde el panel sin interrumpir tu plan.' },
              { q: '¿Puedo cancelar en cualquier momento?', a: 'Sí. No hay contratos ni permanencia. Si no renuevas, tu plan baja al nivel gratuito y conservas todo tu historial de pedidos y datos.' },
            ].map(({ q, a }, i) => (
              <details key={i} className="group border-b border-white/10 py-5 cursor-pointer">
                <summary className="flex items-center justify-between gap-4 list-none text-white font-semibold text-base select-none" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                  {q}
                  <span className="shrink-0 w-6 h-6 rounded-full border border-white/20 flex items-center justify-center text-primary transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-slate-400 text-sm leading-relaxed" style={{ fontFamily: 'DM Sans, sans-serif' }}>{a}</p>
              </details>
            ))}
            <div className="mt-10 text-center">
              <a
                href="/faq"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-white/15 text-white text-sm font-semibold hover:bg-white/5 transition-all"
                style={{ fontFamily: 'DM Sans, sans-serif' }}
              >
                Ver las 31 preguntas frecuentes →
              </a>
            </div>
          </div>
        </section>

        {/* ═══════════════ CTA FINAL — Kinetic Crescendo ═══════════════ */}
        <section className="py-24 relative overflow-hidden bg-[#03040B]">
          {/* Sweeping gradient line */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
            <div className="absolute bottom-1/3 left-1/4 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[150px]" />
            <div className="absolute top-1/3 right-1/4 w-[400px] h-[400px] bg-amber-500/5 rounded-full blur-[120px]" />
          </div>

          <KineticReveal direction="scale-in">
            <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
              <h2 className="font-display text-4xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-white via-indigo-200 to-white bg-clip-text text-transparent">
                ¿Listo para automatizar tu negocio?
              </h2>
              <p className="text-slate-400 text-lg mb-10 max-w-2xl mx-auto">
                Empieza gratis hoy. Actualiza a Pro cuando lo necesites — por solo $116.000 COP/mes.
              </p>
              <Button
                onClick={() => navigate('/login')}
                size="lg"
                className="kinetic-pulse h-16 px-10 text-xl rounded-full bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white shadow-2xl shadow-indigo-500/20 hover:shadow-indigo-500/40 transition-all duration-300"
              >
                Comenzar Gratis <ArrowRight className="ml-2" />
              </Button>
            </div>
          </KineticReveal>
        </section>

        {/* ═══════════════ LIVE WIDGET PREVIEW ═══════════════ */}
        {!loading && <DiloWidgetPreview />}

        {/* ═══════════════ FOOTER — Minimalist ═══════════════ */}
        <footer className="bg-[#03040B] pb-12 pt-0 relative">
          {/* Minimalist Gradient Divider */}
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-50" />

          <div className="max-w-7xl mx-auto px-6 pt-12 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2 font-bold text-lg opacity-80 hover:opacity-100 transition-opacity">
              <div className="w-6 h-6 bg-gradient-to-tr from-white/10 to-white/5 rounded-full flex items-center justify-center text-[10px] text-white border border-white/10">D</div>
              <span className="text-slate-300">Dilo.</span>
            </div>

            <div className="text-slate-400 text-xs font-mono uppercase tracking-widest">
              © 2026 Dilo Inc. — Built for the future.
            </div>

            <div className="flex gap-8 text-slate-300 text-sm font-medium">
              <a href="#how-it-works" onClick={(e) => handleSmoothScroll(e, 'how-it-works')} className="hover:text-white hover:underline transition-colors duration-300">Producto</a>
              <a href="#pricing" onClick={(e) => handleSmoothScroll(e, 'pricing')} className="hover:text-white hover:underline transition-colors duration-300">Precios</a>
              <div className="w-px h-4 bg-white/10 hidden md:block"></div>
              <a href="/legal/terminos" className="hover:text-white hover:underline transition-colors duration-300 text-xs pt-0.5">Legal</a>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}