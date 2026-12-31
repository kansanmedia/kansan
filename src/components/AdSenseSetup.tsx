import { useEffect } from 'react';
import { useSettings } from '../hooks/useSettings';

export function AdSenseSetup() {
  const { settings } = useSettings();
  const clientId = settings?.adsense_client_id?.trim() || '';

  useEffect(() => {
    if (!clientId) return;

    if (document.querySelector('script[src*="pagead2.googlesyndication.com"]')) {
      return;
    }

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
    script.crossOrigin = 'anonymous';
    document.head.appendChild(script);
  }, [clientId]);

  return null;
}
