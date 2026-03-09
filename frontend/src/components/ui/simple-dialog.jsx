import React, { useId, useEffect, useRef } from 'react';
import { X, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

export function SimpleDialog({
    isOpen,
    onClose,
    title,
    description,
    onConfirm,
    confirmText = "Confirmar",
    cancelText = "Cancelar",
    isDestructive = false,
    showCancel = true,
    type = 'info',
    className = '',
    children,
    isLoading = false,
    preventAutoClose = false,
}) {
    const titleId = useId();
    const panelRef = useRef(null);
    const shouldReduceMotion = useReducedMotion();
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    const isLoadingRef = useRef(isLoading);
    isLoadingRef.current = isLoading;
    // Tracks whether initial auto-focus has already fired for this open session
    const hasFocusedRef = useRef(false);

    // Back drop animation
    const backdropVariants = shouldReduceMotion ? {} : {
        hidden: { opacity: 0 },
        visible: { opacity: 1 },
    };

    // Modal animation (scale up + fade or slide up)
    const modalVariants = shouldReduceMotion ? {} : {
        hidden: { opacity: 0, scale: 0.95, y: 10 },
        visible: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", duration: 0.5, bounce: 0.3 } },
        exit: { opacity: 0, scale: 0.95, y: 10, transition: { duration: 0.2 } }
    };

    // Focus trap — only re-runs when isOpen changes, not on every parent render
    useEffect(() => {
        if (!isOpen) { hasFocusedRef.current = false; return; }
        const previouslyFocused = document.activeElement;
        const frame = requestAnimationFrame(() => {
            // One-shot: only auto-focus once per open session
            if (hasFocusedRef.current) return;
            if (panelRef.current?.contains(document.activeElement)) {
                hasFocusedRef.current = true;
                return;
            }
            const focusable = panelRef.current?.querySelectorAll(
                'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
            );
            if (focusable?.length) {
                focusable[0].focus();
                hasFocusedRef.current = true;
            }
        });
        const handleKeyDown = (e) => {
            if (!panelRef.current) return;
            if (e.key === 'Escape' && !isLoadingRef.current) { onCloseRef.current(); return; }
            if (e.key !== 'Tab') return;
            const focusable = Array.from(panelRef.current.querySelectorAll(
                'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
            ));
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
    }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center isolate">
                    {/* Backdrop */}
                    <motion.div
                        className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
                        variants={backdropVariants}
                        initial="hidden"
                        animate="visible"
                        exit="hidden"
                        onClick={isLoading ? undefined : onClose}
                    />

                    {/* Modal Content */}
                    <motion.div
                        ref={panelRef}
                        className={cn("relative w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 shadow-2xl overflow-hidden m-4", className)}
                        variants={modalVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={titleId}
                    >
                        {/* Decorative Header Bar (Optional or based on type) */}
                        <div className={cn(
                            "h-2 w-full",
                            isDestructive ? "bg-red-500" :
                                type === 'success' ? "bg-green-500" :
                                    type === 'warning' ? "bg-amber-500" :
                                        "bg-blue-500"
                        )} />

                        <div className="p-6">
                            {/* Header with Icon */}
                            <div className="flex gap-4 items-start pb-4">
                                <div className={cn(
                                    "p-3 rounded-full shrink-0 flex items-center justify-center",
                                    isDestructive ? "bg-red-100 text-red-600" :
                                        type === 'success' ? "bg-green-100 text-green-600" :
                                            type === 'warning' ? "bg-amber-100 text-amber-600" :
                                                "bg-blue-100 text-blue-600"
                                )}>
                                    {isDestructive ? <AlertTriangle size={24} /> :
                                        type === 'success' ? <CheckCircle size={24} /> :
                                            type === 'warning' ? <AlertTriangle size={24} /> :
                                                <Info size={24} />}
                                </div>
                                <div className="space-y-1">
                                    <h2 id={titleId} className="text-xl font-bold text-slate-800 dark:text-white tracking-tight leading-tight">{title}</h2>
                                    {description && <div className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{description}</div>}
                                </div>
                            </div>

                            {/* Custom Content */}
                            {children && <div className="py-2">{children}</div>}

                            {/* Actions */}
                            <div className="flex justify-end gap-3 pt-4 mt-2 border-t border-slate-100 dark:border-slate-700">
                                {showCancel && (
                                    <Button
                                        variant="ghost"
                                        onClick={onClose}
                                        disabled={isLoading}
                                        className="h-10 px-4 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl"
                                    >
                                        {cancelText}
                                    </Button>
                                )}
                                <Button
                                    onClick={() => { if (onConfirm) onConfirm(); if (!preventAutoClose && !isLoading) onClose(); }}
                                    disabled={isLoading}
                                    className={cn("h-10 px-6 rounded-xl font-semibold shadow-lg shadow-blue-900/10 transition-transform active:scale-95",
                                        isDestructive ? "bg-red-600 hover:bg-red-700 text-white shadow-red-500/20" : "",
                                        type === 'success' ? "bg-green-600 hover:bg-green-700 text-white shadow-green-500/20" : "",
                                        !isDestructive && type !== 'success' ? "bg-slate-900 text-white hover:bg-slate-800" : ""
                                    )}
                                >
                                    {isLoading ? (
                                        <span className="flex items-center gap-2">
                                            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin inline-block" />
                                            Procesando...
                                        </span>
                                    ) : confirmText}
                                </Button>
                            </div>
                        </div>

                        {/* Close X (Absolute) */}
                        {!isLoading && (
                            <button
                                onClick={onClose}
                                aria-label="Cerrar diálogo"
                                className="absolute right-3 top-3 p-1 text-slate-300 hover:text-slate-500 dark:text-slate-500 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                            >
                                <X size={18} aria-hidden="true" />
                            </button>
                        )}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
