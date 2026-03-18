import React from 'react';
import IndustryLandingPage from './IndustryLandingPage';

// ─── RESTAURANTES ───────────────────────────────────────────
const restauranteData = {
  path: '/para-restaurantes',
  emoji: '🍔',
  categoryLabel: 'Restaurantes',
  metaTitle: 'Chatbot IA para Restaurantes — Toma Pedidos por WhatsApp Automáticamente',
  metaDescription: 'Automatiza los pedidos de tu restaurante con un chatbot de IA en WhatsApp, Telegram y tu web. Sin personal extra, sin errores, disponible 24/7. Prueba gratis.',
  headline: 'Tu restaurante toma pedidos solo — las 24 horas',
  subheadline: 'Un chatbot de IA atiende a tus clientes en WhatsApp, Telegram y tu web. Toma pedidos, confirma entregas y actualiza el tablero de cocina — sin que nadie tenga que contestar un mensaje.',
  stats: [
    { value: '< 3s', label: 'Tiempo de respuesta al cliente' },
    { value: '60%', label: 'Menos errores en pedidos' },
    { value: '24/7', label: 'Atención sin personal extra' },
  ],
  problems: [
    'Pedidos equivocados por mala anotación',
    'Mensajes de WhatsApp sin responder en hora pico',
    'Un empleado dedicado solo a tomar pedidos',
    'Sin atención fuera del horario del restaurante',
    'Clientes frustrados que se van a la competencia',
  ],
  solutions: [
    'El cliente confirma su pedido antes de enviarlo — cero errores',
    'El bot responde en segundos, a cualquier hora',
    'Tu equipo se enfoca en cocinar, no en contestar mensajes',
    'Pedidos hasta medianoche sin costo adicional',
    'Experiencia rápida y profesional que fideliza',
  ],
  features: [
    { icon: '🛒', title: 'Pedidos automáticos', description: 'El cliente escribe lo que quiere en lenguaje natural y el bot lo entiende perfectamente.' },
    { icon: '📍', title: 'Domicilio o recogida', description: 'Pide la dirección exacta y la ubicación GPS para domicilios. Calcula distancias automáticamente.' },
    { icon: '📋', title: 'Panel Kanban en vivo', description: 'Cada pedido llega a tu tablero de operaciones en tiempo real — Pendiente, En proceso, Listo.' },
    { icon: '🕐', title: 'Horarios automáticos', description: 'Fuera de horario informa cuándo vuelve a abrir. Nunca más pedidos que no puedes cumplir.' },
    { icon: '🍽️', title: 'Menú inteligente', description: 'Sube tu menú en PDF o texto y la IA lo aprende en segundos.' },
    { icon: '📲', title: 'WhatsApp + Web + Telegram', description: 'Un bot, tres canales. Atiende donde ya están tus clientes.' },
  ],
  steps: [
    { title: 'Crea tu negocio en Dilo', description: 'Selecciona "Restaurante", escribe el nombre y zona horaria. 1 minuto.' },
    { title: 'Sube tu menú', description: 'Pega tu menú en texto o sube el PDF. La IA extrae precios y descripciones automáticamente.' },
    { title: 'Configura horarios y zona de domicilios', description: 'Días, horarios de apertura y radio de entrega — el bot los respeta siempre.' },
    { title: 'Comparte el enlace o QR', description: 'Ponlo en tus redes, en la mesa o conecta tu WhatsApp Business. Listo.' },
  ],
  ctaHeadline: '¿Cuántos pedidos perdiste la semana pasada por no contestar a tiempo?',
  ctaSubtext: 'Dilo los atiende todos — sin errores, sin esperas, sin personal extra. Empieza gratis hoy.',
  relatedPost: {
    slug: 'chatbot-whatsapp-restaurante',
    title: 'Cómo automatizar tu restaurante con WhatsApp e Inteligencia Artificial',
  },
};

