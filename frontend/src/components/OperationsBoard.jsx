import React, { useEffect } from 'react';
import { ChefHat, Calendar, Bed, Briefcase, CheckCircle, Eye } from 'lucide-react';

const categoryConfig = {
    RESTAURANTE: {
        icon: ChefHat,
        pendingTitle: 'Comandas Pendientes',
        doingTitle: 'En Cocina',
        doingColor: 'text-orange-500',
        doingBg: 'bg-orange-500/10',
        doingBorder: 'border-l-orange-500',
        doingShadow: '#f97316',
        actionBtn: '👨‍🍳 Cocinar',
        nextBtn: '🍽️ Servir',
        doneTitle: 'Entregados'
    },
    CITAS: { // Citas médicas / Odontología / Consultorio
        icon: Calendar,
        pendingTitle: 'Solicitudes de Cita',
        doingTitle: 'En Consulta',
        doingColor: 'text-blue-500',
        doingBg: 'bg-blue-500/10',
        doingBorder: 'border-l-blue-500',
        doingShadow: '#3b82f6',
        actionBtn: '✅ Confirmar',
        nextBtn: '🏁 Finalizar Consulta',
        doneTitle: 'Atendidos'
    },
    SALUD: { // Alias — Backend uses SALUD as category name
        icon: Calendar,
        pendingTitle: 'Solicitudes de Cita',
        doingTitle: 'En Consulta',
        doingColor: 'text-blue-500',
        doingBg: 'bg-blue-500/10',
        doingBorder: 'border-l-blue-500',
        doingShadow: '#3b82f6',
        actionBtn: '✅ Confirmar',
        nextBtn: '🏁 Finalizar Consulta',
        doneTitle: 'Atendidos'
    },
    HOSPEDAJE: { // Hoteles
        icon: Bed,
        pendingTitle: 'Nuevas Reservas',
        doingTitle: 'Huéspedes (In-House)',
        doingColor: 'text-blue-500',
        doingBg: 'bg-blue-500/10',
        doingBorder: 'border-l-blue-500',
        doingShadow: '#3b82f6',
        actionBtn: '🛎️ Check-In',
        nextBtn: '👋 Check-Out',
        doneTitle: 'Historial'
    },
    SERVICIOS: { // Barbería / Mecánica / Legal
        icon: Briefcase,
        pendingTitle: 'Turnos Pendientes',
        doingTitle: 'En Proceso',
        doingColor: 'text-amber-500',
        doingBg: 'bg-amber-500/10',
        doingBorder: 'border-l-amber-500',
        doingShadow: '#f59e0b',
        actionBtn: '✂️ Iniciar',
        nextBtn: '✨ Terminar',
        doneTitle: 'Completados'
    },
    SOPORTE: {
        icon: Briefcase,
        pendingTitle: 'Consultas Pendientes',
        doingTitle: 'En Revisión',
        doingColor: 'text-sky-500',
        doingBg: 'bg-sky-500/10',
        doingBorder: 'border-l-sky-500',
        doingShadow: '#0ea5e9',
        actionBtn: '💬 Atender',
        nextBtn: '✅ Resolver',
        doneTitle: 'Resueltos'
    },
    default: {
        icon: ChefHat,
        pendingTitle: 'Pedidos Pendientes',
        doingTitle: 'En Proceso',
        doingColor: 'text-slate-500',
        doingBg: 'bg-slate-500/10',
        doingBorder: 'border-l-slate-500',
        doingShadow: '#64748b',
        actionBtn: 'Procesar',
        nextBtn: 'Finalizar',
        doneTitle: 'Completados'
    }
};

