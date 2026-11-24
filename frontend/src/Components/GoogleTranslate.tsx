// frontend/src/Components/GoogleTranslate.tsx
import React, { useEffect, useRef } from 'react';

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: any;
  }
}

// Variables persistentes a nivel de módulo (sobreviven al desmontaje de vistas al navegar en el Sidebar)
let persistentTranslateNode: HTMLDivElement | null = null;
let isTranslateInitialized = false;

// Helper para leer el idioma actual guardado en la cookie googtrans de Google
const getStoredLanguage = (): string => {
  try {
    const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
    if (match) {
      // El valor suele ser "/es/en" o "/auto/en" o "/es/fr"
      const parts = decodeURIComponent(match[1]).split('/');
      if (parts.length >= 3 && parts[2]) {
        return parts[2];
      }
    }
  } catch (e) {
    console.warn('Error al leer cookie googtrans:', e);
  }
  return '';
};

export const GoogleTranslate: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // 1. Obtener o crear el contenedor oculto de aparcamiento en body
    let park = document.getElementById('google_translate_park');
    if (!park) {
      park = document.createElement('div');
      park.id = 'google_translate_park';
      park.style.display = 'none';
      document.body.appendChild(park);
    }

    // 2. Crear el elemento persistente de Google Translate una única vez
    if (!persistentTranslateNode) {
      persistentTranslateNode = document.createElement('div');
      persistentTranslateNode.id = 'google_translate_element';
      persistentTranslateNode.className = 'w-full';
      park.appendChild(persistentTranslateNode);
    }

    // 3. Mover el elemento persistente al Sidebar de la vista activa actual
    if (mountRef.current && persistentTranslateNode) {
      if (mountRef.current !== persistentTranslateNode.parentElement) {
        mountRef.current.appendChild(persistentTranslateNode);
      }
    }

    // 4. Inicializar Google Translate si aún no se ha instanciado
    const initTranslate = () => {
      if (isTranslateInitialized) return;

      if (
        typeof window !== 'undefined' &&
        window.google &&
        window.google.translate &&
        window.google.translate.TranslateElement &&
        persistentTranslateNode
      ) {
        if (!persistentTranslateNode.querySelector('.goog-te-combo')) {
          new window.google.translate.TranslateElement(
            {
              pageLanguage: 'es',
              includedLanguages: 'en,es,fr',
              layout: window.google.translate.TranslateElement.InlineLayout.HORIZONTAL,
              autoDisplay: false,
            },
            'google_translate_element'
          );
        }
        isTranslateInitialized = true;
      }
    };

    window.googleTranslateElementInit = initTranslate;

    // Cargar script de Google Translate solo si no existe en el documento
    if (!document.getElementById('google-translate-script')) {
      const script = document.createElement('script');
      script.id = 'google-translate-script';
      script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      document.body.appendChild(script);
    } else {
      initTranslate();
    }

    // 5. Sincronizar y forzar la traducción de los nuevos componentes renderizados por React
    const syncTranslationOnViewChange = () => {
      const combo = persistentTranslateNode?.querySelector('.goog-te-combo') as HTMLSelectElement | null;
      const targetLang = getStoredLanguage() || (combo ? combo.value : '');

      if (combo && targetLang && targetLang !== 'es') {
        if (combo.value !== targetLang) {
          combo.value = targetLang;
        }
        // Disparar evento change para que el motor de Google Translate traduzca la nueva vista
        combo.dispatchEvent(new Event('change', { bubbles: true }));
      }
    };

    // Re-evaluar tras el montaje para dar tiempo a que React pinte el contenido de la vista
    const timer1 = setTimeout(syncTranslationOnViewChange, 150);
    const timer2 = setTimeout(syncTranslationOnViewChange, 500);

    // 6. Suprimir activamente cualquier banner superior y desplazamiento del body
    const cleanupBanner = () => {
      if (document.body.style.top && document.body.style.top !== '0px') {
        document.body.style.top = '0px';
      }
      if (document.body.style.position && document.body.style.position !== 'static') {
        document.body.style.position = 'static';
      }
      const banner = document.querySelector('.goog-te-banner-frame') as HTMLElement | null;
      if (banner) {
        banner.style.display = 'none';
        banner.style.visibility = 'hidden';
      }
    };

    const observer = new MutationObserver(cleanupBanner);
    observer.observe(document.body, { attributes: true, attributeFilter: ['style', 'class'] });

    const interval = setInterval(cleanupBanner, 300);

    // 7. Al desmontar la vista actual: aparcar el nodo en lugar de destruirlo
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      observer.disconnect();
      clearInterval(interval);

      if (persistentTranslateNode && park) {
        if (park !== persistentTranslateNode.parentElement) {
          park.appendChild(persistentTranslateNode);
        }
      }
    };
  }, []);

  return (
    <div ref={mountRef} className="w-full min-h-[30px] flex items-center"></div>
  );
};

export default GoogleTranslate;