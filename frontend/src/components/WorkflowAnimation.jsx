import React, { useState } from 'react';
import { Mic, Bot, CheckCircle2 } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

export default function WorkflowAnimation() {
    const steps = [
        {
            icon: Mic,
            title: 'Velocidad Supersónica',
            desc: 'Reduce el tiempo de pedido de 3 minutos a 30 segundos. Solo hablar y confirmar.',
            iconBg: 'bg-gradient-to-br from-orange-400 to-red-500',
            glowColor: 'shadow-orange-500/50',
            color: 'text-orange-400',
            borderColor: 'border-orange-500/50',
            statusBg: 'bg-orange-500/10',
        },
        {
            icon: Bot,
            title: 'IA que Entiende Contexto',
            desc: 'Comprende intenciones naturales. Sabe que "sin cebolla" significa quitar ingrediente.',
            iconBg: 'bg-gradient-to-br from-blue-400 to-purple-500',
            glowColor: 'shadow-blue-500/50',
            color: 'text-blue-400',
            borderColor: 'border-blue-500/50',
            statusBg: 'bg-blue-500/10',
        },
        {
            icon: CheckCircle2,
            title: 'Panel de Control Total',
            desc: 'Gestiona productos, precios y mira tus ventas en tiempo real desde cualquier dispositivo.',
            iconBg: 'bg-gradient-to-br from-cyan-400 to-blue-500',
            glowColor: 'shadow-cyan-500/50',
            color: 'text-cyan-400',
            borderColor: 'border-cyan-500/50',
            statusBg: 'bg-cyan-500/10',
        }
    ];

    return (
        <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {steps.map((step, index) => (
                <ScrollReveal key={index} delay={0.15 * (index + 1)}>
                    <div
                        className="glass-pro p-8 rounded-3xl hover-lift group relative overflow-hidden"
                    >
                        {/* Background Glow Effect on hover */}
                        <div className={`absolute inset-0 opacity-0 group-hover:opacity-30 transition-opacity duration-1000 bg-gradient-to-br ${step.iconBg.replace('bg-', '')} blur-3xl -z-10`} style={{ filter: 'blur(60px)' }} />

                        <div className="relative z-10 flex flex-col items-center text-center">
                            {/* Icon */}
                            <div className={`w-20 h-20 mb-6 rounded-2xl ${step.iconBg} flex items-center justify-center shadow-lg ${step.glowColor} group-hover:scale-110 transition-transform duration-500`}>
                                <step.icon size={40} className="text-white animate-float-slow" strokeWidth={2} />
                            </div>

                            {/* Title */}
                            <h3 className="text-xl font-bold mb-3 text-white">
                                {step.title}
                            </h3>

                            {/* Description */}
                            <p className="text-slate-400 text-sm leading-relaxed">
                                {step.desc}
                            </p>

                            {/* Status Indicator */}
                            <div className={`mt-6 px-3 py-1 rounded-full text-xs font-bold ${step.borderColor} ${step.color} ${step.statusBg} border`}>
                                ACTIVADO
                            </div>
                        </div>
                    </div>
                </ScrollReveal>
            ))}
        </div>
    );
}
