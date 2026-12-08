'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useLang, useTheme, useCart, T } from '@/context/AppProviders';
import { useAuth } from '@/context/AuthContext';
import { PhoneIcon } from '@/components/services/ListingContactButtons';
import { HEADER_PHONE_DISPLAY, HEADER_PHONE_TEL } from '@/lib/agencyContact';
import NotificationBell from '@/components/NotificationBell';

const NAV_LINKS = [
  { href: '/', ru: 'Главная', kz: 'Басты бет' },
  { href: '/services', ru: 'Услуги', kz: 'Қызметтер' },
  { href: '/#clients', ru: 'Клиенты', kz: 'Клиенттер' },
  { href: '/#reviews', ru: 'Отзывы', kz: 'Пікірлер' },
  { href: '/#contacts', ru: 'Контакты', kz: 'Байланыс' },
];

const PROVIDER_TAB_HREF = '/profile?tab=provider';

export default function Header() {
  const { lang, toggleLang } = useLang();
  const { toggleTheme } = useTheme();
  const { count, openDrawer } = useCart();
  const { isAuthenticated, user } = useAuth();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 40);
    }
    document.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => document.removeEventListener('scroll', onScroll);
  }, []);

  if (pathname.startsWith('/admin')) return null;

  const phoneLabel = `${lang === 'kz' ? 'Қоңырау шалу' : lang === 'en' ? 'Call' : 'Позвонить'}: ${HEADER_PHONE_DISPLAY}`;

  return (
    <header className={`header${scrolled ? ' is-scrolled' : ''}`} id="header">
      <div className="container header__inner">
        <Link href="/" className="logo" aria-label="MEREYTOI">
          <span className="logo__mark">M</span>
          <span className="logo__text">MEREY<em>TOI</em></span>
        </Link>

        <nav className={`nav${navOpen ? ' is-open' : ''}`} id="mainNav">
          <ul className="nav__list">
            {NAV_LINKS.map((link) => {
              const isActive = (link.href === '/services' && pathname.startsWith('/services'))
                || (link.href === '/' && pathname === '/');
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={`nav__link${isActive ? ' is-active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setNavOpen(false)}
                  >
                    <T ru={link.ru} kz={link.kz} />
                  </Link>
                </li>
              );
            })}
            <li>
              {/* The only entry point to provider sign-up (ProviderPanel,
                  /profile's "Услугодатель" tab) — a guest goes through
                  login first and lands back on that tab. */}
              <Link
                href={isAuthenticated ? PROVIDER_TAB_HREF : `/login?next=${encodeURIComponent(PROVIDER_TAB_HREF)}`}
                className="nav__link nav__link--cta"
                onClick={() => setNavOpen(false)}
              >
                <T ru="Стать услугодателем" kz="Қызмет көрсету" en="Become a provider" />
              </Link>
            </li>
            {/* Shown only on narrow screens, where the header row keeps just
                the phone icon: the full number is here in the drawer. */}
            <li className="nav__phone-item">
              <a href={`tel:${HEADER_PHONE_TEL}`} className="nav__phone" data-testid="nav-phone" aria-label={phoneLabel}>
                <PhoneIcon className="nav__phone-icon" />
                <span>{HEADER_PHONE_DISPLAY}</span>
              </a>
            </li>
          </ul>
        </nav>

        <div className="header__actions">
          <button className="theme-switch" onClick={toggleTheme} aria-label="Тақырыпты ауыстыру / Переключить тему">
            <span className="theme-switch__icon theme-switch__icon--sun">☀</span>
            <span className="theme-switch__icon theme-switch__icon--moon">☾</span>
          </button>
          <button className="lang-switch" onClick={toggleLang} aria-label="Тілді ауыстыру / Переключить язык / Switch language">
            {lang === 'ru' ? 'РУС' : lang === 'kz' ? 'ҚАЗ' : 'ENG'}
          </button>
          <button className="cart-icon" id="cart-icon" onClick={openDrawer} aria-label="Себет / Корзина">
            🛍
            <span className={`cart-icon__badge${count > 0 ? ' is-visible' : ''}`}>{count}</span>
          </button>
          <NotificationBell />
          <Link
            href={isAuthenticated ? '/profile' : '/login'}
            className="cart-icon"
            aria-label={isAuthenticated ? 'Профиль' : 'Войти'}
            title={isAuthenticated ? user?.name : undefined}
          >
            👤
          </Link>
          {/* Agency phone in the main row; on narrow screens only the icon
              stays here (the number is in the drawer menu). */}
          <a href={`tel:${HEADER_PHONE_TEL}`} className="header-phone" data-testid="header-phone" aria-label={phoneLabel}>
            <PhoneIcon className="header-phone__icon" />
            <span className="header-phone__number">{HEADER_PHONE_DISPLAY}</span>
          </a>
          <button
            className={`burger${navOpen ? ' is-open' : ''}`}
            onClick={() => setNavOpen((v) => !v)}
            aria-label="Меню"
          >
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>
    </header>
  );
}
