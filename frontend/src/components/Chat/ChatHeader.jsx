import React from 'react';

const ChatHeader = ({ title, onBack, onMenu, logo, brandColor }) => {
    return (
        <header className="flex items-center px-6 py-4 justify-between z-20">
            <button
                onClick={onBack}
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/65 dark:bg-[#0D111F]/80 backdrop-blur-md border border-white/40 dark:border-white/5 text-[#181210] dark:text-white transition-transform active:scale-95 shadow-glass"
            >
                <span className="material-symbols-outlined" style={{ fontSize: '24px' }}>arrow_back</span>
            </button>

            <div className="flex items-center gap-2.5">
                {logo ? (
                    <img
                        src={logo}
                        alt={title}
                        className="size-9 rounded-full object-cover border-2 border-white/30 shadow-sm bg-white"
                        onError={e => { e.currentTarget.style.display = 'none'; }}
                    />
                ) : (
                    <div
                        className="size-9 rounded-full flex items-center justify-center text-white text-xs font-black shadow-sm"
                        style={{ backgroundColor: brandColor || '#F97316' }}
                    >
                        {title?.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()}
                    </div>
                )}
                <div>
                    <h2 className="text-[#181210] dark:text-white text-base font-bold leading-tight tracking-[-0.015em]">{title}</h2>
                    <div className="flex items-center gap-1">
                        <div className="size-1.5 rounded-full bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.6)]"></div>
                        <span className="text-[10px] text-green-600 dark:text-green-400 font-medium">En línea</span>
                    </div>
                </div>
            </div>

            <button
                onClick={onMenu}
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/65 dark:bg-[#0D111F]/80 backdrop-blur-md border border-white/40 dark:border-white/5 text-[#181210] dark:text-white transition-transform active:scale-95 shadow-glass"
            >
                <span className="material-symbols-outlined" style={{ fontSize: '24px' }}>more_vert</span>
            </button>
        </header>
    );
};

export default ChatHeader;
