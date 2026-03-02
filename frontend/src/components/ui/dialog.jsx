import React, { createContext, useContext, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

// --- Context ---
const DialogContext = createContext({});

export function Dialog({ children, open, onOpenChange }) {
    return (
        <DialogContext.Provider value={{ open, onOpenChange }}>
            {children}
        </DialogContext.Provider>
    );
}

// --- Content (Overlay + Modal with focus trap) ---
export function DialogContent({ children, className, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, ...props }) {
    const { open, onOpenChange } = useContext(DialogContext);
    const panelRef = useRef(null);
    const shouldReduceMotion = useReducedMotion();

    // Focus trap and restore
    useEffect(() => {
        if (!open) return;
        const previouslyFocused = document.activeElement;

        // Move focus into modal
        const frame = requestAnimationFrame(() => {
            const focusable = panelRef.current?.querySelectorAll(
                'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
            );
            if (focusable?.length) focusable[0].focus();
        });

        // Trap Tab/Shift+Tab
        const handleKeyDown = (e) => {
            if (!panelRef.current) return;
            if (e.key === 'Escape') { onOpenChange(false); return; }
            if (e.key !== 'Tab') return;
            const focusable = Array.from(panelRef.current.querySelectorAll(
                'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
            )).filter(el => !el.disabled);
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey) {
                if (document.activeElement === first) { e.preventDefault(); last.focus(); }
            } else {
                if (document.activeElement === last) { e.preventDefault(); first.focus(); }
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            cancelAnimationFrame(frame);
            document.removeEventListener('keydown', handleKeyDown);
            previouslyFocused?.focus();
        };
    }, [open, onOpenChange]);

    if (!open) return null;

    const motionProps = shouldReduceMotion
        ? {}
        : { initial: { opacity: 0, scale: 0.95, y: 10 }, animate: { opacity: 1, scale: 1, y: 0 }, exit: { opacity: 0, scale: 0.95, y: 10 } };

    return (
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center isolate">
                    {/* Backdrop */}
                    <motion.div
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
                        initial={shouldReduceMotion ? {} : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={shouldReduceMotion ? {} : { opacity: 0 }}
                        onClick={() => onOpenChange(false)}
                    />

                    {/* Modal Panel */}
                    <motion.div
                        ref={panelRef}
                        role="dialog"
                        aria-modal="true"
                        aria-label={ariaLabel}
                        aria-labelledby={ariaLabelledby}
                        className={cn("bg-white dark:bg-slate-900 shadow-lg rounded-lg border dark:border-slate-700 w-full relative z-50 overflow-hidden sm:rounded-xl", className)}
                        {...motionProps}
                        {...props}
                    >
                        {children}
                        <button
                            onClick={() => onOpenChange(false)}
                            aria-label="Cerrar"
                            className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground"
                        >
                            <X className="h-4 w-4" aria-hidden="true" />
                            <span className="sr-only">Cerrar</span>
                        </button>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}

// --- Header ---
export function DialogHeader({ className, ...props }) {
    return (
        <div className={cn("flex flex-col space-y-1.5 text-center sm:text-left", className)} {...props} />
    );
}

// --- Footer ---
export function DialogFooter({ className, ...props }) {
    return (
        <div className={cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2", className)} {...props} />
    );
}

// --- Title ---
export function DialogTitle({ className, ...props }) {
    return (
        <h2 className={cn("text-lg font-semibold leading-none tracking-tight", className)} {...props} />
    );
}

// --- Description ---
export function DialogDescription({ className, ...props }) {
    return (
        <p className={cn("text-sm text-muted-foreground", className)} {...props} />
    );
}
