import { useState, useEffect, useRef, useMemo } from 'react'
import axios from 'axios'
import iziToast from 'izitoast'
import { Send, ChevronLeft, Store, Stethoscope, Mic, StopCircle, Bot, MapPin, Clock } from 'lucide-react'

// UI Components
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SimpleDialog } from "@/components/ui/simple-dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import MapComponent from "@/components/MapComponent"
import { MapPin as MapIcon } from 'lucide-react'

// New Futuristic Comp
import ChatHeader from './components/Chat/ChatHeader'
import ChatMessage from './components/Chat/ChatMessage'
import VoiceInput from './components/Chat/VoiceInput'
import ProductCarousel from './components/Chat/ProductCarousel'
import ProductGrid from './components/ProductGrid'
import PageMeta from './components/PageMeta'

const API_URL = import.meta.env.VITE_API_URL || ''

function Dashboard() {
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    const obs = new MutationObserver(() => setIsDark(document.documentElement.classList.contains('dark')));
    obs.observe(document.documentElement, { attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  const [view, setView] = useState('home')
  const [businesses, setBusinesses] = useState([])
  const [selectedBusiness, setSelectedBusiness] = useState(null)

  // Profile View State
  const [_selectedOrder, _setSelectedOrder] = useState(null)

  // MARKETPLACE STATE
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('ALL') // 'ALL', 'RESTAURANTE', 'SALUD'

  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  // Menu / Products State
  const [chatProducts, setChatProducts] = useState([])
  const [chatActiveView, setChatActiveView] = useState('chat') // 'chat' | 'menu'

  // PARA AUDIO
  const [isRecording, setIsRecording] = useState(false)
  const [recordingSeconds, setRecordingSeconds] = useState(60)
  const recordingTimerRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const chatAbortRef = useRef(null) // A11: cancel in-flight chat requests
  const chunksRef = useRef([])
  const [_inputHeight, _setInputHeight] = useState('56px')

  // Track whether business list has finished loading
  const [businessesLoaded, setBusinessesLoaded] = useState(false);

  // LOCATION STATE
  const [showMap, setShowMap] = useState(false);
  const [focusedLocation, setFocusedLocation] = useState(null); // New state for map focus
  const [currentUserLoc, setCurrentUserLoc] = useState(null); // GPS Location

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCurrentUserLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => console.log("Error GPS:", err)
      );
    }
  }, []);

  // --- SUB-VIEW STATES (Moved up to avoid Hook Errors) ---
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('active'); // 'active' | 'history'
  const [userData, setUserData] = useState({ name: '', email: '', phone: '', password: '' });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [cancelOrderId, setCancelOrderId] = useState(null);

  // REVIEW SYSTEM STATE
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [reviewOrder, setReviewOrder] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);

  const [reviewComment, setReviewComment] = useState('');

  // REVIEW VIEWER STATE
  const [isReviewsViewerOpen, setIsReviewsViewerOpen] = useState(false);
  const [currentReviews, setCurrentReviews] = useState([]);
  const [currentReviewBiz, setCurrentReviewBiz] = useState(null);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  const handleViewReviews = async (e, biz) => {
    e.preventDefault();
    e.stopPropagation();
    e.nativeEvent.stopImmediatePropagation();
    setCurrentReviewBiz(biz);
    setReviewsLoading(true);
    setIsReviewsViewerOpen(true);
    setCurrentReviews([]); // Reset previous

    try {
      const res = await axios.get(`${API_URL}/api/business/${biz.id}/reviews`);
      setCurrentReviews(res.data?.reviews || []);
    } catch (err) {
      console.error(err);
      iziToast.error({ title: 'Error', message: 'No se pudieron cargar las reseñas' });
    } finally {
      setReviewsLoading(false);
    }
  };



  const activeOrders = useMemo(
    () => history.filter(o => ['PENDIENTE', 'CONFIRMADO', 'PREPARANDO', 'COCINANDO'].includes(o.status)),
    [history]
  );
  const pastOrders = useMemo(
    () => history.filter(o => ['ENTREGADO', 'COMPLETADO', 'CANCELADO'].includes(o.status)),
    [history]
  );

  useEffect(() => {
    if (view === 'orders' || view === 'profile') {
      axios.get(`${API_URL}/api/my-orders`)
        .then(res => setHistory(res.data))
        .catch(() => console.log("No orders or not logged in"));
    }
  }, [view]);

  useEffect(() => {
    if (view === 'profile') {
      const token = localStorage.getItem('token');
      if (token) {
        axios.get(`${API_URL}/api/profile`)
          .then(res => setUserData({ ...res.data, password: '' }))
          .catch(() => iziToast.error({ title: 'Error', message: 'No se pudo cargar el perfil', position: 'topRight' }));
      }
    }
  }, [view]);


  // PARA AUTO-SCROLL
  const messagesEndRef = useRef(null)

  useEffect(() => {
    // Limpiamos estilos globales que puedan chocar
    document.body.className = "bg-slate-50"

    axios.get(`${API_URL}/api/businesses`)
      .then(res => setBusinesses(res.data))
      .catch(err => console.error(err))
      .finally(() => setBusinessesLoaded(true))
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  // M5 SEO: handled by PageMeta component in JSX (React 19 native metadata hoisting)

  const openChat = (business) => {
    setSelectedBusiness(business)
    const _greetings = {
      RESTAURANTE: `¡Hola! Bienvenido a **${business.name}** 🍔. ¿Qué deseas pedir hoy?`,
      SALUD:       `¡Hola! Bienvenido a **${business.name}** 🩺. ¿En qué podemos ayudarte? Puedo ayudarte a agendar una cita.`,
      HOSPEDAJE:   `¡Hola! Bienvenido a **${business.name}** 🏨. ¿Deseas hacer una reserva? Cuéntame las fechas de tu estadía.`,
      BELLEZA:     `¡Hola! Bienvenido a **${business.name}** 💅. ¿Qué servicio deseas agendar hoy?`,
      SERVICIOS:   `¡Hola! Bienvenido a **${business.name}** 🔧. ¿En qué podemos ayudarte hoy?`,
      CITAS:       `¡Hola! Bienvenido a **${business.name}** 📅. ¿Qué servicio deseas agendar?`,
      SOPORTE:     `¡Hola! Bienvenido al soporte de **${business.name}** 💬. ¿En qué puedo ayudarte?`,
      TIENDA:      `¡Hola! Bienvenido a **${business.name}** 🛍️. ¿Qué producto estás buscando hoy?`,
    }
    setMessages([{ role: 'bot', text: _greetings[business.category] || `¡Hola! Bienvenido a **${business.name}**. ¿En qué puedo ayudarte?` }])
    setChatActiveView('chat')
    setView('chat')

    // Fetch products for menu tab
    axios.get(`${API_URL}/api/business/${business.id}/public-products`)
      .then(res => {
        const list = Array.isArray(res.data) ? res.data : []
        setChatProducts(list)
      })
      .catch(() => setChatProducts([]))
  }

  const sendMessage = async (textToSend = input) => {
    if (!textToSend.trim() || loading) return  // A11: prevent concurrent sends

    // A11: cancel any in-flight request before starting a new one
    if (chatAbortRef.current) chatAbortRef.current.abort()
    chatAbortRef.current = new AbortController()

    const userMsg = { role: 'user', text: textToSend }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)

    setInput('')
    setLoading(true)

    try {
      const conversationHistory = newMessages.map(msg => ({
        role: msg.role === 'bot' ? 'assistant' : 'user',
        content: msg.text
      }))

      const response = await axios.post(`${API_URL}/api/chat`, {
        business_id: selectedBusiness.id,
        message: userMsg.text,
        history: conversationHistory
      }, { signal: chatAbortRef.current.signal })

      setMessages(prev => [...prev, {
        role: 'bot',
        text: response.data.reply,
        options: response.data.options,  // Buttons for Free Tier
        products: response.data.products // Products for menu view
      }])
    } catch (_error) {
      if (!axios.isCancel(_error)) {
        setMessages(prev => [...prev, { role: 'bot', text: '🔴 Error de conexión.' }])
        showAlert("Error de Conexión", "No pude conectar con el asistente. Intenta de nuevo.", "error");
      }
    } finally {
      setLoading(false)
    }
  }

  const startRecording = async () => {
    if (isRecording) return;
    if (!selectedBusiness) {
      iziToast.info({ title: 'Selecciona un negocio', message: 'Primero abre el chat de un negocio para usar el micrófono.', position: 'topRight' });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaRecorderRef.current = new MediaRecorder(stream)
      chunksRef.current = []
      mediaRecorderRef.current.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' })
        setLoading(true)
        const formData = new FormData()
        formData.append('file', audioBlob, 'audio.webm')
        try {
          const res = await axios.post(`${API_URL}/api/voice`, formData)
          sendMessage(res.data.text)
        } catch (err) {
          console.error(err)
          setLoading(false)
        }
      }
      mediaRecorderRef.current.start()
      setIsRecording(true)
      setRecordingSeconds(60)
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds(prev => {
          if (prev <= 1) {
            if (mediaRecorderRef.current) {
              mediaRecorderRef.current.stop()
              mediaRecorderRef.current.stream?.getTracks().forEach(t => t.stop())
            }
            setIsRecording(false)
            clearInterval(recordingTimerRef.current)
            return 60
          }
          return prev - 1
        })
      }, 1000)
    } catch (_err) { showAlert("Error de Micrófono", "No se pudo acceder al micrófono.", "error"); }
  }

  // Alert Helper replaced by iziToast
  const showAlert = (title, message, type = 'info') => {
    if (type === 'error') {
      iziToast.error({ title, message, position: 'topRight' });
    } else if (type === 'success') {
      iziToast.success({ title, message, position: 'topRight' });
    } else if (type === 'warning') {
      iziToast.warning({ title, message, position: 'topRight' });
    } else {
      iziToast.info({ title, message, position: 'topRight' });
    }
  };

  const toggleRecording = () => isRecording ? stopRecording() : startRecording();

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      clearInterval(recordingTimerRef.current)
      setRecordingSeconds(60)
      mediaRecorderRef.current.stop()
      mediaRecorderRef.current.stream?.getTracks().forEach(t => t.stop())
      setIsRecording(false)
    }
  }

  // --- VISTA HOME: FUTURISTIC MARKETPLACE ---
  if (view === 'home') {
    return (
      <div className="bg-background-light dark:bg-background-dark text-gray-900 dark:text-white antialiased min-h-screen relative overflow-x-hidden pb-24 selection:bg-primary selection:text-white">

        {/* Background Ambient Orbs */}
        <div className="fixed top-[-10%] left-[-20%] w-[600px] h-[600px] bg-primary/10 dark:bg-primary/20 rounded-full blur-[100px] pointer-events-none z-0"></div>
        <div className="fixed bottom-[10%] right-[-10%] w-[400px] h-[400px] bg-blue-500/10 dark:bg-blue-600/10 rounded-full blur-[80px] pointer-events-none z-0"></div>

        {/* Main Content Wrapper */}
        <div className="relative z-10 flex flex-col w-full max-w-md mx-auto min-h-screen bg-transparent">

          {/* Header / Search Section */}
          <header className="sticky top-0 z-50 pt-6 pb-2 px-4">
            <div className="absolute inset-0 bg-background-light/80 dark:bg-background-dark/80 backdrop-blur-xl z-[-1]"></div>

            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center shadow-glow overflow-hidden">
                  <img src="/mascot.png" alt="Dilo Mascot" className="w-full h-full object-cover" width="600" height="600" loading="lazy" />
                </div>
                <h1 className="text-2xl font-bold tracking-tight">Dilo</h1>
              </div>
              <div className="w-10 h-10 rounded-full bg-white dark:bg-white/10 border border-gray-100 dark:border-white/10 flex items-center justify-center shadow-sm">
                <span className="material-symbols-outlined text-gray-600 dark:text-gray-300">notifications</span>
              </div>
            </div>

            {/* Futuristic Search Bar */}
            <label htmlFor="business-search" className="group flex flex-col w-full relative transition-all duration-300">
              <span className="sr-only">Buscar negocios</span>
              <div className="flex w-full items-center rounded-xl h-14 bg-white/60 dark:bg-black/30 backdrop-blur-md border border-white/40 dark:border-white/10 shadow-glass focus-within:shadow-glow focus-within:border-primary/50 transition-all">
                <div className="text-primary flex items-center justify-center pl-4 pr-2" aria-hidden="true">
                  <span className="material-symbols-outlined text-[24px]">search</span>
                </div>
                <input
                  id="business-search"
                  className="flex w-full flex-1 bg-transparent border-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-lg text-base font-medium text-gray-800 dark:text-white placeholder:text-gray-400 h-full"
                  placeholder="Pídele a Dilo lo que sea..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
                <div className="pr-2">
                  <button
                    onClick={isRecording ? stopRecording : startRecording}
                    aria-label={isRecording ? "Detener grabación" : "Grabar búsqueda por voz"}
                    aria-pressed={isRecording}
                    className={cn(
                      "h-10 w-10 rounded-lg text-white flex items-center justify-center shadow-3d-primary active:translate-y-[2px] active:shadow-none transition-all",
                      isRecording ? "bg-red-500 animate-pulse" : "bg-primary"
                    )}
                  >
                    {isRecording ? <span className="text-xs font-bold tabular-nums leading-none">{recordingSeconds}s</span> : <span className="material-symbols-outlined text-[20px]" aria-hidden="true">mic</span>}
                  </button>
                </div>
              </div>
            </label>
          </header>

          {/* 3D Categories Grid */}
          <section className="px-4 py-4">
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'RESTAURANTE', name: 'Comida', emoji: '🍔', bg: 'from-orange-400 to-red-400' },
                { id: 'SALUD', name: 'Salud', emoji: '🩺', bg: 'from-teal-400 to-cyan-400' },
                { id: 'HOSPEDAJE', name: 'Hoteles', emoji: '🏨', bg: 'from-indigo-400 to-blue-400' },
                { id: 'BELLEZA', name: 'Belleza', emoji: '💅', bg: 'from-pink-400 to-rose-400' },
                { id: 'SERVICIOS', name: 'Servicios', emoji: '🔧', bg: 'from-amber-400 to-orange-400' },
                { id: 'CITAS', name: 'Citas', emoji: '📅', bg: 'from-violet-400 to-purple-500' },
                { id: 'SOPORTE', name: 'Soporte', emoji: '💬', bg: 'from-sky-400 to-blue-500' },
                { id: 'TIENDA', name: 'Tiendas', emoji: '🛍️', bg: 'from-emerald-400 to-teal-500' },
              ].map(cat => (
                <div key={cat.id} onClick={() => setActiveCategory(cat.id === activeCategory ? 'ALL' : cat.id)} className="group cursor-pointer">
                  <div className={cn(
                    "w-full aspect-square rounded-xl flex items-center justify-center relative overflow-hidden transition-all duration-300 shadow-lg",
                    activeCategory === cat.id ? "ring-2 ring-primary ring-offset-2 scale-105" : "hover:-translate-y-1"
                  )}>
                    {activeCategory === cat.id
                      ? <div className={`absolute inset-0 bg-gradient-to-br ${cat.bg}`}></div>
                      : <div className="absolute inset-0 bg-slate-100 dark:bg-slate-800"></div>
                    }
                    <span className="text-3xl relative z-10">{cat.emoji}</span>
                  </div>
                  <span className="text-sm font-bold text-gray-700 dark:text-gray-200 block text-center mt-1">{cat.name}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Headline */}
          <div className="px-4 py-2">
            <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              {activeCategory === 'ALL' ? 'Negocios Destacados' : ({ RESTAURANTE: 'Comida', SALUD: 'Salud', HOSPEDAJE: 'Hoteles', BELLEZA: 'Belleza', SERVICIOS: 'Servicios', CITAS: 'Citas', SOPORTE: 'Soporte', TIENDA: 'Tiendas' })[activeCategory] || activeCategory}
              <span className="material-symbols-outlined text-primary animate-pulse text-[20px]">bolt</span>
            </h2>
          </div>

          {/* AVISO DE BETA */}
          <div className="mx-4 mb-4 mt-2 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-100 dark:border-blue-800/30 rounded-2xl p-4 flex items-start gap-3 shadow-sm">
            <div className="bg-blue-100 dark:bg-blue-800/50 p-2 rounded-lg text-blue-600 dark:text-blue-400 shrink-0">
              <span className="material-symbols-outlined text-[20px]">rocket_launch</span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">¡Estamos en Fase Beta! 🚀</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Eres uno de nuestros primeros usuarios. Constantemente estamos uniendo nuevos negocios locales a la plataforma para que pruebes la magia de pedir con IA.
              </p>
            </div>
          </div>

          {/* Glassmorphism Cards Loop */}
          <section className="flex flex-col gap-5 px-4 pb-4">
            {businesses
              .filter(b => {
                const matchesSearch = b.name.toLowerCase().includes(searchQuery.toLowerCase());
                const matchesCategory = activeCategory === 'ALL' || b.category === activeCategory;
                return matchesSearch && matchesCategory;
              })
              .map(biz => (
                <div key={biz.id} className="@container" onClick={() => openChat(biz)}>
                  <div className="group flex flex-col items-stretch justify-start rounded-xl overflow-hidden bg-white/70 dark:bg-gray-900/40 backdrop-blur-md border border-white/60 dark:border-white/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] transition-all hover:scale-[1.01] cursor-pointer">
                    <div className="relative w-full aspect-video">
                      {/* Banner: logo if available, else category gradient */}
                      {(() => {
                        const gradients = { RESTAURANTE: 'from-orange-400 via-red-400 to-rose-500', SALUD: 'from-teal-400 via-cyan-400 to-blue-500', HOSPEDAJE: 'from-indigo-400 via-blue-400 to-violet-500', BELLEZA: 'from-pink-400 via-rose-400 to-fuchsia-500', SERVICIOS: 'from-pink-400 via-rose-400 to-red-400', CITAS: 'from-violet-400 via-purple-400 to-indigo-500', SOPORTE: 'from-sky-400 via-blue-400 to-indigo-500', TIENDA: 'from-emerald-400 via-teal-400 to-cyan-500' };
                        const emojis = { RESTAURANTE: '🍔', SALUD: '🩺', HOSPEDAJE: '🏨', BELLEZA: '💅', SERVICIOS: '🔧', CITAS: '📅', SOPORTE: '💬', TIENDA: '🛍️' };
                        const gradient = gradients[biz.category] || 'from-slate-400 to-slate-600';
                        const emoji = emojis[biz.category] || '🏪';
                        const initials = biz.name.split(' ').slice(0, 2).map(w => w && w[0]).filter(Boolean).join('').toUpperCase();
                        if (biz.logo_url) {
                          return (
                            <div className={'w-full h-full bg-gradient-to-br ' + gradient + ' flex items-center justify-center'}>
                              <img
                                src={biz.logo_url}
                                alt={`Logo de ${biz.name}`}
                                className="h-24 w-24 object-contain rounded-2xl shadow-lg bg-white/10 p-2"
                                onError={e => { e.currentTarget.style.display = 'none'; }}
                              />
                            </div>
                          );
                        }
                        return (
                          <div className={'w-full h-full bg-gradient-to-br ' + gradient + ' flex flex-col items-center justify-center gap-1'}>
                            <span className="text-4xl">{emoji}</span>
                            <span className="text-white font-black text-xl tracking-widest opacity-80">{initials}</span>
                          </div>
                        );
                      })()}
                      <div className="absolute top-3 right-3 flex flex-col items-end gap-1" onClick={(e) => e.stopPropagation()}>
                        <div className="bg-white/90 dark:bg-black/80 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold shadow-md border border-white/20">
                          {biz.average_rating ? biz.average_rating : 'New'} ★
                          {biz.review_count > 0 && <span className="text-[10px] font-normal text-slate-500 ml-1">({biz.review_count})</span>}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => handleViewReviews(e, biz)}
                          onMouseDown={(e) => e.stopPropagation()}
                          className="bg-white/90 dark:bg-black/80 backdrop-blur-sm w-10 h-10 flex items-center justify-center rounded-full shadow-md border border-white/20 text-slate-600 hover:text-blue-600 hover:scale-110 transition-all z-20"
                          aria-label={biz.review_count > 0 ? `Ver comentarios de ${biz.name}` : `${biz.name} no tiene comentarios aún`}
                        >
                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">chat_bubble</span>
                        </button>
                      </div>
                    </div>
                    <div className="flex w-full flex-col p-4 gap-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="text-xl font-bold leading-tight tracking-tight mb-1">{biz.name}</h3>
                          <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                            <span className="material-symbols-outlined text-[16px] text-primary">location_on</span>
                            <span>{biz.address || 'Centro'} • {({ RESTAURANTE: 'Comida', SALUD: 'Salud', HOSPEDAJE: 'Hoteles', BELLEZA: 'Belleza', SERVICIOS: 'Servicios', CITAS: 'Citas', SOPORTE: 'Soporte', TIENDA: 'Tiendas' })[biz.category] || biz.category}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <div className="flex items-center gap-2">

                          {/* GO TO MAP BUTTON */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (biz.latitude && biz.longitude) {
                                setFocusedLocation({ lat: biz.latitude, lng: biz.longitude });
                                setView('maps');
                              } else {
                                iziToast.warning({ title: 'Sin Ubicación', message: 'Este negocio no tiene ubicación registrada.', position: 'topRight' });
                              }
                            }}
                            className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors mr-2"
                            aria-label={`Ver ${biz.name} en el mapa`}
                          >
                            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">map</span>
                          </button>
                          <button className="flex items-center gap-2 cursor-pointer overflow-hidden rounded-full h-10 px-5 bg-primary text-white text-sm font-bold shadow-3d-primary active:translate-y-[2px] active:shadow-none transition-all">
                            <span className="material-symbols-outlined text-[18px]">chat</span>
                            <span className="truncate">Pedir</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            }
            {!businessesLoaded ? (
            <p className="text-center text-slate-400 py-10 animate-pulse">Cargando negocios...</p>
          ) : businesses.filter(b => {
            const matchesSearch = b.name.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesCategory = activeCategory === 'ALL' || b.category === activeCategory;
            return matchesSearch && matchesCategory;
          }).length === 0 && (
            <p className="text-center text-slate-400 py-10">No hay negocios disponibles.</p>
          )}
          </section>

          <div className="h-6"></div>
        </div>

        {/* 3D Tactile Bottom Navigation */}
        <nav className="fixed bottom-6 left-4 right-4 h-16 bg-white/90 dark:bg-[#0D111F]/95 backdrop-blur-xl border border-white/20 dark:border-white/5 rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.2)] z-50 flex items-center justify-evenly">
          <button onClick={() => {
            if (view === 'home') {
              setSearchQuery('');
              setActiveCategory('ALL');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
              setView('home');
            }
          }} className={cn("flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl transition-colors relative", view === 'home' ? "text-primary" : "text-gray-400 hover:text-gray-600")}>
            {view === 'home' && <div className="absolute inset-0 bg-primary/10 rounded-xl blur-sm"></div>}
            <span className="material-symbols-outlined font-variation-settings-fill text-[28px] drop-shadow-sm z-10">home</span>
            <span className="text-[10px] font-bold z-10">Inicio</span>
          </button>

          <button onClick={() => { setView('maps'); setFocusedLocation(null); }} className={cn("flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl transition-colors", view === 'maps' ? "text-primary" : "text-gray-400 hover:text-gray-600")}>
            <span className="material-symbols-outlined text-[28px] font-variation-settings-fill">explore</span>
            <span className="text-[10px] font-medium">Mapa</span>
          </button>

          {/* FAB Voice */}
          <button
            onClick={toggleRecording}
            aria-label={isRecording ? "Detener grabación de voz" : "Grabar mensaje de voz"}
            aria-pressed={isRecording}
            className={cn(
              "flex items-center justify-center w-14 h-14 -mt-8 bg-gradient-to-tr from-primary to-[#ff8040] rounded-full shadow-[0_8px_24px_rgba(255,77,28,0.45)] border-4 border-[#f8f6f5] dark:border-[#0D111F] text-white transition-transform",
              isRecording ? "scale-110" : ""
            )}
          >
            {isRecording ? <span className="text-xs font-bold tabular-nums leading-none">{recordingSeconds}s</span> : <span className="material-symbols-outlined text-[28px]" aria-hidden="true">mic</span>}
          </button>

          <button onClick={() => setView('orders')} className={cn("flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl transition-colors", view === 'orders' ? "text-primary" : "text-gray-400 hover:text-gray-600")}>
            <span className="material-symbols-outlined text-[28px] font-variation-settings-fill">receipt_long</span>
            <span className="text-[10px] font-medium">Pedidos</span>
          </button>

          <button onClick={() => setView('profile')} className={cn("flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl transition-colors", view === 'profile' ? "text-primary" : "text-gray-400 hover:text-gray-600")}>
            <span className="material-symbols-outlined text-[28px] font-variation-settings-fill">person</span>
            <span className="text-[10px] font-medium">Perfil</span>
          </button>
        </nav>

        {/* REVIEW VIEWER MODAL (HOME) */}
        <SimpleDialog
          isOpen={isReviewsViewerOpen}
          onClose={() => setIsReviewsViewerOpen(false)}
          title={currentReviewBiz ? `Reseñas de ${currentReviewBiz.name}` : 'Reseñas'}
          description={
            <div className="py-2 max-h-[60vh] overflow-y-auto space-y-3">
              {reviewsLoading ? (
                <div className="text-center py-10 text-slate-400">
                  <span className="material-symbols-outlined animate-spin text-3xl">loader</span>
                  <p>Cargando comentarios...</p>
                </div>
              ) : currentReviews.length === 0 ? (
                <div className="text-center py-10 text-slate-400">
                  <p>No hay comentarios aún.</p>
                </div>
              ) : (
                currentReviews.map(r => (
                  <div key={r.id} className="bg-slate-50 p-3 rounded-xl border border-slate-100/50">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-bold text-slate-700 dark:text-slate-200 text-sm">{r.user}</span>
                      <div className="flex text-yellow-500 text-xs">
                        {[1, 2, 3, 4, 5].map(s => <span key={s}>{s <= r.rating ? '★' : '☆'}</span>)}
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 italic mb-2">"{r.comment || 'Sin comentario'}"</p>
                    <div className="text-[10px] text-slate-400 flex justify-between">
                      <span>{r.date}</span>
                      <span className="bg-white dark:bg-slate-700 px-1.5 py-0.5 rounded border border-slate-100 dark:border-slate-600">{r.order_items}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          }
          confirmText="Cerrar"
          onConfirm={() => setIsReviewsViewerOpen(false)}
        />
      </div>
    )
  }

  // --- VISTA MAPA ---
  if (view === 'maps') {
    return (
      <div className="h-screen w-full relative bg-slate-100 flex flex-col overflow-hidden">
        {/* Map takes full screen minus bottom nav space effectively */}
        <div className="flex-1 w-full relative z-0 h-full pb-20">
          <MapComponent
            height="100%"
            initialLat={focusedLocation?.lat}
            initialLng={focusedLocation?.lng}
            userLocation={currentUserLoc}
            readOnly={true} // User interacts with Pins, not setting location
            markers={businesses.filter(b => b.latitude && b.longitude && b.name.toLowerCase().includes(searchQuery.toLowerCase())).map(b => ({
              lat: b.latitude,
              lng: b.longitude,
              title: b.name,
              subtitle: b.category,
              category: b.category, // Pass category for custom icon
              onClick: () => openChat(b)
            }))}
          />

          {/* Floating Action Button for List View */}
          <div className="absolute top-4 left-4 right-4 z-[1000] flex gap-2">
            <div className="bg-white/90 backdrop-blur-md rounded-full shadow-lg flex-1 h-12 flex items-center px-4 border border-slate-200">
              <span className="material-symbols-outlined text-gray-400 mr-2" aria-hidden="true">search</span>
              <input
                placeholder="Buscar en el mapa..."
                aria-label="Buscar negocios en el mapa"
                className="bg-transparent border-none text-sm w-full focus:outline-none p-0"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* REUSED BOTTOM NAV */}
        <nav className="fixed bottom-6 left-4 right-4 h-16 bg-white/90 dark:bg-[#0D111F]/95 backdrop-blur-xl border border-white/20 dark:border-white/5 rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.2)] z-50 flex items-center justify-evenly">
          <button onClick={() => setView('home')} className="flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl text-gray-400 hover:text-gray-600 transition-colors">
            <span className="material-symbols-outlined text-[28px]">home</span>
            <span className="text-[10px] font-medium">Inicio</span>
          </button>
          <button onClick={() => { }} className="flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl text-primary bg-primary/10 shadow-[0_0_14px_rgba(255,77,28,0.25)]">
            <span className="material-symbols-outlined text-[28px] font-variation-settings-fill">explore</span>
            <span className="text-[10px] font-bold">Mapa</span>
          </button>
          <button
            onClick={toggleRecording}
            aria-label={isRecording ? "Detener grabación de voz" : "Grabar mensaje de voz"}
            aria-pressed={isRecording}
            className={cn(
              "flex items-center justify-center w-14 h-14 -mt-8 bg-gradient-to-tr from-primary to-[#ff8040] rounded-full shadow-[0_8px_24px_rgba(255,77,28,0.45)] border-4 border-[#f8f6f5] dark:border-[#0D111F] text-white transition-transform",
              isRecording ? "scale-110" : ""
            )}
          >
            {isRecording ? <span className="text-xs font-bold tabular-nums leading-none">{recordingSeconds}s</span> : <span className="material-symbols-outlined text-[28px]" aria-hidden="true">mic</span>}
          </button>
          <button onClick={() => setView('orders')} className="flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl text-gray-400 hover:text-gray-600 transition-colors">
            <span className="material-symbols-outlined text-[28px]">receipt_long</span>
            <span className="text-[10px] font-medium">Pedidos</span>
          </button>
          <button onClick={() => setView('profile')} className="flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl text-gray-400 hover:text-gray-600 transition-colors">
            <span className="material-symbols-outlined text-[28px]">person</span>
            <span className="text-[10px] font-medium">Perfil</span>
          </button>
        </nav>
      </div>
    )
  }

  // --- VISTA PEDIDOS (ORDERS) ---
  if (view === 'orders') {


    const displayedOrders = activeTab === 'active' ? activeOrders : pastOrders;

    const handleCancelOrder = async (orderId) => {
      setCancelOrderId(orderId);
    }

    const confirmCancelOrder = async () => {
      const orderId = cancelOrderId;
      setCancelOrderId(null);
      try {
        await axios.put(`${API_URL}/api/orders/${orderId}/status`, { status: 'CANCELADO' });
        setHistory(prev => prev.map(o => o.id === orderId ? { ...o, status: 'CANCELADO' } : o));
        showAlert("Cancelado", "Tu reserva ha sido cancelada.", "success");
      } catch (_e) { showAlert("Error", "No se pudo cancelar la reserva. Intenta de nuevo.", "error"); }
    }

    const handleContactRestaurant = (order) => {
      const biz = businesses.find(b => b.name === order.business);
      if (biz) {
        openChat(biz);
      } else {
        iziToast.info({ title: 'Negocio no encontrado', message: 'No pudimos abrir el chat de este negocio.', position: 'topRight' });
      }
    }

    const handleRateOrder = (order) => {
      setReviewOrder(order);
      setReviewRating(5);
      setReviewComment('');
      setIsReviewOpen(true);
    }

    const handleSubmitReview = async () => {
      if (!reviewOrder) return;
      try {
        await axios.post(`${API_URL}/api/orders/${reviewOrder.id}/review`, {
          rating: reviewRating,
          comment: reviewComment
        });
        iziToast.success({ title: '¡Gracias!', message: 'Tu reseña ha sido guardada.' });

        // Optimistic Update
        setHistory(prev => prev.map(o => o.id === reviewOrder.id ? { ...o, has_review: true } : o));
        setIsReviewOpen(false);
      } catch (e) {
        iziToast.error({ title: 'Error', message: e.response?.data?.error || 'No se pudo enviar la reseña' });
      }
    }

    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 relative pb-24">
        <header className="text-white px-6 pt-10 pb-6 rounded-b-[32px] shadow-xl relative overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #0f172a 100%)' }}>
          {/* Decorative orbs */}
          <div className="absolute top-[-20%] right-[-10%] w-56 h-56 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(255,77,28,0.15) 0%, transparent 70%)' }} />
          <div className="absolute bottom-[-30%] left-[-5%] w-40 h-40 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.1) 0%, transparent 70%)' }} />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10 flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">receipt_long</span>
              </div>
              <h1 className="text-2xl font-black tracking-tight">Mis Pedidos</h1>
            </div>
            <div className="flex bg-white/10 backdrop-blur-sm p-1 rounded-xl border border-white/10 gap-1">
              <button onClick={() => setActiveTab('active')} className={cn("flex-1 py-2 rounded-lg text-sm font-bold transition-all", activeTab === 'active' ? "bg-white text-slate-900 shadow" : "text-white/60 hover:text-white/90")}>
                En Curso
              </button>
              <button onClick={() => setActiveTab('history')} className={cn("flex-1 py-2 rounded-lg text-sm font-bold transition-all", activeTab === 'history' ? "bg-white text-slate-900 shadow" : "text-white/60 hover:text-white/90")}>
                Historial
              </button>
            </div>
          </div>
        </header>

        <div className="p-4 space-y-4">
          {!localStorage.getItem('token') ? (
            <div className="text-center py-20 text-slate-400">
              <p>Inicia sesión para ver tus pedidos.</p>
              <Button variant="link" onClick={() => window.location.href = '/login'}>Login</Button>
            </div>
          ) : displayedOrders.length === 0 ? (
            <div className="text-center py-16 flex flex-col items-center gap-3">
              <div className="w-20 h-20 rounded-3xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto shadow-inner">
                <Store size={36} className="text-slate-300 dark:text-slate-600" />
              </div>
              <p className="font-bold text-slate-500 dark:text-slate-400 text-base mt-1">
                {activeTab === 'active' ? 'Sin pedidos activos' : 'Sin historial aún'}
              </p>
              <p className="text-sm text-slate-400 dark:text-slate-500 max-w-[200px]">
                {activeTab === 'active' ? 'Tus pedidos en curso aparecerán aquí.' : 'Tus pedidos completados aparecerán aquí.'}
              </p>
            </div>
          ) : (
            displayedOrders.map(order => (
              <Card key={order.id} className="overflow-hidden border-none shadow-soft-lift">
                <div className={cn("h-1.5 w-full", order.type === 'BOOKING' ? "bg-blue-500" : "bg-orange-500")}></div>
                <CardContent className="p-5">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-bold text-lg text-slate-800 dark:text-white">{order.business}</h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        {order.type === 'BOOKING' ? <Clock size={12} /> : <Store size={12} />}
                        {order.booking_date
                          ? new Date(order.booking_date.replace(' ', 'T')).toLocaleString()
                          : order.date ? new Date(order.date.replace(' ', 'T')).toLocaleString() : 'Fecha no disponible'}
                      </p>

                    </div>
                    <Badge className={cn(
                      order.status === 'PENDIENTE' ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-100" :
                      order.status === 'CONFIRMADO' ? "bg-blue-100 text-blue-700 hover:bg-blue-100" :
                      order.status === 'PREPARANDO' || order.status === 'COCINANDO' ? "bg-orange-100 text-orange-700 hover:bg-orange-100" :
                      order.status === 'ENTREGADO' || order.status === 'COMPLETADO' ? "bg-green-100 text-green-700 hover:bg-green-100" :
                      order.status === 'CANCELADO' ? "bg-slate-100 text-slate-500 hover:bg-slate-100" :
                      "bg-green-100 text-green-700 hover:bg-green-100"
                    )}>{order.status}</Badge>
                  </div>

                  <div className="text-sm text-slate-600 dark:text-slate-400 mb-2 bg-slate-50 dark:bg-slate-800 p-3 rounded-lg border border-slate-100 dark:border-slate-700">
                    {order.items || 'Sin detalles'}
                  </div>
                  {order.notes && (
                    <div className="text-xs text-slate-500 mb-4 px-1 italic">
                      <span className="font-bold">Nota:</span> {order.notes}
                    </div>
                  )}


                  <div className="flex items-center justify-between">
                    <span className="font-bold text-lg">{order.total != null ? `$${order.total.toLocaleString()}` : '—'}</span>

                    {/* Action Buttons */}
                    <div className="flex gap-2 items-center flex-wrap">
                      {/* Calificar — solo pedidos entregados/completados sin reseña */}
                      {['ENTREGADO', 'COMPLETADO'].includes(order.status) && !order.has_review && (
                        <Button size="sm" className="bg-yellow-400 hover:bg-yellow-500 text-yellow-900 border-none shadow-sm h-8 gap-1 font-bold" onClick={() => handleRateOrder(order)}>
                          <span className="material-symbols-outlined text-[18px]">star</span> Calificar
                        </Button>
                      )}
                      {order.has_review && (
                        <div className="text-xs font-bold text-yellow-600 bg-yellow-50 px-2 py-1 rounded flex items-center gap-1 border border-yellow-100">
                          <span className="material-symbols-outlined text-[14px] fill-current">star</span> Calificado
                        </div>
                      )}
                      {/* Cancelar — solo reservas activas */}
                      {order.type === 'BOOKING' && !['COMPLETADO', 'CANCELADO', 'ENTREGADO'].includes(order.status) && (
                        <Button size="sm" variant="outline" className="border-red-200 text-red-500 hover:bg-red-50 h-8" onClick={() => handleCancelOrder(order.id)}>
                          Cancelar
                        </Button>
                      )}
                      {/* Contactar negocio — solo pedidos de orden activos */}
                      {order.type !== 'BOOKING' && !['COMPLETADO', 'CANCELADO', 'ENTREGADO'].includes(order.status) && (
                        <Button size="sm" className="bg-green-600 hover:bg-green-700 h-8 gap-1" onClick={() => handleContactRestaurant(order)}>
                          <span className="material-symbols-outlined text-[16px]">chat</span> Chatear
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* REVIEW MODAL */}
        <SimpleDialog
          isOpen={isReviewOpen}
          onClose={() => setIsReviewOpen(false)}
          title={reviewOrder?.type === 'BOOKING' ? "Calificar Cita/Reserva" : "Calificar Pedido"}
          description={
            <div className="py-4 space-y-4">
              <div className="flex justify-center gap-2" role="group" aria-label="Calificación">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setReviewRating(star)}
                    aria-label={`${star} estrella${star > 1 ? 's' : ''}`}
                    aria-pressed={star <= reviewRating}
                    className={cn("text-4xl transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 rounded", star <= reviewRating ? "text-yellow-400" : "text-slate-200")}
                  ><span aria-hidden="true">★</span></button>
                ))}
              </div>
              <div className="text-center font-bold text-lg text-slate-700">
                {reviewRating === 5 ? "¡Excelente!" : reviewRating === 4 ? "Muy bueno" : reviewRating === 3 ? "Regular" : reviewRating === 2 ? "Malo" : "Muy malo"}
              </div>
              <Input
                placeholder="Escribe un comentario (opcional)..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
              />
            </div>
          }
          confirmText="Enviar Reseña"
          onConfirm={handleSubmitReview}
        />

        {/* CANCEL ORDER CONFIRM */}
        <SimpleDialog
          isOpen={!!cancelOrderId}
          onClose={() => setCancelOrderId(null)}
          title="¿Cancelar Reserva?"
          description="¿Estás seguro de cancelar esta reserva? Esta acción no se puede deshacer."
          confirmText="Sí, Cancelar"
          onConfirm={confirmCancelOrder}
        />

        {/* REUSED BOTTOM NAV */}
        <nav className="fixed bottom-6 left-4 right-4 h-16 bg-white/90 dark:bg-[#0D111F]/95 backdrop-blur-xl border border-white/20 dark:border-white/5 rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.2)] z-50 flex items-center justify-evenly">
          <button onClick={() => setView('home')} className="flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl text-gray-400 hover:text-gray-600 transition-colors">
            <span className="material-symbols-outlined text-[28px]">home</span>
            <span className="text-[10px] font-medium">Inicio</span>
          </button>
          <button onClick={() => setView('maps')} className="flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl text-gray-400 hover:text-gray-600 transition-colors">
            <span className="material-symbols-outlined text-[28px]">explore</span>
            <span className="text-[10px] font-medium">Mapa</span>
          </button>
          <button
            onClick={toggleRecording}
            aria-label={isRecording ? "Detener grabación de voz" : "Grabar mensaje de voz"}
            aria-pressed={isRecording}
            className={cn(
              "flex items-center justify-center w-14 h-14 -mt-8 bg-gradient-to-tr from-primary to-[#ff8040] rounded-full shadow-[0_8px_24px_rgba(255,77,28,0.45)] border-4 border-[#f8f6f5] dark:border-[#0D111F] text-white transition-transform",
              isRecording ? "scale-110" : ""
            )}
          >
            {isRecording ? <span className="text-xs font-bold tabular-nums leading-none">{recordingSeconds}s</span> : <span className="material-symbols-outlined text-[28px]" aria-hidden="true">mic</span>}
          </button>
          <button onClick={() => { }} className="flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl text-primary bg-primary/10 shadow-[0_0_14px_rgba(255,77,28,0.25)]">
            <span className="material-symbols-outlined text-[28px] font-variation-settings-fill">receipt_long</span>
            <span className="text-[10px] font-bold">Pedidos</span>
          </button>
          <button onClick={() => setView('profile')} className="flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl text-gray-400 hover:text-gray-600 transition-colors">
            <span className="material-symbols-outlined text-[28px]">person</span>
            <span className="text-[10px] font-medium">Perfil</span>
          </button>
        </nav>
      </div>
    )
  }

  // --- VISTA PERFIL (USER SETTINGS) ---
  if (view === 'profile') {


    const handleSaveProfile = async () => {
      if (userData.password && userData.password !== confirmPassword) {
        showAlert("Error", "Las contraseñas no coinciden.", "error");
        return;
      }
      try {
        const payload = { name: userData.name, phone: userData.phone };
        if (userData.password) {
          payload.password = userData.password;
          payload.confirm_password = confirmPassword;
        }
        await axios.put(`${API_URL}/api/profile`, payload);
        setIsEditing(false);
        setUserData(prev => ({ ...prev, password: '' }));
        setConfirmPassword('');
        showAlert("Guardado", "Perfil actualizado correctamente.", "success");
      } catch (_error) {
        showAlert("Error", "No se pudo guardar los cambios.", "error");
      }
    }

    const userInitials = userData.name
      ? userData.name.split(' ').slice(0, 2).map(w => w && w[0]).filter(Boolean).join('').toUpperCase()
      : '?';

    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 relative pb-24">
        <header className="text-white px-6 pt-10 pb-14 rounded-b-[40px] shadow-2xl relative overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)' }}>
          {/* Decorative orbs */}
          <div className="absolute top-[-30%] right-[-10%] w-64 h-64 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(255,77,28,0.18) 0%, transparent 70%)' }} />
          <div className="absolute bottom-[-20%] left-[-5%] w-48 h-48 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)' }} />
          {/* Subtle grain */}
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")", backgroundSize: '150px' }} />

          <div className="relative z-10 flex flex-col items-center gap-3">
            {/* Avatar with gradient ring */}
            <div className="p-[3px] rounded-full" style={{ background: 'linear-gradient(135deg, #FF4D1C, #ff7850, #c084fc)' }}>
              <div className="w-24 h-24 rounded-full bg-slate-800 flex items-center justify-center shadow-inner">
                <span className="text-3xl font-black text-white tracking-tighter select-none">{userInitials}</span>
              </div>
            </div>
            <div className="text-center">
              <h2 className="text-2xl font-black tracking-tight">{userData.name || 'Mi Perfil'}</h2>
              <p className="text-white/50 text-sm mt-0.5">{userData.email || 'Invitado'}</p>
            </div>
            {/* Member badge */}
            <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm border border-white/10 px-3 py-1 rounded-full text-[11px] font-bold text-white/70 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span>
              Cliente Activo
            </div>
          </div>
        </header>

        <div className="p-6 -mt-8 relative z-20 space-y-6">
          <Card className="shadow-lg border-none overflow-hidden">
            <CardHeader className="bg-white dark:bg-slate-800 border-b border-slate-50 dark:border-slate-700 pb-4">
              <CardTitle className="text-lg flex justify-between items-center">
                Datos Personales
                <Button size="sm" variant="ghost" className="text-primary hover:bg-primary/5" onClick={() => { setIsEditing(!isEditing); setConfirmPassword(''); setUserData(prev => ({ ...prev, password: '' })); }}>
                  {isEditing ? 'Cancelar' : 'Editar'}
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Nombre</label>
                <Input
                  disabled={!isEditing}
                  value={userData.name}
                  onChange={e => setUserData({ ...userData, name: e.target.value })}
                  className="mt-1 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Teléfono</label>
                <Input
                  disabled={!isEditing}
                  value={userData.phone || ''}
                  onChange={e => setUserData({ ...userData, phone: e.target.value })}
                  placeholder="Ej: 3001234567"
                  className="mt-1 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Contraseña</label>
                <Input
                  type="password"
                  disabled={!isEditing}
                  placeholder="********"
                  value={userData.password}
                  onChange={e => setUserData({ ...userData, password: e.target.value })}
                  className="mt-1 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              {isEditing && userData.password && (
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Confirmar Contraseña</label>
                  <Input
                    type="password"
                    placeholder="Repite la contraseña"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    className="mt-1 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              )}
              {isEditing && (
                <Button className="w-full bg-primary hover:bg-orange-600" onClick={handleSaveProfile}>Guardar Cambios</Button>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-lg border-none">
            <CardContent className="p-0">
              <div className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer border-b border-slate-100 dark:border-slate-700 flex items-center gap-4 transition-colors opacity-70" onClick={() => iziToast.info({ title: 'Próximamente', message: 'Estamos trabajando en esta función.', position: 'topRight' })}>
                <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-300"><MapPin size={20} /></div>
                <div className="flex-1">
                  <h4 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                    Direcciones Guardadas
                    <span className="text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full uppercase tracking-wide">Próximamente</span>
                  </h4>
                  <p className="text-xs text-slate-400">Gestiona tus lugares frecuentes (Casa, Trabajo...)</p>
                </div>
                <ChevronLeft className="rotate-180 text-slate-300" />
              </div>
              <div className="p-4 hover:bg-red-50 cursor-pointer flex items-center gap-4 transition-colors group" onClick={() => setShowLogoutConfirm(true)}>
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600 group-hover:bg-red-200"><span className="material-symbols-outlined">logout</span></div>
                <div className="flex-1 text-red-600 font-bold">Cerrar Sesión</div>
              </div>

              <SimpleDialog
                isOpen={showLogoutConfirm}
                onClose={() => setShowLogoutConfirm(false)}
                title="¿Cerrar Sesión?"
                description="¿Estás seguro de que quieres salir de la aplicación?"
                confirmText="Sí, cerrar sesión"
                onConfirm={() => {
                  localStorage.removeItem('token');
                  localStorage.removeItem('role');
                  window.location.href = '/login';
                }}
              />
            </CardContent>
          </Card>
        </div>

        {/* REUSED BOTTOM NAV */}
        <nav className="fixed bottom-6 left-4 right-4 h-16 bg-white/90 dark:bg-[#0D111F]/95 backdrop-blur-xl border border-white/20 dark:border-white/5 rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.2)] z-50 flex items-center justify-evenly">
          <button onClick={() => setView('home')} className="flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl text-gray-400 hover:text-gray-600 transition-colors">
            <span className="material-symbols-outlined text-[28px]">home</span>
            <span className="text-[10px] font-medium">Inicio</span>
          </button>
          <button onClick={() => setView('maps')} className="flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl text-gray-400 hover:text-gray-600 transition-colors">
            <span className="material-symbols-outlined text-[28px]">explore</span>
            <span className="text-[10px] font-medium">Mapa</span>
          </button>
          <button
            onClick={toggleRecording}
            aria-label={isRecording ? "Detener grabación de voz" : "Grabar mensaje de voz"}
            aria-pressed={isRecording}
            className={cn(
              "flex items-center justify-center w-14 h-14 -mt-8 bg-gradient-to-tr from-primary to-[#ff8040] rounded-full shadow-[0_8px_24px_rgba(255,77,28,0.45)] border-4 border-[#f8f6f5] dark:border-[#0D111F] text-white transition-transform",
              isRecording ? "scale-110" : ""
            )}
          >
            {isRecording ? <span className="text-xs font-bold tabular-nums leading-none">{recordingSeconds}s</span> : <span className="material-symbols-outlined text-[28px]" aria-hidden="true">mic</span>}
          </button>
          <button onClick={() => setView('orders')} className="flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl text-gray-400 hover:text-gray-600 transition-colors">
            <span className="material-symbols-outlined text-[28px]">receipt_long</span>
            <span className="text-[10px] font-medium">Pedidos</span>
          </button>
          <button onClick={() => { }} className="flex flex-col items-center justify-center gap-1 w-14 h-14 rounded-xl text-primary bg-primary/10 shadow-[0_0_14px_rgba(255,77,28,0.25)]">
            <span className="material-symbols-outlined text-[28px] font-variation-settings-fill">person</span>
            <span className="text-[10px] font-bold">Perfil</span>
          </button>
        </nav>
      </div>
    )
  }

  // --- VISTA CHAT: FUTURISTIC INTERFACE ---
  return (
    <div className="bg-background-light dark:bg-background-dark min-h-screen relative overflow-hidden flex flex-col group/design-root">
      <PageMeta
        title={selectedBusiness?.name || 'Explora Negocios con IA'}
        description={selectedBusiness
          ? `Chatea con el asistente IA de ${selectedBusiness.name}. Haz pedidos, reservas y consultas 24/7.`
          : 'Descubre restaurantes, clínicas y negocios con chatbot IA. Haz pedidos, reserva citas y consulta disponibilidad 24/7.'}
        canonical="https://solodilo.cloud/app"
      />
      {/* Mesh Background */}
      <div className="absolute inset-0 bg-[#f8f6f5] dark:bg-[#0D111F] bg-[radial-gradient(at_0%_0%,hsla(14,91%,91%,1)_0,transparent_50%),radial-gradient(at_50%_0%,hsla(14,100%,86%,1)_0,transparent_50%),radial-gradient(at_100%_0%,hsla(14,91%,91%,1)_0,transparent_50%)] dark:bg-[radial-gradient(at_80%_0%,hsla(16,90%,12%,1)_0,transparent_50%),radial-gradient(at_0%_50%,hsla(220,40%,8%,1)_0,transparent_50%),radial-gradient(at_80%_50%,hsla(16,85%,10%,1)_0,transparent_50%),radial-gradient(at_0%_100%,hsla(220,40%,7%,1)_0,transparent_50%)] z-0"></div>

      <div className="relative z-10 flex flex-col h-screen w-full max-w-md mx-auto">
        {/* Header */}
        <ChatHeader
          title={selectedBusiness?.name || 'Dilo AI'}
          onBack={() => setView('home')}
          onMenu={() => { }}
          logo={selectedBusiness?.logo_url}
          brandColor={selectedBusiness?.brand_color}
        />

        {/* Chat / Menú Tab Bar — oculto para SOPORTE */}
        {chatProducts.length > 0 && selectedBusiness?.category !== 'SOPORTE' && (
          <div className="flex bg-white/80 dark:bg-black/30 backdrop-blur-md border-b border-slate-100 dark:border-white/10 relative z-20">
            <button
              onClick={() => setChatActiveView('chat')}
              className={cn("flex-1 py-2.5 text-xs font-semibold transition-colors",
                chatActiveView === 'chat' ? "border-b-2 border-primary text-primary" : "text-slate-400"
              )}
            >
              💬 Chat
            </button>
            <button
              onClick={() => setChatActiveView('menu')}
              className={cn("flex-1 py-2.5 text-xs font-semibold transition-colors",
                chatActiveView === 'menu' ? "border-b-2 border-primary text-primary" : "text-slate-400"
              )}
            >
              {selectedBusiness?.category === 'HOSPEDAJE' ? '🏨 Habitaciones' : selectedBusiness?.category === 'SALUD' ? '🩺 Servicios' : selectedBusiness?.category === 'BELLEZA' ? '💅 Servicios' : selectedBusiness?.category === 'SERVICIOS' ? '📋 Catálogo' : selectedBusiness?.category === 'TIENDA' ? '🛍️ Productos' : '🛒 Menú'}
            </button>
          </div>
        )}

        {/* Chat Area */}
        {chatActiveView === 'chat' ? (
          <main role="log" aria-live="polite" aria-label="Historial de conversación" className="flex-1 overflow-y-auto px-4 pb-48 pt-2 scrollbar-hide z-10 flex flex-col gap-6 scroll-smooth">

            {/* Business Profile Hero */}
            {selectedBusiness && (
              <div className="flex flex-col items-center pt-4 pb-2 gap-3">
                <div
                  className="w-20 h-20 rounded-2xl flex items-center justify-center shadow-lg overflow-hidden border-4 border-white/40 dark:border-white/10"
                  style={{ background: `linear-gradient(135deg, ${selectedBusiness.brand_color || '#F97316'}33, ${selectedBusiness.brand_color || '#F97316'}99)` }}
                >
                  {selectedBusiness.logo_url ? (
                    <img src={selectedBusiness.logo_url} alt={selectedBusiness.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-3xl font-black text-white">
                      {selectedBusiness.name?.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="text-center">
                  <h3 className="font-bold text-slate-800 dark:text-white text-base">{selectedBusiness.name}</h3>
                  <span
                    className="text-xs px-2.5 py-0.5 rounded-full font-semibold mt-1 inline-block"
                    style={{ backgroundColor: `${selectedBusiness.brand_color || '#F97316'}22`, color: selectedBusiness.brand_color || '#F97316' }}
                  >
                    {{ RESTAURANTE: '🍔 Restaurante', SALUD: '🩺 Salud', HOSPEDAJE: '🏨 Hospedaje', BELLEZA: '💅 Belleza', SERVICIOS: '🔧 Servicios', CITAS: '📅 Citas', SOPORTE: '💬 Soporte', TIENDA: '🛍️ Tienda' }[selectedBusiness.category] || selectedBusiness.category}
                  </span>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1.5">Asistente IA disponible 24/7</p>
                </div>
                <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-200 dark:via-slate-700 to-transparent" />
              </div>
            )}

            {/* Date Divider */}
            <div className="flex justify-center -mt-2">
              <span className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-widest bg-white/30 dark:bg-black/20 px-3 py-1 rounded-full backdrop-blur-sm">Hoy</span>
            </div>

            {messages.map((msg, i) => (
              <div key={i} className="flex flex-col gap-2">
                <ChatMessage
                  role={msg.role}
                  content={msg.text}
                  delay={0.1 * i}
                />

                {/* Dynamic Options Buttons (Free Tier) */}
                {msg.options && (
                  <div className="flex flex-wrap gap-2 ml-12 animate-in fade-in slide-in-from-bottom-2 duration-500">
                    {msg.options.map((option, idx) => (
                      <button
                        key={idx}
                        onClick={() => sendMessage(option)}
                        className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-primary/10 hover:text-primary hover:border-primary/50 transition-all shadow-sm active:scale-95"
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}

                {/* Dynamic Product Carousel */}
                {msg.products && (
                  <ProductCarousel
                    products={msg.products.map(p => ({
                      id: p.name,
                      name: p.name,
                      price: `$${p.price.toLocaleString()}`,
                      image: p.image || null,
                      description: p.description || (selectedBusiness?.category === 'HOSPEDAJE' ? 'Habitación disponible para reservar.' : selectedBusiness?.category === 'SALUD' ? 'Servicio médico disponible.' : selectedBusiness?.category === 'BELLEZA' ? 'Servicio de belleza disponible.' : selectedBusiness?.category === 'SERVICIOS' ? 'Servicio disponible.' : selectedBusiness?.category === 'TIENDA' ? 'Producto disponible.' : 'Disponible para ordenar.')
                    }))}
                    onProductClick={(p) => sendMessage(`Quiero pedir ${p.name}`)}
                  />
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-end gap-3 w-full animate-fade-in-up" role="status" aria-live="polite" aria-label="El asistente está escribiendo...">
                <div className="relative shrink-0">
                  <div
                    className="flex items-center justify-center rounded-full w-10 h-10 shadow-lg border-2 border-white/50 dark:border-white/10 overflow-hidden"
                    style={{ background: selectedBusiness?.logo_url ? 'transparent' : `linear-gradient(135deg, ${selectedBusiness?.brand_color || '#F97316'}, ${selectedBusiness?.brand_color || '#F97316'}aa)` }}
                  >
                    {selectedBusiness?.logo_url
                      ? <img src={selectedBusiness.logo_url} alt="" className="w-full h-full object-cover" />
                      : <span className="text-white text-xs font-black">{selectedBusiness?.name?.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase()}</span>
                    }
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white dark:border-[#0D111F] rounded-full" />
                </div>
                <div className="bg-white/70 dark:bg-[#0D111F]/80 backdrop-blur-xl border border-white/40 dark:border-white/10 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
                  {isRecording ? (
                    <span className="text-sm text-slate-400 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                      Escuchando...
                    </span>
                  ) : (
                    <div className="flex items-center gap-1">
                      {[0, 1, 2].map(i => (
                        <span key={i} className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-500"
                          style={{ animation: `typingWave 1.2s ease-in-out ${i * 0.2}s infinite` }} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </main>
        ) : (
          <div className="flex-1 overflow-y-auto z-10 pb-32">
            <ProductGrid
              products={chatProducts}
              brandColor={selectedBusiness?.brand_color || '#F97316'}
              darkMode={isDark}
              category={selectedBusiness?.category}
              onOrder={(orderText) => {
                setChatActiveView('chat')
                sendMessage(orderText)
              }}
            />
          </div>
        )}

        {/* Quick Actions (Confirm Buttons) ported */}
        {messages.length > 0 &&
          messages[messages.length - 1].role === 'bot' &&
          messages[messages.length - 1].text.includes('$') &&
          !messages[messages.length - 1].text.includes('Orden #') &&
          !messages[messages.length - 1].text.toLowerCase().includes('confirmado') &&
          !messages[messages.length - 1].text.toLowerCase().includes('éxito') &&
          (messages[messages.length - 1].text.toLowerCase().includes('total') ||
            messages[messages.length - 1].text.toLowerCase().includes('serían')) && (
            <div className="absolute bottom-32 left-0 right-0 p-4 flex justify-center gap-2 z-40 pointer-events-auto">
              <Button
                variant="outline"
                onClick={() => sendMessage("Espera, quiero cambiar algo")}
                className="bg-white/90 border-red-100 text-red-500 hover:bg-red-50 hover:text-red-600 shadow-glass rounded-full"
              >
                ✏️ Corregir
              </Button>
              <Button
                onClick={() => sendMessage("Todo correcto, confirmo")}
                className="bg-primary/90 hover:bg-primary text-white shadow-glow rounded-full"
              >
                ✅ Confirmar
              </Button>
            </div>
          )}

        {/* Voice Input Interface */}
        <VoiceInput
          isRecording={isRecording}
          onStart={startRecording}
          onStop={stopRecording}
          recordingSeconds={recordingSeconds}
          textInput={input}
          onTextInputChange={setInput}
          onSendText={sendMessage}
          onLocationClick={() => setShowMap(true)}
          showLocationButton={['RESTAURANTE', 'TIENDA', 'HOSPEDAJE', 'SERVICIOS'].includes(selectedBusiness?.category)}
          loading={loading}
        />
      </div>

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

      {/* REVIEWS VIEWER MODAL */}
      <SimpleDialog
        isOpen={isReviewsViewerOpen}
        onClose={() => setIsReviewsViewerOpen(false)}
        title={currentReviewBiz ? `Reseñas de ${currentReviewBiz.name}` : 'Reseñas'}
        description={
          <div className="py-2 max-h-[60vh] overflow-y-auto space-y-3">
            {reviewsLoading ? (
              <div className="text-center py-10 text-slate-400">
                <span className="material-symbols-outlined animate-spin text-3xl">loader</span>
                <p>Cargando comentarios...</p>
              </div>
            ) : currentReviews.length === 0 ? (
              <div className="text-center py-10 text-slate-400">
                <p>No hay comentarios aún.</p>
              </div>
            ) : (
              currentReviews.map(r => (
                <div key={r.id} className="bg-slate-50 p-3 rounded-xl border border-slate-100/50">
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-bold text-slate-700 text-sm">{r.user}</span>
                    <div className="flex text-yellow-500 text-xs">
                      {[1, 2, 3, 4, 5].map(s => <span key={s}>{s <= r.rating ? '★' : '☆'}</span>)}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 italic mb-2">"{r.comment || 'Sin comentario'}"</p>
                  <div className="text-[10px] text-slate-400 flex justify-between">
                    <span>{r.date}</span>
                    <span className="bg-white px-1.5 py-0.5 rounded border border-slate-100">{r.order_items}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        }
        confirmText="Cerrar"
        onConfirm={() => setIsReviewsViewerOpen(false)}
      />
    </div>
  );
}

export default Dashboard;