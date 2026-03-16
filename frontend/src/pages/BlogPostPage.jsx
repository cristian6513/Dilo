import React, { useState, useEffect } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowLeft, Clock, Calendar, ArrowRight, Sun, Moon } from 'lucide-react';
import PageMeta from '../components/PageMeta';
import SchemaOrg from '../components/SchemaOrg';
import { getBlogPost, getRelatedPosts } from '../data/blogPosts';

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

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });
}

function renderInlineMarkdown(text) {
  return text.replace(/\*\*(.*?)\*\*/g, (_, t) => `<strong class="font-semibold text-slate-800 dark:text-slate-100">${t}</strong>`);
}

function Section({ section, index }) {
  switch (section.type) {
    case 'intro':
      return (
        <div className="mb-8 space-y-4">
          {section.content.split('\n\n').map((p, i) => (
            <p
              key={i}
              className={i === 0
                ? 'text-lg md:text-xl leading-relaxed text-slate-700 dark:text-slate-200 font-medium'
                : 'text-base leading-relaxed text-slate-600 dark:text-slate-400'}
              dangerouslySetInnerHTML={{ __html: renderInlineMarkdown(p) }}
            />
          ))}
        </div>
      );

    case 'heading':
      return (
        <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white mt-12 mb-5 pb-3 border-b border-slate-100 dark:border-white/5" style={{ fontFamily: "'Syne', sans-serif" }}>
          {section.content}
        </h2>
      );

    case 'text':
      return (
        <div className="mb-6 space-y-3">
          {section.content.split('\n\n').map((p, i) => (
            <p
              key={i}
              className="text-base leading-relaxed text-slate-600 dark:text-slate-400"
              dangerouslySetInnerHTML={{ __html: renderInlineMarkdown(p) }}
            />
          ))}
        </div>
      );

    case 'list':
      return (
        <ul className="mb-6 space-y-2.5">
          {section.items.map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-base text-slate-600 dark:text-slate-400">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-orange-400 shrink-0" />
              <span dangerouslySetInnerHTML={{ __html: renderInlineMarkdown(item) }} />
            </li>
          ))}
        </ul>
      );

    case 'table':
      return (
        <div className="mb-8 overflow-x-auto rounded-xl border border-slate-200 dark:border-white/8">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-white/5 border-b border-slate-200 dark:border-white/8">
                {section.headers.map((h, i) => (
                  <th key={i} className="px-4 py-3 text-left font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap text-xs uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.rows.map((row, i) => (
                <tr key={i} className={`border-b border-slate-100 dark:border-white/5 last:border-0 ${i % 2 === 0 ? 'bg-white dark:bg-transparent' : 'bg-slate-50/50 dark:bg-white/[0.02]'}`}>
                  {row.map((cell, j) => (
                    <td
                      key={j}
                      className={`px-4 py-3 text-slate-600 dark:text-slate-400 ${j === 0 ? 'font-semibold text-slate-800 dark:text-slate-200' : ''}`}
                      dangerouslySetInnerHTML={{ __html: renderInlineMarkdown(cell) }}
                    />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case 'cta':
      return (
        <div className="my-10 relative rounded-2xl overflow-hidden p-8 text-center" style={{ background: 'linear-gradient(135deg, #ea580c 0%, #f59e0b 100%)' }}>
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, #fff 0%, transparent 60%)' }} />
          <p className="relative text-white font-bold text-lg mb-5">{section.content}</p>
          <Link
            to={section.link || '/'}
            className="relative inline-flex items-center gap-2 bg-white text-orange-600 font-bold text-sm px-6 py-3 rounded-xl hover:bg-orange-50 transition-all hover:-translate-y-0.5 shadow-lg"
          >
            Empezar gratis <ArrowRight size={15} />
          </Link>
        </div>
      );

    case 'internal_links':
      return (
        <div className="my-8 p-6 rounded-2xl border border-orange-200 dark:border-orange-500/20 bg-orange-50/50 dark:bg-orange-500/5">
          {section.heading && (
            <p className="text-xs font-bold uppercase tracking-widest text-orange-500 mb-4">{section.heading}</p>
          )}
          <div className="flex flex-col gap-3">
            {section.links.map((link, i) => (
              <Link
                key={i}
                to={link.to}
                className="group flex items-start gap-3 p-3 rounded-xl bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 hover:border-orange-300 dark:hover:border-orange-500/30 hover:shadow-sm transition-all"
              >
                <ArrowRight size={15} className="mt-0.5 text-orange-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 group-hover:text-orange-500 transition-colors">{link.label}</p>
                  {link.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-500 mt-0.5">{link.description}</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      );

    default:
      return null;
  }
}

export default function BlogPostPage() {
  const { slug } = useParams();
  const post = getBlogPost(slug);
  const related = getRelatedPosts(slug, 3);

  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('dilo_page_dark') === 'true'; } catch { return false; }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.setItem('dilo_page_dark', String(dark)); } catch {}
    return () => document.documentElement.classList.remove('dark');
  }, [dark]);

  if (!post) return <Navigate to="/blog" replace />;

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    url: `https://solodilo.cloud/blog/${post.slug}`,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: { '@type': 'Organization', name: post.author, url: 'https://solodilo.cloud' },
    publisher: {
      '@type': 'Organization',
      name: 'Dilo',
      logo: { '@type': 'ImageObject', url: 'https://solodilo.cloud/dilo-icon-512.png' },
    },
    image: `https://solodilo.cloud${post.coverImage}`,
    inLanguage: 'es',
    keywords: post.tags.join(', '),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: 'https://solodilo.cloud/' },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://solodilo.cloud/blog' },
      { '@type': 'ListItem', position: 3, name: post.title, item: `https://solodilo.cloud/blog/${post.slug}` },
    ],
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0a0a0f] transition-colors duration-200" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <PageMeta
        title={post.title}
        description={post.description}
        canonical={`https://solodilo.cloud/blog/${post.slug}`}
        ogTitle={post.title}
        ogDescription={post.description}
        ogImage={`https://solodilo.cloud${post.coverImage}`}
      />
      <SchemaOrg schema={articleSchema} />
      <SchemaOrg schema={breadcrumbSchema} />

      {/* Header */}
      <header className="border-b border-slate-100 dark:border-white/5 sticky top-0 z-50 backdrop-blur-xl bg-white/80 dark:bg-[#0a0a0f]/80">
        <div className="max-w-3xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link to="/blog" className="flex items-center gap-2.5 group">
            <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 group-hover:bg-orange-50 dark:group-hover:bg-orange-500/10 transition-colors">
              <ArrowLeft size={16} className="text-slate-500 dark:text-slate-400 group-hover:text-orange-500 transition-colors" />
            </div>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 hidden sm:block">
              <span className="text-orange-500">Dilo</span> · Blog
            </span>
          </Link>
          <button
            onClick={() => setDark(d => !d)}
            className="p-2 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 transition-colors"
            aria-label="Cambiar tema"
          >
            {dark ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} className="text-slate-500" />}
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12">

        {/* Article header */}
        <header className="mb-10">
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <CategoryBadge color={post.categoryColor} emoji={post.emoji} label={post.category} />
            <span className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
              <Clock size={11} /> {post.readingTime} de lectura
            </span>
            <span className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
              <Calendar size={11} /> {formatDate(post.publishedAt)}
            </span>
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white leading-tight mb-5" style={{ fontFamily: "'Syne', sans-serif" }}>
            {post.title}
          </h1>

          <p className="text-base text-slate-500 dark:text-slate-400 leading-relaxed border-l-2 border-orange-400 pl-4">
            {post.description}
          </p>
        </header>

        {/* Cover image */}
        <div className="mb-10 rounded-2xl overflow-hidden border border-slate-100 dark:border-white/5 bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-500/5 dark:to-amber-500/5 flex items-center justify-center h-52">
          <img
            src={post.coverImage}
            alt={post.title}
            className="h-44 object-contain drop-shadow-xl"
          />
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-10">
          {post.tags.map(tag => (
            <span key={tag} className="text-xs px-3 py-1 rounded-full bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-500 border border-slate-200 dark:border-white/5">
              #{tag}
            </span>
          ))}
        </div>

        {/* Content */}
        <article>
          {post.sections.map((section, i) => (
            <Section key={i} section={section} index={i} />
          ))}
        </article>

        {/* Author / updated */}
        <div className="mt-10 pt-6 border-t border-slate-100 dark:border-white/5 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-orange-500 flex items-center justify-center text-white text-xs font-bold">D</div>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{post.author}</span>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Actualizado: {formatDate(post.updatedAt)}
          </p>
        </div>

        {/* Related posts */}
        {related.length > 0 && (
          <section className="mt-14">
            <div className="flex items-center gap-4 mb-6">
              <div className="flex-1 h-px bg-slate-100 dark:bg-white/5" />
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Seguir leyendo</span>
              <div className="flex-1 h-px bg-slate-100 dark:bg-white/5" />
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              {related.map(p => (
                <Link key={p.slug} to={`/blog/${p.slug}`} className="group block">
                  <div className="p-4 rounded-xl border border-slate-100 dark:border-white/5 hover:border-orange-200 dark:hover:border-orange-500/20 bg-white dark:bg-white/[0.02] hover:bg-orange-50/30 dark:hover:bg-orange-500/5 transition-all duration-200 hover:-translate-y-0.5">
                    <span className="text-xl mb-2.5 block">{p.emoji}</span>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 leading-snug group-hover:text-orange-500 transition-colors line-clamp-3 mb-2">
                      {p.title}
                    </p>
                    <span className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
                      <Clock size={10} /> {p.readingTime}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
