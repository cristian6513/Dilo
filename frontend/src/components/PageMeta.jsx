/**
 * PageMeta — Metadata dinámico por ruta
 * Usa el soporte nativo de React 19 para hoist <title>/<meta> al <head>.
 *
 * Uso:
 *   <PageMeta title="Iniciar Sesión" description="..." noindex />
 */
export default function PageMeta({
  title,
  description,
  noindex = false,
  canonical,
  ogTitle,
  ogDescription,
  ogImage = 'https://solodilo.cloud/og-image.webp',
  ogImageWidth = '629',
  ogImageHeight = '629',
}) {
  const BASE = 'Dilo';
  const fullTitle = title ? `${title} — ${BASE}` : `${BASE} — Chatbot IA para Restaurantes, Citas y Negocios`;
  const fullDesc = description || 'Dilo es tu asistente IA 24/7. Cotiza, toma pedidos, agenda citas y responde preguntas automáticamente.';
  const robots = noindex ? 'noindex, nofollow' : 'index, follow';

  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={fullDesc} />
      <meta name="robots" content={robots} />
      {canonical && <link rel="canonical" href={canonical} />}
      {!noindex && (
        <>
          <meta property="og:title" content={ogTitle || fullTitle} />
          <meta property="og:description" content={ogDescription || fullDesc} />
          <meta property="og:image" content={ogImage} />
          <meta property="og:image:width" content={ogImageWidth} />
          <meta property="og:image:height" content={ogImageHeight} />
          <meta property="og:type" content="website" />
          {canonical && <meta property="og:url" content={canonical} />}
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content={ogTitle || fullTitle} />
          <meta name="twitter:description" content={ogDescription || fullDesc} />
          <meta name="twitter:image" content={ogImage} />
        </>
      )}
    </>
  );
}
