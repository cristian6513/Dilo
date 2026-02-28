import React from 'react';

const ChatHeader = ({ title, onBack, onMenu }) => {
    return (
        <header className="flex items-center px-6 py-4 justify-between z-20">
            <button
                onClick={onBack}
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/65 dark:bg-[#0D111F]/80 backdrop-blur-md border border-white/40 dark:border-white/5 text-[#181210] dark:text-white transition-transform active:scale-95 shadow-glass"
            >
                <span className="material-symbols-outlined" style={{ fontSize: '24px' }}>arrow_back</span>
            </button>

            <div className="flex items-center gap-2">
                <div className="size-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
                <h2 className="text-[#181210] dark:text-white text-lg font-bold leading-tight tracking-[-0.015em]">{title}</h2>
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