// ─── SALONES DE BELLEZA ─────────────────────────────────────
const bellezaData = {
  path: '/para-salones-de-belleza',
  emoji: '💅',
  categoryLabel: 'Salones de Belleza',
  metaTitle: 'Chatbot IA para Salones de Belleza — Agenda Citas Automáticamente',
  metaDescription: 'Automatiza el agendamiento de citas en tu peluquería, spa o salón de belleza. El chatbot atiende por WhatsApp 24/7, valida disponibilidad y confirma la cita al instante.',
  headline: 'Tu salón agenda citas solo — sin llamadas ni mensajes pendientes',
  subheadline: 'Un chatbot de IA agenda, confirma y recuerda citas automáticamente en WhatsApp y tu web. Tus clientes reservan a cualquier hora — tú solo apareces a trabajar.',
  stats: [
    { value: '70%', label: 'Menos mensajes manuales a gestionar' },
    { value: '24/7', label: 'Agendamiento disponible siempre' },
    { value: '5 min', label: 'Para configurarlo y activarlo' },
  ],
  problems: [
    'Llamadas perdidas mientras atiendes un cliente',
    'Mensajes de WhatsApp a las 11pm sin responder',
    'No-shows porque el cliente olvidó la cita',
    'Doble agendamiento por confusión en la libreta',
    'Tiempo valioso perdido gestionando la agenda',
  ],
  solutions: [
    'El bot responde y agenda en segundos, a cualquier hora',
    'Clientes agendan solos desde WhatsApp sin esperar',
    'La cita queda registrada automáticamente en tu panel',
    'Nunca dos citas en el mismo horario',
    'Tú te enfocas en tus clientes, no en el teléfono',
  ],
  features: [
    { icon: '📅', title: 'Agendamiento inteligente', description: 'El cliente dice "quiero hacerme las uñas el viernes en la tarde" y el bot entiende y agenda.' },
    { icon: '✅', title: 'Validación de disponibilidad', description: 'El bot verifica los horarios configurados antes de confirmar cualquier cita.' },
    { icon: '📋', title: 'Panel de citas en vivo', description: 'Todas las citas del día visibles en tu tablero Kanban — con nombre, servicio y hora.' },
    { icon: '🕐', title: 'Horarios por día', description: 'Configura distintos horarios para cada día de la semana. El bot los respeta automáticamente.' },
    { icon: '💬', title: 'Atención en WhatsApp', description: 'Tus clientes agendan desde donde ya están — sin apps nuevas ni formularios.' },
    { icon: '💅', title: 'Catálogo de servicios', description: 'Lista tus servicios con precios. El bot los presenta y el cliente elige.' },
  ],
  steps: [
    { title: 'Crea tu salón en Dilo', description: 'Selecciona "Belleza & Estética", agrega el nombre y zona horaria.' },
    { title: 'Agrega tus servicios', description: 'Corte, color, manicura, pedicura — con nombre y precio.' },
    { title: 'Configura tus horarios', description: 'Qué días atiendes y en qué horas. El bot nunca agendará fuera de eso.' },
    { title: 'Comparte el enlace con tus clientes', description: 'Por WhatsApp, Instagram o imprime el QR para tu local.' },
  ],
  ctaHeadline: '¿Cuántas citas perdiste la semana pasada por no poder contestar?',
  ctaSubtext: 'Dilo las agenda todas — automáticamente, sin errores y sin que tú tengas que hacer nada.',
  relatedPost: {
    slug: 'chatbot-salon-belleza-citas',
    title: 'Chatbot para salones de belleza: agenda citas automáticamente y sin llamadas',
  },
};

// ─── SALUD / CLÍNICAS ───────────────────────────────────────
const saludData = {
  path: '/para-clinicas',
  emoji: '🩺',
  categoryLabel: 'Clínicas y Salud',
  metaTitle: 'Chatbot IA para Clínicas — Agenda Citas Médicas Automáticamente',
  metaDescription: 'Automatiza el agendamiento de citas médicas en tu clínica, consultorio o centro de salud. El chatbot atiende pacientes 24/7 por WhatsApp y tu web. Sin personal de recepción extra.',
  headline: 'Tu clínica agenda citas médicas sola — sin saturar la recepción',
  subheadline: 'Un chatbot de IA atiende pacientes en WhatsApp y tu web, valida disponibilidad según tus horarios y agenda citas al instante — sin que la recepcionista tenga que contestar cada mensaje.',
  stats: [
    { value: '80%', label: 'De consultas respondidas sin intervención humana' },
    { value: '24/7', label: 'Agendamiento disponible para pacientes' },
    { value: '< 5s', label: 'Tiempo de respuesta promedio' },
  ],
  problems: [
    'Recepción saturada de llamadas y mensajes',
    'Pacientes que llaman fuera de horario y no obtienen respuesta',
    'Errores al anotar nombres, fechas u horas de citas',
    'No-shows que desperdician tiempo del médico',
    'Pacientes que van a otra clínica por falta de respuesta rápida',
  ],
  solutions: [
    'El bot atiende todas las consultas de agendamiento automáticamente',
    'Pacientes pueden agendar a las 10pm para el día siguiente',
    'La cita queda registrada con nombre, motivo y hora — sin errores',
    'Cada paciente confirma activamente su cita',
    'Respuesta inmediata que genera confianza y retiene al paciente',
  ],
  features: [
    { icon: '🏥', title: 'Agendamiento médico', description: 'El paciente describe su motivo de consulta, elige fecha y hora — el bot valida y confirma.' },
    { icon: '📋', title: 'Registro de motivo', description: 'El bot pregunta el motivo de la cita para que el médico llegue preparado.' },
    { icon: '✅', title: 'Validación de horarios', description: 'Solo agenda en los horarios de atención que configuraste — nunca fuera de ellos.' },
    { icon: '📲', title: 'WhatsApp + Web', description: 'Los pacientes agendan desde WhatsApp o desde el widget en tu página web.' },
    { icon: '📊', title: 'Panel de citas', description: 'Todas las citas del día visibles en tiempo real — con estado y datos del paciente.' },
    { icon: '🔒', title: 'Información confidencial', description: 'Los datos de los pacientes se almacenan de forma segura y nunca se comparten con terceros.' },
  ],
  steps: [
    { title: 'Crea tu clínica en Dilo', description: 'Selecciona "Salud", agrega el nombre del consultorio y la zona horaria.' },
    { title: 'Define los servicios médicos', description: 'Consulta general, especialidades, exámenes — con precio si aplica.' },
    { title: 'Configura horarios de atención', description: 'Días y horas disponibles para citas. El bot respeta tu agenda siempre.' },
    { title: 'Activa en WhatsApp o tu web', description: 'Comparte el enlace o conecta tu número de WhatsApp Business.' },
  ],
  ctaHeadline: '¿Tu recepción podría enfocarse en los pacientes en sala en vez de contestar mensajes?',
  ctaSubtext: 'Dilo gestiona el agendamiento automáticamente. Tu equipo se enfoca en la atención al paciente.',
  relatedPost: null,
};

