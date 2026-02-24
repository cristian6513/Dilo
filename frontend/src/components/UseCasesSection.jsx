import React, { useState } from 'react';
import { Store, Utensils, Building2, ShoppingCart } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import ScrollReveal from './ScrollReveal';

export default function UseCasesSection() {
    const useCases = [
        {
            icon: Store,
            title: 'Retail & E-commerce',
            description: 'Captura pedidos por chat, reduce abandono de carrito, y agiliza el checkout móvil.',
            benefits: ['Checkout en 30 segundos', 'Menos abandono', 'Mejor UX móvil'],
            color: 'from-blue-400 to-cyan-500',
            iconBg: 'bg-blue-500/10',
            iconColor: 'text-blue-400'
        },
        {
            icon: Utensils,
            title: 'Restaurantes & Delivery',
            description: 'Gestiona pedidos por chat automáticamente, 24/7, sin errores de comunicación.',
            benefits: ['Disponible 24/7', 'Sin errores', 'Más pedidos'],
            color: 'from-orange-400 to-red-500',
            iconBg: 'bg-orange-500/10',
            iconColor: 'text-orange-400'
        },
        {
            icon: Building2,
            title: 'Servicios Profesionales',
            description: 'Agenda citas, captura requisitos de clientes, y califica leads automáticamente.',
            benefits: ['Agendamiento fácil', 'Calificación de leads', 'Ahorro de tiempo'],
            color: 'from-purple-400 to-pink-500',
            iconBg: 'bg-purple-500/10',
            iconColor: 'text-purple-400'
        },
        {
            icon: ShoppingCart,
            title: 'Mayoristas & B2B',
            description: 'Simplifica pedidos recurrentes y gestiona catálogos complejos con IA.',
            benefits: ['Pedidos recurrentes', 'Catálogos complejos', 'Proceso ágil'],
            color: 'from-green-400 to-emerald-500',
            iconBg: 'bg-green-500/10',
            iconColor: 'text-green-400'
        }
    ];

    return (
        <section id="use-cases" className="py-24 bg-[#020817] relative overflow-hidden">
            {/* Background Glow */}
            <div className="absolute top-1/2 right-0 w-[600px] h-[600px] bg-purple-500/5 rounded-full blur-[150px]" />

            <div className="max-w-7xl mx-auto px-6 relative z-10">
                {/* Header */}
                <ScrollReveal>
                    <div className="text-center mb-16">
                        <Badge variant="outline" className="border-purple-500/30 text-purple-400 py-1 px-3 bg-purple-500/10 mb-4">
                            🎯 Soluciones Ideales Para...
                        </Badge>
                        <h2 className="text-4xl md:text-6xl font-bold mb-4 text-white">
                            Transforma Tu <span className="gradient-text">Industria</span>
                        </h2>
                        <p className="text-slate-300 text-lg max-w-3xl mx-auto">
                            Descubre cómo DILO puede transformar la experiencia de tus clientes
                        </p>
                    </div>
                </ScrollReveal>

                {/* Use Cases Grid — Bento Box Style */}
                <div className="grid md:grid-cols-2 gap-6">
                    {useCases.map((useCase, index) => (
                        <ScrollReveal key={index} delay={0.1 * (index + 1)}>
                            <UseCaseCard useCase={useCase} />
                        </ScrollReveal>
                    ))}
                </div>
            </div>
        </section>
    );
}

import TiltCard from './TiltCard';

function UseCaseCard({ useCase }) {
    return (
        <div className="group relative p-8 rounded-[2rem] bg-white/5 border border-white/5 transition-all duration-300 hover:bg-white/10 hover:border-white/10 overflow-hidden h-full">
            {/* Hover Gradient Background */}
            <div className={`absolute inset-0 bg-gradient-to-br ${useCase.color} opacity-0 group-hover:opacity-5 transition-opacity duration-500`} />

            <div className="relative z-10">
                <div className="flex justify-between items-start mb-6">
                    {/* Icon Box */}
                    <div className={`w-14 h-14 rounded-2xl ${useCase.iconBg} flex items-center justify-center border border-white/5 group-hover:scale-110 transition-transform duration-300`}>
                        <useCase.icon size={28} className={useCase.iconColor} strokeWidth={2} />
                    </div>
                </div>

                {/* Title */}
                <h3 className="text-xl font-bold text-white mb-2 group-hover:translate-x-1 transition-transform">{useCase.title}</h3>

                {/* Description */}
                <p className="text-slate-400 text-sm leading-relaxed mb-6">
                    {useCase.description}
                </p>

                {/* Benefits / Tags */}
                <div className="flex flex-wrap gap-2 mt-auto">
                    {useCase.benefits.map((benefit, idx) => (
                        <span
                            key={idx}
                            className="px-2.5 py-1 rounded-md text-[10px] font-mono uppercase tracking-wide bg-black/20 text-slate-400 border border-white/5 group-hover:border-white/10 transition-colors"
                        >
                            {benefit}
                        </span>
                    ))}
                </div>
            </div>
        </div>
    );
}
