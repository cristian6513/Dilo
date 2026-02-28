import React from 'react';
import { X, Check, Zap, MessageSquare, Clock, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

import TiltCard from './TiltCard';
import ScrollReveal from './ScrollReveal';

export default function ComparisonSection() {
    return (
        <section id="comparison" className="py-24 bg-gradient-to-b from-[#020817] to-[#0a0f1e] relative overflow-hidden">
            {/* Background Elements */}
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-[120px]" />
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-green-500/5 rounded-full blur-[120px]" />

            <div className="max-w-7xl mx-auto px-6 relative z-10">
                {/* Header */}
                <div className="text-center mb-16">
                    <ScrollReveal>
                        <Badge variant="outline" className="border-primary/30 text-primary py-1 px-3 bg-primary/10 mb-4 font-mono uppercase tracking-wider text-[10px]">
                            ⚡ Proceso Simplificado
                        </Badge>
                        <h2 className="text-4xl md:text-6xl font-bold mb-4 text-white">
                            Formularios vs. <span className="gradient-text">Conversación</span>
                        </h2>
                        <p className="text-slate-400 text-lg max-w-3xl mx-auto">
                            De la voz del cliente a tu sistema en 3 simples pasos
                        </p>
                    </ScrollReveal>
                </div>

                {/* Comparison Grid — with VS divider */}
                <div className="grid lg:grid-cols-[1fr_72px_1fr] gap-0 items-stretch max-w-6xl mx-auto">
                    {/* Traditional Form Card */}
                    <ScrollReveal delay={0.1}>
                        <div className="group relative p-8 rounded-[2rem] bg-white/5 border border-white/5 transition-all duration-500 hover:border-white/10 overflow-hidden h-full">
                            {/* Hover Glow */}
                            <div className="absolute inset-0 bg-red-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                            <div className="absolute top-0 right-0 p-8 opacity-20 group-hover:opacity-40 transition-opacity duration-500">
                                <X size={120} className="text-red-500 rotate-12" />
                            </div>

                            <div className="relative z-10">
                                {/* Header */}
                                <div className="flex items-center gap-4 mb-8">
                                    <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center border border-red-500/20 group-hover:scale-110 transition-transform duration-300">
                                        <X size={28} className="text-red-400" strokeWidth={2.5} />
                                    </div>
                                    <div>
                                        <div className="text-red-400 text-xs font-mono uppercase tracking-widest mb-1">Old Way</div>
                                        <h3 className="text-2xl font-bold text-white">Formulario Tradicional</h3>
                                    </div>
                                </div>

                                {/* Metrics - Bento Mini Cards */}
                                <div className="grid grid-cols-3 gap-3 mb-8">
                                    <div className="text-center p-4 rounded-2xl bg-black/20 border border-white/5 backdrop-blur-sm">
                                        <div className="text-2xl font-bold text-red-400 mb-1">15+</div>
                                        <div className="text-[10px] text-slate-500 font-mono uppercase">Campos</div>
                                    </div>
                                    <div className="text-center p-4 rounded-2xl bg-black/20 border border-white/5 backdrop-blur-sm">
                                        <div className="text-2xl font-bold text-red-400 mb-1">3 min</div>
                                        <div className="text-[10px] text-slate-500 font-mono uppercase">Tiempo</div>
                                    </div>
                                    <div className="text-center p-4 rounded-2xl bg-black/20 border border-white/5 backdrop-blur-sm">
                                        <div className="text-2xl font-bold text-red-400 mb-1">60%</div>
                                        <div className="text-[10px] text-slate-500 font-mono uppercase">Abandono</div>
                                    </div>
                                </div>

                                {/* Pain Points */}
                                <div className="space-y-4">
                                    <div className="flex items-start gap-4 text-slate-400 group-hover:text-slate-300 transition-colors">
                                        <div className="mt-1 w-1.5 h-1.5 rounded-full bg-red-500/50" />
                                        <span className="text-sm">Formularios largos y tediosos que nadie quiere llenar.</span>
                                    </div>
                                    <div className="flex items-start gap-4 text-slate-400 group-hover:text-slate-300 transition-colors">
                                        <div className="mt-1 w-1.5 h-1.5 rounded-full bg-red-500/50" />
                                        <span className="text-sm">Errores de validación frustrantes (fechas, formatos).</span>
                                    </div>
                                    <div className="flex items-start gap-4 text-slate-400 group-hover:text-slate-300 transition-colors">
                                        <div className="mt-1 w-1.5 h-1.5 rounded-full bg-red-500/50" />
                                        <span className="text-sm">Experiencia móvil frustrante e incómoda.</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </ScrollReveal>

                    {/* VS Divider — horizontal on mobile, vertical on desktop */}
                    <div className="flex lg:flex-col items-center justify-center gap-3 py-6 lg:py-0 lg:px-2">
                        <div className="flex-1 h-px lg:h-auto lg:w-px bg-gradient-to-r lg:bg-gradient-to-b from-transparent via-white/10 to-transparent" />
                        <div className="relative flex items-center justify-center w-10 h-10 shrink-0">
                            <div className="absolute inset-0 rounded-full bg-white/5 border border-white/10" style={{ animation: 'pulse 3s ease-in-out infinite' }} />
                            <span className="relative text-[10px] font-black text-white/50 tracking-widest font-mono">VS</span>
                        </div>
                        <div className="flex-1 h-px lg:h-auto lg:w-px bg-gradient-to-r lg:bg-gradient-to-b from-transparent via-white/10 to-transparent" />
                    </div>

                    {/* DILO with AI Card */}
                    <ScrollReveal delay={0.2}>
                        <div className="group relative p-8 rounded-[2rem] bg-white/5 border border-white/10 transition-all duration-500 hover:border-emerald-500/30 overflow-hidden h-full">
                            {/* Hover Glow */}
                            <div className="absolute inset-0 bg-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                            <div className="absolute top-0 right-0 p-8 opacity-20 group-hover:opacity-40 transition-opacity duration-500">
                                <MessageSquare size={120} className="text-emerald-500 rotate-[-12deg]" />
                            </div>

                            {/* Active border gradient on hover */}
                            <div className="absolute inset-0 border border-emerald-500/0 group-hover:border-emerald-500/20 rounded-[2rem] transition-colors duration-500 pointer-events-none"></div>

                            <div className="relative z-10">
                                {/* Header */}
                                <div className="flex items-center gap-4 mb-8">
                                    <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 shadow-lg shadow-emerald-500/10 group-hover:scale-110 transition-transform duration-300">
                                        <MessageSquare size={28} className="text-emerald-400" strokeWidth={2.5} />
                                    </div>
                                    <div>
                                        <div className="text-emerald-400 text-xs font-mono uppercase tracking-widest mb-1">New Way</div>
                                        <h3 className="text-2xl font-bold text-white">DILO con IA</h3>
                                    </div>
                                </div>

                                {/* Metrics - Bento Mini Cards */}
                                <div className="grid grid-cols-3 gap-3 mb-8">
                                    <div className="text-center p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 backdrop-blur-sm">
                                        <div className="text-2xl font-bold text-emerald-400 mb-1">0</div>
                                        <div className="text-[10px] text-emerald-300/70 font-mono uppercase">Campos</div>
                                    </div>
                                    <div className="text-center p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 backdrop-blur-sm">
                                        <div className="text-2xl font-bold text-emerald-400 mb-1">30s</div>
                                        <div className="text-[10px] text-emerald-300/70 font-mono uppercase">Tiempo</div>
                                    </div>
                                    <div className="text-center p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 backdrop-blur-sm">
                                        <div className="text-2xl font-bold text-emerald-400 mb-1">15%</div>
                                        <div className="text-[10px] text-emerald-300/70 font-mono uppercase">Abandono</div>
                                    </div>
                                </div>

                                {/* Benefits */}
                                <div className="space-y-4">
                                    <div className="flex items-start gap-4 text-slate-300 group-hover:text-white transition-colors">
                                        <div className="mt-1 w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
                                        <span className="text-sm">Conversación natural. "Quiero una pizza sin cebolla".</span>
                                    </div>
                                    <div className="flex items-start gap-4 text-slate-300 group-hover:text-white transition-colors">
                                        <div className="mt-1 w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
                                        <span className="text-sm">IA que entiende contexto, correcciones y audios.</span>
                                    </div>
                                    <div className="flex items-start gap-4 text-slate-300 group-hover:text-white transition-colors">
                                        <div className="mt-1 w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
                                        <span className="text-sm">Optimizado para móvil. Funciona donde tus clientes están.</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </ScrollReveal>
                </div>

                {/* Bottom CTA */}
                <div className="text-center mt-12">
                    <p className="text-slate-500 text-xs font-mono uppercase tracking-wide">
                        Datos basados en estudios internos 2025
                    </p>
                </div>
            </div>
        </section>
    );
}
