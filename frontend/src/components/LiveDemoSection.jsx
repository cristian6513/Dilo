import React, { useState } from 'react';
import { Play, MessageSquare, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import TiltCard from './TiltCard';
import ScrollReveal from './ScrollReveal';

export default function LiveDemoSection() {
    const [isHovered, setIsHovered] = useState(false);
    return (
        <section id="demo" className="py-24 bg-gradient-to-b from-[#020817] to-[#0a0f1e] relative overflow-hidden">
            {/* Background Elements */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[1000px] bg-primary/5 rounded-full blur-[150px]" />

            <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-12 items-center">

                {/* Text Content */}
                <ScrollReveal>
                    <div className="space-y-8">
                        <Badge variant="outline" className="border-green-500/30 text-green-400 py-1 px-3 bg-green-500/10">
                            🟢 Demo Interactiva
                        </Badge>
                        <h2 className="text-4xl md:text-5xl font-bold leading-tight">
                            Pruébalo ahora mismo. <br />
                            <span className="gradient-text">Sin registrarte.</span>
                        </h2>
                        <p className="text-slate-300 text-lg leading-relaxed">
                            Interactúa con nuestra IA en tiempo real. Pide una pizza, agenda una cita o haz una consulta. Verás lo rápido y natural que es.
                        </p>

                        <div className="space-y-4">
                            <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10">
                                <div className="w-10 h-10 rounded-full bg-orange-500/20 flex items-center justify-center text-orange-500">
                                    <MessageSquare size={20} />
                                </div>
                                <div>
                                    <h4 className="font-bold text-white">Chat de Voz y Texto</h4>
                                    <p className="text-sm text-slate-300">Habla o escribe, la IA te entiende perfectamente.</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10">
                                <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-500">
                                    <Play size={20} />
                                </div>
                                <div>
                                    <h4 className="font-bold text-white">Respuesta Instantánea</h4>
                                    <p className="text-sm text-slate-300">Sin esperas. La IA responde en milisegundos.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </ScrollReveal>

                {/* Interactive Demo Card */}
                <ScrollReveal delay={0.2}>
                    <TiltCard
                        className="demo-content glass-pro p-1 rounded-3xl border-2 border-primary/20 relative overflow-hidden"
                        onMouseEnter={() => setIsHovered(true)}
                        onMouseLeave={() => setIsHovered(false)}
                    >
                        {/* Hover Glow */}
                        <div className={`absolute inset-0 bg-gradient-to-br from-primary/10 to-blue-500/10 transition-opacity duration-500 ${isHovered ? 'opacity-100' : 'opacity-0'}`} />

                        <div className="relative z-10">
                            <div className="rounded-[22px] overflow-hidden h-[500px]">
                                <iframe
                                    src="https://solodilo.cloud/embed/4?mode=chat"
                                    title="Demo Dilo AI"
                                    className="w-full h-full border-0"
                                    allow="microphone"
                                />
                            </div>
                            <div className="mt-3 text-center">
                                <a
                                    href="#faq"
                                    className="text-xs text-slate-400 hover:text-primary transition-colors inline-flex items-center gap-1"
                                >
                                    <Sparkles size={11} />
                                    ¿Tienes dudas sobre la respuesta? Consulta las preguntas frecuentes
                                </a>
                            </div>
                        </div>
                    </TiltCard>
                </ScrollReveal>
            </div>
        </section>
    );
}
