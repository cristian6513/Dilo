import React from 'react';
import { cn } from "@/lib/utils";

const VoiceInput = ({ isRecording, onStart, onStop, textInput, onTextInputChange, onSendText, onLocationClick, showLocationButton = true, loading = false }) => {
    return (
        <div className="absolute bottom-0 left-0 w-full z-30">
            {/* Floating Glass Input Bar */}
            <div className="absolute bottom-6 left-4 right-4 h-16 rounded-full bg-white/65 dark:bg-[#1e1412]/70 backdrop-blur-md shadow-glass flex items-center px-2 justify-between border border-white/40 dark:border-white/10 z-20">

                {showLocationButton && (
                    <button
                        onClick={onLocationClick}
                        className="size-10 rounded-full flex items-center justify-center text-slate-500 hover:text-primary hover:bg-primary/10 transition-colors mr-1"
                        title="Enviar Ubicación"
                    >
                        <span className="material-symbols-outlined text-[24px]">location_on</span>
                    </button>
                )}

                <input
                    className="flex-1 bg-transparent border-none focus:ring-0 text-[#181210] dark:text-white placeholder-gray-500 text-base font-medium mr-2"
                    placeholder="Escribe un mensaje..."
                    type="text"
                    value={textInput}
                    onChange={(e) => onTextInputChange(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && onSendText()}
                />

                {/* Action Button: Send or Mic */}
                {textInput.trim() ? (
                    <button
                        onClick={onSendText}
                        disabled={loading}
                        className={cn(
                            "size-10 rounded-full text-white flex items-center justify-center transition-transform shadow-glow",
                            loading ? "bg-primary/50 cursor-not-allowed" : "bg-primary hover:scale-105"
                        )}
                    >
                        <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>arrow_upward</span>
                    </button>
                ) : (
                    <button
                        disabled={loading || isRecording}
                        className={cn(
                            "size-10 rounded-full flex items-center justify-center transition-all shadow-glow",
                            isRecording ? "bg-red-500 animate-pulse text-white" : "bg-primary text-white hover:scale-105",
                            loading && !isRecording && "bg-primary/50 cursor-not-allowed text-white/50 hover:scale-100"
                        )}
                        onMouseDown={onStart}
                        onMouseUp={onStop}
                        onTouchStart={onStart}
                        onTouchEnd={onStop}
                    >
                        <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
                            {isRecording ? "stop" : "mic"}
                        </span>
                    </button>
                )}
            </div>

            {/* Voice Status Text - Optional Overlay */}
            {isRecording && (
                <div className="absolute bottom-24 left-0 right-0 flex justify-center pointer-events-none">
                    <div className="bg-black/50 backdrop-blur-md px-4 py-1 rounded-full text-white text-xs font-bold uppercase tracking-widest animate-pulse border border-white/10">
                        Escuchando...
                    </div>
                </div>
            )}

            {/* Gradient Fade at bottom to blend mesh */}
            <div className="absolute bottom-0 w-full h-32 bg-gradient-to-t from-[#f8f6f5] dark:from-[#1a100d] via-[#f8f6f5]/50 dark:via-[#1a100d]/50 to-transparent pointer-events-none z-10"></div>
        </div>
    );
};

export default VoiceInput;
