import React from 'react';
import { cn } from "@/lib/utils";

const BusinessCard = ({ business, onClick }) => {
    return (
        <div className="@container" onClick={onClick}>
            <div className="group flex flex-col items-stretch justify-start rounded-xl overflow-hidden bg-white/70 dark:bg-gray-900/40 backdrop-blur-md border border-white/60 dark:border-white/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] transition-all hover:scale-[1.01] cursor-pointer">
                {/* Image Area */}
                <div className="relative w-full aspect-video">
                    <div
                        className="w-full h-full bg-center bg-no-repeat bg-cover"
                        style={{ backgroundImage: `url("${business.image || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=2070&auto=format&fit=crop'}")` }}
                    ></div>
                    {/* Floating Badge */}
                    <div className="absolute top-3 right-3 bg-white/90 dark:bg-black/80 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold shadow-md border border-white/20">
                        {business.rating || '4.8'} ★
                    </div>
                </div>

                <div className="flex w-full flex-col p-4 gap-3">
                    <div className="flex justify-between items-start">
                        <div>
                            <h3 className="text-xl font-bold leading-tight tracking-tight mb-1">{business.name}</h3>
                            <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                                <span className="material-symbols-outlined text-[16px] text-primary">location_on</span>
                                <span>{business.location || 'Downtown'} • {business.category}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-between mt-1">
                        <div className="flex -space-x-2">
                            {/* Avatars dummy for now */}
                            <div className="w-8 h-8 rounded-full border-2 border-white dark:border-gray-800 bg-gray-200"></div>
                            <div className="w-8 h-8 rounded-full border-2 border-white dark:border-gray-800 bg-gray-300"></div>
                            <div className="w-8 h-8 rounded-full border-2 border-white dark:border-gray-800 bg-primary/20 flex items-center justify-center text-[10px] font-bold text-primary">+12</div>
                        </div>
                        <button className="flex items-center gap-2 cursor-pointer overflow-hidden rounded-full h-10 px-5 bg-primary text-white text-sm font-bold shadow-3d-primary active:translate-y-[2px] active:shadow-none transition-all">
                            <span className="material-symbols-outlined text-[18px]">chat</span>
                            <span className="truncate">Order</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BusinessCard;
