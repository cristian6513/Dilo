import React, { useState, useEffect } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowLeft, Clock, Calendar, ArrowRight, Sun, Moon } from 'lucide-react';
import PageMeta from '../components/PageMeta';
import SchemaOrg from '../components/SchemaOrg';
import { getBlogPost, getRelatedPosts } from '../data/blogPosts';

const CATEGORY_STYLES = {
  orange: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  pink:   'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300',
  blue:   'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  green:  'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
};

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });
}

function renderInlineMarkdown(text) {
  // Bold: **text**
  return text.replace(/\*\*(.*?)\*\*/g, (_, t) => `<strong>${t}</strong>`);
}

function Section({ section }) {
  switch (section.type) {
    case 'intro':
      return (
        <div className="mb-8">
          {section.content.split('\n\n').map((p, i) => (
            <p key={i} className="text-slate-600 dark:text-slate-300 text-lg leading-relaxed mb-4 first:text-xl first:font-medium first:text-slate-700 dark:first:text-slate-200"
              dangerouslySetInnerHTML={{ __html: renderInlineMarkdown(p) }}
            />
          ))}
        </div>
      );
    case 'heading':
      return (
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mt-10 mb-4">
          {section.content}
        </h2>
      );
    case 'text':
      return (
        <div className="mb-6">
          {section.content.split('\n\n').map((p, i) => (
            <p key={i} className="text-slate-600 dark:text-slate-300 leading-relaxed mb-4"
              dangerouslySetInnerHTML={{ __html: renderInlineMarkdown(p) }}
            />
          ))}
        </div>
      );
    case 'list':
      return (
        <ul className="mb-6 space-y-2">
          {section.items.map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-slate-600 dark:text-slate-300">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-orange-400 shrink-0" />
              <span dangerouslySetInnerHTML={{ __html: renderInlineMarkdown(item) }} />
            </li>
          ))}
        </ul>
      );
    case 'table':
      return (
        <div className="mb-8 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-700">
                {section.headers.map((h, i) => (
                  <th key={i} className="px-4 py-3 text-left font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.rows.map((row, i) => (
                <tr key={i} className="border-t border-slate-100 dark:border-slate-700 odd:bg-white dark:odd:bg-slate-800 even:bg-slate-50 dark:even:bg-slate-750">
                  {row.map((cell, j) => (
                    <td key={j} className={`px-4 py-3 text-slate-600 dark:text-slate-300 ${j === 0 ? 'font-semibold text-slate-700 dark:text-slate-200' : ''}`}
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
        <div className="my-10 p-8 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-center">
          <p className="text-white font-bold text-lg mb-4">{section.content}</p>
          <Link
            to={section.link || '/'}
            className="inline-flex items-center gap-2 bg-white text-orange-600 font-bold text-sm px-6 py-3 rounded-xl hover:bg-orange-50 transition-colors"
          >
            Empezar gratis <ArrowRight size={16} />
          </Link>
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

  const introText = post.sections.find(s => s.type === 'intro')?.content?.slice(0, 160) || post.description;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 font-sans transition-colors duration-200">
      <PageMeta
        title={post.title}
        description={post.description}
        canonical={`https://solodilo.cloud/blog/${post.slug}`}
        ogTitle={post.title}
        ogDescription={post.description}
        ogImage={`https://solodilo.cloud${post.coverImage}`}
      />
      <SchemaOrg schema={articleSchema} />

      {/* Header */}
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-50 transition-colors duration-200">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link to="/blog">
              <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-full hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
              </div>
            </Link>
            <span className="font-bold text-slate-800 dark:text-white hidden sm:block">Dilo · Blog</span>
          </div>
          <button
            onClick={() => setDark(d => !d)}
            className="p-2 rounded-full bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
          >
            {dark ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-slate-500" />}
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12">
        {/* Meta */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${CATEGORY_STYLES[post.categoryColor]}`}>
            {post.emoji} {post.category}
          </span>
          <span className="flex items-center gap-1 text-xs text-slate-400">
            <Clock size={12} /> {post.readingTime} de lectura
          </span>
          <span className="flex items-center gap-1 text-xs text-slate-400">
            <Calendar size={12} /> {formatDate(post.publishedAt)}
          </span>
        </div>

        {/* Title */}
        <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white leading-tight mb-6">
          {post.title}
        </h1>

        {/* Cover */}
        <div className="mb-8 rounded-2xl overflow-hidden bg-gradient-to-br from-orange-100 to-amber-50 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center h-48">
          <img
            src={post.coverImage}
            alt={post.title}
            className="h-40 object-contain drop-shadow-lg"
          />
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-10">
          {post.tags.map(tag => (
            <span key={tag} className="text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
              #{tag}
            </span>
          ))}
        </div>

        {/* Divider */}
        <hr className="border-slate-200 dark:border-slate-700 mb-10" />

        {/* Content */}
        <article className="prose-slate max-w-none">
          {post.sections.map((section, i) => (
            <Section key={i} section={section} />
          ))}
        </article>

        {/* Updated date */}
        <p className="mt-8 text-xs text-slate-400 dark:text-slate-500">
          Última actualización: {formatDate(post.updatedAt)} · Por {post.author}
        </p>

        <hr className="border-slate-200 dark:border-slate-700 my-10" />

        {/* Related posts */}
        {related.length > 0 && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-orange-500 mb-6">
              Artículos relacionados
            </h2>
            <div className="grid sm:grid-cols-3 gap-4">
              {related.map(p => (
                <Link key={p.slug} to={`/blog/${p.slug}`} className="group block">
                  <div className="p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                    <span className="text-xl mb-2 block">{p.emoji}</span>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 leading-snug group-hover:text-orange-500 transition-colors line-clamp-3">
                      {p.title}
                    </p>
                    <p className="mt-2 text-xs text-slate-400 flex items-center gap-1">
                      <Clock size={10} /> {p.readingTime}
                    </p>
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
