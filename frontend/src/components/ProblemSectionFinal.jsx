import React from 'react';
import { Clock, AlertTriangle, UserX } from 'lucide-react';
import TiltCard from './TiltCard';
import ScrollReveal from './ScrollReveal';

const stats = [
    { value: "3 min", label: "promedio en un formulario", detail: "vs 30s con chat IA" },
    { value: "68%", label: "abandona antes de terminar", detail: "y no vuelve a intentarlo" },
    { value: "15%", label: "pedidos llegan con errores", detail: "dirección, producto o talla" },
];

const problems = [
    {
        icon: Clock,
        title: "El tiempo es dinero",
        description: "Cada campo extra reduce tu conversión un 7%. Un formulario de 5 campos pierde la mitad de tus clientes antes de que lleguen al botón enviar.",
        color: "text-orange-400",
        bg: "bg-orange-400/8",
        border: "border-orange-400/20",
        glow: "shadow-[inset_0_0_40px_rgba(249,115,22,0.08)]",
    },
    {
        icon: UserX,
        title: "Abandono silencioso",
        description: "Los clientes se van sin decir nada. No hay alerta, no hay segundo intento. Solo un carrito abandonado y una venta perdida para siempre.",
        color: "text-red-400",
        bg: "bg-red-400/8",
        border: "border-red-400/20",
        glow: "shadow-[inset_0_0_40px_rgba(239,68,68,0.08)]",
    },
    {
        icon: AlertTriangle,
        title: "Errores costosos",
        description: "Dedos grandes en pantallas chicas. Formatos incorrectos. Pedidos erróneos que llegan a cocina y obligan a tu equipo a llamar al cliente.",
        color: "text-yellow-400",
        bg: "bg-yellow-400/8",
        border: "border-yellow-400/20",
        glow: "shadow-[inset_0_0_40px_rgba(234,179,8,0.08)]",
    },
];

export default function ProblemSectionFinal() {
    return (
        <section className="py-24 bg-[#020817] relative overflow-hidden">
            {/* Ambient red fog — danger mood */}
            <div className="absolute bottom-0 left-0 right-0 h-80 bg-gradient-to-t from-red-950/25 to-transparent pointer-events-none" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-red-950/10 rounded-full blur-[150px] pointer-events-none" />

            {/* Subtle dot grid */}
            <div className="absolute inset-0 opacity-[0.06]"
                style={{
                    backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.5) 1px, transparent 0)',
                    backgroundSize: '32px 32px'
                }}
            />

            <div className="max-w-7xl mx-auto px-6 relative z-10">

                {/* ── Header ── */}
                <ScrollReveal>
                    <div className="text-center mb-20">
                        <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-red-500/60 mb-5">
                            // diagnóstico
                        </p>
                        <h2 className="font-display text-5xl md:text-7xl font-bold text-white leading-[1.05] tracking-tighter mb-6">
                            Los formularios<br />
                            <span className="text-red-500">matan ventas.</span>
                        </h2>
                        <p className="text-slate-400 text-lg max-w-xl mx-auto leading-relaxed">
                            En un mundo de mensajes instantáneos, pedirle a tu cliente que llene campos es pedirle que se vaya.
                        </p>
                    </div>
                </ScrollReveal>

                {/* ── Stat strip — 3 massive numbers ── */}
                <div className="grid grid-cols-3 max-w-3xl mx-auto mb-4">
                    {stats.map((stat, i) => (
                        <ScrollReveal key={i} delay={0.08 * i}>
                            <div className={`text-center py-8 px-4 ${i < stats.length - 1 ? 'border-r border-white/8' : ''}`}>
                                <div className="text-5xl md:text-6xl font-black text-white tabular-nums leading-none mb-3">
                                    {stat.value}
                                </div>
                                <p className="text-xs text-slate-400 leading-snug mb-1.5">{stat.label}</p>
                                <p className="text-[10px] text-red-400/70 font-mono">{stat.detail}</p>
                            </div>
                        </ScrollReveal>
                    ))}
                </div>

                {/* Separator */}
                <div className="w-full h-px bg-gradient-to-r from-transparent via-red-500/25 to-transparent mb-16" />

                {/* ── Problem cards ── */}
                <div className="grid md:grid-cols-3 gap-6">
                    {problems.map((problem, index) => (
                        <ScrollReveal key={index} delay={0.1 * (index + 1)}>
                            <TiltCard
                                className={`relative p-7 rounded-2xl ${problem.bg} border ${problem.border} ${problem.glow} group overflow-hidden transition-all duration-300`}
                            >
                                {/* Vertical accent line */}
                                <div className={`absolute top-0 left-0 w-0.5 h-full ${problem.color.replace('text-', 'bg-')} opacity-30 group-hover:opacity-60 transition-opacity`} />

                                <div className={`w-11 h-11 rounded-xl bg-black/20 border ${problem.border} flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300`}>
                                    <problem.icon size={20} className={problem.color} strokeWidth={2} />
                                </div>

                                <h3 className="text-base font-bold text-white mb-3 leading-tight">{problem.title}</h3>
                                <p className="text-slate-400 text-sm leading-relaxed">{problem.description}</p>
                            </TiltCard>
                        </ScrollReveal>
                    ))}
                </div>

            </div>
        </section>
    );
}
