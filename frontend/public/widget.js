(function () {
  // 1. Obtener la configuración del script actual
  var scriptTag = document.currentScript;

  // Support async/defer loading where currentScript might be null (though usually it works for synchronous)
  // If null, we might need another way or just fail gracefully.
  // For classic <script src="..."> it works.

  if (!scriptTag) {
    console.error('Dilo Widget: Could not identify script tag. Initialize manually.');
    return;
  }

  var businessId = scriptTag.getAttribute('data-business-id');
  if (!businessId) {
    console.error('Dilo Widget: No data-business-id provided.');
    return;
  }

  // Helper function to initialize widget
  function initWidget() {
    if (document.getElementById('dilo-widget-container')) return; // Evitar duplicados

    // 2. Definir URL del chat
    var scriptSrc = scriptTag.src;
    var baseUrl = new URL(scriptSrc).origin;
    var chatUrl = baseUrl + '/embed/' + businessId + '?mode=chat';  // Append ?mode=chat for minimalist chat mode

    // 3. Inyectar Estilos CSS
    var style = document.createElement('style');
    style.innerHTML = `
      #dilo-widget-container {
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 99999;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 12px;
        font-family: sans-serif;
      }
      #dilo-chat-iframe {
        width: 380px;
        height: 600px;
        max-height: 80vh;
        border: none;
        border-radius: 0 0 12px 12px;
        box-shadow: 0 12px 30px rgba(0,0,0,0.25);
        transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
        opacity: 0;
        transform: translateY(20px);
        pointer-events: none;
        background: transparent !important; /* Force transparent */
        color-scheme: normal; /* Prevent browser defaults */
        /* Oculto por defecto visualmente pero presente en DOM para carga rápida */
        position: absolute;
        bottom: 80px;
        right: 0;
        visibility: hidden;
      }
      #dilo-chat-iframe.open {
        opacity: 1;
        transform: translateY(0);
        pointer-events: auto;
        visibility: visible;
      }
      #dilo-chat-btn {
        width: 60px;
        height: 60px;
        border-radius: 50%;
        background: #FF5722;
        border: none;
        box-shadow: 0 4px 15px rgba(255, 87, 34, 0.4);
        cursor: pointer;
        display: flex;
        justify-content: center;
        align-items: center;
        transition: transform 0.2s, background 0.2s;
      }
      #dilo-chat-btn:hover { transform: scale(1.05); background: #f4511e; }

      /* Responsive Mobile - High Specificity */
      @media (max-width: 480px), (max-width: 768px) {
        #dilo-widget-container {
          bottom: 12px !important;
          right: 12px !important;
          left: auto !important;
          top: auto !important;
        }
        #dilo-chat-iframe {
          position: fixed !important;
          top: 0 !important;
          left: 0 !important;
          right: 0 !important;
          bottom: 0 !important;
          width: 100% !important;
          height: 100dvh !important;
          border-radius: 0 !important;
          margin: 0 !important;
          z-index: 2147483647 !important;
          transform: translateY(120%);
          box-shadow: none !important;
        }
        #dilo-chat-iframe.open {
            transform: translateY(0) !important;
        }
        #dilo-chat-btn {
          z-index: 2147483647 !important;
        }
        #dilo-chat-btn.mobile-open {
          position: fixed !important;
          top: auto !important;
          right: 15px !important;
          bottom: 15px !important;
        }
      }
    `;
    document.head.appendChild(style);

    // 4. Crear Elementos HTML
    var container = document.createElement('div');
    container.id = 'dilo-widget-container';

    var iframe = document.createElement('iframe');
    iframe.id = 'dilo-chat-iframe';
    iframe.src = chatUrl;
    iframe.setAttribute('allowtransparency', 'true'); // Important for transparency

    var btn = document.createElement('button');
    btn.id = 'dilo-chat-btn';

    // Iconos SVG
    var ICON_CHAT = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';
    var ICON_CLOSE = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

    btn.innerHTML = ICON_CHAT;

    // 5. Lógica de Toggle
    var isOpen = false;
    btn.onclick = function () {
      isOpen = !isOpen;
      if (isOpen) {
        iframe.classList.add('open');
        btn.classList.add('mobile-open'); // Clase para mover el botón en móvil
        btn.innerHTML = ICON_CLOSE;
      } else {
        iframe.classList.remove('open');
        btn.classList.remove('mobile-open');
        btn.innerHTML = ICON_CHAT;
      }
    };

    // Ensamblar (including listener inside initWidget scope)
    container.appendChild(iframe);
    container.appendChild(btn);

    // 6. Escuchar mensajes del Iframe (Moved inside initWidget to access variables)
    window.addEventListener('message', function (event) {
      if (typeof event.data === 'object' && event.data.type === 'dilo-widget-toggle') {
        var btn = document.getElementById('dilo-chat-btn');
        var iframe = document.getElementById('dilo-chat-iframe');
        if (btn && iframe) {
          // Check if open state needs toggle
          // Actually, better to just click the button to use existing toggle logic?
          // Or manipulate manually. Since we are inside initWidget, we might have access to variables,
          // BUT if this listener is called later, the variables might be stale?
          // No, closure captures them. However, reusing btn.click() is safer if logic complex.
          // But let's stick to direct manipulation or query.
          // Using closure variables `btn` and `iframe` is fine as they are in scope.
          // But user error was `ReferenceError: btn is not defined`, which happened because listener was OUTSIDE.
          btn.click();
        }
      }

      if (event.data.type === 'dilo-widget-config') {
        var btn = document.getElementById('dilo-chat-btn'); // specific query to be safe
        if (btn && event.data.color) {
          btn.style.background = event.data.color;
          btn.style.boxShadow = `0 4px 15px ${event.data.color}66`;
        }
      }
    });

    // Append to body ONLY when body exists
    if (document.body) {
      document.body.appendChild(container);
    } else {
      console.error("Dilo Widget: document.body not found.");
    }
  }

  // Wait for DOM
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    initWidget();
  } else {
    document.addEventListener('DOMContentLoaded', initWidget);
  }
})();