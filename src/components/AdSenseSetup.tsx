import { useEffect, useState } from 'react';

interface SiteSetting {
  key: string;
  value: string;
}

export function AdSenseSetup() {
  const [clientId, setClientId] = useState<string | null>(null);

  useEffect(() => {
    // Fetch settings to check if adsense is enabled
    const fetchSettings = async () => {
      try {
        const response = await fetch('/api/settings');
        if (response.ok) {
          const settings: SiteSetting[] = await response.json();
          const adSenseSetting = settings.find(s => s.key === 'adsense_client_id');
          if (adSenseSetting && adSenseSetting.value) {
            setClientId(adSenseSetting.value);
          }
        }
      } catch (error) {
        console.error('Failed to check AdSense settings:', error);
      }
    };

    fetchSettings();
  }, []);

  useEffect(() => {
    if (!clientId) return;

    // Check if script is already injected
    if (document.querySelector('script[src*="pagead2.googlesyndication.com"]')) {
      return;
    }

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${clientId}`;
    script.crossOrigin = 'anonymous';

    document.head.appendChild(script);

    return () => {
      // We don't necessarily remove the script on unmount as it's a global page script,
      // but if needed, we could clean it up here.
    };
  }, [clientId]);

  // This component renders nothing. It only injects the script tag.
  return null;
}