// ─── SERVICIOS PROFESIONALES ────────────────────────────────
const serviciosData = {
  path: '/para-servicios-profesionales',
  emoji: '🔧',
  categoryLabel: 'Servicios Profesionales',
  metaTitle: 'Chatbot IA para Servicios Profesionales — Agenda Clientes Automáticamente',
  metaDescription: 'Automatiza el agendamiento de clientes para abogados, contadores, plomeros, electricistas y cualquier servicio profesional. Chatbot IA en WhatsApp disponible 24/7.',
  headline: 'Tu negocio de servicios agenda clientes solo — sin perder una consulta',
  subheadline: 'Un chatbot de IA atiende consultas, muestra tus servicios y agenda citas automáticamente en WhatsApp. Ideal para abogados, plomeros, contadores, electricistas y cualquier servicio profesional.',
  stats: [
    { value: '100%', label: 'Consultas atendidas fuera de horario' },
    { value: '5 min', label: 'Para configurarlo y activarlo' },
    { value: '0', label: 'Llamadas perdidas por estar ocupado' },
  ],
  problems: [
    'Consultas que llegan cuando estás en una reunión o trabajo de campo',
    'Clientes potenciales que contactan a la competencia porque no respondiste',
    'Tiempo perdido respondiendo preguntas básicas de precios y disponibilidad',
    'Agenda desordenada entre WhatsApp, llamadas y correos',
    'Sin sistema para gestionar citas y seguimiento de clientes',
  ],
  solutions: [
    'El bot responde consultas de precios y disponibilidad al instante',
    'Los clientes agendan solos — sin esperar que termines un trabajo',
    'Información de tus servicios disponible 24/7 sin tu intervención',
    'Todas las citas centralizadas en un panel Kanban',
    'Cada cliente registrado con nombre, servicio y fecha de cita',
  ],
  features: [
    { icon: '📅', title: 'Agendamiento automático', description: 'El cliente describe lo que necesita, elige fecha y el bot confirma la cita.' },
    { icon: '💼', title: 'Catálogo de servicios', description: 'Lista tus servicios con precios. El bot los presenta de forma profesional.' },
    { icon: '📋', title: 'Panel de gestión', description: 'Todas tus citas y clientes en un tablero Kanban — sin libreta, sin papel.' },
    { icon: '💬', title: 'WhatsApp Business', description: 'Atiende por WhatsApp de forma profesional y automatizada.' },
    { icon: '🕐', title: 'Horarios de atención', description: 'Configura cuándo atiendes. Fuera de horario el bot informa y agenda para cuando vuelvas.' },
    { icon: '🌐', title: 'Widget para tu web', description: 'Si tienes página web, agrega el chat con una línea de código.' },
  ],
  steps: [
    { title: 'Crea tu perfil en Dilo', description: 'Selecciona "Servicios Profesionales" y describe tu negocio.' },
    { title: 'Agrega tus servicios', description: 'Qué ofreces, a qué precio y en cuánto tiempo. La IA lo aprende.' },
    { title: 'Define tu disponibilidad', description: 'Días y horarios en los que puedes atender clientes.' },
    { title: 'Activa y comparte', description: 'Comparte el enlace en WhatsApp, redes sociales o tu tarjeta de presentación.' },
  ],
  ctaHeadline: '¿Cuántos clientes potenciales perdiste este mes por no poder responder a tiempo?',
  ctaSubtext: 'Dilo los atiende y agenda automáticamente. Tú te enfocas en el trabajo, no en el teléfono.',
  relatedPost: null,
};

