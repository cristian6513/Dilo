import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Zap, AlertTriangle, Cpu, TrendingUp } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

const panels = [
    {
        id: 1,
        title: "INICIANDO SISTEMA DILO",
        subtitle: "Tu copiloto de IA está listo para operar.",
        img: "/Dilo_saludando.webp",
        theme: "orange",
        icon: <Zap className="w-6 h-6 text-orange-400" />,
        bgPattern: "radial-gradient(circle at 50% 50%, rgba(255,77,28,0.12) 0%, transparent 50%)",
    },
    {
        id: 2,
        title: "ANÁLISIS: CAOS MANUAL DETECTADO",
        subtitle: "El papeleo manual y el caos están quemando tus recursos.",
        img: "/Dilo_documentacion.webp", // Fire/Chaos
        theme: "orange",
        icon: <AlertTriangle className="w-6 h-6 text-orange-500" />,
        bgPattern: "radial-gradient(circle at 50% 50%, rgba(249,115,22,0.15) 0%, transparent 50%)",
    },
    {
        id: 3,
        title: "INTERVENCIÓN IA ACTIVADA",
        subtitle: "Dilo toma el control: automatizando pedidos y organizando el flujo de trabajo.",
        img: "/Dilo_atareado.webp", // Multitasking
        theme: "blue",
        icon: <Cpu className="w-6 h-6 text-blue-500" />,
        bgPattern: "radial-gradient(circle at 50% 50%, rgba(59,130,246,0.15) 0%, transparent 50%)",
    },
    {
        id: 4,
        title: "RENDIMIENTO MAXIMIZADO",
        subtitle: "Visualiza el crecimiento. Tus métricas despegan sin esfuerzo manual.",
        img: "/Dilo_graficas.webp", // Growth
        theme: "emerald",
        icon: <TrendingUp className="w-6 h-6 text-emerald-400" />,
        bgPattern: "radial-gradient(circle at 50% 50%, rgba(16,185,129,0.15) 0%, transparent 50%)",
    },
];

export default function DiloJourneySection() {
    const componentRef = useRef(null);
    const sliderRef = useRef(null);

    useLayoutEffect(() => {
        let ctx = gsap.context(() => {
            gsap.to(sliderRef.current, {
                xPercent: -75, // 4 panels -> move 3 lengths -> -100 * (3/4) = -75% ... OR simply -100 * (nbPanels - 1) / nbPanels? No, xPercent is relative to element width. 400vw width. Move to show last 100vw. So move 300vw. 300/400 = 75%. Correct.
                ease: "none",
                scrollTrigger: {
                    trigger: componentRef.current,
                    pin: true,
                    scrub: 1,
                    snap: 1 / (panels.length - 1),
                    end: "+=3000", // Distance to scroll to finish animation
                },
            });
        }, componentRef);

        return () => ctx.revert();
    }, []);

    return (
        <div ref={componentRef} className="relative w-full h-screen overflow-hidden bg-[#03040B] text-white">
            {/* Background Tech Mesh */}
            <div className="absolute inset-0 pointer-events-none opacity-20"
                style={{ backgroundImage: 'linear-gradient(rgba(255,77,28,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,77,28,0.07) 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
            </div>

            {/* Horizontal Track */}
            <div ref={sliderRef} className="flex w-[400vw] h-full">
                {panels.map((panel, i) => (
                    <div key={panel.id} className="w-screen h-full flex flex-col md:flex-row items-center justify-center p-8 relative border-r border-white/5">

                        {/* Ambient Background Spot */}
                        <div className="absolute inset-0 pointer-events-none" style={{ background: panel.bgPattern }}></div>

                        {/* Content Container - Tech Panel Look */}
                        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-8 max-w-7xl w-full items-center">

                            {/* Text Side (Swap order for even/odd?) */}
                            <div className={`space-y-6 ${i % 2 === 1 ? 'md:order-2 md:text-right' : 'md:text-left'}`}>
                                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border bg-opacity-10 backdrop-blur-md 
                  ${panel.theme === 'orange' ? 'border-orange-500/50 bg-orange-500/10 text-orange-400' :
                                        panel.theme === 'blue' ? 'border-blue-500/50 bg-blue-500/10 text-blue-400' :
                                            panel.theme === 'emerald' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400' :
                                                'border-orange-500/50 bg-orange-500/10 text-orange-400'}`}>
                                    {panel.icon}
                                    <span className="text-xs font-mono tracking-widest uppercase">System Log 0{panel.id}</span>
                                </div>

                                <h2 className="text-4xl md:text-6xl font-bold font-display uppercase tracking-tighter leading-tight">
                                    <span className={
                                        panel.theme === 'orange' ? 'text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-600' :
                                            panel.theme === 'blue' ? 'text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-600' :
                                                panel.theme === 'emerald' ? 'text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-600' :
                                                    'text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-600'
                                    }>
                                        {panel.title}
                                    </span>
                                </h2>

                                <p className="text-xl text-slate-400 max-w-xl font-light leading-relaxed">
                                    {panel.subtitle}
                                </p>

                                {/* Decorative Tech Lines */}
                                <div className={`h-1 w-24 rounded-full mt-8 
                  ${panel.theme === 'orange' ? 'bg-orange-500' :
                                        panel.theme === 'blue' ? 'bg-blue-500' :
                                            panel.theme === 'emerald' ? 'bg-emerald-500' :
                                                'bg-orange-500'}
                  ${i % 2 === 1 ? 'ml-auto' : ''}`}
                                />
                            </div>

                            {/* Image Side */}
                            <div className={`relative ${i % 2 === 1 ? 'md:order-1' : ''} flex justify-center`}>
                                {/* Tech Frame for Image */}
                                <div className="relative group">
                                    <div className={`absolute -inset-1 rounded-2xl opacity-30 blur-md transition duration-500 group-hover:opacity-60
                    ${panel.theme === 'orange' ? 'bg-orange-500' :
                                            panel.theme === 'blue' ? 'bg-blue-500' :
                                                panel.theme === 'emerald' ? 'bg-emerald-500' :
                                                    'bg-orange-500'}`}
                                    />
                                    <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-slate-900/50 backdrop-blur-sm p-2">
                                        {/* Corner accents */}
                                        <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-white/40"></div>
                                        <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-white/40"></div>
                                        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-white/40"></div>
                                        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-white/40"></div>

                                        <img
                                            src={panel.img}
                                            alt={panel.title}
                                            className="w-auto h-[40vh] md:h-[60vh] object-contain drop-shadow-2xl"
                                            width="800" height="600" loading="lazy"
                                        />
                                    </div>
                                </div>
                            </div>

                        </div>
                    </div>
                ))}
            </div>

            {/* Scroll indicator - decorative */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-50 mix-blend-screen">
                <span className="text-[10px] tracking-[0.2em] uppercase text-orange-400 animate-pulse">Scroll to Visualize</span>
                <div className="w-[1px] h-12 bg-gradient-to-b from-orange-400 to-transparent"></div>
            </div>
        </div>
    );
}
