import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Search, ChevronDown, Sun, Moon } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';
import SchemaOrg from '../components/SchemaOrg';
import { FAQ_DATA } from '../data/faqData';

function FAQItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden transition-all duration-200">
      <button
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors"
        onClick={() => setOpen(o => !o)}
      >
        <span className="font-semibold text-slate-800 dark:text-slate-100 text-sm leading-snug">{q}</span>
        <ChevronDown
          size={18}
          className="shrink-0 text-slate-400 dark:text-slate-500 transition-transform duration-200"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
        />
      </button>
      {open && (
        <div className="px-5 pb-4 bg-white dark:bg-slate-800 border-t border-slate-100 dark:border-slate-700">
          <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed pt-3">{a}</p>
        </div>
      )}
    </div>
  );
}

export default function FAQPage() {
  const [query, setQuery] = useState('');
  const [activeGroup, setActiveGroup] = useState('Todos');
  const [dark, setDark] = useState(() => { try { return localStorage.getItem('dilo_page_dark') === 'true'; } catch { return false; } });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.setItem('dilo_page_dark', String(dark)); } catch {}
    return () => document.documentElement.classList.remove('dark');
  }, [dark]);

  const groups = ['Todos', ...FAQ_DATA.map(g => g.group)];

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return FAQ_DATA.map(group => ({
      ...group,
      items: group.items.filter(item =>
        (activeGroup === 'Todos' || group.group === activeGroup) &&
        (!q || item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q))
      ),
    })).filter(group => group.items.length > 0);
  }, [query, activeGroup]);

  const totalVisible = filtered.reduce((acc, g) => acc + g.items.length, 0);

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_DATA.flatMap(group =>
      group.items.map(item => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      }))
    ),
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 font-sans transition-colors duration-200">
      <PageMeta
        title="Preguntas Frecuentes — Dilo"
        description="Resuelve todas tus dudas sobre Dilo: planes, WhatsApp, Telegram, pedidos, citas, pagos y más."
        canonical="https://solodilo.cloud/faq"
      />
      <SchemaOrg schema={faqSchema} />

      {/* Header */}
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-50 transition-colors duration-200">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link to="/">
              <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-full hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
              </div>
            </Link>
            <span className="font-bold text-slate-800 dark:text-white">Dilo · Ayuda</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 dark:text-slate-500 hidden sm:block">{totalVisible} respuestas</span>
            <button onClick={() => setDark(d => !d)} className="p-2 rounded-full bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors" title="Cambiar tema">
              {dark ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-slate-500" />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        {/* Hero */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-3">
            Preguntas frecuentes
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-lg max-w-xl mx-auto">
            Todo lo que necesitas saber sobre Dilo. Si no encuentras tu respuesta, el bot de abajo puede ayudarte.
          </p>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Busca una pregunta..."
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-400/50 focus:border-orange-400 transition-all"
          />
        </div>

        {/* Category pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          {groups.map(g => (
            <button
              key={g}
              onClick={() => setActiveGroup(g)}
              className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all border"
              style={activeGroup === g
                ? { backgroundColor: '#f97316', color: '#fff', borderColor: '#f97316' }
                : dark
                  ? { backgroundColor: '#1e293b', color: '#94a3b8', borderColor: '#334155' }
                  : { backgroundColor: '#fff', color: '#64748b', borderColor: '#e2e8f0' }
              }
            >
              {g}
            </button>
          ))}
        </div>

        {/* Questions */}
        {filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-400 dark:text-slate-500">
            <p className="text-lg font-semibold mb-1">No encontramos resultados</p>
            <p className="text-sm">Intenta con otras palabras o pregúntale al bot de soporte.</p>
          </div>
        ) : (
          filtered.map(group => (
            <div key={group.group} className="mb-10">
              <h2 className="text-xs font-bold uppercase tracking-widest text-orange-500 mb-4">{group.group}</h2>
              <div className="space-y-3">
                {group.items.map((item, i) => (
                  <FAQItem key={i} q={item.q} a={item.a} />
                ))}
              </div>
            </div>
          ))
        )}

        {/* CTA bot + email */}
        <div className="mt-12 grid sm:grid-cols-2 gap-4">
          <div className="p-6 rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 border border-orange-100 dark:border-orange-800/30 text-center flex flex-col items-center">
            <p className="font-bold text-slate-800 dark:text-white mb-1">¿No encontraste lo que buscabas?</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Nuestro asistente IA responde en segundos.</p>
            <Link
              to="/#demo"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-bold transition-all hover:brightness-110"
              style={{ backgroundColor: '#f97316' }}
            >
              Hablar con el asistente
            </Link>
          </div>
          <div className="p-6 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center flex flex-col items-center">
            <p className="font-bold text-slate-800 dark:text-white mb-1">¿Tu duda es más específica?</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Escríbenos al correo y te respondemos personalmente.</p>
            <a
              href="mailto:contacto@solodilo.cloud"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 dark:bg-slate-700 text-white text-sm font-bold transition-all hover:bg-slate-700 dark:hover:bg-slate-600"
            >
              contacto@solodilo.cloud
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
