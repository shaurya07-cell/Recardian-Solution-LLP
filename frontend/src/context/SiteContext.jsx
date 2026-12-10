import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import defaultContent from '../data/content.json';
import defaultImages from '../data/images.json';
import { apiFetch } from '../utils/api';

const THEME_KEY = 'recardian-theme';

const SiteContext = createContext(null);

export function SiteProvider({ children }) {
  const [content, setContent] = useState(defaultContent);
  const [services, setServices] = useState(defaultContent.services || []);
  const [faqs, setFaqs] = useState(defaultContent.faqs || []);
  const [posts, setPosts] = useState(defaultContent.posts || []);
  const [backendOnline, setBackendOnline] = useState(false);

  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Storage blocked; ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const refreshSiteData = useCallback(async () => {
    const isStaticMode =
      import.meta.env.VITE_DISABLE_ADMIN === 'true' && !import.meta.env.VITE_API_URL;
    if (isStaticMode) {
      setBackendOnline(false);
      return;
    }

    try {
      const [contentRes, servicesRes, faqsRes, postsRes] = await Promise.all([
        apiFetch('/api/content'),
        apiFetch('/api/services'),
        apiFetch('/api/faqs'),
        apiFetch('/api/posts')
      ]);

      if (contentRes && contentRes.company) {
        setContent((prev) => ({ ...prev, ...contentRes }));
        // Apply limited CSS token overrides from settings if present
        const tokens = contentRes.company?.themeTokens;
        if (tokens && typeof tokens === 'object') {
          const root = document.documentElement.style;
          if (tokens.green700) root.setProperty('--green-700', tokens.green700);
          if (tokens.green900) root.setProperty('--green-900', tokens.green900);
          if (tokens.green50) root.setProperty('--green-50', tokens.green50);
          if (tokens.green100) root.setProperty('--green-100', tokens.green100);
          if (tokens.brass) root.setProperty('--brass', tokens.brass);
        }
      }
      if (servicesRes && Array.isArray(servicesRes.services)) {
        setServices(servicesRes.services);
      }
      if (faqsRes && Array.isArray(faqsRes.faqs)) {
        setFaqs(faqsRes.faqs);
      }
      if (postsRes && Array.isArray(postsRes.posts)) {
        setPosts(postsRes.posts);
      }
      setBackendOnline(true);
    } catch {
      // Fallback cleanly to bundled content.json
      setBackendOnline(false);
    }
  }, []);

  useEffect(() => {
    refreshSiteData();
  }, [refreshSiteData]);

  return (
    <SiteContext.Provider
      value={{
        content,
        services,
        faqs,
        posts,
        images: defaultImages,
        backendOnline,
        theme,
        toggleTheme,
        refreshSiteData
      }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}
