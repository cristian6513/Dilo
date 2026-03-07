import React from 'react';
import { CheckCircle, Zap, Sparkles, Crown, Rocket, Star } from 'lucide-react';
import { Button } from "@/components/ui/button";
import ScrollReveal from '../ScrollReveal';
import { openWompiCheckout } from '../../utils/wompiUtils';

export default function PricingSection({ businessId, currentPlan }) {

    // If already on highest plan
    if (currentPlan === 'ENTERPRISE') {
        return (
            <div className="space-y-4">
                <div className="rounded-2xl border border-purple-500/20 bg-purple-500/5 p-6 text-center">
                    <div className="inline-flex items-center gap-2 text-purple-600 font-bold text-lg mb-2">
                        <Crown size={20} /> Plan Enterprise Activo
                    </div>
                    <p className="text-sm text-purple-400">
                        5,000 mensajes/mes · Todas las funciones activas.
                    </p>
                </div>
                {/* Recargar Saldo */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5">
                    <h4 className="font-bold text-slate-800 dark:text-white text-sm mb-1 flex items-center gap-2">
                        <Rocket size={16} className="text-orange-500" /> Recargar Mensajes
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 font-medium">
                        Tus recargas extras <span className="text-orange-600 font-bold">JAMÁS vencen</span> y se acumulan mes a mes.
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col items-center gap-2 p-3 bg-slate-50 dark:bg-slate-700 rounded-xl border border-slate-100 dark:border-slate-600">
                            <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">+2,000 msgs</p>
                            <Button size="sm" className="bg-orange-500 hover:bg-orange-600 text-white rounded-full px-4 w-full" onClick={() => openWompiCheckout(businessId, 'ADDON_2K', 8000000)}>$80.000 COP</Button>
                        </div>
                        <div className="flex flex-col items-center gap-2 p-3 bg-slate-50 dark:bg-slate-700 rounded-xl border border-slate-100 dark:border-slate-600">
                            <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">+5,000 msgs</p>
                            <Button size="sm" className="bg-purple-500 hover:bg-purple-600 text-white rounded-full px-4 w-full" onClick={() => openWompiCheckout(businessId, 'ADDON_5K', 14000000)}>$140.000 COP</Button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (currentPlan === 'PRO') {
        return (
            <div className="space-y-4">
                <div className="rounded-2xl border border-green-500/20 bg-green-500/5 p-6 text-center">
                    <div className="inline-flex items-center gap-2 text-green-600 font-bold text-lg mb-2">
                        <CheckCircle size={20} /> Plan PRO Activo
                    </div>
                    <p className="text-sm text-green-500">
                        2,000 mensajes/mes · IA avanzada activa.
                    </p>
                </div>
                <div className="rounded-2xl border border-purple-200 dark:border-purple-800/40 bg-purple-50 dark:bg-purple-900/20 p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-bold text-purple-900 dark:text-purple-200 text-sm flex items-center gap-2"><Crown size={16} /> Upgrade a Enterprise</p>
                            <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">5,000 mensajes/mes · Soporte VIP</p>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-xl font-bold text-purple-700 dark:text-purple-300">$200.000</span>
                                <span className="text-xs text-slate-400 line-through">$280.000</span>
                                <span className="text-[9px] font-bold bg-purple-200 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 px-1.5 py-0.5 rounded-full">OFERTA LANZAMIENTO</span>
                            </div>
                        </div>
                        <Button
                            size="sm"
                            className="bg-purple-600 hover:bg-purple-700 text-white rounded-full px-4"
                            onClick={() => openWompiCheckout(businessId, 'ENTERPRISE', 20000000)}
                        >
                            Upgrade
                        </Button>
                    </div>
                </div>
                {/* Recargar Saldo */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5">
                    <h4 className="font-bold text-slate-800 dark:text-white text-sm mb-1 flex items-center gap-2">
                        <Rocket size={16} className="text-orange-500" /> Recargar Mensajes
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 font-medium">
                        Tus recargas extras <span className="text-orange-600 font-bold">JAMÁS vencen</span> y se acumulan mes a mes.
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col items-center gap-2 p-3 bg-slate-50 dark:bg-slate-700 rounded-xl border border-slate-100 dark:border-slate-600">
                            <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">+2,000 msgs</p>
                            <Button size="sm" className="bg-orange-500 hover:bg-orange-600 text-white rounded-full px-4 w-full" onClick={() => openWompiCheckout(businessId, 'ADDON_2K', 8000000)}>$80.000 COP</Button>
                        </div>
                        <div className="flex flex-col items-center gap-2 p-3 bg-slate-50 dark:bg-slate-700 rounded-xl border border-slate-100 dark:border-slate-600">
                            <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">+5,000 msgs</p>
                            <Button size="sm" className="bg-purple-500 hover:bg-purple-600 text-white rounded-full px-4 w-full" onClick={() => openWompiCheckout(businessId, 'ADDON_5K', 14000000)}>$140.000 COP</Button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (currentPlan === 'BASIC') {
        return (
            <div className="space-y-4">
                <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-6 text-center">
                    <div className="inline-flex items-center gap-2 text-blue-500 font-bold text-lg mb-2">
                        <Star size={20} /> Plan Básico Activo
                    </div>
                    <p className="text-sm text-blue-400">
                        500 mensajes/mes · IA conversacional activa.
                    </p>
                </div>
                {/* Upgrade to PRO */}
                <div className="rounded-2xl border border-orange-200 dark:border-orange-800/40 bg-orange-50 dark:bg-orange-900/20 p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-bold text-orange-900 dark:text-orange-200 text-sm flex items-center gap-2"><Zap size={16} className="text-orange-500" /> Upgrade a PRO</p>
                            <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">2,000 msgs/mes · Marca propia · Imágenes</p>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-xl font-bold text-orange-700 dark:text-orange-300">$116.000</span>
                                <span className="text-xs text-slate-400 line-through">$160.000</span>
                                <span className="text-[9px] font-bold bg-orange-200 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300 px-1.5 py-0.5 rounded-full">↓ 27% OFF</span>
                            </div>
                        </div>
                        <Button
                            size="sm"
                            className="bg-orange-500 hover:bg-orange-600 text-white rounded-full px-4"
                            onClick={() => openWompiCheckout(businessId, 'PRO', 11600000)}
                        >
                            Upgrade
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    // --- LANDING PAGE / ADMIN PANEL — 4-TIER PRICING ---
    return (
        <section id="pricing" className="py-24 relative overflow-hidden bg-[#03040B]">
            {/* Background glow */}
            <div className="absolute inset-0 -z-10 pointer-events-none">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-[150px]" />
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-[120px]" />
            </div>

            <ScrollReveal>
                <div className="max-w-7xl mx-auto px-6">
                    <div className="text-center mb-16">
                        <span className="inline-flex items-center gap-2 bg-primary/8 border border-primary/20 rounded-full px-4 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-orange-400 mb-6">
                            <Sparkles size={12} className="text-orange-400" /> Planes y Precios
                        </span>
                        <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-white mb-4">
                            Simple. Sin sorpresas.
                        </h2>
                        <p className="text-slate-400 max-w-xl mx-auto text-lg">
                            Empieza gratis. Escala cuando estés listo.
                        </p>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 items-start">

                        {/* --- TRIAL PLAN --- */}
                        <div className="relative rounded-3xl border border-white/5 bg-white/5 backdrop-blur-sm p-7 flex flex-col transition-all hover:bg-white/10 hover:border-white/10 group">
                            <div className="mb-5">
                                <h3 className="text-base font-bold text-white mb-1">Trial Gratis</h3>
                                <p className="text-xs text-slate-500">Para probar sin compromiso.</p>
                            </div>
                            <div className="mb-6">
                                <span className="text-4xl font-bold text-white">$0</span>
                                <span className="text-slate-600 ml-2 text-xs">para siempre</span>
                            </div>
                            <ul className="space-y-3 mb-7 flex-1">
                                {[
                                    '500 conversaciones de prueba',
                                    '1 Negocio',
                                    'Hasta 15 productos',
                                    'Chatbot básico con IA',
                                    'Marca de Agua DILO',
                                    'Soporte por Email',
                                ].map((item, i) => (
                                    <li key={i} className="flex items-center gap-3 text-xs text-slate-400 group-hover:text-slate-300 transition-colors">
                                        <div className="w-4 h-4 rounded-full bg-white/5 flex items-center justify-center shrink-0">
                                            <CheckCircle size={10} className="text-slate-500" />
                                        </div>
                                        {item}
                                    </li>
                                ))}
                            </ul>
                            <p className="text-[9px] text-slate-600 text-center mb-3 font-mono uppercase tracking-wider">Las 500 conversaciones no se renuevan</p>
                            <Button
                                variant="outline"
                                disabled={!businessId}
                                className="w-full rounded-full border-white/10 text-slate-400 hover:text-white hover:bg-white/5 h-11 bg-transparent transition-all text-sm"
                            >
                                {businessId ? 'Tu Plan Actual' : 'Crear Cuenta Gratis'}
                            </Button>
                        </div>

                        {/* --- BÁSICO PLAN --- */}
                        <div className="relative rounded-3xl border border-blue-500/20 bg-blue-500/[0.05] backdrop-blur-sm p-7 flex flex-col transition-all duration-300 hover:border-blue-500/40 hover:shadow-[0_0_40px_-12px_rgba(59,130,246,0.3)] group">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/8 rounded-bl-[50px] rounded-tr-3xl pointer-events-none" />
                            <div className="mb-5 relative">
                                <h3 className="text-base font-bold text-white flex items-center gap-2">
                                    Básico <Star size={14} className="text-blue-400" />
                                </h3>
                                <p className="text-xs text-blue-300/60">Para negocios en crecimiento.</p>
                            </div>
                            <div className="mb-6">
                                <span className="text-4xl font-bold text-white">$59.000</span>
                                <span className="text-slate-500 ml-2 text-xs">COP/mes</span>
                            </div>
                            <ul className="space-y-3 mb-7 flex-1">
                                {[
                                    { text: '500 conversaciones IA/mes', bold: true },
                                    { text: 'Productos ilimitados', bold: false },
                                    { text: 'IA conversacional completa', bold: false },
                                    { text: 'Tablero de pedidos', bold: false },
                                    { text: 'Marca de Agua DILO', bold: false },
                                    { text: 'Soporte por Email', bold: false },
                                ].map((item, i) => (
                                    <li key={i} className="flex items-center gap-3 text-xs text-slate-400 group-hover:text-slate-300 transition-colors">
                                        <div className="w-4 h-4 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                                            <CheckCircle size={10} className="text-blue-400" />
                                        </div>
                                        {item.bold ? <strong className="text-white">{item.text}</strong> : item.text}
                                    </li>
                                ))}
                            </ul>
                            <Button
                                className="w-full rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-200 hover:bg-blue-600/40 hover:text-white h-11 transition-all duration-300 text-sm"
                                onClick={() => businessId != null
                                    ? openWompiCheckout(businessId, 'BASIC', 5900000)
                                    : window.location.href = '/login'
                                }
                            >
                                {businessId ? 'Contratar Básico' : 'Empezar Básico'}
                            </Button>
                            <p className="text-[10px] text-slate-500 text-center mt-2">🌎 Tarjetas internacionales aceptadas</p>
                        </div>

                        {/* --- PRO PLAN (Highlighted) --- */}
                        <div className="relative rounded-3xl border border-orange-500/50 bg-[#0c1222]/80 backdrop-blur-xl p-7 flex flex-col transition-all shadow-[0_0_50px_-10px_rgba(249,115,22,0.15)] hover:shadow-[0_0_70px_-10px_rgba(249,115,22,0.25)] z-10 sm:-mt-4 sm:mb-4">
                            {/* Glow Effect */}
                            <div className="absolute inset-0 bg-gradient-to-b from-orange-500/10 to-purple-600/10 rounded-3xl pointer-events-none" />

                            {/* Badge */}
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                                <span className="bg-gradient-to-r from-orange-500 to-red-600 text-white text-[10px] font-bold uppercase tracking-wider px-4 py-1 rounded-full shadow-lg shadow-orange-500/30 ring-4 ring-[#03040B]">
                                    Recomendado
                                </span>
                            </div>

                            <div className="mb-5 mt-4 relative">
                                <h3 className="text-base font-bold text-white flex items-center gap-2">
                                    Plan PRO <Zap size={16} className="text-orange-400 fill-orange-400" />
                                </h3>
                                <p className="text-xs text-slate-400">Automatización total con IA.</p>
                            </div>
                            <div className="mb-2 relative">
                                <span className="text-4xl font-bold text-white tracking-tight">$116.000</span>
                                <span className="text-slate-500 ml-2 text-xs">COP/mes</span>
                            </div>
                            <div className="mb-6 flex items-center gap-2 relative">
                                <span className="text-xs text-slate-600 line-through decoration-slate-600">$160.000</span>
                                <span className="text-[9px] font-bold bg-orange-500/10 text-orange-400 px-2 py-0.5 rounded-full border border-orange-500/20">↓ 27% OFF</span>
                            </div>

                            <ul className="space-y-3 mb-7 flex-1 relative">
                                {[
                                    { text: '2,000 conversaciones IA/mes', bold: true },
                                    { text: 'Imágenes en catálogo', bold: false },
                                    { text: 'Marca propia (sin DILO)', bold: false },
                                    { text: 'Chat embebido en tu web', bold: false },
                                    { text: 'Bot de Telegram + Mini App tienda', bold: false },
                                    { text: 'WhatsApp Bot (Beta)', bold: false },
                                    { text: 'Tablero operativo completo', bold: false },
                                    { text: 'URL única para tu negocio', bold: false },
                                ].map((item, i) => (
                                    <li key={i} className="flex items-center gap-3 text-xs text-slate-200">
                                        <div className="w-4 h-4 rounded-full bg-orange-500/20 flex items-center justify-center shrink-0">
                                            <CheckCircle size={10} className="text-orange-400" />
                                        </div>
                                        {item.bold ? <strong className="text-white">{item.text}</strong> : item.text}
                                    </li>
                                ))}
                            </ul>

                            <Button
                                className="w-full rounded-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white font-bold h-11 shadow-lg shadow-orange-500/20 transition-all hover:shadow-orange-500/40 relative text-sm"
                                onClick={() => businessId != null
                                    ? openWompiCheckout(businessId, 'PRO', 11600000)
                                    : window.location.href = '/login'
                                }
                            >
                                {businessId ? 'Contratar PRO' : 'Empezar PRO'}
                            </Button>
                            <p className="text-[10px] text-slate-500 text-center mt-3 relative">Cancela cuando quieras · 🌎 Tarjetas internacionales aceptadas</p>
                        </div>

                        {/* --- ENTERPRISE PLAN --- */}
                        <div className="relative rounded-3xl border border-purple-500/20 bg-gradient-to-b from-purple-500/[0.07] to-transparent backdrop-blur-sm p-7 flex flex-col transition-all duration-300 hover:border-purple-500/40 hover:shadow-[0_0_40px_-12px_rgba(168,85,247,0.25)] group">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/8 rounded-bl-[50px] rounded-tr-3xl pointer-events-none" />
                            <div className="mb-5 relative">
                                <h3 className="text-base font-bold text-white flex items-center gap-2">
                                    Enterprise <Crown size={14} className="text-purple-400" />
                                </h3>
                                <p className="text-xs text-purple-300/60">Para alto volumen.</p>
                            </div>
                            <div className="mb-2">
                                <span className="text-4xl font-bold text-white">$200.000</span>
                                <span className="text-slate-500 ml-2 text-xs">COP/mes</span>
                            </div>
                            <div className="mb-6 flex items-center gap-2">
                                <span className="text-xs text-slate-600 line-through">$280.000</span>
                                <span className="text-[9px] font-bold bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded-full border border-purple-500/20">↓ 29% OFF</span>
                            </div>
                            <ul className="space-y-3 mb-7 flex-1">
                                {[
                                    { text: 'Todo lo del plan PRO, más:', bold: true },
                                    { text: '5,000 conversaciones IA/mes', bold: true },
                                    { text: 'Analíticas avanzadas', bold: false },
                                    { text: 'Reglas de negocio ilimitadas', bold: false },
                                    { text: 'Soporte prioritario VIP', bold: false },
                                ].map((item, i) => (
                                    <li key={i} className="flex items-center gap-3 text-xs text-slate-400 group-hover:text-slate-300 transition-colors">
                                        <div className="w-4 h-4 rounded-full bg-purple-500/10 flex items-center justify-center shrink-0">
                                            <CheckCircle size={10} className="text-purple-400" />
                                        </div>
                                        {item.bold ? <strong className="text-white">{item.text}</strong> : item.text}
                                    </li>
                                ))}
                            </ul>

                            <Button
                                className="w-full rounded-full bg-purple-600/20 border border-purple-500/40 text-purple-200 hover:bg-purple-600/40 hover:border-purple-400/60 hover:text-white h-11 transition-all duration-300 hover:shadow-[0_0_20px_rgba(168,85,247,0.3)] text-sm"
                                onClick={() => businessId != null
                                    ? openWompiCheckout(businessId, 'ENTERPRISE', 20000000)
                                    : window.location.href = '/login'
                                }
                            >
                                {businessId ? 'Contratar Enterprise' : 'Contactar Ventas'}
                            </Button>
                            <p className="text-[10px] text-slate-500 text-center mt-2">🌎 Tarjetas internacionales aceptadas</p>
                        </div>
                    </div>

                    {/* Buy-More Messages Block */}
                    {businessId && (currentPlan === 'PRO' || currentPlan === 'ENTERPRISE') && (
                        <div className="max-w-7xl mx-auto mt-10 rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-sm p-6">
                            <h4 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
                                <Rocket size={18} className="text-orange-400" /> ¿Necesitas más mensajes?
                            </h4>
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div className="flex items-center justify-between bg-white/[0.05] border border-white/10 rounded-xl p-4">
                                    <div>
                                        <p className="text-white font-bold">+2,000 mensajes</p>
                                        <p className="text-slate-400 text-xs">Se suman a tu plan actual</p>
                                    </div>
                                    <Button
                                        size="sm"
                                        className="bg-orange-500 hover:bg-orange-600 text-white rounded-full px-4"
                                        onClick={() => openWompiCheckout(businessId, 'ADDON_2K', 8000000)}
                                    >
                                        $80.000 COP
                                    </Button>
                                </div>
                                <div className="flex items-center justify-between bg-white/[0.05] border border-white/10 rounded-xl p-4">
                                    <div>
                                        <p className="text-white font-bold">+5,000 mensajes</p>
                                        <p className="text-slate-400 text-xs">Mejor precio por mensaje</p>
                                    </div>
                                    <Button
                                        size="sm"
                                        className="bg-purple-500 hover:bg-purple-600 text-white rounded-full px-4"
                                        onClick={() => openWompiCheckout(businessId, 'ADDON_5K', 14000000)}
                                    >
                                        $140.000 COP
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </ScrollReveal>
        </section>
    );
}
