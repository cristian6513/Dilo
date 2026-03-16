import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, Sun, Moon } from 'lucide-react';
import { useEffect } from 'react';
import PageMeta from '../components/PageMeta';
import SchemaOrg from '../components/SchemaOrg';
import { BLOG_POSTS } from '../data/blogPosts';

const CATEGORY_STYLES = {
  orange: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  pink:   'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300',
  blue:   'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  green:  'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
};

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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 font-sans transition-colors duration-200">
      <PageMeta
        title="Blog — Automatización e IA para negocios"
        description="Guías, comparativas y consejos para automatizar tu restaurante, salón, clínica o negocio con inteligencia artificial en Latinoamérica."
        canonical="https://solodilo.cloud/blog"
        ogTitle="Blog de Dilo — IA y automatización para negocios LATAM"
        ogDescription="Aprende cómo usar chatbots de IA para tomar pedidos, agendar citas y atender clientes 24/7."
      />
      <SchemaOrg schema={blogSchema} />

      {/* Header */}
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-50 transition-colors duration-200">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link to="/">
              <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-full hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
              </div>
            </Link>
            <span className="font-bold text-slate-800 dark:text-white">Dilo · Blog</span>
          </div>
          <button
            onClick={() => setDark(d => !d)}
            className="p-2 rounded-full bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
          >
            {dark ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-slate-500" />}
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        {/* Hero */}
        <div className="text-center mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-orange-500 mb-3">Blog</p>
          <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
            Automatización e IA para tu negocio
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-lg max-w-xl mx-auto">
            Guías, comparativas y consejos para crecer con inteligencia artificial en Latinoamérica.
          </p>
        </div>

        {/* Featured post */}
        <Link to={`/blog/${featured.slug}`} className="group block mb-12">
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-orange-500 to-amber-500 p-8 md:p-12 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1">
            <div className="absolute inset-0 bg-black/10" />
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-2xl">{featured.emoji}</span>
                <span className="text-xs font-bold uppercase tracking-widest text-white/80">{featured.category}</span>
                <span className="text-white/50">·</span>
                <span className="flex items-center gap-1 text-xs text-white/70">
                  <Clock size={12} /> {featured.readingTime}
                </span>
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-white mb-3 leading-tight group-hover:underline decoration-white/50 underline-offset-4">
                {featured.title}
              </h2>
              <p className="text-white/80 text-base max-w-2xl mb-6 leading-relaxed">
                {featured.description}
              </p>
              <div className="inline-flex items-center gap-2 bg-white text-orange-600 font-bold text-sm px-5 py-2.5 rounded-xl hover:bg-orange-50 transition-colors">
                Leer artículo <ArrowRight size={16} />
              </div>
            </div>
          </div>
        </Link>

        {/* Rest of posts */}
        <div className="grid md:grid-cols-3 gap-6">
          {rest.map(post => (
            <Link key={post.slug} to={`/blog/${post.slug}`} className="group block">
              <article className="h-full bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                <div className="p-6 flex flex-col h-full">
                  <div className="flex items-center justify-between mb-4">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${CATEGORY_STYLES[post.categoryColor]}`}>
                      {post.emoji} {post.category}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-slate-400">
                      <Clock size={11} /> {post.readingTime}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-800 dark:text-white leading-snug mb-3 group-hover:text-orange-500 transition-colors line-clamp-3">
                    {post.title}
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed flex-1 line-clamp-3">
                    {post.description}
                  </p>
                  <div className="mt-4 flex items-center gap-1 text-orange-500 text-sm font-semibold">
                    Leer <ArrowRight size={14} />
                  </div>
                </div>
              </article>
            </Link>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-16 text-center p-10 rounded-3xl bg-gradient-to-br from-slate-800 to-slate-900 dark:from-slate-700 dark:to-slate-800">
          <p className="text-xs font-bold uppercase tracking-widest text-orange-400 mb-3">¿Listo para empezar?</p>
          <h2 className="text-2xl font-extrabold text-white mb-3">
            Crea tu chatbot de IA gratis hoy
          </h2>
          <p className="text-slate-400 mb-6 max-w-md mx-auto">
            Sin tarjeta de crédito. Sin código. En 5 minutos tu negocio atiende clientes automáticamente.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white font-bold text-sm transition-all hover:brightness-110"
            style={{ backgroundColor: '#f97316' }}
          >
            Empezar gratis <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    </div>
  );
}
