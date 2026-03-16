import React from 'react';
import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ArrowRight, Check, Star, Clock, Zap, Sun, Moon } from 'lucide-react';
import PageMeta from '../../components/PageMeta';
import SchemaOrg from '../../components/SchemaOrg';

/**
 * Plantilla reutilizable para landing pages por industria.
 * Recibe un objeto `industry` con todo el contenido específico.
 */
export default function IndustryLandingPage({ industry }) {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('dilo_page_dark') === 'true'; } catch { return false; }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.setItem('dilo_page_dark', String(dark)); } catch {}
    return () => document.documentElement.classList.remove('dark');
  }, [dark]);

  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: industry.metaTitle,
      description: industry.metaDescription,
      url: `https://solodilo.cloud${industry.path}`,
      publisher: {
        '@type': 'Organization',
        name: 'Dilo',
        url: 'https://solodilo.cloud',
        logo: { '@type': 'ImageObject', url: 'https://solodilo.cloud/dilo-icon-512.png' },
      },
      mainEntity: {
        '@type': 'SoftwareApplication',
        name: 'Dilo',
        applicationCategory: 'BusinessApplication',
        description: industry.metaDescription,
        offers: { '@type': 'Offer', price: '59000', priceCurrency: 'COP' },
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: `Cómo configurar Dilo para ${industry.categoryLabel || industry.metaTitle}`,
      description: `Configura tu chatbot IA en 5 minutos para automatizar respuestas y pedidos.`,
      step: (industry.steps || []).map((step, i) => ({
        '@type': 'HowToStep',
        position: i + 1,
        name: step.title,
        text: step.description,
      })),
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 font-sans transition-colors duration-200">
      <PageMeta
        title={industry.metaTitle}
        description={industry.metaDescription}
        canonical={`https://solodilo.cloud${industry.path}`}
        ogTitle={industry.metaTitle}
        ogDescription={industry.metaDescription}
      />
      <SchemaOrg schema={schema} />

      {/* Header */}
      <header className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-700 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-slate-800 dark:text-white">
            <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-orange-500 to-red-500 flex items-center justify-center">
              <span className="text-white text-xs font-black">D</span>
            </div>
            Dilo
          </Link>
          <div className="flex items-center gap-4">
            <button onClick={() => setDark(d => !d)} className="p-2 rounded-full bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
              {dark ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} className="text-slate-500" />}
            </button>
            <Link to="/" className="hidden sm:inline-flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm px-4 py-2 rounded-xl transition-colors">
              Empezar gratis <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="bg-gradient-to-b from-white to-slate-50 dark:from-slate-800 dark:to-slate-900 pt-16 pb-20 px-6">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 text-xs font-bold px-3 py-1.5 rounded-full mb-6 border border-orange-100 dark:border-orange-800/30">
              {industry.emoji} {industry.categoryLabel}
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white leading-tight mb-5 tracking-tight">
              {industry.headline}
            </h1>
            <p className="text-lg text-slate-500 dark:text-slate-400 max-w-2xl mx-auto mb-8 leading-relaxed">
              {industry.subheadline}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/"
                className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold px-7 py-3.5 rounded-2xl transition-all shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:-translate-y-0.5"
              >
                Empezar gratis <ArrowRight size={16} />
              </Link>
              <Link to="/#demo" className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white font-semibold text-sm transition-colors">
                Ver demo en vivo →
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-400">Sin tarjeta de crédito · Listo en 5 minutos</p>
          </div>
        </section>

        {/* Stats */}
        <section className="py-10 px-6 border-y border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <div className="max-w-4xl mx-auto grid grid-cols-3 gap-6 text-center">
            {industry.stats.map((s, i) => (
              <div key={i}>
                <p className="text-3xl font-extrabold text-orange-500 mb-1">{s.value}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Problem → Solution */}
        <section className="py-16 px-6">
          <div className="max-w-4xl mx-auto">
            <div className="grid md:grid-cols-2 gap-8">
              {/* Problem */}
              <div className="p-7 rounded-2xl bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-800/20">
                <p className="text-xs font-bold uppercase tracking-widest text-red-400 mb-4">Sin Dilo</p>
                <ul className="space-y-3">
                  {industry.problems.map((p, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-400">
                      <span className="mt-0.5 text-red-400 shrink-0">✗</span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
              {/* Solution */}
              <div className="p-7 rounded-2xl bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-800/20">
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-500 mb-4">Con Dilo</p>
                <ul className="space-y-3">
                  {industry.solutions.map((s, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-400">
                      <Check size={15} className="mt-0.5 text-emerald-500 shrink-0" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="py-16 px-6 bg-white dark:bg-slate-800">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <p className="text-xs font-bold uppercase tracking-widest text-orange-500 mb-3">Funcionalidades</p>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Todo lo que necesitas para {industry.categoryLabel.toLowerCase()}
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-5">
              {industry.features.map((f, i) => (
                <div key={i} className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-orange-200 dark:hover:border-orange-800/40 transition-colors">
                  <span className="text-2xl mb-3 block">{f.icon}</span>
                  <h3 className="font-bold text-slate-800 dark:text-white text-sm mb-1">{f.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{f.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-16 px-6">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-10">
              <p className="text-xs font-bold uppercase tracking-widest text-orange-500 mb-3">Cómo funciona</p>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Configúralo en 5 minutos
              </h2>
            </div>
            <div className="space-y-4">
              {industry.steps.map((step, i) => (
                <div key={i} className="flex items-start gap-4 p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <div className="w-8 h-8 rounded-full bg-orange-500 text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                    {i + 1}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 dark:text-white text-sm">{step.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing CTA */}
        <section className="py-16 px-6 bg-gradient-to-br from-slate-900 to-slate-800">
          <div className="max-w-2xl mx-auto text-center">
            <div className="flex items-center justify-center gap-1 mb-4">
              {[...Array(5)].map((_, i) => <Star key={i} size={16} className="text-amber-400 fill-amber-400" />)}
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white mb-3">
              {industry.ctaHeadline}
            </h2>
            <p className="text-slate-400 mb-8 leading-relaxed">
              {industry.ctaSubtext}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/"
                className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold px-7 py-3.5 rounded-2xl transition-all shadow-lg shadow-orange-500/30 hover:-translate-y-0.5"
              >
                Empezar gratis <ArrowRight size={16} />
              </Link>
              <Link to="/#pricing" className="text-slate-400 hover:text-white text-sm font-medium transition-colors">
                Ver precios →
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Desde $59.000 COP/mes · Sin contrato · Cancela cuando quieras
            </p>
          </div>
        </section>

        {/* Related blog */}
        {industry.relatedPost && (
          <section className="py-12 px-6 border-t border-slate-200 dark:border-slate-700">
            <div className="max-w-3xl mx-auto flex items-center justify-between gap-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-orange-500 mb-1">Del blog</p>
                <p className="font-bold text-slate-800 dark:text-white leading-snug">{industry.relatedPost.title}</p>
              </div>
              <Link
                to={`/blog/${industry.relatedPost.slug}`}
                className="shrink-0 inline-flex items-center gap-2 text-sm font-bold text-orange-500 hover:text-orange-600 transition-colors"
              >
                Leer <ArrowRight size={14} />
              </Link>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-slate-200 dark:border-slate-700 text-center">
        <p className="text-xs text-slate-400">
          © 2026 Dilo ·{' '}
          <Link to="/" className="hover:text-orange-500 transition-colors">Inicio</Link>
          {' · '}
          <Link to="/blog" className="hover:text-orange-500 transition-colors">Blog</Link>
          {' · '}
          <Link to="/legal/terminos" className="hover:text-orange-500 transition-colors">Legal</Link>
        </p>
      </footer>
    </div>
  );
}
