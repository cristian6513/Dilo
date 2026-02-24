import React, { useState } from 'react';
import { Play, MessageSquare, Sparkles, Phone, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import TiltCard from './TiltCard';
import ScrollReveal from './ScrollReveal';

export default function LiveDemoSection() {
    const [isHovered, setIsHovered] = useState(false);
    const [message, setMessage] = useState('');
    const navigate = useNavigate();

    return (
        <section id="demo" className="py-24 bg-gradient-to-b from-[#020817] to-[#0a0f1e] relative overflow-hidden">
            {/* Background Elements */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[1000px] bg-cyan-500/5 rounded-full blur-[150px]" />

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
                        className="demo-content glass-pro p-1 rounded-3xl border-2 border-cyan-500/20 relative overflow-hidden"
                        onMouseEnter={() => setIsHovered(true)}
                        onMouseLeave={() => setIsHovered(false)}
                    >
                        {/* Hover Glow */}
                        <div className={`absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-blue-500/10 transition-opacity duration-500 ${isHovered ? 'opacity-100' : 'opacity-0'}`} />

                        <div className="relative z-10">
                            <div className="bg-[#0f172a] rounded-[22px] overflow-hidden flex flex-col h-[500px]">
                                {/* Chat Header */}
                                <div className="p-4 bg-slate-900 border-b border-white/5 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-orange-500 to-red-600 flex items-center justify-center text-white font-bold text-xs">
                                            D
                                        </div>
                                        <div>
                                            <h4 className="text-sm font-bold text-white">Dilo AI</h4>
                                            <p className="text-xs text-green-400 flex items-center gap-1">
                                                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> En línea
                                            </p>
                                        </div>
                                    </div>
                                    <Button variant="ghost" size="icon" className="text-slate-400 hover:text-white">
                                        <Phone size={18} />
                                    </Button>
                                </div>

                                {/* Chat Body */}
                                <div className="flex-1 p-4 space-y-4 overflow-y-auto custom-scrollbar">
                                    <div className="flex justify-start">
                                        <div className="max-w-[80%] p-3 rounded-2xl rounded-tl-none bg-slate-800 text-slate-200 text-sm">
                                            ¡Hola! Soy Dilo. ¿Qué te gustaría pedir hoy? 🍕🥗
                                        </div>
                                    </div>
                                    <div className="flex justify-end">
                                        <div className="max-w-[80%] p-3 rounded-2xl rounded-tr-none bg-orange-600 text-white text-sm">
                                            Hola, quiero una pizza mediana de pepperoni sin champiñones.
                                        </div>
                                    </div>
                                    <div className="flex justify-start">
                                        <div className="max-w-[80%] p-3 rounded-2xl rounded-tl-none bg-slate-800 text-slate-200 text-sm">
                                            ¡Entendido! Una pizza mediana de pepperoni, sin champiñones. ¿Algo para beber? 🥤
                                        </div>
                                    </div>
                                </div>

                                {/* Chat Input */}
                                <div className="p-4 bg-slate-900 border-t border-white/5">
                                    <div className="relative">
                                        <input
                                            type="text"
                                            placeholder="Escribe un mensaje..."
                                            className="w-full bg-slate-800 text-white text-sm rounded-full py-3 pl-4 pr-12 focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all"
                                            value={message}
                                            onChange={(e) => setMessage(e.target.value)}
                                        />
                                        <button className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-orange-600 flex items-center justify-center text-white hover:bg-orange-500 transition-colors">
                                            <Send size={14} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </TiltCard>
                </ScrollReveal>
            </div>
        </section>
    );
}
