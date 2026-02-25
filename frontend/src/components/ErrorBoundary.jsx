import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error('[ErrorBoundary] Caught error:', error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0a0c14] p-8">
                    <div className="max-w-md text-center space-y-4">
                        <img src="/mascot.png" alt="Dilo mascot" className="w-24 h-24 mx-auto opacity-60" width="96" height="96" loading="lazy" />
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-white">
                            ¡Algo salió mal!
                        </h2>
                        <p className="text-slate-500 dark:text-slate-400 text-sm">
                            Ocurrió un error inesperado. Intenta recargar la página.
                        </p>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-6 py-2.5 bg-primary text-white rounded-lg font-medium text-sm hover:opacity-90 transition-opacity"
                        >
                            Recargar Página
                        </button>
                        {process.env.NODE_ENV === 'development' && this.state.error && (
                            <details className="mt-4 text-left bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-200 dark:border-red-800">
                                <summary className="text-xs font-medium text-red-600 dark:text-red-400 cursor-pointer">
                                    Detalles del error (dev)
                                </summary>
                                <pre className="mt-2 text-xs text-red-500 overflow-x-auto whitespace-pre-wrap">
                                    {this.state.error.toString()}
                                </pre>
                            </details>
                        )}
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
