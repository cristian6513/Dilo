import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, Sun, Moon, Sparkles } from 'lucide-react';
import PageMeta from '../components/PageMeta';
import SchemaOrg from '../components/SchemaOrg';
import { BLOG_POSTS } from '../data/blogPosts';

const CATEGORY_STYLES = {
  orange: { bg: 'bg-orange-500/10 dark:bg-orange-500/15', text: 'text-orange-600 dark:text-orange-400', border: 'border-orange-200 dark:border-orange-500/20' },
  pink:   { bg: 'bg-pink-500/10 dark:bg-pink-500/15',   text: 'text-pink-600 dark:text-pink-400',   border: 'border-pink-200 dark:border-pink-500/20' },
  blue:   { bg: 'bg-blue-500/10 dark:bg-blue-500/15',   text: 'text-blue-600 dark:text-blue-400',   border: 'border-blue-200 dark:border-blue-500/20' },
  green:  { bg: 'bg-emerald-500/10 dark:bg-emerald-500/15', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-200 dark:border-emerald-500/20' },
};

function CategoryBadge({ color, emoji, label }) {
  const s = CATEGORY_STYLES[color] || CATEGORY_STYLES.orange;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${s.bg} ${s.text} ${s.border}`}>
      {emoji} {label}
    </span>
  );
}

export default function BlogPage() {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('dilo_page_dark') === 'true'; } catch { return false; }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.setItem('dilo_page_dark', String(dark)); } catch {}
    return () => document.documentElement.classList.remove('dark');
  }, [dark]);

  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Blog de Dilo',
    description: 'Guías, comparativas y consejos para automatizar tu negocio con inteligencia artificial en Latinoamérica.',
    url: 'https://solodilo.cloud/blog',
    publisher: {
      '@type': 'Organization',
      name: 'Dilo',
      logo: { '@type': 'ImageObject', url: 'https://solodilo.cloud/dilo-icon-512.png' },
    },
    blogPost: BLOG_POSTS.map(p => ({
      '@type': 'BlogPosting',
      headline: p.title,
      description: p.description,
      url: `https://solodilo.cloud/blog/${p.slug}`,
      datePublished: p.publishedAt,
      dateModified: p.updatedAt,
      author: { '@type': 'Organization', name: p.author },
    })),
  };

  const [featured, ...rest] = BLOG_POSTS;

  return (
    <div className="min-h-screen bg-white dark:bg-[#0a0a0f] transition-colors duration-200" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <PageMeta
        title="Blog — Automatización e IA para negocios"
        description="Guías, comparativas y consejos para automatizar tu restaurante, salón, clínica o negocio con inteligencia artificial en Latinoamérica."
        canonical="https://solodilo.cloud/blog"
        ogTitle="Blog de Dilo — IA y automatización para negocios LATAM"
        ogDescription="Aprende cómo usar chatbots de IA para tomar pedidos, agendar citas y atender clientes 24/7."
      />
      <SchemaOrg schema={blogSchema} />

      {/* Header */}
      <header className="border-b border-slate-100 dark:border-white/5 sticky top-0 z-50 backdrop-blur-xl bg-white/80 dark:bg-[#0a0a0f]/80">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 group-hover:bg-orange-50 dark:group-hover:bg-orange-500/10 transition-colors">
              <ArrowLeft size={16} className="text-slate-500 dark:text-slate-400 group-hover:text-orange-500 transition-colors" />
            </div>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              <span className="text-orange-500">Dilo</span> · Blog
            </span>
          </Link>
          <button
            onClick={() => setDark(d => !d)}
            className="p-2 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 transition-colors"
            aria-label="Cambiar tema"
          >
            {dark
              ? <Sun size={15} className="text-amber-400" />
              : <Moon size={15} className="text-slate-500" />}
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-14">

        {/* Hero */}
        <div className="mb-14">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-orange-500 bg-orange-500/8 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 px-3 py-1.5 rounded-full mb-5">
            <Sparkles size={12} />
            Recursos para crecer
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight mb-4" style={{ fontFamily: "'Syne', sans-serif" }}>
            IA & Automatización<br />
            <span className="text-orange-500">para tu negocio</span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-lg max-w-lg leading-relaxed">
            Guías prácticas y comparativas para negocios en Latinoamérica.
          </p>
        </div>

        {/* Featured post — magazine style */}
        <Link to={`/blog/${featured.slug}`} className="group block mb-14">
          <div className="relative rounded-2xl overflow-hidden border border-slate-100 dark:border-white/5 hover:border-orange-200 dark:hover:border-orange-500/20 transition-all duration-300 hover:shadow-xl hover:shadow-orange-500/5 hover:-translate-y-0.5">
            {/* Accent bar */}
            <div className="h-1 w-full bg-gradient-to-r from-orange-500 to-amber-400" />
            <div className="p-8 md:p-10 bg-slate-50 dark:bg-white/[0.03]">
              <div className="flex items-center gap-3 mb-5">
                <CategoryBadge color={featured.categoryColor} emoji={featured.emoji} label={featured.category} />
                <span className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
                  <Clock size={11} /> {featured.readingTime}
                </span>
                <span className="text-xs bg-orange-500 text-white font-bold px-2 py-0.5 rounded-md">Destacado</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight mb-3 group-hover:text-orange-500 transition-colors" style={{ fontFamily: "'Syne', sans-serif" }}>
                {featured.title}
              </h2>
              <p className="text-slate-500 dark:text-slate-400 text-base max-w-2xl leading-relaxed mb-6">
                {featured.description}
              </p>
              <span className="inline-flex items-center gap-2 text-orange-500 font-semibold text-sm group-hover:gap-3 transition-all">
                Leer artículo <ArrowRight size={15} />
              </span>
            </div>
          </div>
        </Link>

        {/* Divider with label */}
        <div className="flex items-center gap-4 mb-8">
          <div className="flex-1 h-px bg-slate-100 dark:bg-white/5" />
          <span className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Todos los artículos</span>
          <div className="flex-1 h-px bg-slate-100 dark:bg-white/5" />
        </div>

        {/* Article grid */}
        <div className="grid md:grid-cols-3 gap-5 mb-16">
          {rest.map((post) => (
            <Link key={post.slug} to={`/blog/${post.slug}`} className="group block">
              <article className="h-full flex flex-col p-6 rounded-2xl border border-slate-100 dark:border-white/5 hover:border-orange-200 dark:hover:border-orange-500/20 bg-white dark:bg-white/[0.02] hover:bg-orange-50/30 dark:hover:bg-orange-500/5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-orange-500/5">
                <div className="flex items-center justify-between mb-4">
                  <CategoryBadge color={post.categoryColor} emoji={post.emoji} label={post.category} />
                  <span className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
                    <Clock size={10} /> {post.readingTime}
                  </span>
                </div>
                <h2 className="text-[15px] font-bold text-slate-800 dark:text-slate-100 leading-snug mb-3 group-hover:text-orange-500 transition-colors flex-1">
                  {post.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-500 leading-relaxed line-clamp-2 mb-4">
                  {post.description}
                </p>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-500 group-hover:gap-2.5 transition-all">
                  Leer <ArrowRight size={12} />
                </span>
              </article>
            </Link>
          ))}
        </div>

        {/* CTA banner */}
        <div className="relative rounded-2xl overflow-hidden p-10 text-center" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)' }}>
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 30% 50%, #f97316 0%, transparent 50%), radial-gradient(circle at 70% 50%, #f59e0b 0%, transparent 50%)' }} />
          <div className="relative z-10">
            <p className="text-xs font-bold uppercase tracking-widest text-orange-400 mb-3">¿Listo para empezar?</p>
            <h2 className="text-2xl font-extrabold text-white mb-3" style={{ fontFamily: "'Syne', sans-serif" }}>
              Crea tu chatbot con la tecnología de ChatGPT en minutos
            </h2>
            <p className="text-slate-400 mb-7 max-w-md mx-auto text-sm leading-relaxed">
              Sin tarjeta de crédito. Sin código. Tu negocio atendiendo clientes automáticamente hoy mismo.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-400 text-white font-bold px-6 py-3 rounded-xl transition-all hover:-translate-y-0.5 shadow-lg shadow-orange-500/30 text-sm"
            >
              Empezar gratis <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
