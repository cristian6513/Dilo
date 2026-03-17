#!/usr/bin/env node
/**
 * prerender.mjs — Static HTML generation for SEO-critical routes
 *
 * Generates pre-rendered HTML files for blog and FAQ routes so that
 * AI crawlers (GPTBot, PerplexityBot, ClaudeBot) can read the full
 * content without executing JavaScript.
 *
 * Strategy: nginx `try_files $uri $uri/ /index.html` serves
 * dist/blog/slug/index.html directly when the file exists.
 * React hydrates on top for interactive users.
 *
 * Runs automatically after build: "postbuild": "node scripts/prerender.mjs"
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, '../dist');
const BASE_URL = 'https://solodilo.cloud';

// ── Guard: must run after vite build ────────────────────────────
if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('❌ dist/index.html not found. Run `vite build` first.');
  process.exit(1);
}

// ── Import static data (pure ESM — no browser globals) ──────────
const { BLOG_POSTS } = await import('../src/data/blogPosts.js');
const { FAQ_DATA } = await import('../src/data/faqData.js');

const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf-8');

// ── HTML helpers ─────────────────────────────────────────────────
function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Convert **bold** markdown to <strong> (after escaping) */
function boldToHtml(str) {
  return esc(str).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
}

/** Convert blog post sections array to a plain HTML string */
function sectionsToHtml(sections) {
  return sections.map(s => {
    if (s.type === 'intro' || s.type === 'text') {
      return s.content
        .split('\n\n')
        .map(p => p.trim())
        .filter(Boolean)
        .map(p => `<p>${esc(p)}</p>`)
        .join('');
    }
    if (s.type === 'heading') {
      return `<h2>${esc(s.content)}</h2>`;
    }
    if (s.type === 'list') {
      return `<ul>${s.items.map(i => `<li>${boldToHtml(i)}</li>`).join('')}</ul>`;
    }
    if (s.type === 'table') {
      const head = s.headers.map(h => `<th>${esc(h)}</th>`).join('');
      const body = s.rows
        .map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`)
        .join('');
      return `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
    }
    return ''; // skip: cta, internal_links
  }).filter(Boolean).join('\n');
}

/**
 * Inject pre-rendered content and meta tags into the Vite HTML template.
 * Produces an HTML file that:
 *   - Has correct <title> and <meta name="description"> for the route
 *   - Has a <link rel="canonical"> pointing to the canonical URL
 *   - Has JSON-LD schema blocks injected before </head>
 *   - Has the article/content injected inside <div id="root"> for crawlers
 */
