import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Search, ChevronDown, Sun, Moon } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';
import SchemaOrg from '../components/SchemaOrg';

const FAQ_DATA = [
  {
    group: 'General',
    items: [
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
    ],
  },
  {
    group: 'Planes y facturación',
    items: [
      {
        q: '¿Necesito tarjeta de crédito para crear una cuenta?',
        a: 'No. El plan de prueba es completamente gratis y no requiere datos de pago. Solo necesitarás una tarjeta cuando decidas actualizar a un plan de pago.',
      },
      {
        q: '¿Cuántos productos puedo tener en el plan gratuito?',
        a: 'Hasta 15 productos en el plan de prueba. A partir del plan Básico los productos son ilimitados.',
      },
      {
        q: '¿Cuántas conversaciones incluye el plan gratuito?',
        a: '500 conversaciones en total. A diferencia de los planes pagos, estas 500 NO se renuevan cada mes. Una vez agotadas, necesitas actualizar a un plan de pago para seguir usando el chatbot.',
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
      {
        q: '¿Puedo pausar mi suscripción temporalmente?',
        a: 'Puedes cancelar en cualquier momento y el plan activo se mantiene hasta que venza el período pagado. Al volver, solo debes reactivar el plan y todos tus datos siguen intactos.',
      },
    ],
  },
  {
    group: 'Personalización y marca',
    items: [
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
    ],
  },
  {
    group: 'Operaciones y pedidos',
    items: [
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
        q: '¿Qué diferencia hay entre un pedido, una cita y una cotización?',
        a: 'Pedido: el cliente selecciona productos para recoger o domicilio. Cita: el cliente agenda fecha y hora para un servicio (peluquería, médico, etc.). Cotización/Lead: el cliente solicita información o presupuesto sin compromiso de compra inmediata.',
      },
      {
        q: '¿Puedo cambiar el estado de un pedido o cita desde el panel?',
        a: 'Sí. En el tablero de operaciones puedes mover cada pedido o cita por sus estados (Pendiente → Confirmado → En proceso → Completado) con un solo clic.',
      },
      {
        q: '¿Puedo configurar el horario de atención del bot?',
        a: 'Sí. Configuras horarios por día de la semana. Fuera de horario el bot informa cuándo vuelve a atender y puede seguir respondiendo preguntas generales.',
      },
      {
        q: '¿Puedo tener varios negocios con una sola cuenta?',
        a: 'Sí. Desde el panel puedes gestionar múltiples negocios, cada uno con su propio catálogo, bot, canales y estadísticas. Cada negocio tiene su propio plan y mensajes independientes.',
      },
      {
        q: '¿Hay soporte humano si tengo problemas?',
        a: 'Sí. Todos los planes incluyen soporte por correo. El plan Enterprise tiene soporte prioritario VIP. También puedes abrir un ticket directamente desde tu panel de administración.',
      },
    ],
  },
  {
    group: 'Canales y técnico',
    items: [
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
    ],
  },
];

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
