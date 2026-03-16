import React, { useState, useMemo } from 'react';
import { cn } from "@/lib/utils";

const BOOKING_CATEGORIES = ['CITAS', 'HOSPEDAJE', 'SALUD', 'BELLEZA', 'SERVICIOS'];
const HOSPEDAJE_CATEGORIES = ['HOSPEDAJE'];

export default function ProductGrid({ products, onOrder, brandColor = '#F97316', darkMode = false, apiUrl = '', category = '', currencySymbol = '$' }) {
    const [cart, setCart] = useState({});
    const [activeFilter, setActiveFilter] = useState('all');
    const [flippedCards, setFlippedCards] = useState(new Set());

    const isBooking = BOOKING_CATEGORIES.includes(category);
    const isHospedaje = HOSPEDAJE_CATEGORIES.includes(category);

    const toggleFlip = (id) => setFlippedCards(prev => {
        const next = new Set(prev);
        next.has(id) ? next.delete(id) : next.add(id);
        return next;
    });

    // Build category filters from product icons (must be before any early return)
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

    if (!products || products.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                <div className={cn("w-16 h-16 rounded-full flex items-center justify-center mb-4", darkMode ? "bg-slate-800" : "bg-slate-100")}>
                    <span className="text-3xl">🍽️</span>
                </div>
                <p className={cn("text-sm font-semibold", darkMode ? "text-slate-400" : "text-slate-500")}>No hay productos aún</p>
                <p className={cn("text-xs mt-1", darkMode ? "text-slate-500" : "text-slate-400")}>Vuelve pronto, estamos preparando el menú</p>
            </div>
        );
    }

    const filteredProducts = activeFilter === 'all'
        ? products
        : products.filter(p => (p.icon || '📦') === activeFilter);

    const totalItems = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
    const totalPrice = Object.entries(cart).reduce((sum, [id, qty]) => {
        const p = products.find(prod => String(prod.id) === String(id));
        return sum + (p ? p.price * qty : 0);
    }, 0);

    const addToCart = (product) => {
        setCart(prev => ({ ...prev, [product.id]: isBooking ? 1 : (prev[product.id] || 0) + 1 }));
    };

    const removeFromCart = (productId) => {
        setCart(prev => {
            const newCart = { ...prev };
            if (newCart[productId] > 1) {
                newCart[productId]--;
            } else {
                delete newCart[productId];
            }
            return newCart;
        });
    };

    const handleSendOrder = () => {
        const orderItems = Object.entries(cart)
            .map(([productId, qty]) => {
                const product = products.find(p => String(p.id) === String(productId));
                if (!product) return null;
                return qty > 1 ? `${qty}x ${product.name}` : product.name;
            })
            .filter(Boolean);
        if (orderItems.length === 0) return;
        onOrder(`Quiero pedir: ${orderItems.join(', ')}`);
        setCart({});
    };

    // Lighten brandColor for backgrounds
    const brandBg = brandColor + '12';
    const brandBorder = brandColor + '30';

    return (
        <div className="flex flex-col h-full relative">
            {/* Header summary */}
            <div className="px-4 pt-3 pb-2 flex items-center justify-between">
                <p className={cn("text-xs font-semibold uppercase tracking-wider", darkMode ? "text-slate-500" : "text-slate-400")}>
                    {filteredProducts.length} {isBooking ? `servicio${filteredProducts.length !== 1 ? 's' : ''}` : `producto${filteredProducts.length !== 1 ? 's' : ''}`}
                </p>
                {totalItems > 0 && (
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full text-white animate-in zoom-in-50 duration-200"
                        style={{ backgroundColor: brandColor }}>
                        {isHospedaje ? `${totalItems} seleccionada${totalItems !== 1 ? 's' : ''}` : isBooking ? `${totalItems} agendada${totalItems !== 1 ? 's' : ''}` : `${totalItems} en carrito`}
                    </span>
                )}
            </div>

            {/* Category Filter Chips */}
            {categories.length > 1 && (
                <div className="px-3 pb-2 flex gap-1.5 overflow-x-auto scrollbar-hide">
                    <button
                        onClick={() => setActiveFilter('all')}
                        className={cn(
                            "px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0",
                            activeFilter === 'all'
                                ? "text-white shadow-md"
                                : darkMode
                                    ? "bg-slate-800 text-slate-400 hover:bg-slate-700"
                                    : "bg-white text-slate-500 border border-slate-200 hover:border-slate-300"
                        )}
                        style={activeFilter === 'all' ? { backgroundColor: brandColor } : undefined}
                    >
                        Todos ({products.length})
                    </button>
                    {categories.map(cat => (
                        <button
                            key={cat.icon}
                            onClick={() => setActiveFilter(cat.icon)}
                            className={cn(
                                "px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 flex items-center gap-1",
                                activeFilter === cat.icon
                                    ? "text-white shadow-md"
                                    : darkMode
                                        ? "bg-slate-800 text-slate-400 hover:bg-slate-700"
                                        : "bg-white text-slate-500 border border-slate-200 hover:border-slate-300"
                            )}
                            style={activeFilter === cat.icon ? { backgroundColor: brandColor } : undefined}
                        >
                            <span>{cat.icon}</span> {cat.count}
                        </button>
                    ))}
                </div>
            )}

            {/* Product Grid */}
            <div className="flex-1 overflow-y-auto px-3 pb-28">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {filteredProducts.map(product => {
                        const qty = cart[product.id] || 0;
                        const inCart = qty > 0;
                        const isFlipped = flippedCards.has(product.id);
                        const hasDesc = !!product.description;
                        const imgSrc = product.image_url
                            ? (product.image_url.startsWith('/') ? `${apiUrl}${product.image_url}` : product.image_url)
                            : null;

                        const cardBg = darkMode ? '#1e293b' : '#ffffff';
                        const cartBtn = (compact) => !inCart ? (
                            <button
                                onClick={() => addToCart(product)}
                                className={`w-full ${compact ? 'py-1.5' : 'py-2'} rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-all hover:brightness-110 active:scale-[0.96]`}
                                style={{ backgroundColor: brandColor }}
                            >
                                {isBooking ? (
                                    <>
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
                                        </svg>
                                        {isHospedaje ? 'Seleccionar' : 'Agendar'}
                                    </>
                                ) : (
                                    <>
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                                        </svg>
                                        Agregar
                                    </>
                                )}
                            </button>
                        ) : isBooking ? (
                            <button
                                onClick={() => removeFromCart(product.id)}
                                className={`w-full ${compact ? 'py-1.5' : 'py-2'} rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all hover:brightness-95 active:scale-[0.96]`}
                                style={{ backgroundColor: brandBg, color: brandColor, border: `1px solid ${brandBorder}` }}
                            >
                                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z" clipRule="evenodd" />
                                </svg>
                                Seleccionado
                            </button>
                        ) : (
                            <div className={`flex items-center justify-between rounded-xl overflow-hidden ${compact ? 'h-[30px]' : 'h-[34px]'}`}
                                style={{ backgroundColor: brandBg, border: `1px solid ${brandBorder}` }}>
                                <button onClick={() => removeFromCart(product.id)}
                                    className={cn("w-9 h-full flex items-center justify-center font-bold transition-colors",
                                        darkMode ? "hover:bg-red-900/30 hover:text-red-400" : "hover:bg-red-50 hover:text-red-500")}
                                    style={{ color: brandColor }}>
                                    {qty === 1 ? (
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                        </svg>
                                    ) : '−'}
                                </button>
                                <span className="text-sm font-extrabold min-w-[24px] text-center" style={{ color: brandColor }}>{qty}</span>
                                <button onClick={() => addToCart(product)}
                                    className="w-9 h-full flex items-center justify-center text-white font-bold rounded-r-[10px] transition-all hover:brightness-110"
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
                                        backgroundColor: cardBg,
                                        outline: inCart ? `2px solid ${brandColor}30` : 'none',
                                        boxShadow: inCart
                                            ? `0 4px 20px ${brandColor}20`
                                            : darkMode ? '0 1px 4px rgba(0,0,0,0.4)' : '0 1px 4px rgba(0,0,0,0.08)',
                                        border: inCart
                                            ? `1px solid ${brandColor}40`
                                            : darkMode ? '1px solid rgba(255,255,255,0.07)' : '1px solid rgba(0,0,0,0.06)',
                                    }}>
                                        {inCart && (
                                            <div className="absolute top-2 right-2 z-10 animate-in zoom-in-50 duration-200">
                                                <span className="w-6 h-6 rounded-full text-white text-[11px] font-bold flex items-center justify-center shadow-lg"
                                                    style={{ backgroundColor: brandColor }}>{qty}</span>
                                            </div>
                                        )}
                                        {/* Imagen / emoji — tap si tiene descripción */}
                                        <div
                                            className="relative shrink-0 flex items-center justify-center"
                                            style={{
                                                height: imgSrc ? 108 : 78,
                                                cursor: hasDesc ? 'pointer' : 'default',
                                                backgroundColor: imgSrc ? undefined : (inCart ? brandBg : (darkMode ? '#0f172a' : '#f8fafc')),
                                            }}
                                            onClick={hasDesc ? () => toggleFlip(product.id) : undefined}
                                        >
                                            {imgSrc ? (
                                                <img src={imgSrc} alt={product.name} className="w-full h-full object-cover" loading="lazy" />
                                            ) : (
                                                <span className={cn("text-4xl select-none", inCart ? "scale-110" : "")}>{product.icon || '📦'}</span>
                                            )}
                                            {hasDesc && (
                                                <div className="absolute bottom-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold"
                                                    style={{ backgroundColor: 'rgba(0,0,0,0.38)', color: '#fff' }}>i</div>
                                            )}
                                        </div>
                                        <div className="px-3 pt-2.5 pb-1 flex-1 flex flex-col min-h-0">
                                            <h4 className={cn("text-[13px] font-semibold leading-snug line-clamp-2 flex-1", darkMode ? "text-slate-200" : "text-slate-800")}>
                                                {product.name}
                                            </h4>
                                            <p className="text-[15px] font-extrabold mt-1" style={{ color: brandColor }}>
                                                {currencySymbol}{product.price?.toLocaleString()}
                                            </p>
                                        </div>
                                        <div className="px-3 pb-3 pt-1.5 shrink-0">{cartBtn(false)}</div>
                                    </div>

                                    {/* ── REVERSO ── */}
                                    <div className="rounded-2xl flex flex-col" style={{
                                        position: 'absolute', inset: 0,
                                        backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden',
                                        transform: 'rotateY(180deg)',
                                        backgroundColor: cardBg,
                                        border: inCart
                                            ? `1px solid ${brandColor}40`
                                            : darkMode ? '1px solid rgba(255,255,255,0.07)' : '1px solid rgba(0,0,0,0.06)',
                                        boxShadow: darkMode ? '0 1px 4px rgba(0,0,0,0.4)' : '0 1px 4px rgba(0,0,0,0.08)',
                                    }}>
                                        <div className="shrink-0 px-3 pt-2.5 pb-1 flex items-start justify-between gap-1">
                                            <span className={cn("text-[12px] font-black leading-tight", darkMode ? "text-slate-200" : "text-slate-800")}>
                                                {product.name}
                                            </span>
                                            <button onClick={() => toggleFlip(product.id)}
                                                className="shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold"
                                                style={{ backgroundColor: darkMode ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)', color: darkMode ? '#cbd5e1' : '#555' }}>✕</button>
                                        </div>
                                        <div className="flex-1 overflow-y-auto px-3 pb-1 min-h-0" style={{ WebkitOverflowScrolling: 'touch' }}>
                                            <p className={cn("text-[11px] leading-relaxed", darkMode ? "text-slate-400" : "text-slate-500")}>
                                                {product.description}
                                            </p>
                                        </div>
                                        <div className="shrink-0 px-3 pb-3 pt-1.5">
                                            <p className="text-[14px] font-extrabold mb-1.5" style={{ color: brandColor }}>
                                                {currencySymbol}{product.price?.toLocaleString()}
                                            </p>
                                            {cartBtn(true)}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Floating Cart Bar — glass morphism */}
            {totalItems > 0 && (
                <div className="fixed bottom-0 left-0 right-0 z-50 p-3 animate-in slide-in-from-bottom-4 duration-300">
                    <div className="max-w-lg mx-auto">
                        <button
                            onClick={handleSendOrder}
                            className="w-full py-3.5 rounded-2xl text-white font-bold text-sm flex items-center justify-between px-5 shadow-2xl transition-all hover:brightness-110 active:scale-[0.98]"
                            style={{
                                backgroundColor: brandColor,
                                boxShadow: `0 8px 32px ${brandColor}50`,
                            }}
                        >
                            <span className="flex items-center gap-2">
                                <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-xs font-black">
                                    {totalItems}
                                </span>
                                <span>{isHospedaje ? 'Confirmar Reserva' : isBooking ? 'Agendar' : 'Enviar Pedido'}</span>
                            </span>
                            <span className="font-black text-base">{currencySymbol}{totalPrice.toLocaleString()}</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
