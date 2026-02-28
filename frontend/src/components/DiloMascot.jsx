import React, { useState } from 'react';
import { Sparkles, Zap, MessageSquare } from 'lucide-react';

export default function DiloMascot({ alt }) {
    const [isClicked, setIsClicked] = useState(false);

    const handleClick = () => {
        setIsClicked(true);
        setTimeout(() => setIsClicked(false), 600);
    };

    return (
        <div className="relative w-full h-full flex items-center justify-center">

            {/* Cyan Glow Effect — simplified on mobile via CSS */}
            <div className="absolute inset-0 flex items-center justify-center mascot-effects">
                {/* Glow principal brand — single pulse on mobile */}
                <div className="absolute w-[120%] h-[120%] bg-orange-500/20 rounded-full blur-[100px] md:animate-pulse" style={{ animationDuration: '4s' }} />
                <div className="hidden md:block absolute w-[100%] h-[100%] bg-orange-400/10 rounded-full blur-[80px] animate-pulse" style={{ animationDuration: '3s', animationDelay: '1s' }} />

                {/* Anillo de luz — disabled on mobile */}
                <div className="hidden md:block absolute w-[90%] h-[90%] rounded-full border-2 border-orange-400/20 animate-ping" style={{ animationDuration: '3s' }} />
            </div>

            {/* Floating Icons — hidden on mobile for performance */}
            <div className="hidden md:block absolute top-[15%] right-[10%] animate-float-slow opacity-40">
                <div className="w-10 h-10 rounded-full bg-orange-500/10 backdrop-blur-sm border border-orange-400/20 flex items-center justify-center">
                    <Sparkles size={18} className="text-orange-400" />
                </div>
            </div>
            <div className="hidden md:block absolute bottom-[25%] left-[5%] animate-float-slow opacity-40" style={{ animationDelay: '1s' }}>
                <div className="w-10 h-10 rounded-full bg-blue-500/10 backdrop-blur-sm border border-blue-400/20 flex items-center justify-center">
                    <Zap size={18} className="text-blue-400" />
                </div>
            </div>
            <div className="hidden md:block absolute top-[45%] right-[0%] animate-float-slow opacity-40" style={{ animationDelay: '2s' }}>
                <div className="w-10 h-10 rounded-full bg-blue-500/10 backdrop-blur-sm border border-blue-400/20 flex items-center justify-center">
                    <MessageSquare size={18} className="text-blue-400" />
                </div>
            </div>

            {/* Main Mascot Container */}
            <div
                onClick={handleClick}
                className={`relative cursor-pointer transition-transform duration-300 z-10 will-change-transform ${isClicked ? 'scale-95' : 'scale-100 hover:scale-105'
                    }`}
                style={{
                    animation: 'float-slow 6s ease-in-out infinite',
                    filter: 'drop-shadow(0 30px 80px rgba(255, 77, 28, 0.45))',
                }}
            >
                {/* Mascot Image */}
                <img
                    src="/mascot.webp"
                    alt={alt || "Mascota de DILO - Asistente IA conversacional"}
                    className="w-full h-full object-contain select-none"
                    draggable="false"
                    fetchPriority="high"
                    width="600"
                    height="600"
                />
            </div>

        </div>
    );
}
