import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSettings } from '../hooks/useSettings';

interface SEOHeadProps {
  title?: string;
  description?: string;
  image?: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  jsonLd?: Record<string, any> | Array<Record<string, any>>;
}

const routeDefaults: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Kansan Group | Digital Enterprise, Software & Media Solutions',
    description:
      'Kansan Group builds scalable digital platforms, news & ePaper portals, enterprise software, and business tools for MSMEs and growing organizations.',
  },
  '/about': {
    title: 'About Us | Kansan Group',
    description:
      'Learn about Kansan Group, our vision, mission, and diversified portfolio across digital media, software engineering, and enterprise platforms.',
  },
  '/services': {
    title: 'Services | Kansan Group',
    description:
      'Explore Kansan Group services including custom web development, news & ePaper portals, mobile apps, and digital transformation solutions.',
  },
  '/portfolio': {
    title: 'Portfolio | Kansan Group',
    description:
      'Explore selected projects, digital platforms, and client solutions built by Kansan Group.',
  },
  '/clients': {
    title: 'Our Clients | Kansan Group',
    description:
      'Organizations and media brands partnering with Kansan Group for reliable digital technology and web platforms.',
  },
  '/subsidiaries': {
    title: 'Subsidiaries | Kansan Group',
    description:
      'Discover the specialized subsidiaries and digital ventures operating under the Kansan Group ecosystem.',
  },
  '/blog': {
    title: 'Insights & Guides | Kansan Group Blog',
    description:
      'Evergreen guides on web architecture, digital publishing, SEO, MSME software, cloud hosting, and online business growth from Kansan Group.',
  },
  '/career': {
    title: 'Careers | Kansan Group',
    description: 'Explore open career opportunities and join the Kansan Group engineering and digital team.',
  },
  '/contact': {
    title: 'Contact Us | Kansan Group',
    description: 'Get in touch with Kansan Group for enterprise software, web platforms, and partnership inquiries.',
  },
};

function upsertMeta(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
}

export function SEOHead({ title, description, image, type = 'website', noindex = false, jsonLd }: SEOHeadProps) {
  const location = useLocation();
  const { settings } = useSettings();

  useEffect(() => {
    const isAdminRoute = noindex || location.pathname === '/admin' || location.pathname.startsWith('/admin/');
    const siteName = settings?.site_title || 'Kansan Group';
    const origin = 'https://kansan.in';
    const canonicalUrl = `${origin}${location.pathname === '/' ? '' : location.pathname}`;
    const defaults = routeDefaults[location.pathname] || {
      title: `${siteName}`,
      description:
        settings?.footer_description ||
        'Kansan Group builds scalable digital platforms, software products, and media technology solutions.',
    };

    const finalTitle = title || (location.pathname === '/' ? `${siteName} | Digital Enterprise & Technology Solutions` : defaults.title);
    const finalDesc = description || defaults.description;
    const finalImage = image || settings?.site_logo || `${origin}/favicon.ico`;

    document.title = finalTitle;

    upsertMeta('meta[name="description"]', { name: 'description', content: finalDesc });
    upsertMeta('meta[name="robots"]', {
      name: 'robots',
      content: isAdminRoute ? 'noindex, nofollow' : 'index, follow, max-image-preview:large',
    });
    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: type });
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: siteName });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: finalTitle });
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: finalDesc });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
    if (finalImage) {
      upsertMeta('meta[property="og:image"]', { property: 'og:image', content: finalImage });
    }
    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: finalTitle });
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: finalDesc });

    let canonicalEl = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', canonicalUrl);

    // Base Organization + WebSite schema
    const baseSchemas: Array<Record<string, any>> = [
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: siteName,
        url: origin,
        logo: settings?.site_logo || `${origin}/favicon.ico`,
        email: settings?.footer_email || undefined,
        telephone: settings?.footer_phone || undefined,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: siteName,
        url: origin,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${origin}/blog?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ];

    const customSchemas = Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : [];
    const payload = [...baseSchemas, ...customSchemas];

    let ldScript = document.head.querySelector<HTMLScriptElement>('script[data-kansan-jsonld="true"]');
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.type = 'application/ld+json';
      ldScript.setAttribute('data-kansan-jsonld', 'true');
      document.head.appendChild(ldScript);
    }
    ldScript.textContent = JSON.stringify(payload);
  }, [location.pathname, title, description, image, type, noindex, jsonLd, settings]);

  return null;
}
