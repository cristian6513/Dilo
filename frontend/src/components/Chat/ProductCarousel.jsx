import React from 'react';

const ProductCarousel = ({ products, onProductClick }) => {
    if (!products || products.length === 0) return null;

    return (
        <div className="w-full overflow-x-auto pb-4 pt-2 px-1 scrollbar-hide -ml-4 pl-4 md:ml-0 md:pl-0">
            <div className="flex gap-4 w-max pr-6">
                {products.map((product) => (
                    <div
                        key={product.id}
                        className="relative w-64 group cursor-pointer transition-transform duration-300 hover:-translate-y-2"
                        onClick={() => onProductClick && onProductClick(product)}
                    >
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/60 rounded-[2rem] z-10"></div>
                        <div className="h-80 w-full rounded-[2rem] bg-white dark:bg-[#2a1d1a] shadow-xl overflow-hidden flex flex-col relative border border-white/40 dark:border-white/5">

                            {/* Image Header */}
                            <div className="h-48 w-full bg-gray-100 relative overflow-hidden">
                                <div
                                    className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                                    style={{ backgroundImage: `url("${product.image || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=2070&auto=format&fit=crop'}")` }}
                                ></div>
                                <div className="absolute top-3 right-3 bg-white/90 dark:bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg text-xs font-bold text-primary">${product.price || '0'}</div>
                            </div>

                            {/* Content Body */}
                            <div className="flex-1 p-4 flex flex-col justify-between bg-white/80 dark:bg-[#2a1d1a]/90 backdrop-blur-xl z-20">
                                <div>
                                    <h3 className="text-[#181210] dark:text-white text-lg font-bold leading-tight truncate">{product.name}</h3>
                                    <p className="text-[#8d675e] dark:text-gray-400 text-xs mt-1 truncate">{product.description || 'Producto destacado'}</p>
                                </div>

                                <div className="flex items-center justify-between mt-3">
                                    <div className="flex text-yellow-500 text-xs gap-0.5">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <span key={star} className="material-symbols-outlined" style={{ fontSize: '16px' }}>star</span>
                                        ))}
                                        <span className="text-gray-400 ml-1">(5.0)</span>
                                    </div>
                                    <button className="bg-primary/10 hover:bg-primary text-primary hover:text-white p-2 rounded-full transition-colors">
                                        <span className="material-symbols-outlined block" style={{ fontSize: '20px' }}>arrow_forward</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default ProductCarousel;
