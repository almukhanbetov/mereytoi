'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { T, useLang, useManagerChat } from '@/context/AppProviders';
import { WhatsAppIcon } from '@/components/services/ListingContactButtons';
import {
  checkManagerWhatsApp,
  managerWhatsAppHref,
  MANAGER_EVENT_MAX,
  MANAGER_NAME_MAX,
} from '@/lib/managerWhatsApp';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function pushDataLayer(event) {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event });
}

// «Написать в WhatsApp» — one modal for the whole site, opened by the home
// hero button and by the manager widget's WhatsApp link (both through
// useManagerChat().openWhatsAppForm). Name and phone are required, the event
// is optional; «Открыть WhatsApp» opens wa.me of the site manager with the
// ready message, which the visitor sends themselves. Nothing is sent to our
// server. Close: ×, Escape or a click on the backdrop; focus stays inside
// while open and the page behind does not scroll.
export default function ManagerWhatsAppModal() {
  const pathname = usePathname();
  const { whatsAppOpen, closeWhatsAppForm } = useManagerChat();
  if (!whatsAppOpen || pathname.startsWith('/admin')) return null;
  return <WhatsAppDialog onClose={closeWhatsAppForm} />;
}

function WhatsAppDialog({ onClose }) {
  const { lang } = useLang();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [event, setEvent] = useState('');
  const [problem, setProblem] = useState(null); // null | { field, code }
  const dialogRef = useRef(null);
  const nameRef = useRef(null);
  const phoneRef = useRef(null);
  const eventRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Mount: lock the page scroll, focus the first field (the dialog on touch screens), listen for Escape and
  // keep Tab inside the dialog. Unmount: undo all of it and give the focus
  // back to whatever opened the dialog (or the widget's avatar button when
  // the opener — the widget's own link — is gone).
  useEffect(() => {
    const opener = document.activeElement;
    const html = document.documentElement;
    const prev = { html: html.style.overflow, body: document.body.style.overflow };
    html.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    // A touch screen gets the dialog itself focused: focusing a field there
    // pops the keyboard over half the form before the visitor has read it.
    const touch = window.matchMedia?.('(pointer: coarse)').matches;
    const focusTimer = setTimeout(() => (touch ? dialogRef.current : nameRef.current)?.focus(), 0);

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const items = [...dialogRef.current.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const inside = dialogRef.current.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown, true);

    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown, true);
      html.style.overflow = prev.html;
      document.body.style.overflow = prev.body;
      const back = opener && opener.isConnected && opener !== document.body
        ? opener
        : document.querySelector('.manager-widget__avatar-btn');
      back?.focus?.();
    };
  }, []);

  // The link is always the current form's: a real <a>, so the browser opens
  // it on the visitor's own click and never treats it as a pop-up. A failed
  // check stops it, says which field to fix and moves the focus there.
  const check = checkManagerWhatsApp(name, phone, event);
  const href = check.ok ? managerWhatsAppHref(check.name, check.phone, check.event) : undefined;

  function handleOpenClick(e) {
    if (!check.ok) {
      e.preventDefault();
      setProblem({ field: check.field, code: check.code });
      ({ name: nameRef, phone: phoneRef, event: eventRef })[check.field]?.current?.focus();
      return;
    }
    setProblem(null);
    pushDataLayer('manager_whatsapp_click');
    // Close after the browser has followed the link.
    setTimeout(() => onCloseRef.current(), 0);
  }

  const fieldError = (field) => (problem?.field === field ? problem.code : null);
  const errorId = (field) => `wa-modal-${field}-error`;
  const L = (ru, kz, en) => (lang === 'kz' ? kz : lang === 'en' ? en : ru);

  return (
    <div
      className="wa-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      data-testid="wa-modal-backdrop"
    >
      <div
        className="wa-modal__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wa-modal-title"
        aria-describedby="wa-modal-intro"
        tabIndex={-1}
        ref={dialogRef}
        data-testid="manager-whatsapp-form"
      >
        <div className="wa-modal__head">
          <span className="wa-modal__badge" aria-hidden="true">
            <WhatsAppIcon className="wa-modal__badge-icon" />
          </span>
          <h2 id="wa-modal-title" className="wa-modal__title">
            <T ru="Написать в WhatsApp" kz="WhatsApp-қа жазу" en="Message us on WhatsApp" />
          </h2>
          <button
            type="button"
            className="wa-modal__close"
            onClick={onClose}
            aria-label={L('Закрыть', 'Жабу', 'Close')}
            data-testid="wa-modal-close"
          >
            ×
          </button>
        </div>

        <p id="wa-modal-intro" className="wa-modal__intro">
          <T
            ru="Заполните поля — откроется WhatsApp с готовым сообщением. Отправьте его сами."
            kz="Өрістерді толтырыңыз — дайын хабарламасы бар WhatsApp ашылады. Оны өзіңіз жіберіңіз."
            en="Fill in the fields — WhatsApp will open with a ready message. Send it yourself."
          />
        </p>

        <div className="wa-modal__fields">
          <label className="wa-modal__field">
            <span className="wa-modal__label">
              <T ru="Имя" kz="Аты" en="Name" /> <span className="wa-modal__req" aria-hidden="true">*</span>
            </span>
            <input
              ref={nameRef}
              type="text"
              name="name"
              autoComplete="name"
              required
              aria-required="true"
              value={name}
              maxLength={MANAGER_NAME_MAX}
              onChange={(e) => { setName(e.target.value); if (problem?.field === 'name') setProblem(null); }}
              aria-invalid={fieldError('name') ? true : undefined}
              aria-describedby={fieldError('name') ? errorId('name') : undefined}
              placeholder={L('Ваше имя', 'Атыңыз', 'Your name')}
            />
            {fieldError('name') && (
              <span className="wa-modal__error" id={errorId('name')} role="alert" data-testid="manager-whatsapp-error">
                {fieldError('name') === 'required'
                  ? <T ru="Укажите имя" kz="Атыңызды жазыңыз" en="Enter your name" />
                  : <T ru="Имя слишком длинное" kz="Аты тым ұзын" en="The name is too long" />}
              </span>
            )}
          </label>

          <label className="wa-modal__field">
            <span className="wa-modal__label">
              <T ru="Телефон обратной связи" kz="Кері байланыс телефоны" en="Phone to call you back" />{' '}
              <span className="wa-modal__req" aria-hidden="true">*</span>
            </span>
            <input
              ref={phoneRef}
              type="tel"
              name="tel"
              autoComplete="tel"
              inputMode="tel"
              required
              aria-required="true"
              value={phone}
              maxLength={30}
              onChange={(e) => { setPhone(e.target.value); if (problem?.field === 'phone') setProblem(null); }}
              aria-invalid={fieldError('phone') ? true : undefined}
              aria-describedby={fieldError('phone') ? errorId('phone') : undefined}
              placeholder="+7 700 000 00 00"
            />
            {fieldError('phone') && (
              <span className="wa-modal__error" id={errorId('phone')} role="alert" data-testid="manager-whatsapp-error">
                {fieldError('phone') === 'required'
                  ? <T ru="Укажите телефон для обратной связи" kz="Кері байланыс үшін телефонды жазыңыз" en="Enter a phone number to call you back" />
                  : <T ru="Проверьте номер, например +7 701 123 45 67" kz="Нөмірді тексеріңіз, мысалы +7 701 123 45 67" en="Check the number, e.g. +7 701 123 45 67" />}
              </span>
            )}
          </label>

          <label className="wa-modal__field">
            <span className="wa-modal__label">
              <T ru="Название мероприятия" kz="Іс-шара атауы" en="Event" />{' '}
              <span className="wa-modal__optional">
                <T ru="(необязательно)" kz="(міндетті емес)" en="(optional)" />
              </span>
            </span>
            <input
              ref={eventRef}
              type="text"
              name="event"
              autoComplete="off"
              value={event}
              maxLength={MANAGER_EVENT_MAX}
              onChange={(e) => { setEvent(e.target.value); if (problem?.field === 'event') setProblem(null); }}
              aria-invalid={fieldError('event') ? true : undefined}
              aria-describedby={fieldError('event') ? errorId('event') : undefined}
              placeholder={L('Свадьба, юбилей, выпускной', 'Той, мерейтой, бітіру кеші', 'Wedding, anniversary, prom')}
            />
            {fieldError('event') && (
              <span className="wa-modal__error" id={errorId('event')} role="alert">
                <T ru="Название слишком длинное" kz="Атауы тым ұзын" en="The event name is too long" />
              </span>
            )}
          </label>
        </div>

        <a
          className="btn btn--gold btn--block wa-modal__open"
          data-testid="manager-whatsapp-go"
          href={href || '#'}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleOpenClick}
        >
          <WhatsAppIcon className="wa-modal__open-icon" />
          <T ru="Открыть WhatsApp" kz="WhatsApp-ты ашу" en="Open WhatsApp" />
        </a>
        <p className="wa-modal__hint">
          <T
            ru="Имя и телефон будут переданы менеджеру в WhatsApp"
            kz="Атыңыз бен телефоныңыз менеджерге WhatsApp арқылы жіберіледі"
            en="Your name and phone will be shared with the manager in WhatsApp"
          />
        </p>
      </div>
    </div>
  );
}
