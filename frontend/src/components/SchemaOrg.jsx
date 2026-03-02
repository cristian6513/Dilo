/**
 * SchemaOrg — Inyecta JSON-LD estructurado en el DOM para Google.
 * Acepta un schema object o un array de schemas (múltiples bloques).
 * Los crawlers leen <script type="application/ld+json"> desde cualquier
 * parte del DOM, no requiere estar en <head>.
 */
export default function SchemaOrg({ schema }) {
  const schemas = Array.isArray(schema) ? schema : [schema];
  return (
    <>
      {schemas.map((s, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }}
        />
      ))}
    </>
  );
}
