import { MANAGER_WHATSAPP_DIGITS } from '@/lib/agencyContact';
import { normalizePhone } from '@/lib/phone';

export const MANAGER_NAME_MAX = 150;
export const MANAGER_EVENT_MAX = 100;

// Checks the «Написать в WhatsApp» form. Returns { ok: true, name, phone,
// event } with the trimmed name and event and the phone in the "+7…" form,
// or { ok: false, field, code } — code is 'required' or 'invalid' (a name
// over MANAGER_NAME_MAX, a phone normalizePhone rejects, an event over
// MANAGER_EVENT_MAX). The event is optional.
export function checkManagerWhatsApp(rawName, rawPhone, rawEvent = '') {
  const name = (rawName || '').trim();
  if (!name) return { ok: false, field: 'name', code: 'required' };
  if (name.length > MANAGER_NAME_MAX) return { ok: false, field: 'name', code: 'invalid' };
  if (!(rawPhone || '').trim()) return { ok: false, field: 'phone', code: 'required' };
  const phone = normalizePhone(rawPhone);
  if (!phone) return { ok: false, field: 'phone', code: 'invalid' };
  const event = (rawEvent || '').trim();
  if (event.length > MANAGER_EVENT_MAX) return { ok: false, field: 'event', code: 'invalid' };
  return { ok: true, name, phone, event };
}

// The message the visitor sends to the manager themselves, in WhatsApp.
// The «Мероприятие» line appears only when the event is filled in.
export function managerWhatsAppText(name, phone, event = '') {
  return [
    'Здравствуйте! Обращаюсь с сайта MEREYTOI.',
    `Имя: ${name}`,
    `Телефон обратной связи: ${phone}`,
    ...(event ? [`Мероприятие: ${event}`] : []),
    'Хочу получить консультацию по организации тоя.',
  ].join('\n');
}

// https://wa.me/77076500058?text=… with the text above, URI-encoded.
export function managerWhatsAppHref(name, phone, event = '') {
  return `https://wa.me/${MANAGER_WHATSAPP_DIGITS}?text=${encodeURIComponent(managerWhatsAppText(name, phone, event))}`;
}
