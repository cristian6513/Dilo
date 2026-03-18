import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { ShoppingBag } from 'lucide-react';
import { cn } from '@/lib/utils';

const BOOKING_CATEGORIES = ['CITAS', 'HOSPEDAJE'];

export default function TelegramShopView({ businessId, businessName, brandColor, logoUrl, products, category, isBotActive = true, apiUrl }) {
    const [cart, setCart] = useState({});
    const [step, setStep] = useState('catalog'); // 'catalog' | 'checkout'
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [notes, setNotes] = useState('');
    const [bookingDate, setBookingDate] = useState('');
    const [bookingTime, setBookingTime] = useState('');
    const [deliveryAddress, setDeliveryAddress] = useState('');
    const [loading, setLoading] = useState(false);
    const [orderId, setOrderId] = useState(null);
    const [activeFilter, setActiveFilter] = useState('all');
    const [flippedCards, setFlippedCards] = useState(new Set());

    const isBooking = BOOKING_CATEGORIES.includes(category);
    const isRestaurant = category === 'RESTAURANTE';
    const isTienda = category === 'TIENDA';
    const isSupport = category === 'SOPORTE';

    const toggleFlip = (id) => setFlippedCards(prev => {
        const next = new Set(prev);
        next.has(id) ? next.delete(id) : next.add(id);
        return next;
    });

    // Pre-fill name from Telegram user data
    useEffect(() => {
        const user = window.Telegram?.WebApp?.initDataUnsafe?.user;
        if (user) {
            setCustomerName([user.first_name, user.last_name].filter(Boolean).join(' '));
        }
    }, []);

    const totalItems = useMemo(() => Object.values(cart).reduce((s, q) => s + q, 0), [cart]);
    const totalPrice = useMemo(() => Object.entries(cart).reduce((s, [id, q]) => {
        const p = products.find(p => String(p.id) === String(id));
        return s + (p ? p.price * q : 0);
    }, 0), [cart, products]);

    const cartItems = useMemo(() => Object.entries(cart).map(([id, qty]) => {
        const p = products.find(p => String(p.id) === String(id));
        return p ? { id: Number(id), name: p.name, price: p.price, quantity: qty } : null;
    }).filter(Boolean), [cart, products]);

    const categories = useMemo(() => {
        if (!products || products.length === 0) return [];
        const iconMap = {};
        products.forEach(p => {
            const icon = p.icon || '📦';
            if (!iconMap[icon]) iconMap[icon] = { icon, count: 0 };
            iconMap[icon].count++;
        });
        return Object.values(iconMap).filter(c => c.count >= 2).sort((a, b) => b.count - a.count);
    }, [products]);

    const filteredProducts = activeFilter === 'all'
        ? products
        : products.filter(p => (p.icon || '📦') === activeFilter);

    // Telegram MainButton
    useEffect(() => {
        const twa = window.Telegram?.WebApp;
        if (!twa) return;
        const mb = twa.MainButton;

        const checkoutReady = customerName.trim() && customerPhone.trim()
            && (!isBooking || (bookingDate && bookingTime))
            && (!isRestaurant || deliveryAddress.trim()); // TIENDA: dirección opcional, no bloquea

        const handleClick = () => {
            if (step === 'catalog' && totalItems > 0) {
                setStep('checkout');
            } else if (step === 'checkout' && checkoutReady) {
                handleConfirm();
            }
        };

        mb.offClick(handleClick);

        if (!isBotActive || isSupport) {
            mb.hide();
            return () => mb.offClick(handleClick);
        }

        const mainBtnLabel = isBooking ? 'Confirmar Cita' : 'Confirmar Pedido';

        if (step === 'catalog' && totalItems > 0) {
            mb.setText(isBooking ? `Ver cita · $${totalPrice.toLocaleString()}` : `Ver pedido · $${totalPrice.toLocaleString()}`);
            mb.show();
            mb.onClick(handleClick);
        } else if (step === 'checkout' && checkoutReady) {
            mb.setText(mainBtnLabel);
            mb.show();
            mb.onClick(handleClick);
        } else {
            mb.hide();
        }

        return () => mb.offClick(handleClick);
    }, [step, totalItems, totalPrice, customerName, customerPhone, isBooking, isRestaurant, bookingDate, bookingTime, deliveryAddress, isBotActive]);

    // Telegram BackButton
    useEffect(() => {
        const twa = window.Telegram?.WebApp;
        if (!twa) return;
        const bb = twa.BackButton;

        const handleBack = () => setStep('catalog');

        bb.offClick(handleBack);

        if (step === 'checkout') {
            bb.show();
            bb.onClick(handleBack);
        } else {
            bb.hide();
        }

        return () => bb.offClick(handleBack);
    }, [step]);

    const handleConfirm = async () => {
        const twa = window.Telegram?.WebApp;
        twa?.MainButton?.showProgress(false);
        setLoading(true);
        try {
            const payload = {
                business_id: businessId,
                chat_id: twa?.initDataUnsafe?.user?.id,
                init_data: twa?.initData || '',
                items: cartItems,
                total: totalPrice,
                customer_name: customerName,
                customer_phone: customerPhone,
                notes: notes || null,
            };
            if (isBooking && bookingDate && bookingTime) {
                payload.booking_date = `${bookingDate}T${bookingTime}:00`;
            }
            if ((isRestaurant || isTienda) && deliveryAddress.trim()) {
                payload.delivery_address = deliveryAddress.trim();
            }
            const { data } = await axios.post(`${apiUrl}/api/telegram/mini-app-order`, payload);
            setOrderId(data.order_id);
            twa?.MainButton?.hide();
            twa?.BackButton?.hide();
            setTimeout(() => twa?.close(), 2500);
        } catch (err) {
            twa?.MainButton?.hideProgress?.();
            setLoading(false);
            const msg = err?.response?.status === 403
                ? 'Sesión no válida. Cierra y abre la tienda de nuevo.'
                : 'No se pudo enviar el pedido. Intenta de nuevo.';
            twa?.showAlert ? twa.showAlert(msg) : alert(msg);
        }
    };

    const addToCart = (product) => {
        setCart(prev => ({ ...prev, [product.id]: isBooking ? 1 : (prev[product.id] || 0) + 1 }));
    };

    const removeFromCart = (productId) => {
        setCart(prev => {
            const next = { ...prev };
            if (next[productId] > 1) next[productId]--;
            else delete next[productId];
            return next;
        });
    };

    const brandBg = brandColor + '12';
    const brandBorder = brandColor + '30';

    // SOPORTE screen — no catalog, just chat instructions
    if (isSupport) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center"
                style={{ backgroundColor: 'var(--tg-theme-bg-color, #ffffff)' }}>
                {logoUrl ? (
                    <img src={logoUrl} alt={businessName} className="w-20 h-20 rounded-2xl object-cover shadow-lg mb-5" />
                ) : (
                    <div className="w-20 h-20 rounded-2xl flex items-center justify-center mb-5 text-4xl shadow-lg"
                        style={{ backgroundColor: brandColor + '20' }}>
                        💬
                    </div>
                )}
                <h2 className="text-xl font-black mb-2" style={{ color: 'var(--tg-theme-text-color, #1a1a1a)' }}>
                    {businessName}
                </h2>
                <p className="text-sm mb-6 leading-relaxed" style={{ color: 'var(--tg-theme-hint-color, #888)' }}>
                    Este asistente responde tus preguntas directamente en el chat. Escribe tu consulta y el bot te ayudará.
                </p>
                <button
                    onClick={() => window.Telegram?.WebApp?.close()}
                    className="px-6 py-3 rounded-2xl text-white text-sm font-bold shadow-md"
                    style={{ backgroundColor: brandColor }}
                >
                    Ir al chat
                </button>
            </div>
        );
    }

    // Success screen
    if (orderId !== null) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center"
                style={{ backgroundColor: 'var(--tg-theme-bg-color, #ffffff)' }}>
                <div className="w-20 h-20 rounded-full flex items-center justify-center mb-5 text-4xl shadow-lg"
                    style={{ backgroundColor: brandColor + '15', border: `2px solid ${brandColor}30` }}>
                    ✅
                </div>
                <h2 className="text-xl font-black mb-2" style={{ color: 'var(--tg-theme-text-color, #1a1a1a)' }}>
                    {isBooking ? `¡Cita #${orderId} agendada!` : `¡Pedido #${orderId} enviado!`}
                </h2>
                <p className="text-sm" style={{ color: 'var(--tg-theme-hint-color, #888)' }}>
                    Revisa tu chat de Telegram — el negocio te confirmará pronto 🙌
                </p>
            </div>
        );
    }

    // Checkout screen
    if (step === 'checkout') {
        return (
            <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--tg-theme-bg-color, #ffffff)' }}>
                {/* Header */}
                <div className="px-4 pt-5 pb-4 border-b" style={{ borderColor: 'var(--tg-theme-hint-color, #eee)' }}>
                    <h2 className="text-lg font-black" style={{ color: 'var(--tg-theme-text-color, #1a1a1a)' }}>
                        {isBooking ? 'Tu cita' : 'Tu pedido'}
                    </h2>
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
                    {/* Items summary */}
                    <div className="rounded-2xl p-4 space-y-2" style={{ backgroundColor: brandBg, border: `1px solid ${brandBorder}` }}>
                        {cartItems.map(item => (
                            <div key={item.id} className="flex items-center justify-between text-sm">
                                <span className="font-semibold" style={{ color: 'var(--tg-theme-text-color, #1a1a1a)' }}>
                                    {item.quantity}x {item.name}
                                </span>
                                <span className="font-bold" style={{ color: brandColor }}>
                                    ${(item.price * item.quantity).toLocaleString()}
                                </span>
                            </div>
                        ))}
                        <div className="pt-2 border-t flex items-center justify-between font-black text-base"
                            style={{ borderColor: brandBorder, color: brandColor }}>
                            <span>Total</span>
                            <span>${totalPrice.toLocaleString()}</span>
                        </div>
                    </div>

                    {/* Customer info */}
                    <div className="space-y-3">
                        <div>
                            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wide"
                                style={{ color: 'var(--tg-theme-hint-color, #888)' }}>
                                Nombre completo *
                            </label>
                            <input
                                type="text"
                                value={customerName}
                                onChange={e => setCustomerName(e.target.value)}
                                placeholder="Tu nombre"
                                className="w-full px-4 py-3 rounded-xl text-sm outline-none border transition-all"
                                style={{
                                    backgroundColor: 'var(--tg-theme-secondary-bg-color, #f5f5f5)',
                                    color: 'var(--tg-theme-text-color, #1a1a1a)',
                                    borderColor: customerName.trim() ? brandColor + '60' : 'transparent',
                                }}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wide"
                                style={{ color: 'var(--tg-theme-hint-color, #888)' }}>
                                Teléfono *
                            </label>
                            <input
                                type="tel"
                                value={customerPhone}
                                onChange={e => setCustomerPhone(e.target.value)}
                                placeholder="+57 300 000 0000"
                                className="w-full px-4 py-3 rounded-xl text-sm outline-none border transition-all"
                                style={{
                                    backgroundColor: 'var(--tg-theme-secondary-bg-color, #f5f5f5)',
                                    color: 'var(--tg-theme-text-color, #1a1a1a)',
                                    borderColor: customerPhone.trim() ? brandColor + '60' : 'transparent',
                                }}
                            />
                        </div>

                        {/* Fecha y hora — solo para CITAS / HOSPEDAJE */}
                        {isBooking && (
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold mb-1.5 uppercase tracking-wide"
                                        style={{ color: 'var(--tg-theme-hint-color, #888)' }}>
                                        Fecha *
                                    </label>
                                    <input
                                        type="date"
                                        value={bookingDate}
                                        min={new Date().toISOString().split('T')[0]}
                                        onChange={e => setBookingDate(e.target.value)}
                                        className="w-full px-3 py-3 rounded-xl text-sm outline-none border transition-all"
                                        style={{
                                            backgroundColor: 'var(--tg-theme-secondary-bg-color, #f5f5f5)',
                                            color: 'var(--tg-theme-text-color, #1a1a1a)',
                                            borderColor: bookingDate ? brandColor + '60' : 'transparent',
                                            colorScheme: 'light',
                                        }}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold mb-1.5 uppercase tracking-wide"
                                        style={{ color: 'var(--tg-theme-hint-color, #888)' }}>
                                        Hora *
                                    </label>
                                    <input
                                        type="time"
                                        value={bookingTime}
                                        onChange={e => setBookingTime(e.target.value)}
                                        className="w-full px-3 py-3 rounded-xl text-sm outline-none border transition-all"
                                        style={{
                                            backgroundColor: 'var(--tg-theme-secondary-bg-color, #f5f5f5)',
                                            color: 'var(--tg-theme-text-color, #1a1a1a)',
                                            borderColor: bookingTime ? brandColor + '60' : 'transparent',
                                            colorScheme: 'light',
                                        }}
                                    />
                                </div>
                            </div>
                        )}

                        {/* Dirección — obligatoria para RESTAURANTE, opcional para TIENDA */}
                        {(isRestaurant || isTienda) && (
                            <div>
                                <label className="block text-xs font-bold mb-1.5 uppercase tracking-wide"
                                    style={{ color: 'var(--tg-theme-hint-color, #888)' }}>
                                    {isRestaurant ? '¿Domicilio o recogida? *' : 'Dirección de entrega (opcional)'}
                                </label>
                                <input
                                    type="text"
                                    value={deliveryAddress}
                                    onChange={e => setDeliveryAddress(e.target.value)}
                                    placeholder={isTienda ? 'Si es domicilio, indica tu dirección...' : 'Ej: Calle 45 #12-34 apto 2 · o escribe "para recoger en el local"'}
                                    className="w-full px-4 py-3 rounded-xl text-sm outline-none border transition-all"
                                    style={{
                                        backgroundColor: 'var(--tg-theme-secondary-bg-color, #f5f5f5)',
                                        color: 'var(--tg-theme-text-color, #1a1a1a)',
                                        borderColor: deliveryAddress.trim() ? brandColor + '60' : 'transparent',
                                    }}
                                />
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wide"
                                style={{ color: 'var(--tg-theme-hint-color, #888)' }}>
                                {isBooking ? 'Notas adicionales (opcional)' : 'Notas (opcional)'}
                            </label>
                            <textarea
                                value={notes}
                                onChange={e => setNotes(e.target.value)}
                                placeholder={isBooking ? 'Motivo de la cita, síntomas, preferencias...' : 'Instrucciones especiales...'}
                                rows={3}
                                className="w-full px-4 py-3 rounded-xl text-sm outline-none border resize-none transition-all"
                                style={{
                                    backgroundColor: 'var(--tg-theme-secondary-bg-color, #f5f5f5)',
                                    color: 'var(--tg-theme-text-color, #1a1a1a)',
                                    borderColor: 'transparent',
                                }}
                            />
                        </div>
                    </div>

                    {loading && (
                        <div className="flex items-center justify-center py-4 gap-2 text-sm"
                            style={{ color: 'var(--tg-theme-hint-color, #888)' }}>
                            <div className="w-5 h-5 rounded-full border-2 border-t-transparent animate-spin"
                                style={{ borderColor: brandColor, borderTopColor: 'transparent' }} />
                            Enviando pedido...
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // Catalog screen
    return (
        <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--tg-theme-bg-color, #ffffff)' }}>
            {/* Header */}
            <div className="px-4 pt-5 pb-3 flex items-center gap-3">
                {logoUrl ? (
                    <img src={logoUrl} alt={businessName}
                        className="w-10 h-10 rounded-2xl object-cover shadow"
                        style={{ border: `2px solid ${brandColor}30` }}
                        width="40" height="40" loading="lazy" />
                ) : (
                    <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
                        style={{ backgroundColor: brandColor + '20' }}>
                        <ShoppingBag size={18} style={{ color: brandColor }} />
                    </div>
                )}
                <div>
                    <h1 className="text-base font-black leading-tight" style={{ color: 'var(--tg-theme-text-color, #1a1a1a)' }}>
                        {businessName}
                    </h1>
                    <p className="text-xs" style={{ color: 'var(--tg-theme-hint-color, #888)' }}>
                        {products.length} {isBooking ? `servicio${products.length !== 1 ? 's' : ''}` : `producto${products.length !== 1 ? 's' : ''}`}
                        {totalItems > 0 && (isBooking ? ` · ${totalItems} seleccionado${totalItems !== 1 ? 's' : ''}` : ` · ${totalItems} en carrito`)}
                    </p>
                </div>
            </div>

            {/* Bot offline banner */}
            {!isBotActive && (
                <div className="mx-4 mb-2 px-3 py-2.5 rounded-xl flex items-center gap-2 text-xs font-semibold"
                    style={{ backgroundColor: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A' }}>
                    <span>😴</span>
                    <span>Esta tienda está temporalmente cerrada. Puedes explorar el catálogo.</span>
                </div>
            )}

            {/* Category filter chips */}
            {categories.length > 1 && (
                <div className="px-3 pb-2 flex gap-1.5 overflow-x-auto scrollbar-hide">
                    <button
                        onClick={() => setActiveFilter('all')}
                        className="px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0"
                        style={activeFilter === 'all'
                            ? { backgroundColor: brandColor, color: '#fff' }
                            : { backgroundColor: 'var(--tg-theme-secondary-bg-color, #f5f5f5)', color: 'var(--tg-theme-hint-color, #888)' }
                        }
                    >
                        Todos ({products.length})
                    </button>
                    {categories.map(cat => (
                        <button
                            key={cat.icon}
                            onClick={() => setActiveFilter(cat.icon)}
                            className="px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 flex items-center gap-1"
                            style={activeFilter === cat.icon
                                ? { backgroundColor: brandColor, color: '#fff' }
                                : { backgroundColor: 'var(--tg-theme-secondary-bg-color, #f5f5f5)', color: 'var(--tg-theme-hint-color, #888)' }
                            }
                        >
                            <span>{cat.icon}</span> {cat.count}
                        </button>
                    ))}
                </div>
            )}

            {/* Product grid */}
            <div className="flex-1 overflow-y-auto px-3 pb-28">
                {filteredProducts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                        <span className="text-5xl mb-3">🛒</span>
                        <p className="text-sm font-semibold" style={{ color: 'var(--tg-theme-hint-color, #888)' }}>
                            No hay productos en esta categoría
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-3 pt-2">
                        {filteredProducts.map(product => {
                            const qty = cart[product.id] || 0;
                            const inCart = qty > 0;
                            const isFlipped = flippedCards.has(product.id);
                            const hasDesc = !!product.description;
                            const imgSrc = product.image_url
                                ? (product.image_url.startsWith('/') ? `${apiUrl}${product.image_url}` : product.image_url)
                                : null;

                            const cartBtn = (compact) => !isBotActive ? (
                                <div className="w-full py-2 rounded-xl text-xs font-bold text-center"
                                    style={{ backgroundColor: 'rgba(0,0,0,0.07)', color: 'var(--tg-theme-hint-color, #999)' }}>
                                    Cerrado
                                </div>
                            ) : !inCart ? (
                                <button
                                    onClick={() => addToCart(product)}
                                    className={`w-full ${compact ? 'py-1.5' : 'py-2'} rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1 transition-all active:scale-95`}
                                    style={{ backgroundColor: brandColor }}
                                >
                                    {isBooking ? (
                                        <>
                                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
                                            </svg>
                                            Seleccionar
                                        </>
                                    ) : (
                                        <>
                                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                                            </svg>
                                            Agregar
                                        </>
                                    )}
                                </button>
                            ) : isBooking ? (
                                <button
                                    onClick={() => removeFromCart(product.id)}
                                    className={`w-full ${compact ? 'py-1.5' : 'py-2'} rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all active:scale-95`}
                                    style={{ backgroundColor: brandBg, color: brandColor, border: `1px solid ${brandBorder}` }}
                                >
                                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z" clipRule="evenodd" />
                                    </svg>
                                    Seleccionado
                                </button>
                            ) : (
                                <div className={`flex items-center justify-between rounded-xl overflow-hidden ${compact ? 'h-[30px]' : 'h-[34px]'}`}
                                    style={{ backgroundColor: brandBg, border: `1px solid ${brandBorder}` }}>
                                    <button onClick={() => removeFromCart(product.id)}
                                        className="w-8 h-full flex items-center justify-center font-bold"
                                        style={{ color: brandColor }}>
                                        {qty === 1 ? (
                                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                            </svg>
                                        ) : '−'}
                                    </button>
                                    <span className="text-sm font-extrabold min-w-[22px] text-center" style={{ color: brandColor }}>{qty}</span>
                                    <button onClick={() => addToCart(product)}
                                        className="w-8 h-full flex items-center justify-center text-white font-bold rounded-r-[10px]"
                                        style={{ backgroundColor: brandColor }}>+</button>
                                </div>
                            );

                            return (
                                <div key={product.id} style={{ perspective: '800px', height: '248px' }}>
                                    <div style={{
                                        position: 'relative', width: '100%', height: '100%',
                                        transformStyle: 'preserve-3d',
                                        WebkitTransformStyle: 'preserve-3d',
                                        transition: 'transform 0.38s cubic-bezier(0.4,0,0.2,1)',
                                        transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                                    }}>
                                        {/* ── FRENTE ── */}
                                        <div className="rounded-2xl overflow-hidden flex flex-col" style={{
                                            position: 'absolute', inset: 0,
                                            backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden',
                                            backgroundColor: 'var(--tg-theme-secondary-bg-color, #f5f5f5)',
                                            outline: inCart ? `2px solid ${brandColor}` : '2px solid transparent',
                                            boxShadow: inCart ? `0 4px 16px ${brandColor}25` : 'none',
                                        }}>
                                            {inCart && (
                                                <div className="absolute top-2 right-2 z-10">
                                                    <span className="w-6 h-6 rounded-full text-white text-[11px] font-bold flex items-center justify-center shadow-lg"
                                                        style={{ backgroundColor: brandColor }}>{qty}</span>
                                                </div>
                                            )}
                                            {/* Imagen / emoji — tap para ver descripción */}
                                            <div
                                                className="relative shrink-0 flex items-center justify-center"
                                                style={{
                                                    height: imgSrc ? 108 : 78,
                                                    cursor: hasDesc ? 'pointer' : 'default',
                                                    backgroundColor: inCart ? brandColor + '12' : undefined,
                                                }}
                                                onClick={hasDesc ? () => toggleFlip(product.id) : undefined}
                                            >
                                                {imgSrc ? (
                                                    <img src={imgSrc} alt={product.name} className="w-full h-full object-cover" loading="lazy" />
                                                ) : (
                                                    <span className="text-4xl select-none">{product.icon || '📦'}</span>
                                                )}
                                                {hasDesc && (
                                                    <div className="absolute bottom-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold"
                                                        style={{ backgroundColor: 'rgba(0,0,0,0.38)', color: '#fff' }}>
                                                        i
                                                    </div>
                                                )}
                                            </div>
                                            <div className="px-2.5 pt-2 pb-1 flex-1 flex flex-col min-h-0">
                                                <h4 className="text-[12px] font-semibold leading-snug line-clamp-2 flex-1"
                                                    style={{ color: 'var(--tg-theme-text-color, #1a1a1a)' }}>{product.name}</h4>
                                                <p className="text-[14px] font-extrabold mt-1" style={{ color: brandColor }}>
                                                    ${product.price?.toLocaleString()}
                                                </p>
                                            </div>
                                            <div className="px-2.5 pb-2.5 pt-1 shrink-0">{cartBtn(false)}</div>
                                        </div>

                                        {/* ── REVERSO ── */}
                                        <div className="rounded-2xl flex flex-col" style={{
                                            position: 'absolute', inset: 0,
                                            backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden',
                                            transform: 'rotateY(180deg)',
                                            backgroundColor: 'var(--tg-theme-secondary-bg-color, #f5f5f5)',
                                            outline: inCart ? `2px solid ${brandColor}` : '2px solid transparent',
                                        }}>
                                            <div className="shrink-0 px-3 pt-2.5 pb-1 flex items-start justify-between gap-1">
                                                <span className="text-[12px] font-black leading-tight"
                                                    style={{ color: 'var(--tg-theme-text-color, #1a1a1a)' }}>{product.name}</span>
                                                <button onClick={() => toggleFlip(product.id)}
                                                    className="shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold"
                                                    style={{ backgroundColor: 'rgba(0,0,0,0.14)', color: 'var(--tg-theme-text-color, #555)' }}>✕</button>
                                            </div>
                                            <div className="flex-1 overflow-y-auto px-3 pb-1 min-h-0"
                                                style={{ WebkitOverflowScrolling: 'touch' }}>
                                                <p className="text-[11px] leading-relaxed"
                                                    style={{ color: 'var(--tg-theme-hint-color, #888)' }}>
                                                    {product.description}
                                                </p>
                                            </div>
                                            <div className="shrink-0 px-2.5 pb-2.5 pt-1">
                                                <p className="text-[14px] font-extrabold mb-1.5" style={{ color: brandColor }}>
                                                    ${product.price?.toLocaleString()}
                                                </p>
                                                {cartBtn(true)}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