export default function OperationsBoard({ orders, onUpdateStatus, onViewDetails, category = 'RESTAURANTE' }) {
    // Filter orders by status
    const pendingOrders = orders.filter(o => o.status === 'PENDIENTE' || o.status === 'CONFIRMADO');
    const inProgressOrders = orders.filter(o => o.status === 'PREPARANDO' || o.status === 'COCINANDO' || o.status === 'EN_CURSO');
    const completedOrders = orders.filter(o => o.status === 'ENTREGADO' || o.status === 'COMPLETADO');

    // Dynamic Logic
    const config = categoryConfig[category] || categoryConfig.default;
    const CategoryIcon = config.icon;

    // Audio Notification Logic
    const prevCountRef = React.useRef(pendingOrders.length);

    useEffect(() => {
        if (pendingOrders.length > prevCountRef.current) {
            // Play sound
            try {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                if (AudioContext) {
                    const ctx = new AudioContext();
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();

                    osc.connect(gain);
                    gain.connect(ctx.destination);

                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
                    osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.5); // Drop to A4

                    gain.gain.setValueAtTime(0.1, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

                    osc.start();
                    osc.stop(ctx.currentTime + 0.5);
                    osc.addEventListener('ended', () => { try { ctx.close(); } catch {} });
                }
            } catch (e) {
                console.error("Audio playback failed", e);
            }
        }
        prevCountRef.current = pendingOrders.length;
    }, [pendingOrders.length]);

    return (
        <div className="flex-1 overflow-x-auto overflow-y-hidden snap-x snap-mandatory h-[calc(100vh-200px)]">
            <div className="flex h-full w-max p-4 gap-4">

                {/* Column 1: Pending */}
                <div className="flex h-full w-[85vw] sm:w-[360px] flex-col rounded-2xl bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm border border-slate-200 dark:border-slate-700 snap-center shrink-0">
                    <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
                        <div className="flex items-center gap-2">
                            <div className="p-1.5 bg-slate-100 dark:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300">
                                <CategoryIcon size={18} />
                            </div>
                            <h3 className="text-slate-900 dark:text-white text-lg font-bold tracking-tight">{config.pendingTitle}</h3>
                            <span className="flex items-center justify-center rounded-md bg-slate-100 dark:bg-slate-700 px-2 py-0.5 text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600">{pendingOrders.length}</span>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
                        {pendingOrders.map(order => (
                            <div key={order.id} className="bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700 p-4 rounded-xl relative group transition-transform hover:-translate-y-1 border-l-4 border-l-slate-400">
                                <div className="absolute top-4 right-4 text-xs font-mono text-slate-400">#{order.id}</div>
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">
                                            {(() => { try { return new Date((order.booking_date || order.date || '').replace(' ', 'T')).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch { return '--:--'; } })()}
                                        </p>

                                        {/* TIPO DE PEDIDO / EXTRA INFO */}
                                        {order.order_type === 'BOOKING' && order.booking_date && (
                                            <p className="text-xs italic text-blue-600 font-medium bg-blue-50 dark:bg-blue-900/20 dark:text-blue-400 px-2 py-0.5 rounded w-fit mb-1">
                                                📅 {new Date(order.booking_date.replace(' ', 'T')).toLocaleDateString()}
                                            </p>
                                        )}
                                        {order.delivery_address && (
                                            <p className="text-xs text-blue-600 flex items-center gap-1 font-medium bg-blue-50 px-2 py-0.5 rounded w-fit">
                                                📍 {order.delivery_address}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 mb-4">
                                    <div className="size-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                                        {order.customer_name ? order.customer_name.charAt(0) : 'C'}
                                    </div>
                                    <div>
                                        <p className="text-slate-700 dark:text-slate-200 text-sm font-bold">{order.customer_name || 'Cliente'}</p>
                                        {order.customer_phone && <p className="text-xs text-slate-400">{order.customer_phone}</p>}
                                    </div>
                                </div>

                                <div className="space-y-1 mb-4">
                                    {(order.items_summary || 'Sin detalles').split('\n').filter(Boolean).map((line, idx) => (
                                        <p key={idx} className="text-sm text-slate-600 dark:text-slate-400">• {line}</p>
                                    ))}
                                </div>

                                {order.notes && (
                                    <div className="bg-amber-50 border border-amber-100 p-2 rounded text-xs text-amber-700 mb-4 font-medium flex items-start gap-2">
                                        <span className="mt-0.5">⚠️</span>
                                        <span>{order.notes}</span>
                                    </div>
                                )}

                                <div className="flex gap-2 mt-2">
                                    <button
                                        onClick={() => onViewDetails && onViewDetails(order)}
                                        className="h-11 px-3 flex items-center justify-center rounded-lg bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-500 dark:text-slate-300 border border-slate-200 dark:border-slate-600 transition-colors"
                                        title="Ver Detalles"
                                        aria-label="Ver detalles del pedido"
                                    >
                                        <Eye size={18} aria-hidden="true" />
                                    </button>
                                    <button
                                        onClick={() => onUpdateStatus(order.id, 'PREPARANDO')}
                                        className="flex-1 h-11 flex items-center justify-center rounded-lg bg-slate-900 dark:bg-slate-600 hover:bg-slate-800 dark:hover:bg-slate-500 text-white text-sm font-bold transition-colors shadow-sm"
                                    >
                                        {config.actionBtn}
                                    </button>
                                </div>
                            </div>
                        ))}
                        {pendingOrders.length === 0 && (
                            <div className="text-center text-slate-400 py-10 opacity-60 text-sm">
                                <div className="p-3 bg-slate-100 dark:bg-slate-700 rounded-full w-fit mx-auto mb-2"><CategoryIcon size={24} className="text-slate-300" /></div>
                                Sin pendientes
                            </div>
                        )}
                    </div>
                </div>

                {/* Column 2: In Progress */}
                <div className="flex h-full w-[85vw] sm:w-[360px] flex-col rounded-2xl bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm border border-slate-200 dark:border-slate-700 snap-center shrink-0">
                    <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
                        <div className="flex items-center gap-2">
                            <div className={`size-2 rounded-full shadow-[0_0_8px_${config.doingShadow}] ${config.doingBg.replace('/10', '')} ${config.doingColor.replace('text-', 'bg-')}`}></div>
                            <h3 className="text-slate-900 dark:text-white text-lg font-bold tracking-tight">{config.doingTitle}</h3>
                            <span className={`flex items-center justify-center rounded-md px-2 py-0.5 text-xs font-bold ${config.doingBg} ${config.doingColor}`}>{inProgressOrders.length}</span>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
                        {inProgressOrders.map(order => (
                            <div key={order.id} className={`bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700 p-4 rounded-xl relative group transition-transform hover:-translate-y-1 border-l-4 ${config.doingBorder}`}>
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <p className="text-slate-900 dark:text-white font-bold text-lg">#{order.id}</p>
                                        <div className="flex items-center gap-1 mt-1">
                                            <span className={`material-symbols-outlined text-[14px] animate-spin ${config.doingColor}`}>progress_activity</span>
                                            <p className={`text-xs font-medium ${config.doingColor}`}>En proceso...</p>
                                        </div>
                                    </div>
                                    <p className="text-xs font-mono text-slate-400">{(() => { try { return new Date((order.date || '').replace(' ', 'T')).toLocaleTimeString([], { timeStyle: 'short' }); } catch { return '--:--'; } })()}</p>
                                </div>

                                <div className="h-px w-full bg-slate-100 dark:bg-slate-700 my-3"></div>
                                <div className="space-y-1 mb-4 text-sm text-slate-600 dark:text-slate-400">
                                    {(order.items_summary || 'Sin detalles').split('\n').filter(Boolean).map((line, idx) => (
                                        <p key={idx}>• {line}</p>
                                    ))}
                                </div>

                                <div className="flex gap-2 mt-2">
                                    <button
                                        onClick={() => onViewDetails && onViewDetails(order)}
                                        className="h-11 px-3 flex items-center justify-center rounded-lg bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-500 dark:text-slate-300 border border-slate-200 dark:border-slate-600 transition-colors"
                                        title="Ver Detalles"
                                        aria-label="Ver detalles del pedido"
                                    >
                                        <Eye size={18} aria-hidden="true" />
                                    </button>
                                    <button
                                        onClick={() => onUpdateStatus(order.id, 'ENTREGADO')}
                                        className={`flex-1 h-11 flex items-center justify-center rounded-lg ${config.doingBg} hover:opacity-80 ${config.doingColor} text-xs font-bold transition-colors`}
                                    >
                                        {config.nextBtn}
                                    </button>
                                </div>
                            </div>
                        ))}
                        {inProgressOrders.length === 0 && (
                            <div className="text-center text-slate-400 py-10 opacity-60 text-sm">Nada en proceso</div>
                        )}
                    </div>
                </div>

                {/* Column 3: Delivered */}
                <div className="flex h-full w-[85vw] sm:w-[360px] flex-col rounded-2xl bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm border border-slate-200 dark:border-slate-700 snap-center shrink-0">
                    <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
                        <div className="flex items-center gap-2">
                            <div className="size-2 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]"></div>
                            <h3 className="text-slate-900 dark:text-white text-lg font-bold tracking-tight">{config.doneTitle}</h3>
                            <span className="flex items-center justify-center rounded-md bg-green-50 px-2 py-0.5 text-xs font-bold text-green-600 border border-green-200">{completedOrders.length}</span>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
                        {completedOrders.map(order => (
                            <div key={order.id} className="bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700 p-4 rounded-xl relative group transition-transform hover:-translate-y-1 border-l-4 border-l-green-500 opacity-80 hover:opacity-100">
                                <div className="flex justify-between items-start mb-2">
                                    <div>
                                        <p className="text-slate-900 dark:text-white font-bold text-lg decoration-slate-400 line-through">#{order.id}</p>
                                        <p className="text-green-600 text-xs font-bold mt-1 flex items-center gap-1">
                                            <CheckCircle size={14} />
                                            {(() => { try { return new Date((order.date || new Date().toISOString()).replace(' ', 'T')).toLocaleTimeString([], { timeStyle: 'short' }); } catch { return '--:--'; } })()}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => onViewDetails && onViewDetails(order)}
                                        className="p-2.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                                        title="Ver Detalles"
                                        aria-label="Ver detalles del pedido"
                                    >
                                        <Eye size={18} aria-hidden="true" />
                                    </button>
                                </div>
                                <div className="p-2 rounded bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700 mt-2">
                                    <p className="text-xs text-slate-500 dark:text-slate-400 flex justify-between">
                                        <span>Total</span>
                                        <span className="text-slate-900 dark:text-white font-mono font-bold">${order.total_amount?.toLocaleString()}</span>
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div >
            </div >
        </div >
    );
}
