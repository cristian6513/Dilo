import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import iziToast from 'izitoast';
import { useParams, useSearchParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import { Bot, Send, Mic, StopCircle, MapPin, ShoppingBag, MessageCircle, X, Moon, Sun, Sparkles } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { SimpleDialog } from "@/components/ui/simple-dialog";
import MapComponent from "@/components/MapComponent";
import ProductGrid from "@/components/ProductGrid";
import TelegramShopView from "@/components/TelegramShopView";
import PageMeta from "@/components/PageMeta";

export default function EmbedChat() {
    const { businessId } = useParams();
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingSeconds, setRecordingSeconds] = useState(60);
    const recordingTimerRef = useRef(null);
    const [showMap, setShowMap] = useState(false);
    const [businessName, setBusinessName] = useState('Asistente IA');
    const [isBotActive, setIsBotActive] = useState(true);

    // Brand Customization State
    const [brandColor, setBrandColor] = useState('#F97316');
    const [logoUrl, setLogoUrl] = useState(null);
    const [planTier, setPlanTier] = useState('FREE');
    const [businessCategory, setBusinessCategory] = useState('RESTAURANTE');
    const [currencySymbol, setCurrencySymbol] = useState('$');

    // Marketplace State
    const [products, setProducts] = useState([]);

    // Telegram Mini App State
    const [isTelegramApp, setIsTelegramApp] = useState(false);
    const [tgChatId, setTgChatId] = useState(null);
    const [orderConfirmedTg, setOrderConfirmedTg] = useState(false);
    const [bizLoaded, setBizLoaded] = useState(false);

    // UI State
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [embedDarkMode, setEmbedDarkMode] = useState(() => localStorage.getItem('dilo_embed_dark') === 'true');
    const [inputFocused, setInputFocused] = useState(false);
    const [searchParams] = useSearchParams();
    const mode = searchParams.get('mode') || 'store';
    const isChatMode = mode === 'chat';
    const isSupport = businessCategory === 'SOPORTE';
    // For SOPORTE: always show chat, no catalog
    const showCatalog = !isChatMode && !isSupport;

    const messagesEndRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const chunksRef = useRef([]);

    useEffect(() => {
        if (isChatMode) {
            setIsChatOpen(true);
            document.body.style.backgroundColor = 'transparent';
            document.documentElement.style.backgroundColor = 'transparent';
        }
        return () => {
            document.body.style.backgroundColor = '';
            document.documentElement.style.backgroundColor = '';
        };
    }, [isChatMode]);

    // SOPORTE category: skip catalog, go straight to chat
    useEffect(() => {
        if (businessCategory === 'SOPORTE') {
            setIsChatOpen(true);
        }
    }, [businessCategory]);

    // Telegram Mini App: detect context, notify ready, expand to full screen.
    // Dual check: initData (present when opened via keyboard button) OR
    // platform !== 'unknown' (Telegram always sets android/ios/tdesktop/etc;
    // in a plain browser the SDK loads but leaves platform as 'unknown').
    useEffect(() => {
        const twa = window.Telegram?.WebApp;
        const inTelegram = !!(twa && (
            twa.initData ||
            (twa.platform && twa.platform !== 'unknown')
        ));
        if (inTelegram) {
            setIsTelegramApp(true);
            setTgChatId(twa.initDataUnsafe?.user?.id || null);
            twa.ready();
            twa.expand();
        }
    }, []);

    useEffect(() => {
        if (isChatMode) {
            const sendConfig = () => {
                window.parent.postMessage({ type: 'dilo-widget-config', color: brandColor }, '*');
            };
            sendConfig();
            const interval = setInterval(sendConfig, 1000);
            const timeout = setTimeout(() => clearInterval(interval), 5000);
            return () => { clearInterval(interval); clearTimeout(timeout); };
        }
    }, [isChatMode, brandColor]);

    useEffect(() => {
        const base = import.meta.env.VITE_API_URL;
        Promise.all([
            axios.get(`${base}/api/business/${businessId}`),
            axios.get(`${base}/api/business/${businessId}/public-products`)
        ]).then(([bizRes, prodsRes]) => {
            const biz = bizRes.data;
            setBusinessName(biz.name);
            setIsBotActive(biz.is_bot_active !== false);
            setBrandColor(biz.brand_color || '#F97316');
            setLogoUrl(biz.logo_url || null);
            setPlanTier(biz.plan_tier || 'FREE');
            setBusinessCategory(biz.category || 'RESTAURANTE');
            setCurrencySymbol(biz.currency_symbol || '$');
            if (!biz.is_bot_active || biz.is_bot_active === false) {
                setMessages([{ role: 'bot', text: '😴 **El bot está offline.** Por favor contacta al negocio directamente.' }]);
            } else {
                const _greetings = {
                    RESTAURANTE: `¡Hola! Bienvenido a **${biz.name}** 🍔. ¿Qué deseas pedir hoy?`,
                    SALUD:       `¡Hola! Bienvenido a **${biz.name}** 🩺. ¿En qué podemos ayudarte? Puedo ayudarte a agendar una cita.`,
                    HOSPEDAJE:   `¡Hola! Bienvenido a **${biz.name}** 🏨. ¿Deseas hacer una reserva? Cuéntame las fechas de tu estadía.`,
                    BELLEZA:     `¡Hola! Bienvenido a **${biz.name}** 💅. ¿Qué servicio deseas agendar hoy?`,
                    SERVICIOS:   `¡Hola! Bienvenido a **${biz.name}** 🔧. ¿En qué podemos ayudarte hoy?`,
                    CITAS:       `¡Hola! Bienvenido a **${biz.name}** 📅. ¿Qué servicio deseas agendar?`,
                    SOPORTE:     `¡Hola! Bienvenido al soporte de **${biz.name}** 💬. ¿En qué puedo ayudarte?`,
                    TIENDA:      `¡Hola! Bienvenido a **${biz.name}** 🛍️. ¿Qué producto estás buscando hoy?`,
                };
                setMessages([{ role: 'bot', text: _greetings[biz.category] || `¡Hola! Bienvenido a **${biz.name}**. ¿En qué puedo ayudarte?` }]);
            }
            const list = Array.isArray(prodsRes.data) ? prodsRes.data : [];
            setProducts(list);
        }).catch(() => {
            setBusinessName('Asistente IA');
            setMessages([{ role: 'bot', text: `¡Hola! Soy tu asistente virtual. ¿Qué deseas pedir?` }]);
            setProducts([]);
            iziToast.warning({ title: 'Aviso', message: 'No pudimos cargar el negocio', position: 'topRight' });
        }).finally(() => setBizLoaded(true));
    }, [businessId]);

    useEffect(() => {
        if (isChatOpen) messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, loading, isChatOpen]);

    const sendMessage = async (textToSend = input) => {
        if (!textToSend.trim()) return;
        const userMsg = { role: 'user', text: textToSend };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setLoading(true);
        if (!isChatOpen) setIsChatOpen(true);
        try {
            const conversationHistory = messages.map(msg => ({
                role: msg.role === 'bot' ? 'assistant' : 'user',
                content: msg.text
            }));
            const token = localStorage.getItem('token');
            const headers = {};
            if (token) headers.Authorization = `Bearer ${token}`;
            const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/chat`, {
                business_id: businessId, message: userMsg.text, history: conversationHistory
            }, { headers });
            if (response.data.limit_reached) {
                setMessages(prev => [...prev, { role: 'bot', text: response.data.reply }]);
                setIsBotActive(false);
            } else {
                setMessages(prev => [...prev, { role: 'bot', text: response.data.reply }]);

                // Telegram Mini App: close after order confirmation
                if (response.data.order_id && isTelegramApp) {
                    setOrderConfirmedTg(true);
                    const twa = window.Telegram?.WebApp;
                    if (twa) {
                        // sendData only works when opened via keyboard button (query_id present)
                        if (twa.initDataUnsafe?.query_id) {
                            twa.sendData(JSON.stringify({ action: 'order_placed', order_id: response.data.order_id }));
                        }
                        // For all Telegram contexts: close after showing the confirmation reply
                        setTimeout(() => twa.close(), 2500);
                    }
                }
            }
        } catch (_err) {
            setMessages(prev => [...prev, { role: 'bot', text: '🔴 Error de conexión. Por favor intenta de nuevo.' }]);
        } finally {
            setLoading(false);
        }
    };

    const startRecording = async () => {
        if (isRecording) return;
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
            const fileExt = mimeType === 'audio/webm' ? 'webm' : 'mp4';
            mediaRecorderRef.current = new MediaRecorder(stream, { mimeType });
            chunksRef.current = [];
            mediaRecorderRef.current.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
            mediaRecorderRef.current.onstop = async () => {
                const audioBlob = new Blob(chunksRef.current, { type: mimeType });
                setLoading(true);
                const formData = new FormData();
                formData.append('file', audioBlob, `audio.${fileExt}`);
                try {
                    const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/voice`, formData);
                    sendMessage(res.data.text);
                } catch (err) { console.error(err); setLoading(false); }
            };
            mediaRecorderRef.current.start();
            setIsRecording(true);
            setRecordingSeconds(60);
            recordingTimerRef.current = setInterval(() => {
                setRecordingSeconds(prev => {
                    if (prev <= 1) {
                        if (mediaRecorderRef.current) {
                            mediaRecorderRef.current.stop();
                            mediaRecorderRef.current.stream?.getTracks().forEach(t => t.stop());
                        }
                        setIsRecording(false);
                        clearInterval(recordingTimerRef.current);
                        return 60;
                    }
                    return prev - 1;
                });
            }, 1000);
        } catch (_err) { iziToast.error({ title: 'Error', message: 'Permiso de micrófono denegado', position: 'topRight' }); }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            clearInterval(recordingTimerRef.current);
            setRecordingSeconds(60);
            mediaRecorderRef.current.stop();
            mediaRecorderRef.current.stream?.getTracks().forEach(t => t.stop());
            setIsRecording(false);
        }
    };

    const isPro = planTier === 'PRO' || planTier === 'ENTERPRISE';

    // Derived colors
    const brandColorLight = brandColor + '18';
    const brandColorMid = brandColor + '35';

    // Telegram Mini App: show catalog instead of chat
    if (isTelegramApp) {
        if (!bizLoaded) return (
            <div className="min-h-screen flex items-center justify-center"
                style={{ backgroundColor: 'var(--tg-theme-bg-color, #ffffff)' }}>
                <div className="w-8 h-8 rounded-full border-4 animate-spin"
                    style={{ borderColor: brandColor, borderTopColor: 'transparent' }} />
            </div>
        );
        return (
            <TelegramShopView
                businessId={businessId}
                businessName={businessName}
                brandColor={brandColor}
                logoUrl={logoUrl}
                products={products}
                category={businessCategory}
                isBotActive={isBotActive}
                apiUrl={import.meta.env.VITE_API_URL || ''}
            />
        );
    }

    return (
        <div className={cn(
            "flex flex-col h-screen font-sans relative overflow-hidden transition-colors duration-300",
            isChatMode ? "bg-transparent" : embedDarkMode ? "bg-slate-950" : "bg-slate-50"
        )}>
            <PageMeta title={businessName !== 'Asistente IA' ? businessName : null} noindex />

            {/* ─── STORE HEADER ─────────────────────────────────────────────── */}
            {showCatalog && (
                <div className="shrink-0 z-20 relative overflow-hidden" style={{ backgroundColor: brandColor }}>
                    {/* Decorative light sweep */}
                    <div className="absolute inset-0 pointer-events-none"
                        style={{ background: `radial-gradient(ellipse at 85% 50%, rgba(255,255,255,0.18) 0%, transparent 65%)` }} />
                    <div className="absolute bottom-0 left-0 right-0 h-px opacity-20"
                        style={{ background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.6), transparent)` }} />

                    <div className="max-w-5xl mx-auto px-4 py-3.5 text-white flex items-center justify-between relative z-10">
                        <div className="flex items-center gap-3">
                            {logoUrl ? (
                                <img src={logoUrl} alt={businessName}
                                    className="w-11 h-11 rounded-2xl object-cover shadow-lg"
                                    style={{ border: '2px solid rgba(255,255,255,0.3)' }}
                                    width="44" height="44" loading="lazy" />
                            ) : (
                                <div className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-lg"
                                    style={{ backgroundColor: 'rgba(255,255,255,0.2)', border: '2px solid rgba(255,255,255,0.25)' }}>
                                    <ShoppingBag size={20} />
                                </div>
                            )}
                            <div>
                                <h2 className="text-base font-black leading-tight tracking-tight">{businessName}</h2>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"
                                        style={{ boxShadow: '0 0 8px rgba(74,222,128,0.9)' }}></span>
                                    <span className="text-[11px] font-semibold opacity-90">Asistente IA · En línea</span>
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={() => { const next = !embedDarkMode; setEmbedDarkMode(next); localStorage.setItem('dilo_embed_dark', next); }}
                            className="p-2.5 rounded-xl transition-all border"
                            style={{ backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.2)' }}
                            title={embedDarkMode ? 'Modo Claro' : 'Modo Oscuro'}
                        >
                            {embedDarkMode ? <Sun size={15} /> : <Moon size={15} />}
                        </button>
                    </div>
                </div>
            )}

            {/* ─── PRODUCT GRID ─────────────────────────────────────────────── */}
            {showCatalog && (
                <div className="flex-1 overflow-y-auto w-full">
                    <div className="max-w-5xl mx-auto w-full pb-28 pt-5 px-4">
                        {products.length > 0 ? (
                            <ProductGrid
                                products={products}
                                brandColor={isPro ? brandColor : '#F97316'}
                                darkMode={embedDarkMode}
                                apiUrl={import.meta.env.VITE_API_URL}
                                category={businessCategory}
                                currencySymbol={currencySymbol}
                                onOrder={(orderText) => { setIsChatOpen(true); sendMessage(orderText); }}
                            />
                        ) : (
                            <div className="flex flex-col items-center justify-center min-h-[420px] text-center px-6">
                                <div className="w-20 h-20 rounded-3xl flex items-center justify-center mb-5 shadow-inner"
                                    style={{ backgroundColor: brandColorLight, border: `2px dashed ${brandColorMid}` }}>
                                    <ShoppingBag size={32} style={{ color: brandColor, opacity: 0.6 }} />
                                </div>
                                <p className={cn("text-base font-bold mb-1", embedDarkMode ? "text-slate-300" : "text-slate-600")}>
                                    Catálogo en preparación
                                </p>
                                <p className={cn("text-sm mb-6", embedDarkMode ? "text-slate-500" : "text-slate-400")}>
                                    Mientras tanto, el asistente IA puede ayudarte
                                </p>
                                <button
                                    onClick={() => setIsChatOpen(true)}
                                    className="px-6 py-3 rounded-2xl text-white text-sm font-bold shadow-lg transition-all hover:brightness-110 active:scale-95 flex items-center gap-2"
                                    style={{ backgroundColor: brandColor, boxShadow: `0 8px 24px ${brandColor}40` }}
                                >
                                    <MessageCircle size={16} fill="white" />
                                    Hablar con el Asistente
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ─── FAB BUTTON ───────────────────────────────────────────────── */}
            {showCatalog && (
                <div className="fixed bottom-6 right-6 z-30 flex flex-col items-end gap-2.5">
                    {/* Tooltip */}
                    {!isChatOpen && (
                        <div className={cn(
                            "animate-in fade-in slide-in-from-bottom-2 duration-500 px-3.5 py-2 rounded-2xl text-xs font-bold shadow-xl border",
                            embedDarkMode
                                ? "bg-slate-800 text-slate-200 border-slate-700"
                                : "bg-white text-slate-700 border-slate-100"
                        )}>
                            ¿En qué te ayudo? 👋
                            {/* Tail */}
                            <div className={cn(
                                "absolute -bottom-1.5 right-5 w-3 h-3 rotate-45",
                                embedDarkMode ? "bg-slate-800 border-r border-b border-slate-700" : "bg-white border-r border-b border-slate-100"
                            )} />
                        </div>
                    )}

                    {/* FAB */}
                    <div className="relative">
                        {/* Outer pulse ring */}
                        {!isChatOpen && (
                            <span className="absolute inset-0 rounded-full animate-ping opacity-25"
                                style={{ backgroundColor: brandColor }} />
                        )}
                        <button
                            onClick={() => setIsChatOpen(!isChatOpen)}
                            className="relative w-14 h-14 rounded-full flex items-center justify-center text-white transition-all duration-300 hover:scale-110 active:scale-95"
                            style={{
                                backgroundColor: isChatOpen ? '#0f172a' : brandColor,
                                boxShadow: isChatOpen
                                    ? '0 8px 28px rgba(0,0,0,0.4)'
                                    : `0 8px 32px ${brandColor}70`,
                            }}
                        >
                            <div className={cn(
                                "transition-all duration-300",
                                isChatOpen ? "rotate-90" : "rotate-0"
                            )}>
                                {isChatOpen
                                    ? <X size={22} />
                                    : <MessageCircle size={26} fill="white" />
                                }
                            </div>
                        </button>
                    </div>
                </div>
            )}

            {/* ─── CHAT OVERLAY ─────────────────────────────────────────────── */}
            <div
                className={cn(
                    "fixed z-40 transition-all duration-300 ease-out flex flex-col overflow-hidden",
                    embedDarkMode ? "bg-slate-900" : "bg-white",
                    isChatMode && "inset-0 h-full w-full",
                    !isChatMode && [
                        "inset-x-0 bottom-0 rounded-t-3xl",
                        isChatOpen ? "h-[88%] translate-y-0 shadow-2xl" : "h-[0%] translate-y-[100%]",
                        "md:left-auto md:right-6 md:bottom-24 md:w-[390px] md:h-[600px] md:rounded-3xl md:border",
                        embedDarkMode ? "md:border-slate-700/60" : "md:border-slate-200/80",
                        !isChatMode && isChatOpen
                            ? "md:opacity-100 md:translate-y-0 md:pointer-events-auto"
                            : "md:opacity-0 md:translate-y-5 md:pointer-events-none"
                    ]
                )}
                style={isChatMode ? { height: '100%', borderRadius: 0 } : {
                    boxShadow: isChatOpen ? `0 -4px 60px rgba(0,0,0,0.18), 0 25px 50px rgba(0,0,0,0.22)` : 'none'
                }}
            >
                {/* ── Chat Header ── */}
                <div
                    className="shrink-0 relative overflow-hidden"
                    style={isPro
                        ? { backgroundColor: brandColor }
                        : embedDarkMode
                            ? { backgroundColor: '#0f172a', borderBottom: '1px solid rgba(255,255,255,0.06)' }
                            : { backgroundColor: '#ffffff', borderBottom: '1px solid rgba(0,0,0,0.06)' }
                    }
                >
                    {/* Decorative gradient for PRO */}
                    {isPro && (
                        <div className="absolute inset-0 pointer-events-none"
                            style={{ background: 'radial-gradient(ellipse at 90% 50%, rgba(255,255,255,0.15) 0%, transparent 60%)' }} />
                    )}

                    <div className="relative z-10 px-4 py-3.5 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            {/* Avatar */}
                            <div className="relative">
                                {isPro && logoUrl ? (
                                    <img src={logoUrl} alt="Logo"
                                        className="w-9 h-9 rounded-xl object-cover shadow-md"
                                        style={{ border: '2px solid rgba(255,255,255,0.3)' }}
                                        width="36" height="36" loading="lazy" />
                                ) : (
                                    <div className={cn(
                                        "w-9 h-9 rounded-xl flex items-center justify-center shadow-sm",
                                        isPro
                                            ? "bg-white/20 text-white"
                                            : embedDarkMode
                                                ? "bg-slate-700 text-slate-300"
                                                : "text-white"
                                    )}
                                        style={!isPro ? { backgroundColor: brandColor } : undefined}
                                    >
                                        <Sparkles size={16} />
                                    </div>
                                )}
                                {/* Online dot */}
                                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-400 border-2"
                                    style={{
                                        borderColor: isPro ? brandColor : embedDarkMode ? '#0f172a' : 'white',
                                        boxShadow: '0 0 6px rgba(74,222,128,0.7)'
                                    }} />
                            </div>

                            <div>
                                <p className={cn("text-sm font-bold leading-tight",
                                    isPro ? "text-white" : embedDarkMode ? "text-slate-100" : "text-slate-800"
                                )}>
                                    {isPro ? businessName : 'Asistente Virtual'}
                                </p>
                                <p className={cn("text-[10px] font-medium mt-0.5",
                                    isPro ? "text-white/75" : embedDarkMode ? "text-slate-500" : "text-slate-400"
                                )}>
                                    {isPro ? 'IA personalizada · En línea' : 'Hecho con Dilo · En línea'}
                                </p>
                            </div>
                        </div>

                        {/* Close Button */}
                        {!isChatMode && !isSupport && (
                            <button
                                onClick={() => setIsChatOpen(false)}
                                className={cn(
                                    "p-2 rounded-xl transition-all",
                                    isPro
                                        ? "text-white/80 hover:bg-white/15 hover:text-white"
                                        : embedDarkMode
                                            ? "text-slate-500 hover:bg-slate-800 hover:text-slate-300"
                                            : "text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                                )}
                            >
                                <X size={18} />
                            </button>
                        )}
                    </div>
                </div>

                {/* ── Messages Area ── */}
                <div className={cn(
                    "flex-1 overflow-y-auto px-4 py-5 space-y-3",
                    embedDarkMode ? "bg-slate-900" : "bg-slate-50/60"
                )}
                    style={embedDarkMode
                        ? { backgroundImage: 'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.02) 0%, transparent 60%)' }
                        : { backgroundImage: 'radial-gradient(ellipse at 50% 0%, rgba(0,0,0,0.015) 0%, transparent 60%)' }
                    }
                >
                    {messages.map((msg, i) => (
                        <div
                            key={i}
                            className={cn(
                                "flex gap-2 max-w-[88%] animate-in fade-in slide-in-from-bottom-2 duration-300",
                                msg.role === 'user' ? "ml-auto flex-row-reverse" : ""
                            )}
                            style={{ animationDelay: `${i * 40}ms` }}
                        >
                            {/* Bot avatar chip */}
                            {msg.role === 'bot' && (
                                <div className="w-7 h-7 rounded-xl shrink-0 flex items-center justify-center self-end mb-0.5 shadow-sm"
                                    style={{ backgroundColor: brandColor }}>
                                    <Sparkles size={12} color="white" />
                                </div>
                            )}

                            <div className={cn(
                                "px-3.5 py-2.5 text-sm leading-relaxed shadow-sm",
                                msg.role === 'user'
                                    ? "text-white rounded-2xl rounded-tr-sm"
                                    : cn(
                                        "rounded-2xl rounded-tl-sm",
                                        embedDarkMode
                                            ? "bg-slate-800 text-slate-200 border border-slate-700/70"
                                            : "bg-white text-slate-700 border border-slate-200/80"
                                    )
                            )}
                                style={msg.role === 'user'
                                    ? { backgroundColor: brandColor, boxShadow: `0 2px 12px ${brandColor}40` }
                                    : undefined
                                }
                            >
                                <ReactMarkdown rehypePlugins={[rehypeSanitize]}>{msg.text}</ReactMarkdown>
                            </div>
                        </div>
                    ))}

                    {/* Telegram Mini App: closing banner */}
                    {orderConfirmedTg && (
                        <div className="flex justify-center animate-in fade-in duration-300">
                            <div className="px-4 py-2 rounded-full text-xs font-bold text-white shadow-lg flex items-center gap-2"
                                style={{ backgroundColor: brandColor }}>
                                ✅ Pedido confirmado · Cerrando...
                            </div>
                        </div>
                    )}

                    {/* Typing indicator */}
                    {loading && (
                        <div className="flex items-center gap-2 max-w-[88%] animate-in fade-in duration-300">
                            <div className="w-7 h-7 rounded-xl shrink-0 flex items-center justify-center shadow-sm"
                                style={{ backgroundColor: brandColor }}>
                                <Sparkles size={12} color="white" />
                            </div>
                            <div className={cn(
                                "px-4 py-3 rounded-2xl rounded-tl-sm border flex items-center gap-1",
                                embedDarkMode
                                    ? "bg-slate-800 border-slate-700/70"
                                    : "bg-white border-slate-200/80"
                            )}>
                                {[0, 1, 2].map(j => (
                                    <span
                                        key={j}
                                        className="w-1.5 h-1.5 rounded-full"
                                        style={{
                                            backgroundColor: brandColor,
                                            opacity: 0.7,
                                            animation: `typingWave 1.2s ease-in-out infinite`,
                                            animationDelay: `${j * 0.18}s`
                                        }}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* ── Input Area ── */}
                <div className={cn(
                    "shrink-0 px-3 py-3 pb-safe",
                    embedDarkMode
                        ? "bg-slate-900 border-t border-slate-800"
                        : "bg-white border-t border-slate-100"
                )}>
                    <div className={cn(
                        "flex items-center gap-2 rounded-2xl px-2 py-1.5 transition-all duration-200",
                        inputFocused
                            ? embedDarkMode ? "bg-slate-800" : "bg-white shadow-md"
                            : embedDarkMode ? "bg-slate-800" : "bg-slate-100"
                    )}
                        style={inputFocused ? { boxShadow: `0 0 0 2px ${brandColor}30, 0 4px 20px rgba(0,0,0,0.08)` } : undefined}
                    >
                        {/* Location button — only for categories with delivery/home service */}
                        {(businessCategory === 'RESTAURANTE' || businessCategory === 'SERVICIOS' || businessCategory === 'TIENDA') && (
                            <button
                                onClick={() => isBotActive && setShowMap(true)}
                                disabled={!isBotActive}
                                className={cn(
                                    "w-9 h-9 rounded-xl flex items-center justify-center transition-all shrink-0",
                                    embedDarkMode
                                        ? "text-slate-500 hover:text-slate-300 hover:bg-slate-700 disabled:opacity-30"
                                        : "text-slate-400 hover:text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                                )}
                            >
                                <MapPin size={17} />
                            </button>
                        )}

                        {/* Text input */}
                        <input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                            onFocus={() => setInputFocused(true)}
                            onBlur={() => setInputFocused(false)}
                            placeholder={isBotActive ? "Escribe tu mensaje..." : "Chat cerrado"}
                            disabled={!isBotActive || loading}
                            className={cn(
                                "flex-1 bg-transparent border-none outline-none text-sm py-1.5 min-w-0",
                                embedDarkMode
                                    ? "text-slate-100 placeholder:text-slate-600"
                                    : "text-slate-800 placeholder:text-slate-400"
                            )}
                        />

                        {/* Mic / Send */}
                        {!input.trim() ? (
                            <button
                                className={cn(
                                    "w-9 h-9 rounded-xl flex items-center justify-center transition-all shrink-0",
                                    isRecording
                                        ? "bg-red-500 text-white animate-pulse"
                                        : embedDarkMode
                                            ? "text-slate-500 hover:text-slate-300 hover:bg-slate-700"
                                            : "text-slate-400 hover:text-slate-600 hover:bg-slate-200"
                                )}
                                onClick={() => isRecording ? stopRecording() : startRecording()}
                            >
                                {isRecording
                                    ? <span className="text-xs font-bold tabular-nums leading-none">{recordingSeconds}s</span>
                                    : <Mic size={17} />}
                            </button>
                        ) : (
                            <button
                                onClick={() => sendMessage()}
                                className="w-9 h-9 rounded-xl flex items-center justify-center text-white transition-all shrink-0 hover:brightness-110 active:scale-90 animate-in zoom-in-75 duration-150"
                                style={{ backgroundColor: brandColor }}
                            >
                                <Send size={15} />
                            </button>
                        )}
                    </div>

                    {/* Watermark */}
                    {planTier === 'FREE' && (
                        <p className={cn(
                            "text-center text-[9px] font-semibold mt-2 tracking-wide",
                            embedDarkMode ? "text-slate-700" : "text-slate-300"
                        )}>
                            ⚡ POWERED BY DILO
                        </p>
                    )}
                </div>
            </div>

            {/* ── Location Map Dialog ── */}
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

            {/* ── Typing wave keyframe ── */}
            <style>{`
                @keyframes typingWave {
                    0%, 60%, 100% { transform: translateY(0); opacity: 0.5; }
                    30% { transform: translateY(-5px); opacity: 1; }
                }
            `}</style>
        </div>
    );
}