function inject(html, { title, description, canonical, schemas, body }) {
  // Replace <title>
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);

  // Replace <meta name="description" ...> (handles multi-line attrs)
  html = html.replace(
    /<meta name="description"[\s\S]*?>/,
    `<meta name="description" content="${esc(description)}" />`
  );

  // Remove existing canonical, OG and Twitter tags to avoid duplicates
  html = html.replace(/<link rel="canonical"[^>]*>/g, '');
  html = html.replace(/<link rel="alternate"[^>]*>/g, '');
  html = html.replace(/<meta property="og:[^"]*"[^>]*>/g, '');
  html = html.replace(/<meta name="twitter:[^"]*"[^>]*>/g, '');

  // Inject canonical + OG + JSON-LD schemas before </head>
  const headInjection = [
    `<link rel="canonical" href="${canonical}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:image" content="${BASE_URL}/og-image.webp" />`,
    `<meta property="og:image:width" content="629" />`,
    `<meta property="og:image:height" content="629" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    ...schemas.map(s => `<script type="application/ld+json">${JSON.stringify(s)}</script>`),
  ].join('\n');

  html = html.replace('</head>', `${headInjection}\n</head>`);

  // Inject pre-rendered body inside #root for crawler readability
  if (body) {
    html = html.replace(
      '<div id="root"></div>',
      `<div id="root"><div data-prerendered="true">${body}</div></div>`
    );
  }

  return html;
}

/** Write file to dist, creating parent dirs as needed */
function write(routePath, html) {
  const dir = path.join(DIST, routePath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf-8');
  console.log(`  ✅ /${routePath}`);
}

// ── /blog — Blog index ───────────────────────────────────────────
function renderBlogIndex() {
  const body = `
    <article>
      <h1>Blog — Chatbots IA para Negocios en Latinoamérica</h1>
      <p>Guías, tutoriales y comparativas sobre automatización con inteligencia artificial en WhatsApp, Telegram y la web.</p>
      <ul>
        ${BLOG_POSTS.map(p => `
          <li>
            <article>
              <h2><a href="/blog/${p.slug}">${esc(p.title)}</a></h2>
              <p>${esc(p.description)}</p>
              <time datetime="${p.publishedAt}">${p.publishedAt}</time>
            </article>
          </li>
        `).join('')}
      </ul>
    </article>`;

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Blog Dilo',
    url: `${BASE_URL}/blog`,
    description: 'Guías sobre chatbots de IA para negocios latinoamericanos',
    publisher: { '@type': 'Organization', name: 'Dilo', url: BASE_URL },
    blogPost: BLOG_POSTS.map(p => ({
      '@type': 'BlogPosting',
      headline: p.title,
      url: `${BASE_URL}/blog/${p.slug}`,
      datePublished: p.publishedAt,
    })),
  };

  const html = inject(template, {
    title: 'Blog — Automatización y Chatbots IA para Negocios | Dilo',
    description: 'Guías y tutoriales sobre cómo automatizar tu negocio con chatbots de IA en WhatsApp, Telegram y la web. Tips para restaurantes, salones, clínicas y servicios.',
    canonical: `${BASE_URL}/blog`,
    schemas: [schema],
    body,
  });

  write('blog', html);
}

// ── /blog/:slug — Individual blog posts ──────────────────────────
function renderBlogPost(post) {
  const content = sectionsToHtml(post.sections);
  const body = `
    <article>
      <header>
        <h1>${esc(post.title)}</h1>
        <p>${esc(post.description)}</p>
        <time datetime="${post.publishedAt}">Publicado: ${post.publishedAt}</time>
        ${post.updatedAt && post.updatedAt !== post.publishedAt
          ? `<time datetime="${post.updatedAt}">Actualizado: ${post.updatedAt}</time>`
          : ''}
      </header>
      ${content}
    </article>`;

  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.description,
      author: { '@type': 'Organization', name: 'Equipo Dilo' },
      datePublished: post.publishedAt,
      dateModified: post.updatedAt || post.publishedAt,
      image: `${BASE_URL}${post.coverImage}`,
      url: `${BASE_URL}/blog/${post.slug}`,
      publisher: {
        '@type': 'Organization',
        name: 'Dilo',
        logo: { '@type': 'ImageObject', url: `${BASE_URL}/dilo-icon-512.png` },
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': `${BASE_URL}/blog/${post.slug}`,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: BASE_URL },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${BASE_URL}/blog` },
        { '@type': 'ListItem', position: 3, name: post.title, item: `${BASE_URL}/blog/${post.slug}` },
      ],
    },
  ];

  const html = inject(template, {
    title: `${post.title} | Dilo`,
    description: post.description,
    canonical: `${BASE_URL}/blog/${post.slug}`,
    schemas,
    body,
  });

  write(`blog/${post.slug}`, html);
}

// ── /faq — FAQ page ──────────────────────────────────────────────
function renderFaq() {
  const body = `
    <article>
      <h1>Preguntas Frecuentes — Dilo Chatbot IA</h1>
      ${FAQ_DATA.map(group => `
        <section>
          <h2>${esc(group.group)}</h2>
          <dl>
            ${group.items.map(item => `
              <dt>${esc(item.q)}</dt>
              <dd>${esc(item.a)}</dd>
            `).join('')}
          </dl>
        </section>
      `).join('')}
    </article>`;

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_DATA.flatMap(g =>
      g.items.map(item => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      }))
    ),
  };

  const html = inject(template, {
    title: 'Preguntas Frecuentes — Dilo Chatbot IA | Planes, WhatsApp y más',
    description: '¿Tienes dudas sobre Dilo? Respondemos las preguntas más comunes sobre planes, precios, WhatsApp, Telegram, seguridad y más.',
    canonical: `${BASE_URL}/faq`,
    schemas: [schema],
    body,
  });

  write('faq', html);
}

// ── Main ─────────────────────────────────────────────────────────
console.log('\n🚀 Prerendering static routes...\n');
renderBlogIndex();
BLOG_POSTS.forEach(renderBlogPost);
renderFaq();
console.log(`\n✨ Prerender complete — ${2 + BLOG_POSTS.length} pages generated.\n`);
