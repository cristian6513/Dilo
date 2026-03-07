import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X, MapPin, Phone, User, Calendar, Clock, ClipboardList, CheckCircle, AlertCircle, ShoppingBag } from 'lucide-react';
import MapComponent from './MapComponent';

export default function OrderDetailModal({ isOpen, onClose, order, category = 'RESTAURANTE' }) {
    if (!order) return null;

    const isBooking = order.order_type === 'BOOKING';
    const statusColors = {
        'PENDIENTE': 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400',
        'CONFIRMADO': 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400',
        'PREPARANDO': 'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-400',
        'COCINANDO': 'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-400',
        'ENTREGADO': 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400',
        'COMPLETADO': 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400',
        'CANCELADO': 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400',
    };

    const currentStatusColor = statusColors[order.status] || 'bg-slate-100 text-slate-600';

    const escHtml = (str) => String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const handlePrint = () => {
        const printWindow = window.open('', '', 'width=400,height=600');
        const rawDate = (order.booking_date || order.date || '').replace(' ', 'T');
        const date = new Date(rawDate).toLocaleDateString('es-CO');
        const time = new Date(rawDate).toLocaleTimeString('es-CO', { timeStyle: 'short' });

        const styles = `
            <style>
                body { font-family: 'Courier New', monospace; padding: 20px; text-align: center; }
                .header { margin-bottom: 20px; border-bottom: 1px dashed #000; padding-bottom: 10px; }
                .title { font-weight: bold; font-size: 18px; margin: 0; }
                .subtitle { font-size: 12px; color: #555; }
                .info { text-align: left; margin-bottom: 15px; font-size: 14px; }
                .items { text-align: left; margin-top: 10px; border-top: 1px dashed #000; padding-top: 10px; }
                .item { margin-bottom: 5px; font-size: 14px; }
                .total { margin-top: 20px; font-size: 16px; font-weight: bold; border-top: 1px solid #000; padding-top: 10px; }
                .footer { margin-top: 30px; font-size: 10px; }
                @media print { .no-print { display: none; } }
            </style>
        `;

        let content = '';

        if (category === 'RESTAURANTE') {
            content = `
                <div class="header">
                    <p class="title">TICKET DE COCINA</p>
                    <p class="subtitle">Orden #${order.id} - ${escHtml(order.status)}</p>
                </div>
                <div class="info">
                    <p><strong>Cliente:</strong> ${escHtml(order.customer_name || 'Anónimo')}</p>
                    <p><strong>Fecha:</strong> ${escHtml(date)} ${escHtml(time)}</p>
                    ${order.delivery_address ? `<p><strong>Dirección:</strong> ${escHtml(order.delivery_address)}</p>` : ''}
                    ${order.notes ? `<p><strong>Notas:</strong> ${escHtml(order.notes)}</p>` : ''}
                </div>
                <div class="items">
                    ${(order.items_summary || '').split('\n').filter(Boolean).map(item => `<div class="item">• ${escHtml(item)}</div>`).join('')}
                </div>
                <div class="total">Total: $${order.total_amount?.toLocaleString() || order.total?.toLocaleString() || '0'}</div>
            `;
        } else if (category === 'CITAS') {
            content = `
                <div class="header">
                    <p class="title">RECORDATORIO DE CITA</p>
                    <p class="subtitle">Ref #${order.id}</p>
                </div>
                <div class="info">
                    <p><strong>Paciente:</strong> ${escHtml(order.customer_name)}</p>
                    <p><strong>Fecha Cita:</strong> ${escHtml(date)}</p>
                    <p><strong>Hora:</strong> ${escHtml(time)}</p>
                    <p><strong>Profesional/Servicio:</strong></p>
                    <div class="items">
                        ${(order.items_summary || '').split('\n').filter(Boolean).map(item => `<div class="item">${escHtml(item)}</div>`).join('')}
                    </div>
                </div>
                <div class="footer">Por favor llegar 10 minutos antes.</div>
            `;
        } else if (category === 'HOSPEDAJE') {
            content = `
                <div class="header">
                    <p class="title">RESERVA DE ALOJAMIENTO</p>
                    <p class="subtitle">Reserva #${order.id}</p>
                </div>
                <div class="info">
                    <p><strong>Huésped:</strong> ${escHtml(order.customer_name)}</p>
                    <p><strong>Check-in Estimado:</strong> ${escHtml(date)} ${escHtml(time)}</p>
                    <p><strong>Detalle Habitación:</strong></p>
                    <div class="items">
                        ${(order.items_summary || '').split('\n').filter(Boolean).map(item => `<div class="item">${escHtml(item)}</div>`).join('')}
                    </div>
                </div>
                <div class="total">Total: $${order.total_amount?.toLocaleString() || order.total?.toLocaleString() || '0'}</div>
            `;
        } else {
            // GENERIC / SERVICIOS
            content = `
                <div class="header">
                    <p class="title">ORDEN DE SERVICIO</p>
                    <p class="subtitle">Orden #${order.id}</p>
                </div>
                <div class="info">
                    <p><strong>Cliente:</strong> ${escHtml(order.customer_name)}</p>
                    <p><strong>Fecha:</strong> ${escHtml(date)} ${escHtml(time)}</p>
                    ${order.notes ? `<p><strong>Notas:</strong> ${escHtml(order.notes)}</p>` : ''}
                </div>
                <div class="items">
                    ${(order.items_summary || '').split('\n').filter(Boolean).map(item => `<div class="item">• ${escHtml(item)}</div>`).join('')}
                </div>
                <div class="total">Total: $${order.total_amount?.toLocaleString() || order.total?.toLocaleString() || '0'}</div>
            `;
        }

        printWindow.document.write(`<html><head>${styles}</head><body>${content}<div class="footer">Generado por Dilo AI</div><script>window.print();window.close();</script></body></html>`);
        printWindow.document.close();
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[600px] bg-white dark:bg-slate-900 p-0 overflow-hidden gap-0 border dark:border-slate-800">

                {/* Header */}
                <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between bg-slate-50/50 dark:bg-slate-900/50">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <Badge variant="outline" className="bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700">
                                #{order.id}
                            </Badge>
                            <div className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${currentStatusColor}`}>
                                {order.status}
                            </div>
                        </div>
                        <DialogTitle className="text-xl font-bold text-slate-800 dark:text-white">
                            {isBooking ? 'Detalle de Cita' : 'Detalle del Pedido'}
                        </DialogTitle>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                            <Calendar size={12} />
                            {new Date((order.booking_date || order.date || '').replace(' ', 'T')).toLocaleDateString()}
                            <span className="mx-1">·</span>
                            <Clock size={12} />
                            {new Date((order.booking_date || order.date || '').replace(' ', 'T')).toLocaleTimeString([], { timeStyle: 'short' })}
                        </p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={handlePrint} title="Imprimir Ticket">
                        <ClipboardList size={20} className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300" />
                    </Button>
                </div>

                <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">

                    {/* Customer Info */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                            <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 shrink-0">
                                <User size={16} />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-0.5">Cliente</p>
                                <p className="font-semibold text-slate-800 dark:text-white truncate" title={order.customer_name}>{order.customer_name || 'Anónimo'}</p>
                            </div>
                        </div>

                        {(order.customer_phone) && (
                            <div className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700 relative group">
                                <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 shrink-0">
                                    <Phone size={16} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-0.5">Teléfono</p>
                                    <p className="font-semibold text-slate-800 dark:text-white">{order.customer_phone}</p>
                                </div>
                                <a
                                    href={`https://wa.me/${order.customer_phone.replace(/\D/g, '')}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="absolute right-2 top-2 p-1.5 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/40 transition-colors opacity-0 group-hover:opacity-100"
                                    title="Abrir WhatsApp"
                                >
                                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M12.012 2c-5.506 0-9.989 4.478-9.99 9.984a9.964 9.964 0 001.333 4.993L2 22l5.233-1.237a9.994 9.994 0 004.779 1.217h.004c5.505 0 9.988-4.478 9.989-9.984 0-5.507-4.484-9.984-9.993-9.984zm0 18.267h-.003a8.296 8.296 0 01-4.232-1.163l-.303-.18-3.153.745.84-2.96-.197-.314a8.318 8.318 0 01-1.272-4.413c.002-4.566 3.715-8.272 8.286-8.272 4.569 0 8.283 3.705 8.285 8.272 0 4.568-3.714 8.273-8.283 8.273z" /></svg>
                                </a>
                            </div>
                        )}
                    </div>

                    {(order.delivery_address || (order.delivery_lat && order.delivery_lng)) && (
                        <div className="flex items-start gap-3 p-3 bg-blue-50/50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-900/50">
                            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-1">
                                <MapPin size={16} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-blue-400 dark:text-blue-500 uppercase tracking-wider mb-0.5">Dirección de Entrega</p>
                                {order.delivery_address && (
                                    <p className="text-sm text-slate-800 dark:text-slate-200 font-medium leading-relaxed truncate" title={order.delivery_address}>{order.delivery_address}</p>
                                )}

                                {order.delivery_lat && order.delivery_lng && (
                                    <>
                                        <div className="mt-3 w-full h-[140px] rounded-lg overflow-hidden border border-blue-200 dark:border-blue-800 relative z-0">
                                            <MapComponent
                                                readOnly={true}
                                                latitude={order.delivery_lat}
                                                longitude={order.delivery_lng}
                                                height="100%"
                                            />
                                        </div>
                                        <div className="mt-3 flex justify-end">
                                            <a
                                                href={`https://www.google.com/maps/search/?api=1&query=${order.delivery_lat},${order.delivery_lng}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center justify-center gap-1.5 bg-white dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-xs font-bold px-3 py-2 rounded-lg border border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-800 transition-colors shadow-sm w-full sm:w-auto"
                                            >
                                                <MapPin size={14} /> Abrir en Google Maps
                                            </a>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Notes */}
                    {order.notes && (
                        <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-100 dark:border-amber-900/50 text-amber-800 dark:text-amber-400">
                            <AlertCircle size={20} className="shrink-0 mt-0.5" />
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider mb-1 opacity-70">Notas del Pedido</p>
                                <p className="text-sm font-medium italic">"{order.notes}"</p>
                            </div>
                        </div>
                    )}

                    {/* Items List */}
                    <div>
                        <h4 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-white mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                            <ShoppingBag size={16} className="text-slate-400 dark:text-slate-500" />
                            Resumen del Pedido
                        </h4>
                        <div className="space-y-3">
                            {(order.items_summary || '').split('\n').filter(Boolean).map((line, idx) => (
                                <div key={idx} className="flex items-start justify-between text-sm group">
                                    <span className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                                        • {line}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                </div>

                {/* Footer Totals */}
                <div className="p-6 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex justify-between items-center mb-1">
                        <span className="text-slate-500 dark:text-slate-400 text-sm">Total a Pagar</span>
                        <span className="text-2xl font-bold text-slate-900 dark:text-white">${order.total_amount?.toLocaleString() || order.total?.toLocaleString() || '0'}</span>
                    </div>
                    <div className="flex justify-end gap-2 mt-4">
                        <Button variant="ghost" onClick={handlePrint} className="gap-2 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800">
                            <ClipboardList size={16} /> Imprimir
                        </Button>
                        <Button variant="outline" onClick={onClose} className="dark:border-slate-700 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800">Cerrar</Button>
                    </div>
                </div>

            </DialogContent>
        </Dialog>
    );
}
