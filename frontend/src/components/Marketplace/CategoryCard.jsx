import React from 'react';
import { cn } from "@/lib/utils";

const CategoryCard = ({ name, iconUrl, colorFrom, colorTo, onClick, isActive }) => {
    return (
        <div
            className="flex flex-col items-center gap-2 group cursor-pointer"
            onClick={onClick}
        >
            <div
                className={cn(
                    "w-full aspect-square rounded-xl bg-gradient-to-br border shadow-lg flex items-center justify-center relative overflow-hidden group-hover:-translate-y-1 transition-transform duration-300",
                    `from-${colorFrom} to-white dark:from-gray-800 dark:to-gray-900`,
                    "border-white/50 dark:border-white/10",
                    isActive ? "ring-2 ring-primary ring-offset-2" : ""
                )}
            >
                <div className="absolute inset-0 bg-white/20 blur-xl opacity-50"></div>
                <img
                    alt={name}
                    className="w-12 h-12 object-contain relative z-10 drop-shadow-xl"
                    src={iconUrl}
                    width="48" height="48" loading="lazy"
                />
            </div>
            <span className={cn(
                "text-sm font-bold",
                isActive ? "text-primary" : "text-gray-700 dark:text-gray-200"
            )}>
                {name}
            </span>
        </div>
    );
};

export default CategoryCard;
