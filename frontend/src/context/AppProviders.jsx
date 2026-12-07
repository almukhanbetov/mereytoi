'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const LangContext = createContext(null);
const ThemeContext = createContext(null);

const LANG_KEY = 'mereytoi-lang';
const THEME_KEY = 'mereytoi-theme';

/* ---------- Language ---------- */
function LangProvider({ children }) {
  const [lang, setLangState] = useState('ru');

  useEffect(() => {
    const saved = localStorage.getItem(LANG_KEY) || 'ru';
    setLangState(saved);
    document.documentElement.lang = saved;
  }, []);

  const setLang = useCallback((next) => {
    setLangState(next);
    document.documentElement.lang = next;
    localStorage.setItem(LANG_KEY, next);
  }, []);

  // ru -> kz -> en -> ru. EN was added for the event-request/booking flow
  // (the one part of the site with authored English copy so far); every
  // older `<T ru kz/>` call with no `en` prop just falls back to `ru` in EN
  // mode — graceful degradation, not breakage, while that copy is filled in
  // screen by screen.
  const toggleLang = useCallback(() => {
    setLang(lang === 'ru' ? 'kz' : lang === 'kz' ? 'en' : 'ru');
  }, [lang, setLang]);

  const value = useMemo(() => ({ lang, setLang, toggleLang }), [lang, setLang, toggleLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}

/** Tri-lingual text helper — mirrors the original data-kz/data-ru swap, plus
 * an optional `en` for newer screens; falls back to `ru` where `en` hasn't
 * been authored yet. */
export function T({ ru, kz, en }) {
  const { lang } = useLang();
  if (lang === 'kz') return kz;
  if (lang === 'en') return en ?? ru;
  return ru;
}

/* ---------- Theme ---------- */
function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState('dark');

  useEffect(() => {
    const saved = localStorage.getItem(THEME_KEY) || 'dark';
    setThemeState(saved);
    if (saved === 'light') document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
  }, []);

  const setTheme = useCallback((next) => {
    setThemeState(next);
    if (next === 'light') document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
    localStorage.setItem(THEME_KEY, next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  const value = useMemo(() => ({ theme, setTheme, toggleTheme }), [theme, setTheme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

/* ---------- Cart (booking selections) ---------- */
const CartContext = createContext(null);
const CART_KEY = 'mereytoi-booking-cart';
const MY_BOOKINGS_KEY = 'mereytoi-my-bookings';

// cartItemKey — variant identity (final integration stage, brief section
// 2): a cart item is the same *line* only if listingId AND hallId AND
// menuId all match. An ordinary item never sets hallId/menuId (both
// undefined/null), so its key is just listingId with two empty segments —
// identical dedup behavior to before this stage for every non-restaurant
// item.
function cartItemKey(item) {
  return `${item.listingId}:${item.hallId || ''}:${item.menuId || ''}`;
}

function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [myBookingRefs, setMyBookingRefs] = useState([]);

  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem(CART_KEY)) || []);
    } catch {
      setItems([]);
    }
    try {
      setMyBookingRefs(JSON.parse(localStorage.getItem(MY_BOOKINGS_KEY)) || []);
    } catch {
      setMyBookingRefs([]);
    }
  }, []);

  const addBookingRef = useCallback((ref) => {
    if (!ref) return;
    setMyBookingRefs((prev) => {
      const next = [ref, ...prev.filter((r) => r !== ref)].slice(0, 20);
      localStorage.setItem(MY_BOOKINGS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  function persist(next) {
    setItems(next);
    localStorage.setItem(CART_KEY, JSON.stringify(next));
  }

  // addItem/removeItem dedup on the *variant identity*
  // (listingId, hallId, menuId) — not listingId alone — mirroring the
  // exact same fix EventCandidate got from the backend/database stage:
  // "Меню 25 000" and "Меню 30 000" of the same restaurant are two
  // different cart lines, not one silently overwriting the other. An
  // ordinary service's item never sets hallId/menuId at all, so its key
  // collapses to the old `${listingId}::` shape and behaves exactly as
  // before — the dedup/removal logic itself didn't change, only what it
  // keys on.
  const addItem = useCallback((item) => {
    setItems((prev) => {
      const next = [...prev.filter((i) => cartItemKey(i) !== cartItemKey(item)), item];
      localStorage.setItem(CART_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const removeItem = useCallback((listingId, hallId = null, menuId = null) => {
    setItems((prev) => {
      const key = cartItemKey({ listingId, hallId, menuId });
      const next = prev.filter((i) => cartItemKey(i) !== key);
      localStorage.setItem(CART_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clear = useCallback(() => persist([]), []);

  const count = items.length;
  const total = useMemo(() => items.reduce((s, i) => s + i.totalPrice, 0), [items]);

  const openDrawer = useCallback(() => setIsOpen(true), []);
  const closeDrawer = useCallback(() => setIsOpen(false), []);

  const value = useMemo(
    () => ({ items, addItem, removeItem, clear, count, total, isOpen, openDrawer, closeDrawer, myBookingRefs, addBookingRef }),
    [items, addItem, removeItem, clear, count, total, isOpen, openDrawer, closeDrawer, myBookingRefs, addBookingRef]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  return useContext(CartContext);
}

/* ---------- Manager chat ("Спросить менеджера" / "Спросить MEREYTOI") ---------- */
// The floating widget (components/FloatingManagerWidget.jsx) is mounted
// once at the root layout; this is how any other component — a service's
// detail page, a shortlisted-service row in the event workspace — tells
// that already-mounted widget "open yourself, and here's what page the
// visitor was actually on" (brief section 17's whole point: the user
// never has to explain that themselves). Same shape as CartContext's own
// isOpen/openDrawer/closeDrawer just above, deliberately — the widget
// reads isOpen/context straight from here rather than shadowing it in its
// own local state.
const ManagerChatContext = createContext(null);

function ManagerChatProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  // chatContext shape: { listingId, listingName, listingPrice, categoryName,
  // eventId, conversationId } — every field optional; null means "no
  // context, plain chat". conversationId (Этап 12B) is set only when a
  // notification opens one exact thread.
  const [chatContext, setChatContext] = useState(null);

  const openChat = useCallback((context = null) => {
    setChatContext(context);
    setIsOpen(true);
  }, []);
  const closeChat = useCallback(() => setIsOpen(false), []);

  // «Написать в WhatsApp» — one shared modal form (ManagerWhatsAppModal),
  // opened by the home hero button and by the widget's WhatsApp link.
  // Opening it closes the side widget.
  const [whatsAppOpen, setWhatsAppOpen] = useState(false);
  const openWhatsAppForm = useCallback(() => {
    setIsOpen(false);
    setWhatsAppOpen(true);
  }, []);
  const closeWhatsAppForm = useCallback(() => setWhatsAppOpen(false), []);

  const value = useMemo(
    () => ({ isOpen, chatContext, openChat, closeChat, whatsAppOpen, openWhatsAppForm, closeWhatsAppForm }),
    [isOpen, chatContext, openChat, closeChat, whatsAppOpen, openWhatsAppForm, closeWhatsAppForm]
  );
  return <ManagerChatContext.Provider value={value}>{children}</ManagerChatContext.Provider>;
}

export function useManagerChat() {
  return useContext(ManagerChatContext);
}

/* ---------- Root wrapper ---------- */
export default function AppProviders({ children }) {
  return (
    <LangProvider>
      <ThemeProvider>
        <CartProvider>
          <ManagerChatProvider>{children}</ManagerChatProvider>
        </CartProvider>
      </ThemeProvider>
    </LangProvider>
  );
}
