import React from 'react';
import { Clock, AlertTriangle, UserX, Calculator } from 'lucide-react';
import TiltCard from './TiltCard';
import ScrollReveal from './ScrollReveal';

export default function ProblemSectionFinal() {
    const problems = [
        {
            icon: Clock,
            title: "El Tiempo es Dinero",
            description: "Cada minuto extra en un formulario reduce tu conversión en un 7%.",
            stat: "3+ min",
            statLabel: "Promedio de llenado",
            color: "text-orange-400",
            bg: "bg-orange-400/10",
            border: "border-orange-400/20"
        },
        {
            icon: UserX,
            title: "Abandono Silencioso",
            description: "Los clientes se van cuando ven demasiados campos. No vuelven.",
            stat: "68%",
            statLabel: "Tasa de abandono",
            color: "text-red-400",
            bg: "bg-red-400/10",
            border: "border-red-400/20"
        },
        {
            icon: AlertTriangle,
            title: "Errores Costosos",
            description: "Dedos grandes en pantallas pequeñas = direcciones y pedidos erróneos.",
            stat: "15%",
            statLabel: "Pedidos con errores",
            color: "text-yellow-400",
            bg: "bg-yellow-400/10",
            border: "border-yellow-400/20"
        }
    ];

    return (
        <section className="py-24 bg-[#020817] relative overflow-hidden">
            {/* Background Texture */}
            <div className="absolute inset-0 opacity-20"
                style={{
                    backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.15) 1px, transparent 0)',
                    backgroundSize: '40px 40px'
                }}
            />

            <div className="max-w-7xl mx-auto px-6 relative z-10">
                <ScrollReveal>
                    <div className="text-center mb-20">
                        <h2 className="text-4xl md:text-6xl font-bold mb-6 text-white">
                            Los formularios son <span className="text-red-500">el problema</span>.
                        </h2>
                        <p className="text-slate-300 text-lg max-w-2xl mx-auto">
                            En un mundo instantáneo, pedirle a tu cliente que llene datos es pedirle que se vaya.
                        </p>
                    </div>
                </ScrollReveal>

                <div className="grid md:grid-cols-3 gap-8">
                    {problems.map((problem, index) => (
                        <ScrollReveal key={index} delay={0.1 * (index + 1)}>
                            <TiltCard
                                className={`glass-pro p-8 rounded-3xl border ${problem.border} relative group`}
                            >
                                <div className={`w-14 h-14 rounded-2xl ${problem.bg} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                                    <problem.icon size={28} className={problem.color} strokeWidth={2.5} />
                                </div>

                                <h3 className="text-2xl font-bold text-white mb-4">{problem.title}</h3>
                                <p className="text-slate-300 text-sm leading-relaxed mb-8">
                                    {problem.description}
                                </p>

                                <div className="flex items-end gap-2 pt-4 border-t border-white/5">
                                    <span className={`text-4xl font-bold ${problem.color}`}>{problem.stat}</span>
                                    <span className="text-slate-500 text-xs mb-1.5 font-medium uppercase tracking-wider">{problem.statLabel}</span>
                                </div>
                            </TiltCard>
                        </ScrollReveal>
                    ))}
                </div>
            </div>
        </section>
    );
}
