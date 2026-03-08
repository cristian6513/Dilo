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
                  onClick={() => navigate('/app')}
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
                      y: [-15, 10, -15],
                      opacity: isGlitching ? [0.8, 1, 0.5, 1] : 1,
                      x: isGlitching ? [-2, 2, -2, 2, 0] : 0
                    }}
                    transition={{
                      y: { repeat: Infinity, duration: 6, ease: "easeInOut" },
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
            <h2 className="text-3xl font-extrabold text-white text-center mb-12" style={{ fontFamily: 'Syne, sans-serif' }}>
              Preguntas frecuentes
            </h2>
            {[
              { group: 'General' },
              {
                q: '¿Necesito conocimientos técnicos para configurarlo?',
                a: 'No. En menos de 5 minutos describes tu negocio, subes tu catálogo y listo. Dilo hace todo lo demás — sin código, sin servidores, sin complicaciones.',
              },
              {
                q: '¿Puedo usarlo si no estoy en Colombia?',
                a: 'Sí. Dilo funciona en toda Latinoamérica y España. Los pagos se procesan en COP pero se aceptan tarjetas internacionales (Visa, Mastercard, Amex) — tu banco hace la conversión automáticamente.',
              },
              {
                q: '¿Qué pasa si un turista o cliente me escribe en inglés u otro idioma?',
                a: 'Dilo es multilingüe. Entiende a tus clientes en más de 50 idiomas y procesa su pedido o reserva sin problema, respondiéndoles en un español claro y cordial. Perfecto para negocios con clientes internacionales.',
              },
              {
                q: '¿Qué pasa cuando se acaban mis mensajes?',
                a: 'El bot avisa amablemente a tus clientes y deja de responder hasta que recargues. Puedes comprar paquetes adicionales de mensajes desde el panel sin interrumpir tu plan.',
              },
              {
                q: '¿Puedo cancelar en cualquier momento?',
                a: 'Sí. No hay contratos ni permanencia. Si no renuevas, tu plan baja al nivel gratuito y conservas todo tu historial de pedidos.',
              },
              {
                q: '¿Mis datos y los de mis clientes están seguros?',
                a: 'Sí. Toda la comunicación va por HTTPS cifrado. Las conversaciones se almacenan en servidores seguros y nunca se comparten con terceros. Puedes solicitar la eliminación de tus datos en cualquier momento.',
              },
              { group: 'Planes y facturación' },
              {
                q: '¿Necesito tarjeta de crédito para crear una cuenta?',
                a: 'No. El plan de prueba es completamente gratis y no requiere datos de pago. Solo necesitarás una tarjeta cuando decidas actualizar a un plan de pago.',
              },
              {
                q: '¿Cuántos productos puedo tener en el plan gratuito?',
                a: 'Hasta 15 productos en el plan de prueba. A partir del plan Básico los productos son ilimitados.',
              },
              {
                q: '¿Puedo agregar fotos a mis productos?',
                a: 'Sí, en planes PRO y Enterprise puedes subir una imagen por producto. En el plan Básico el catálogo es solo texto.',
              },
              {
                q: '¿Los mensajes adicionales (addons) vencen?',
                a: 'No. Los mensajes adicionales que compres no tienen fecha de vencimiento y se acumulan mes a mes junto al cupo de tu plan.',
              },
              {
                q: '¿Si cancelo mi plan pierdo mis datos?',
                a: 'No. Tu negocio, productos, pedidos y base de conocimiento se conservan. Si reactivás el plan en el futuro, todo sigue ahí.',
              },
              { group: 'Personalización y marca' },
              {
                q: '¿Puedo poner el logo y colores de mi negocio en el chatbot?',
                a: 'Sí, en planes PRO y Enterprise puedes subir tu logo y el chatbot adoptará tu marca en todos los canales. En planes Free y Básico aparece la marca de Dilo.',
              },
              {
                q: '¿Puedo cambiar el nombre, la moneda y la zona horaria?',
                a: 'Sí. Desde "Configuración" puedes cambiar el nombre del negocio, el símbolo y código de moneda (útil si estás fuera de Colombia) y la zona horaria para que las citas y horarios sean precisos.',
              },
              {
                q: '¿Puedo agregar instrucciones personalizadas al bot?',
                a: 'Sí. En la pestaña "Reglas" puedes escribir cualquier instrucción que el bot debe seguir: políticas de cancelación, preguntas frecuentes propias, restricciones, saludos especiales, y más.',
              },
              { group: 'Operaciones y pedidos' },
              {
                q: '¿Puedo importar mi menú o catálogo desde un PDF?',
                a: 'Sí. Al crear tu negocio puedes subir un PDF de hasta 15MB y la IA extrae automáticamente los productos, precios y descripciones. También puedes pegarlo como texto plano.',
              },
              {
                q: '¿Dónde veo los pedidos y citas que llegan?',
                a: 'En el panel de administración, sección "Operaciones". Verás un tablero Kanban con todos los pedidos/citas en tiempo real — nombre del cliente, productos, total y estado.',
              },
              {
                q: '¿El bot maneja tanto pedidos normales como citas con fecha y hora?',
                a: 'Sí. Dependiendo de la categoría de tu negocio, el bot adapta su flujo: pedidos para restaurantes y tiendas, citas con fecha/hora para salud y servicios, reservas para hospedaje.',
              },
              {
                q: '¿Puedo configurar el horario de atención del bot?',
                a: 'Sí. Configuras horarios por día de la semana. Fuera de horario el bot informa cuándo vuelve a atender y puede seguir respondiendo preguntas generales.',
              },
              {
                q: '¿Hay soporte humano si tengo problemas?',
                a: 'Sí. Todos los planes incluyen soporte por correo. El plan Enterprise tiene soporte prioritario VIP. También puedes abrir un ticket directamente desde tu panel de administración.',
              },
              {
                q: '¿Qué diferencia hay entre un pedido, una cita y una cotización?',
                a: 'Pedido: el cliente selecciona productos para recoger o domicilio. Cita: el cliente agenda fecha y hora para un servicio (peluquería, médico, etc.). Cotización/Lead: el cliente solicita información o presupuesto sin compromiso de compra inmediata.',
              },
              {
                q: '¿Puedo cambiar el estado de un pedido o cita desde el panel?',
                a: 'Sí. En el tablero de operaciones puedes mover cada pedido o cita por sus estados (Pendiente → Confirmado → En proceso → Completado) con un solo clic.',
              },
              {
                q: '¿Puedo pausar mi suscripción temporalmente?',
                a: 'Puedes cancelar en cualquier momento y el plan activo se mantiene hasta que venza el período pagado. Al volver, solo debes reactivar el plan y todos tus datos siguen intactos.',
              },
              { group: 'Canales y técnico' },
              {
                q: '¿Cómo funciona el widget en mi página web?',
                a: 'Dilo te da un snippet de código de una línea que pegas en cualquier página web, WordPress, Shopify o Wix. En segundos aparece el chat flotante con tu marca y tu catálogo.',
              },
              {
                q: '¿Cómo conecto Telegram?',
                a: 'Desde tu panel crea un bot con @BotFather en Telegram (gratis, 2 minutos), pega el token en Dilo y actívalo. Tus clientes podrán chatear y ver tu tienda visual directamente en Telegram — sin instalar nada extra.',
              },
              {
                q: '¿Cómo conecto WhatsApp?',
                a: 'WhatsApp requiere una cuenta de WhatsApp Business API (número dedicado). Desde tu panel introduces el número, el token de acceso y el webhook — Dilo se encarga del resto. Esta funcionalidad está disponible en planes PRO y Enterprise y actualmente está en beta activa.',
              },
              {
                q: '¿Necesito un número de WhatsApp nuevo para el bot?',
                a: 'Sí. La API de WhatsApp Business requiere un número dedicado que no esté asociado a la app normal de WhatsApp. Puede ser una SIM nueva o un número virtual. Una vez conectado, ese número queda como tu canal oficial de atención automatizada.',
              },
              {
                q: '¿El bot de WhatsApp y Telegram comparten los mismos mensajes del plan?',
                a: 'Sí. Todos los canales (web, WhatsApp y Telegram) consumen el mismo pool de mensajes de tu plan. Así controlas el gasto desde un solo lugar y puedes comprar recargas cuando lo necesites.',
              },
              {
                q: '¿Puedo tener varios negocios con una sola cuenta?',
                a: 'Sí. Desde el panel puedes gestionar múltiples negocios, cada uno con su propio catálogo, bot, canales y estadísticas. Cada negocio tiene su propio plan y mensajes independientes.',
              },
            ].map((item, i) => {
              if (item.group) return (
                <p key={i} className="text-xs font-bold uppercase tracking-widest text-primary/70 pt-8 pb-2 first:pt-0" style={{ fontFamily: 'DM Sans, sans-serif' }}>{item.group}</p>
              );
              return (
                <details key={i} className="group border-b border-white/10 py-5 cursor-pointer">
                  <summary className="flex items-center justify-between gap-4 list-none text-white font-semibold text-base select-none" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                    {item.q}
                    <span className="shrink-0 w-6 h-6 rounded-full border border-white/20 flex items-center justify-center text-primary transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-slate-400 text-sm leading-relaxed" style={{ fontFamily: 'DM Sans, sans-serif' }}>{item.a}</p>
                </details>
              );
            })}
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