// ─── TIENDAS / RETAIL ───────────────────────────────────────
const tiendaData = {
  path: '/para-tiendas',
  emoji: '🛍️',
  categoryLabel: 'Tiendas y Retail',
  metaTitle: 'Chatbot IA para Tiendas — Vende Más por WhatsApp Automáticamente',
  metaDescription: 'Automatiza las ventas de tu tienda, papelería, juguetería o boutique con un chatbot de IA en WhatsApp y la web. Muestra tu catálogo, toma pedidos y gestiona domicilios 24/7.',
  headline: 'Tu tienda vende sola — sin que tengas que contestar cada mensaje',
  subheadline: 'Un chatbot de IA muestra tu catálogo, responde preguntas de productos y toma pedidos automáticamente en WhatsApp, Telegram y tu web. Tus clientes compran a cualquier hora.',
  stats: [
    { value: '24/7', label: 'Ventas sin que estés presente' },
    { value: '< 3s', label: 'Tiempo de respuesta al cliente' },
    { value: '60%', label: 'Menos tiempo en atención manual' },
  ],
  problems: [
    'Clientes preguntan precios por WhatsApp a toda hora sin respuesta',
    'Tiempo perdido enviando fotos y listas de precios manualmente',
    'Pedidos perdidos cuando estás atendiendo otros clientes',
    'Sin forma de mostrar tu catálogo completo de forma profesional',
    'Inventario desactualizado que genera confusión y pedidos fallidos',
  ],
  solutions: [
    'El bot responde preguntas de productos y precios al instante',
    'El catálogo siempre disponible — el cliente navega y elige',
    'Pedidos tomados automáticamente aunque estés atendiendo en caja',
    'Catálogo digital profesional accesible desde WhatsApp',
    'Productos actualizables en segundos desde tu panel',
  ],
  features: [
    { icon: '🛒', title: 'Catálogo inteligente', description: 'El cliente describe lo que busca en lenguaje natural y el bot encuentra el producto exacto.' },
    { icon: '📦', title: 'Pedidos a domicilio o recogida', description: 'El bot pregunta si el cliente quiere domicilio o recoge en tienda, y registra el pedido.' },
    { icon: '📋', title: 'Panel de pedidos Kanban', description: 'Todos los pedidos del día visibles en tiempo real — Pendiente, En preparación, Enviado.' },
    { icon: '🏷️', title: 'Precios y disponibilidad', description: 'El bot informa precios actualizados y qué productos están disponibles.' },
    { icon: '📲', title: 'WhatsApp + Web + Telegram', description: 'Atiende en los canales donde ya están tus clientes — sin apps nuevas.' },
    { icon: '📄', title: 'Catálogo desde PDF o texto', description: 'Sube tu lista de productos o PDF y la IA extrae nombres, precios y descripciones automáticamente.' },
  ],
  steps: [
    { title: 'Crea tu tienda en Dilo', description: 'Selecciona "Tienda / Retail", agrega el nombre y tu zona horaria. Menos de 2 minutos.' },
    { title: 'Sube tu catálogo de productos', description: 'Pega tu lista de precios o sube el PDF. La IA extrae todo automáticamente.' },
    { title: 'Configura domicilios y zonas de entrega', description: 'Define si haces domicilios, en qué zonas y con qué costo adicional.' },
    { title: 'Comparte el enlace o conecta WhatsApp', description: 'Ponlo en tus redes sociales, stories de Instagram o conecta tu número de WhatsApp Business.' },
  ],
  ctaHeadline: '¿Cuántos clientes te escribieron hoy sin recibir respuesta?',
  ctaSubtext: 'Dilo los atiende a todos — muestra tu catálogo, toma el pedido y lo registra en tu panel. Empieza gratis.',
  relatedPost: null,
};

export function RestaurantePage() {
  return <IndustryLandingPage industry={restauranteData} />;
}

export function BellezaPage() {
  return <IndustryLandingPage industry={bellezaData} />;
}

export function SaludPage() {
  return <IndustryLandingPage industry={saludData} />;
}

export function ServiciosPage() {
  return <IndustryLandingPage industry={serviciosData} />;
}

export function TiendaPage() {
  return <IndustryLandingPage industry={tiendaData} />;
}
