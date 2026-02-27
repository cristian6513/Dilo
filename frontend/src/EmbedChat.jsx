import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import iziToast from 'izitoast';
import { useParams, useSearchParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { Bot, Send, Mic, StopCircle, MapPin, ShoppingBag, MessageCircle, X, Moon, Sun } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { SimpleDialog } from "@/components/ui/simple-dialog";
import MapComponent from "@/components/MapComponent";
import ProductGrid from "@/components/ProductGrid";

export default function EmbedChat() {
    const { businessId } = useParams();
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [showMap, setShowMap] = useState(false);
    const [businessName, setBusinessName] = useState('Asistente IA');
    const [isBotActive, setIsBotActive] = useState(true);

    // Brand Customization State
    const [brandColor, setBrandColor] = useState('#F97316'); // Default orange
    const [logoUrl, setLogoUrl] = useState(null);
    const [planTier, setPlanTier] = useState('FREE');

    // Marketplace State
    const [products, setProducts] = useState([]);

    // UI State
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [embedDarkMode, setEmbedDarkMode] = useState(false);
    const [searchParams] = useSearchParams();
    const mode = searchParams.get('mode') || 'store';
    const isChatMode = mode === 'chat';

    const messagesEndRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const chunksRef = useRef([]);

    useEffect(() => {
        if (isChatMode) {
            setIsChatOpen(true);
            // Force transparent background on body and html for this mode
            document.body.style.backgroundColor = 'transparent';
            document.documentElement.style.backgroundColor = 'transparent';
        }
        return () => {
            document.body.style.backgroundColor = '';
            document.documentElement.style.backgroundColor = '';
        };
    }, [isChatMode]);

    // Send config whenever color changes, but only if we have a valid color (not default if possible, but default is OK too)
    // Send config repeatedly to ensure parent receives it (iframe load race conditions)
    useEffect(() => {
        if (isChatMode) {
            const sendConfig = () => {
                window.parent.postMessage({
                    type: 'dilo-widget-config',
                    color: brandColor
                }, '*');
            };

            // Send immediately
            sendConfig();

            // Retry a few times to ensure widget.js is ready
            const interval = setInterval(sendConfig, 1000);
            const timeout = setTimeout(() => clearInterval(interval), 5000);

            return () => {
                clearInterval(interval);
                clearTimeout(timeout);
            };
        }
    }, [isChatMode, brandColor]);

    useEffect(() => {
        axios.get(`${import.meta.env.VITE_API_URL}/api/business/${businessId}`)
            .then(res => {
                const biz = res.data;
                setBusinessName(biz.name);
                setIsBotActive(biz.is_bot_active !== false);
                setBrandColor(biz.brand_color || '#F97316');
                setLogoUrl(biz.logo_url || null);
                setPlanTier(biz.plan_tier || 'FREE');

                if (!biz.is_bot_active || biz.is_bot_active === false) {
                    setMessages([{ role: 'bot', text: '😴 **El bot está offline.** Por favor contacta al negocio directamente.' }]);
                } else {
                    setMessages([{ role: 'bot', text: `¡Hola! Bienvenido a **${biz.name}**. ¿Qué deseas pedir?` }]);
                }
            })
            .catch(() => {
                setBusinessName('Asistente IA');
                setMessages([{ role: 'bot', text: `¡Hola! Soy tu asistente virtual. ¿Qué deseas pedir?` }]);
                iziToast.warning({ title: 'Aviso', message: 'No pudimos cargar el nombre del negocio', position: 'topRight' });
            });

        // Fetch products for marketplace
        axios.get(`${import.meta.env.VITE_API_URL}/api/business/${businessId}/public-products`)
            .then(res => {
                const list = Array.isArray(res.data) ? res.data : [];
                setProducts(list);
            })
            .catch(() => setProducts([]));
    }, [businessId]);

    useEffect(() => {
        if (isChatOpen) {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages, loading, isChatOpen]);

    const sendMessage = async (textToSend = input) => {
        if (!textToSend.trim()) return;

        const userMsg = { role: 'user', text: textToSend };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setLoading(true);

        // Ensure chat is open when sending a message (e.g. from product click)
        if (!isChatOpen) setIsChatOpen(true);

        try {
            const conversationHistory = messages.map(msg => ({
                role: msg.role === 'bot' ? 'assistant' : 'user',
                content: msg.text
            }));

            const token = localStorage.getItem('token');
            const headers = {};
            if (token) {
                headers.Authorization = `Bearer ${token}`;
            }

            const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/chat`, {
                business_id: businessId,
                message: userMsg.text,
                history: conversationHistory
            }, { headers });

            // Check if limit was reached
            if (response.data.limit_reached) {
                setMessages(prev => [...prev, { role: 'bot', text: response.data.reply }]);
                setIsBotActive(false);
            } else {
                setMessages(prev => [...prev, { role: 'bot', text: response.data.reply }]);
            }
        } catch (error) {
            setMessages(prev => [...prev, { role: 'bot', text: '🔴 Error de conexión con el restaurante.' }]);
        } finally {
            setLoading(false);
        }
    };

    // --- LÓGICA DE AUDIO ---
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            chunksRef.current = [];
            mediaRecorderRef.current.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
            mediaRecorderRef.current.onstop = async () => {
                const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
                setLoading(true);
                const formData = new FormData();
                formData.append('file', audioBlob, 'audio.webm');
                try {
                    const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/voice`, formData);
                    sendMessage(res.data.text);
                } catch (err) { console.error(err); setLoading(false); }
            };
            mediaRecorderRef.current.start();
            setIsRecording(true);
        } catch (err) { iziToast.error({ title: 'Error', message: 'Permiso de micrófono denegado', position: 'topRight' }); }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            // Release microphone
            mediaRecorderRef.current.stream?.getTracks().forEach(t => t.stop());
            setIsRecording(false);
        }
    };

    return (
        <div className={cn(
            "flex flex-col h-screen font-sans relative overflow-hidden transition-colors duration-300",
            isChatMode ? "bg-transparent" : embedDarkMode ? "bg-slate-900" : "bg-slate-50"
        )}>
            {/* Header — uses brandColor */}
            {!isChatMode && (
                <div className="shadow-md shrink-0 z-20 relative" style={{ backgroundColor: brandColor }}>
                    <div className="max-w-5xl mx-auto px-4 py-3 text-white flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            {logoUrl ? (
                                <img src={logoUrl} alt={businessName} className="w-10 h-10 rounded-full object-cover border-2 border-white/20" width="40" height="40" loading="lazy" />
                            ) : (
                                <div className="w-10 h-10 rounded-full flex items-center justify-center border-2 border-white/20" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>
                                    <ShoppingBag size={20} />
                                </div>
                            )}
                            <div>
                                <h2 className="text-base font-bold leading-tight">{businessName}</h2>
                                <div className="flex items-center gap-1.5 opacity-90">
                                    <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(74,222,128,0.5)]"></span>
                                    <span className="text-xs font-medium">En línea</span>
                                </div>
                            </div>
                        </div>
                        {/* Desktop Menu Links / Dark Mode Toggle */}
                        <button
                            onClick={() => setEmbedDarkMode(!embedDarkMode)}
                            className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                            title={embedDarkMode ? 'Modo Claro' : 'Modo Oscuro'}
                        >
                            {embedDarkMode ? <Sun size={16} /> : <Moon size={16} />}
                        </button>
                    </div>
                </div>
            )}

            {/* MAIN CONTENT: MENU GRID */}
            {!isChatMode && (
                <div className="flex-1 overflow-y-auto w-full">
                    <div className="max-w-5xl mx-auto w-full pb-24 pt-6 px-4">
                        {products.length > 0 ? (
                            <ProductGrid
                                products={products}
                                brandColor={planTier === 'FREE' ? '#F97316' : brandColor}
                                darkMode={embedDarkMode}
                                apiUrl={import.meta.env.VITE_API_URL}
                                onOrder={(orderText) => {
                                    setIsChatOpen(true);
                                    sendMessage(orderText);
                                }}
                            />
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full text-slate-400 p-8 text-center min-h-[400px]">
                                <ShoppingBag size={48} className="mb-4 opacity-20" />
                                <p className="text-lg">Este negocio aún no tiene productos visibles.</p>
                                <Button
                                    onClick={() => setIsChatOpen(true)}
                                    className="mt-6"
                                    style={{ backgroundColor: brandColor }}
                                >
                                    Hablar con el Asistente
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* FLOATING CHAT BUTTON (FAB) */}
            {!isChatMode && (
                <div className="fixed bottom-6 right-6 z-30">
                    <button
                        onClick={() => setIsChatOpen(!isChatOpen)}
                        className={cn(
                            "w-14 h-14 rounded-full shadow-xl flex items-center justify-center text-white transition-all transform hover:scale-105 active:scale-95",
                            isChatOpen ? "bg-slate-800 rotate-90" : ""
                        )}
                        style={!isChatOpen ? { backgroundColor: brandColor } : {}}
                    >
                        {isChatOpen ? <X size={24} /> : <MessageCircle size={28} fill="currentColor" />}
                    </button>
                </div>
            )}

            {/* CHAT OVERLAY */}
            <div
                className={cn(
                    "fixed z-40 shadow-2xl transition-all duration-300 ease-out flex flex-col overflow-hidden",
                    embedDarkMode ? "bg-slate-900" : "bg-white",
                    // MODE: Widget/Iframe (Full screen)
                    isChatMode && "inset-0 h-full w-full",
                    // MODE: Store/Landing
                    !isChatMode && [
                        // Mobile: Bottom Sheet
                        "inset-x-0 bottom-0 rounded-t-2xl",
                        isChatOpen ? "h-[85%] translate-y-0" : "h-[0%] translate-y-[100%]",
                        // Desktop: Floating Widget Card
                        "md:left-auto md:right-6 md:bottom-24 md:w-[380px] md:h-[600px] md:rounded-2xl md:border",
                        embedDarkMode ? "md:border-slate-700" : "md:border-slate-200",
                        !isChatMode && isChatOpen ? "md:opacity-100 md:translate-y-0 md:pointer-events-auto" : "md:opacity-0 md:translate-y-4 md:pointer-events-none"
                    ]
                )}
                style={isChatMode ? { height: '100%', borderRadius: 0 } : {}}
            >
                {/* Chat Header */}
                <div
                    className={cn(
                        "p-3 flex items-center justify-between transition-colors",
                        (planTier === 'PRO' || planTier === 'ENTERPRISE') ? "text-white" : "bg-slate-50/50 text-slate-700"
                    )}
                    style={(planTier === 'PRO' || planTier === 'ENTERPRISE') ? { backgroundColor: brandColor } : {}}
                >
                    <div className="flex items-center gap-2">
                        {/* Dynamic Icon based on Plan */}
                        {(planTier === 'PRO' || planTier === 'ENTERPRISE') && logoUrl ? (
                            <img src={logoUrl} alt="Logo" className="w-8 h-8 rounded-full object-cover" width="32" height="32" loading="lazy" />
                        ) : (
                            <div className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center",
                                (planTier === 'PRO' || planTier === 'ENTERPRISE') ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                            )}>
                                <Bot size={18} />
                            </div>
                        )}

                        {/* Dynamic Name based on Plan */}
                        <div>
                            <p className="text-sm font-bold">
                                {(planTier === 'PRO' || planTier === 'ENTERPRISE') ? businessName : 'Asistente Virtual'}
                            </p>
                            <p className={cn("text-[10px]", (planTier === 'PRO' || planTier === 'ENTERPRISE') ? "text-white/80" : "text-slate-400")}>
                                {(planTier === 'PRO' || planTier === 'ENTERPRISE') ? 'En línea' : 'Hecho por Dilo'}
                            </p>
                        </div>
                    </div>

                    {/* Close Button */}
                    <button
                        onClick={() => setIsChatOpen(false)}
                        className={cn(
                            "p-2 rounded-full transition-colors",
                            (planTier === 'PRO' || planTier === 'ENTERPRISE') ? "text-white/80 hover:bg-white/20" : "text-slate-400 hover:bg-slate-100"
                        )}
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Messages Area */}
                <div className={cn("flex-1 overflow-y-auto p-4 space-y-4", embedDarkMode ? "bg-slate-800" : "bg-slate-50")}>
                    {messages.map((msg, i) => (
                        <div key={i} className={cn("flex gap-2 max-w-[90%]", msg.role === 'user' ? "ml-auto flex-row-reverse" : "")}>
                            <div
                                className={cn("p-3 rounded-2xl text-sm shadow-sm",
                                    msg.role === 'user' ? "text-white rounded-tr-none"
                                        : embedDarkMode ? "bg-slate-700 text-slate-200 border border-slate-600 rounded-tl-none"
                                            : "bg-white text-slate-700 border border-slate-200 rounded-tl-none"
                                )}
                                style={msg.role === 'user' ? { backgroundColor: brandColor } : undefined}
                            >
                                <ReactMarkdown>{msg.text}</ReactMarkdown>
                            </div>
                        </div>
                    ))}
                    {loading && (
                        <div className="flex items-center gap-1.5 ml-4 py-2">
                            <div className="flex gap-1">
                                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                            </div>
                            <span className="text-xs text-slate-400 ml-1">Escribiendo</span>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className={cn("p-3 flex gap-2 pb-6 md:pb-3", embedDarkMode ? "bg-slate-900" : "bg-white")}>
                    <Button
                        onClick={() => isBotActive && setShowMap(true)}
                        disabled={!isBotActive}
                        size="icon"
                        variant="ghost"
                        className="text-slate-400 hover:text-slate-600 hover:bg-slate-50"
                    >
                        <MapPin size={20} />
                    </Button>

                    <div className="flex-1 relative">
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                            placeholder={isBotActive ? "Escribe tu pedido..." : "Chat cerrado"}
                            disabled={!isBotActive || loading}
                            className={cn("w-full rounded-full border-none pl-4 pr-10 h-10", embedDarkMode ? "bg-slate-800 text-white placeholder:text-slate-500" : "bg-slate-100")}
                        />
                        {!input.trim() && (
                            <button
                                className={cn("absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 p-1 rounded-full hover:bg-slate-200 transition-colors", isRecording && "text-red-500 animate-pulse")}
                                onMouseDown={startRecording} onMouseUp={stopRecording}
                                onTouchStart={startRecording} onTouchEnd={stopRecording}
                            >
                                {isRecording ? <StopCircle size={18} /> : <Mic size={18} />}
                            </button>
                        )}
                    </div>

                    {input.trim() && (
                        <Button
                            onClick={() => sendMessage()}
                            size="icon"
                            className="rounded-full w-10 h-10 shrink-0 text-white shadow-md transition-transform hover:scale-105"
                            style={{ backgroundColor: brandColor }}
                        >
                            <Send size={18} />
                        </Button>
                    )}
                </div>
            </div>

            {/* Watermark — only show on FREE plan */}
            {planTier === 'FREE' && (
                <div className={cn(
                    "fixed left-0 w-full text-[10px] text-center text-slate-300 py-1 pointer-events-none z-50 bg-gradient-to-t from-white to-transparent transition-all duration-300 dark:from-slate-900 dark:to-transparent dark:text-slate-600",
                    isChatOpen ? "bottom-20" : "bottom-0"
                )}>
                    Powered by Dilo
                </div>
            )}

            <SimpleDialog
                isOpen={showMap}
                onClose={() => setShowMap(false)}
                title="Enviar Ubicación"
                description={
                    <div className="w-full mt-4">
                        <MapComponent
                            onLocationSelect={(pos) => {
                                const locMsg = `📍 UBICACIÓN: ${pos.lat}, ${pos.lng}`;
                                sendMessage(locMsg);
                                setShowMap(false);
                            }}
                            height="300px"
                        />
                    </div>
                }
                confirmText="Cerrar"
                onConfirm={() => setShowMap(false)}
            />
        </div>
    );
}