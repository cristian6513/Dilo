/**
 * Blog posts data — artículos SEO para DILO
 * Cada post tiene slug único, metadata SEO y contenido estructurado.
 */

export const BLOG_POSTS = [
  {
    slug: 'chatbot-whatsapp-restaurante',
    title: 'Cómo automatizar tu restaurante con WhatsApp e Inteligencia Artificial',
    description: 'Descubre cómo los restaurantes en Latinoamérica están usando chatbots de IA en WhatsApp para tomar pedidos automáticamente, reducir errores y atender 24/7 sin contratar más personal.',
    category: 'Restaurantes',
    categoryColor: 'orange',
    emoji: '🍔',
    readingTime: '5 min',
    publishedAt: '2026-03-10',
    updatedAt: '2026-03-16',
    author: 'Equipo Dilo',
    coverImage: '/Dilo_atareado.webp',
    tags: ['WhatsApp', 'Restaurantes', 'Automatización', 'IA'],
    sections: [
      {
        type: 'intro',
        content: `Tomar pedidos por WhatsApp parece simple al principio. Un cliente escribe, tú respondes, anotas el pedido en papel o en un chat y lo mandas a cocina. Pero cuando el restaurante crece, ese proceso se convierte en un caos: mensajes sin responder, pedidos equivocados, empleados distraídos y clientes frustrados.

Los restaurantes que ya adoptaron chatbots de IA en WhatsApp reportan hasta un 60% menos de errores en pedidos y atienden el doble de clientes con el mismo equipo. Aquí te explicamos cómo funciona y cómo puedes implementarlo en tu negocio hoy mismo.`,
      },
      {
        type: 'heading',
        content: '¿Por qué WhatsApp y no otra aplicación?',
      },
      {
        type: 'text',
        content: `WhatsApp tiene más de 2.000 millones de usuarios activos en el mundo y es la app de mensajería número uno en toda Latinoamérica. En Colombia, México, Argentina y Chile, más del 80% de la población la usa a diario. Tus clientes ya la tienen instalada — no necesitan descargar nada nuevo.

Esto lo convierte en el canal perfecto para automatizar pedidos: el cliente escribe desde donde ya está, de la manera que ya conoce, y el bot maneja el resto.`,
      },
      {
        type: 'heading',
        content: 'Qué hace un chatbot de IA para restaurantes',
      },
      {
        type: 'list',
        items: [
          '**Muestra el menú completo** con precios y descripciones, disponible 24/7',
          '**Toma el pedido** con lenguaje natural — el cliente escribe "una pizza grande sin cebolla" y el bot lo entiende',
          '**Confirma detalles** de entrega: recoge en el local o domicilio con dirección',
          '**Calcula el total** automáticamente y lo muestra antes de confirmar',
          '**Registra el pedido** en tu panel de operaciones en tiempo real',
          '**Responde preguntas frecuentes** como horarios, ingredientes, métodos de pago',
        ],
      },
      {
        type: 'heading',
        content: 'El antes y el después: caso real',
      },
      {
        type: 'text',
        content: `Imagina un restaurante de comida rápida en Bogotá que recibe 80 pedidos al día por WhatsApp. Sin automatización:

- 1 empleado dedicado exclusivamente a responder mensajes
- Promedio de 8 minutos de espera por respuesta en hora pico
- 12% de pedidos con algún error (ingrediente incorrecto, dirección mal anotada)
- El restaurante cierra a las 10pm — pedidos tardíos se pierden

Con un chatbot de IA en WhatsApp:

- El bot responde en menos de 3 segundos, sin importar la hora
- Los errores en pedidos caen al 2% (el cliente confirma todo antes de enviar)
- Los pedidos llegan directamente al tablero Kanban de cocina
- El restaurante puede atender pedidos hasta medianoche sin personal extra`,
      },
      {
        type: 'heading',
        content: '¿Cuánto cuesta implementarlo?',
      },
      {
        type: 'text',
        content: `Con plataformas como Dilo, el costo de un chatbot de IA para WhatsApp empieza desde $116.000 COP al mes (plan PRO). Comparado con el salario de un empleado dedicado a tomar pedidos (mínimo $1.300.000 COP/mes en Colombia), el retorno de inversión es inmediato.

Y lo mejor: la configuración tarda menos de 5 minutos. Subes tu menú, configuras el horario y activas el bot desde el panel — sin código ni conocimientos técnicos.`,
      },
      {
        type: 'heading',
        content: 'Cómo empezar hoy',
      },
      {
        type: 'list',
        items: [
          'Crea una cuenta gratuita en Dilo (sin tarjeta de crédito)',
          'Sube tu menú en texto o PDF — la IA lo procesa automáticamente',
          'Configura tus horarios de atención y zona de domicilios',
          'Conecta tu canal preferido: web embed, Telegram o WhatsApp Business (beta)',
          'Comparte el enlace o QR con tus clientes y listo',
        ],
      },
      {
        type: 'internal_links',
        heading: '¿Tienes un restaurante?',
        links: [
          { label: 'Ver Dilo para Restaurantes →', to: '/para-restaurantes', description: 'Landing page específica con todo lo que necesitas saber' },
          { label: 'Cómo crear un chatbot en 5 minutos →', to: '/blog/crear-chatbot-sin-programar', description: 'Guía paso a paso sin conocimientos técnicos' },
        ],
      },
      {
        type: 'cta',
        content: 'Prueba Dilo gratis y automatiza tu restaurante hoy',
        link: '/',
      },
    ],
  },

  {
    slug: 'chatbot-salon-belleza-citas',
    title: 'Chatbot para salones de belleza: agenda citas automáticamente y sin llamadas',
    description: 'Aprende cómo los salones de belleza y spas están eliminando las llamadas perdidas y los olvidos de citas usando chatbots de IA que agendan, confirman y recuerdan automáticamente.',
    category: 'Belleza',
    categoryColor: 'pink',
    emoji: '💅',
    readingTime: '4 min',
    publishedAt: '2026-03-12',
    updatedAt: '2026-03-16',
    author: 'Equipo Dilo',
    coverImage: '/Dilo_saludando.webp',
    tags: ['Salones de Belleza', 'Citas', 'Automatización', 'IA'],
    sections: [
      {
        type: 'intro',
        content: `Una peluquería o salón de belleza promedio pierde entre 15% y 20% de sus citas por no-shows — clientes que agendan y no llegan. Y otra buena parte se pierde por algo más frustrante aún: llamadas que no se contestan, mensajes de WhatsApp que quedan en "visto" y clientes que terminan yendo a la competencia.

Un chatbot de IA cambia eso completamente. Agenda, confirma y recuerda — sin que nadie en tu equipo tenga que tocar el teléfono.`,
      },
      {
        type: 'heading',
        content: 'El problema real de los salones de belleza',
      },
      {
        type: 'text',
        content: `La mayoría de salones gestionan sus citas de una de estas formas: libreta de papel, agenda en el teléfono, o grupos de WhatsApp. Todas tienen el mismo problema: dependen de que alguien las administre activamente.

Cuando estás en medio de un corte, no puedes contestar el teléfono. Cuando son las 11pm, el cliente que quiere agendar para el sábado no tiene a nadie que le responda. Y cuando tienes 5 mensajes de WhatsApp esperando respuesta, es fácil que uno se quede sin contestar.`,
      },
      {
        type: 'heading',
        content: 'Qué hace un chatbot de IA para salones',
      },
      {
        type: 'list',
        items: [
          '**Muestra los servicios y precios** disponibles en cualquier momento',
          '**Pregunta la fecha y hora** preferida y verifica disponibilidad en tu agenda',
          '**Valida que el día esté abierto** según tus horarios configurados',
          '**Confirma la cita** y la registra en tu tablero de operaciones',
          '**Responde preguntas** como "¿cuánto dura un balayage?" o "¿aceptan pagos en efectivo?"',
          '**Atiende en cualquier canal**: web, WhatsApp o Telegram',
        ],
      },
      {
        type: 'heading',
        content: 'Ventajas frente a otros sistemas de agendamiento',
      },
      {
        type: 'text',
        content: `Existen plataformas de agendamiento como Calendly o Acuity Scheduling. Son buenas herramientas, pero tienen una limitación: el cliente tiene que ir a una página externa, escoger una franja horaria en una grilla y llenar un formulario. Es un proceso que se siente frío y desconectado.

Con un chatbot conversacional, la experiencia es completamente diferente: el cliente escribe "quiero hacerme las uñas el viernes en la tarde" y el bot le responde de forma natural, verifica la disponibilidad y confirma la cita en la misma conversación. Sin salir de WhatsApp. Sin formularios. Sin fricción.`,
      },
      {
        type: 'heading',
        content: 'Resultados que puedes esperar',
      },
      {
        type: 'list',
        items: [
          'Reducción del 70% en llamadas y mensajes manuales que gestionar',
          'Citas agendadas fuera de horario — el bot trabaja 24/7',
          'Menos no-shows porque el cliente confirma activamente la cita',
          'Más tiempo para dedicarte a tus clientes en el salón',
        ],
      },
      {
        type: 'heading',
        content: 'Cómo configurarlo en 5 minutos',
      },
      {
        type: 'list',
        items: [
          'Crea tu negocio en Dilo y selecciona la categoría "Belleza & Estética"',
          'Agrega tus servicios con nombre, precio y duración aproximada',
          'Configura tus horarios de lunes a domingo',
          'Comparte el enlace o widget con tus clientes',
          'Las citas aparecen en tu tablero en tiempo real',
        ],
      },
      {
        type: 'internal_links',
        heading: '¿Tienes un salón de belleza o spa?',
        links: [
          { label: 'Ver Dilo para Salones de Belleza →', to: '/para-salones-de-belleza', description: 'Todo lo que Dilo puede hacer por tu salón' },
          { label: 'Cómo crear tu chatbot en 5 minutos →', to: '/blog/crear-chatbot-sin-programar', description: 'Guía paso a paso sin conocimientos técnicos' },
        ],
      },
      {
        type: 'cta',
        content: 'Automatiza tu agenda hoy — empieza gratis',
        link: '/',
      },
    ],
  },

  {
    slug: 'dilo-vs-manychat-latinoamerica',
    title: 'Dilo vs ManyChat: ¿Cuál es mejor para negocios en Latinoamérica?',
    description: 'Comparamos Dilo y ManyChat en precio, facilidad de uso, idioma, canales y soporte para negocios pequeños en Colombia, México y el resto de Latinoamérica. ¿Cuál te conviene?',
    category: 'Comparativas',
    categoryColor: 'blue',
    emoji: '⚖️',
    readingTime: '6 min',
    publishedAt: '2026-03-14',
    updatedAt: '2026-03-16',
    author: 'Equipo Dilo',
    coverImage: '/Dilo_documentacion.webp',
    tags: ['Comparativa', 'ManyChat', 'Chatbots', 'Latinoamérica'],
    sections: [
      {
        type: 'intro',
        content: `Si estás buscando un chatbot para tu negocio en Latinoamérica, probablemente has escuchado de ManyChat. Es una de las plataformas más conocidas del mundo para automatización de mensajes. Pero ¿es realmente la mejor opción para un restaurante en Medellín, una peluquería en Ciudad de México o una clínica en Santiago?

En esta comparativa analizamos Dilo y ManyChat en los aspectos que más importan para negocios pequeños y medianos en la región.`,
      },
      {
        type: 'heading',
        content: 'Resumen rápido',
      },
      {
        type: 'table',
        headers: ['Aspecto', 'Dilo', 'ManyChat'],
        rows: [
          ['Idioma principal', 'Español nativo', 'Inglés (con traducción parcial)'],
          ['Precio mínimo', '$59.000 COP/mes (~$14 USD)', '$15 USD/mes'],
          ['Configuración', '5 minutos, sin código', 'Curva de aprendizaje media-alta'],
          ['Inteligencia Artificial', 'IA conversacional incluida', 'Reglas + IA básica (add-on extra)'],
          ['WhatsApp', 'Incluido en PRO', 'Incluido'],
          ['Telegram', 'Incluido en PRO', 'No disponible'],
          ['Pagos LATAM (Wompi, etc.)', 'Sí (Colombia)', 'No nativo'],
          ['Soporte en español', 'Sí', 'Limitado'],
          ['Curva de aprendizaje', 'Muy baja', 'Media'],
        ],
      },
      {
        type: 'heading',
        content: 'Precio: ¿cuánto cuesta realmente cada uno?',
      },
      {
        type: 'text',
        content: `ManyChat tiene un plan gratuito limitado y sus planes pagos empiezan en $15 USD/mes (~$62.000 COP). A medida que creces, el precio sube según el número de contactos — algo que puede volverse costoso rápidamente para negocios con muchos clientes frecuentes.

Dilo tiene un modelo basado en mensajes por mes (no en contactos), lo que lo hace más predecible para negocios con base de clientes establecida. El plan Básico cuesta $59.000 COP/mes y el PRO $116.000 COP/mes, con la moneda local ya incluida en el sistema de pagos (Wompi para Colombia).`,
      },
      {
        type: 'heading',
        content: 'Inteligencia Artificial: la diferencia clave',
      },
      {
        type: 'text',
        content: `Aquí está la diferencia más importante. ManyChat funciona principalmente con flujos de conversación basados en reglas: el bot sigue un árbol de decisiones predefinido. Si el cliente escribe algo que no está en el árbol, el bot no sabe qué hacer.

Dilo usa IA conversacional de última generación combinada con RAG (Retrieval-Augmented Generation) para entender lenguaje natural en contexto. El cliente puede escribir "quiero lo mismo de la semana pasada" o "¿tienen algo sin gluten?" y el bot entiende, responde con precisión y cierra la venta. No hay flujos que configurar — el bot aprende del catálogo y las reglas que tú defines en minutos.`,
      },
      {
        type: 'heading',
        content: '¿Para quién es mejor cada uno?',
      },
      {
        type: 'text',
        content: `**ManyChat es mejor si:**
- Tienes un equipo de marketing con experiencia técnica
- Necesitas automatizaciones muy complejas con muchas bifurcaciones
- Tu negocio es principalmente e-commerce internacional
- Ya tienes experiencia con herramientas de automatización

**Dilo es mejor si:**
- Eres un negocio pequeño o mediano en Latinoamérica
- Quieres estar funcionando en minutos, no semanas
- Necesitas IA real que entienda lenguaje natural en español
- Tienes un restaurante, salón, clínica, hotel o negocio de servicios
- Quieres pagar en pesos colombianos sin complicaciones de conversión`,
      },
      {
        type: 'heading',
        content: 'Conclusión',
      },
      {
        type: 'text',
        content: `ManyChat es una herramienta poderosa, pero está diseñada principalmente para marketers angloparlantes con experiencia técnica. Para un pequeño negocio en Latinoamérica que quiere automatizar pedidos, citas o consultas de forma rápida y en español, Dilo es la opción más directa, asequible y fácil de implementar.`,
      },
      {
        type: 'internal_links',
        heading: 'Conoce más sobre Dilo',
        links: [
          { label: 'Cómo crear tu chatbot en 5 minutos →', to: '/blog/crear-chatbot-sin-programar', description: 'Guía práctica paso a paso para cualquier negocio' },
          { label: 'Chatbot para WhatsApp — caso restaurantes →', to: '/blog/chatbot-whatsapp-restaurante', description: 'Un ejemplo real de automatización con WhatsApp' },
        ],
      },
      {
        type: 'cta',
        content: 'Prueba Dilo gratis — sin tarjeta de crédito',
        link: '/',
      },
    ],
  },

  {
    slug: 'crear-chatbot-sin-programar',
    title: 'Cómo crear un chatbot con IA para tu negocio en 5 minutos (sin programar)',
    description: 'Guía paso a paso para crear tu propio chatbot de inteligencia artificial sin ningún conocimiento técnico. Ideal para restaurantes, salones, clínicas y cualquier pequeño negocio en Latinoamérica.',
    category: 'Guías',
    categoryColor: 'green',
    emoji: '🚀',
    readingTime: '4 min',
    publishedAt: '2026-03-15',
    updatedAt: '2026-03-16',
    author: 'Equipo Dilo',
    coverImage: '/Dilo_graficas.webp',
    tags: ['Tutorial', 'Sin código', 'Guía', 'IA'],
    sections: [
      {
        type: 'intro',
        content: `Hace cinco años, tener un chatbot con inteligencia artificial requería un equipo de desarrolladores, miles de dólares y meses de trabajo. Hoy, cualquier dueño de negocio puede tener uno funcionando en menos de 5 minutos — con IA conversacional de última generación — sin ningún conocimiento técnico.

Esta guía te muestra exactamente cómo hacerlo, paso a paso.`,
      },
      {
        type: 'heading',
        content: '¿Qué necesitas para empezar?',
      },
      {
        type: 'list',
        items: [
          'Un correo electrónico',
          'El menú, catálogo o lista de servicios de tu negocio (en texto o PDF)',
          'Tu horario de atención',
          '5 minutos libres',
        ],
      },
      {
        type: 'heading',
        content: 'Paso 1: Crea tu cuenta (1 minuto)',
      },
      {
        type: 'text',
        content: `Entra a solodilo.cloud y haz clic en "Empezar Gratis". Solo necesitas tu correo y una contraseña. No se pide tarjeta de crédito para el plan de prueba.

Una vez dentro, verás el asistente de configuración rápida (Magic Setup) que te guía en todo el proceso.`,
      },
      {
        type: 'heading',
        content: 'Paso 2: Describe tu negocio (1 minuto)',
      },
      {
        type: 'text',
        content: `El asistente te hace 3 preguntas:

1. ¿Cuál es el nombre de tu negocio?
2. ¿En qué categoría está? (Restaurante, Salud, Belleza, Hospedaje, Servicios, etc.)
3. ¿Cuál es tu zona horaria?

Con eso, Dilo configura el tono y el flujo del bot automáticamente según tu tipo de negocio.`,
      },
      {
        type: 'heading',
        content: 'Paso 3: Sube tu catálogo o menú (2 minutos)',
      },
      {
        type: 'text',
        content: `Puedes agregar tus productos o servicios de tres formas:

**Opción A — PDF:** Sube el PDF de tu menú o catálogo y la IA extrae automáticamente los nombres, precios y descripciones.

**Opción B — Texto:** Pega tu menú en texto plano y el sistema lo procesa.

**Opción C — Manual:** Agrega cada producto uno a uno con nombre, precio, descripción e imagen (disponible en plan PRO).

Para la mayoría de negocios, la opción A o B tarda menos de 2 minutos.`,
      },
      {
        type: 'heading',
        content: 'Paso 4: Configura horarios y reglas (1 minuto)',
      },
      {
        type: 'text',
        content: `Define qué días y en qué horario atiendes. El bot usará esta información para:

- Informar a los clientes cuándo estás abierto
- No agendar citas fuera de tu horario
- Ofrecer alternativas cuando estás cerrado

Opcionalmente puedes agregar "Reglas del negocio": políticas de cancelación, zonas de domicilio, alergenos, etc. El bot las seguirá automáticamente.`,
      },
      {
        type: 'heading',
        content: 'Paso 5: Activa y comparte',
      },
      {
        type: 'text',
        content: `Una vez configurado, tu chatbot está listo. Tienes tres formas de compartirlo con tus clientes:

1. **Enlace directo** — compártelo por redes sociales o WhatsApp
2. **Código QR** — imprímelo y ponlo en tu local o menú físico
3. **Widget para tu web** — un snippet de una línea que pegas en tu página y aparece el chat flotante

Para WhatsApp y Telegram, ve a la sección de "Canales" en tu panel y sigue las instrucciones para conectar tu número o bot.`,
      },
      {
        type: 'heading',
        content: '¿Qué pasa si un cliente pregunta algo que el bot no sabe?',
      },
      {
        type: 'text',
        content: `El bot está entrenado con toda la información que tú le diste: tu catálogo, horarios y reglas. Si un cliente pregunta algo fuera de eso (por ejemplo, un servicio que no ofreces), el bot responde honestamente que no tiene esa información y sugiere contactar directamente al negocio.

Puedes mejorar el bot en cualquier momento agregando más productos, reglas o base de conocimiento desde tu panel.`,
      },
      {
        type: 'internal_links',
        heading: '¿Qué tipo de negocio tienes?',
        links: [
          { label: 'Dilo para Restaurantes →', to: '/para-restaurantes', description: 'Automatiza pedidos por WhatsApp' },
          { label: 'Dilo para Salones de Belleza →', to: '/para-salones-de-belleza', description: 'Agenda citas sin llamadas ni olvidos' },
          { label: 'Dilo para Clínicas →', to: '/para-clinicas', description: 'Gestiona citas médicas automáticamente' },
          { label: 'Dilo para Servicios Profesionales →', to: '/para-servicios-profesionales', description: 'Cotizaciones y agenda para profesionales' },
          { label: 'Dilo para Tiendas →', to: '/para-tiendas', description: 'Vende más por WhatsApp con catálogo automático' },
        ],
      },
      {
        type: 'cta',
        content: 'Crea tu chatbot gratis ahora — 5 minutos y listo',
        link: '/',
      },
    ],
  },

  {
    slug: 'chatbot-tienda-ventas-whatsapp',
    title: 'Cómo vender más en tu tienda usando WhatsApp e Inteligencia Artificial',
    description: 'Descubre cómo papelerías, boutiques, jugueterías y tiendas de todo tipo están usando chatbots de IA para mostrar su catálogo, tomar pedidos y gestionar domicilios automáticamente por WhatsApp.',
    category: 'Tiendas',
    categoryColor: 'emerald',
    emoji: '🛍️',
    readingTime: '5 min',
    publishedAt: '2026-03-18',
    updatedAt: '2026-03-18',
    author: 'Equipo Dilo',
    coverImage: '/Dilo_atareado.webp',
    tags: ['Tiendas', 'Retail', 'WhatsApp', 'Ventas', 'Automatización'],
    sections: [
      {
        type: 'intro',
        content: `Cada día, cientos de clientes potenciales envían mensajes a tiendas por WhatsApp preguntando precios, disponibilidad o cómo hacer un pedido. Y cada día, muchos de esos mensajes quedan sin responder — porque el dueño está atendiendo en caja, porque llegó fuera de horario, o simplemente porque no hay personal suficiente para contestar todo.

El resultado es siempre el mismo: el cliente compra en otro lugar.

Los chatbots de IA están cambiando eso. Una papelería en Medellín, una boutique en Ciudad de México o una juguetería en Lima pueden tener un asistente virtual que muestra el catálogo, responde preguntas sobre tallas y disponibilidad, y toma pedidos — las 24 horas, sin que el dueño tenga que hacer nada.`,
      },
      {
        type: 'heading',
        content: '¿Por qué WhatsApp es el canal ideal para vender?',
      },
      {
        type: 'text',
        content: `En Latinoamérica, WhatsApp no es solo una app de mensajes — es el canal de ventas más natural y masivo que existe. La mayoría de tus clientes ya lo usan a diario. No necesitan descargar nada, no necesitan registrarse en ningún lado.

Cuando un cliente puede escribir "¿tienen la camiseta talla M en negro?" y recibir una respuesta en 3 segundos con precio y disponibilidad, la probabilidad de que compre es mucho mayor que si tiene que esperar hasta que tú puedas contestar.`,
      },
      {
        type: 'heading',
        content: 'Qué puede hacer un chatbot de IA para tu tienda',
      },
      {
        type: 'list',
        items: [
          '**Muestra tu catálogo completo** con precios y descripciones, disponible 24/7',
          '**Responde preguntas sobre variantes** — tallas, colores, modelos — según lo que tengas configurado',
          '**Toma pedidos a domicilio o para recoger** sin que tú tengas que intervenir',
          '**Registra cada pedido** automáticamente en tu panel de operaciones',
          '**Responde fuera de horario** — informa cuándo vuelves a atender y toma el pedido igual',
          '**Funciona en WhatsApp, Telegram y tu web** desde una sola configuración',
        ],
      },
      {
        type: 'heading',
        content: 'Ejemplo real: papelería con 40 productos',
      },
      {
        type: 'text',
        content: `Imagina una papelería escolar con 40 productos — cuadernos, lapiceros, mochilas, kits escolares. Sin automatización, cada consulta requiere que el dueño revise el inventario, busque el precio y responda manualmente. Con 30 clientes consultando al día, eso son 2-3 horas diarias solo respondiendo mensajes.

Con un chatbot de IA:

- El cliente escribe "¿tienen mochilas?" y el bot muestra las opciones con precio
- Si pregunta "¿qué colores tienen?", el bot responde con las variantes del catálogo
- El cliente dice "quiero una mochila azul, a domicilio" y el bot registra el pedido con la dirección
- El dueño recibe la notificación y prepara el envío — sin haber escrito un solo mensaje`,
      },
      {
        type: 'heading',
        content: 'Diferencias clave según el tipo de tienda',
      },
      {
        type: 'table',
        headers: ['Tipo de tienda', 'El bot pregunta', 'El bot no pregunta'],
        rows: [
          ['Ropa / Boutique', 'Talla, color (si están en catálogo)', '—'],
          ['Papelería', '—', 'Solo cantidad y domicilio/recogida'],
          ['Juguetería', '—', 'Solo cantidad y domicilio/recogida'],
          ['Perfumería', 'Tamaño en ml (si hay variantes)', '—'],
          ['Electrónica', 'Modelo, capacidad (si están en catálogo)', '—'],
        ],
      },
      {
        type: 'text',
        content: `La clave es el catálogo: el bot solo pregunta variantes que tú hayas definido en la descripción del producto. Si dices "Camiseta — disponible en S, M, L, XL", el bot pregunta la talla. Si no hay variantes, va directo al pedido. Sin preguntas innecesarias que frustren al cliente.`,
      },
      {
        type: 'heading',
        content: '¿Cuánto cuesta y cómo se configura?',
      },
      {
        type: 'text',
        content: `Con Dilo, tienes una versión gratuita para probar sin tarjeta de crédito. El plan que habilita WhatsApp y Telegram empieza desde $116.000 COP al mes — mucho menos de lo que cuesta un empleado de medio tiempo dedicado a responder mensajes.

La configuración es simple:

1. Crea tu negocio en Dilo y elige la categoría "Tienda / Retail"
2. Sube tu lista de productos — en texto o PDF, la IA lo extrae automáticamente
3. Define si haces domicilios y en qué zona
4. Conecta tu WhatsApp Business o comparte el enlace de tu tienda digital
5. Listo — tu catálogo está disponible para todos tus clientes

No necesitas saber programar, ni contratar a nadie. El chatbot aprende tu catálogo y empieza a vender desde el primer día.`,
      },
      {
        type: 'internal_links',
        heading: '¿Tienes una tienda o negocio de productos?',
        links: [
          { label: 'Ver Dilo para Tiendas →', to: '/para-tiendas', description: 'Todo lo que necesita tu tienda para vender en automático' },
          { label: 'Cómo crear tu chatbot en 5 minutos →', to: '/blog/crear-chatbot-sin-programar', description: 'Guía paso a paso sin conocimientos técnicos' },
          { label: 'Dilo vs ManyChat →', to: '/blog/dilo-vs-manychat-latinoamerica', description: '¿Cuál es mejor para negocios en LATAM?' },
        ],
      },
      {
        type: 'cta',
        content: 'Prueba Dilo gratis y empieza a vender en automático hoy',
        link: '/',
      },
    ],
  },
];

export function getBlogPost(slug) {
  return BLOG_POSTS.find(p => p.slug === slug) || null;
}

export function getRelatedPosts(currentSlug, limit = 3) {
  return BLOG_POSTS.filter(p => p.slug !== currentSlug).slice(0, limit);
}
