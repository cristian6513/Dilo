import React from 'react';

const ProductCarousel = ({ products, onProductClick }) => {
    if (!products || products.length === 0) return null;

    return (
        <div className="w-full overflow-x-auto pb-4 pt-2 px-1 scrollbar-hide -ml-4 pl-4 md:ml-0 md:pl-0">
            <div className="flex gap-4 w-max pr-6">
                {products.map((product) => (
                    <div
                        key={product.id}
                        className="relative w-56 group cursor-pointer transition-transform duration-300 hover:-translate-y-2"
                        onClick={() => onProductClick && onProductClick(product)}
                    >
                        <div className="h-72 w-full rounded-[2rem] bg-white dark:bg-[#2a1d1a] shadow-xl overflow-hidden flex flex-col relative border border-white/40 dark:border-white/5">

                            {/* Image Header */}
                            <div className="h-40 w-full bg-slate-100 dark:bg-slate-800 relative overflow-hidden shrink-0">
                                {product.image ? (
                                    <div
                                        className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                                        style={{ backgroundImage: `url("${product.image}")` }}
                                    />
                                ) : (
                                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-800">
                                        <span className="text-5xl select-none">{product.icon || '📦'}</span>
                                    </div>
                                )}
                                {/* Price badge */}
                                <div className="absolute top-3 right-3 bg-white/90 dark:bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-xl text-xs font-black text-primary shadow-sm">
                                    ${typeof product.price === 'number' ? product.price.toLocaleString() : product.price || '0'}
                                </div>
                            </div>

                            {/* Content Body */}
                            <div className="flex-1 p-4 flex flex-col justify-between bg-white/90 dark:bg-[#2a1d1a]/90 backdrop-blur-xl">
                                <div>
                                    <h3 className="text-[#181210] dark:text-white text-base font-bold leading-tight line-clamp-2">{product.name}</h3>
                                    {product.description && (
                                        <p className="text-[#8d675e] dark:text-gray-400 text-xs mt-1 line-clamp-2">{product.description}</p>
                                    )}
                                </div>

                                <button className="mt-3 w-full py-2 rounded-xl bg-primary/10 hover:bg-primary text-primary hover:text-white text-xs font-bold transition-all duration-200 active:scale-95">
                                    Pedir esto →
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default ProductCarousel;
