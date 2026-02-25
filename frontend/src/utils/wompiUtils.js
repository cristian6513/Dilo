
// Wompi Widget Checkout — generates payment link
const WOMPI_PUBLIC_KEY = import.meta.env.VITE_WOMPI_PUBLIC_KEY || 'pub_test_XXXXXXXX';
const CURRENCY = 'COP';

export async function openWompiCheckout(businessId, planName, amountInCents) {
    if (!businessId) {
        alert("Error: No se ha identificado el negocio. Por favor recarga la página.");
        console.error("openWompiCheckout: businessId is null or undefined");
        return;
    }

    // Fallback if Wompi Widget script hasn't loaded
    if (!window.WidgetCheckout) {
        // Fallback to WhatsApp if widget fails
        const currencyText = CURRENCY === 'COP' ? 'COP' : 'USD';
        const amountDisplay = (amountInCents / 100).toLocaleString('es-CO');
        window.open(
            `https://wa.me/573000000000?text=Quiero%20comprar%20${encodeURIComponent(planName)}%20(${amountDisplay}%20${currencyText})%20para%20el%20negocio%20${businessId}`,
            '_blank'
        );
        return;
    }

    const reference = `DILO_${planName}_BIZ_${businessId}_${Date.now()}`;
    const redirectUrl = `${window.location.origin}/admin?payment=success`;
    const finalAmount = Number(amountInCents); // Ensure number

    // 1. OBTENER FIRMA DE INTEGRIDAD DEL BACKEND
    let integritySignature = '';
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/wompi-signature?reference=${reference}&amount_in_cents=${finalAmount}&currency=${CURRENCY}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const data = await response.json();
        if (data.signature) {
            integritySignature = data.signature;
        } else {
            console.error("❌ Error generando firma:", data);
            alert("Error de seguridad al iniciar pago. Intenta de nuevo.");
            return;
        }
    } catch (err) {
        console.error("❌ Error de red al obtener firma:", err);
        alert("Error de conexión. Verifica tu internet.");
        return;
    }

    const checkout = new window.WidgetCheckout({
        currency: CURRENCY,
        amountInCents: finalAmount,
        reference,
        publicKey: WOMPI_PUBLIC_KEY,
        // redirectUrl: redirectUrl,
        signature: { integrity: integritySignature }, // CORRECT FORMAT: Nested object
        // customerData: {
        //     legalId: String(businessId),
        //     legalIdType: 'CC', // Required by Wompi
        // },
    });

    checkout.open((result) => {
        const transaction = result.transaction;
        if (transaction && transaction.status === 'APPROVED') {
            window.location.href = `${redirectUrl}&ref=${reference}`;
        }
    });
}
