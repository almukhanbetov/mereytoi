import { MANAGER_WHATSAPP_DIGITS } from '@/lib/agencyContact';
import { normalizePhone } from '@/lib/phone';

export const MANAGER_NAME_MAX = 150;

// Checks the widget's «Написать в WhatsApp» form. Returns
// { ok: true, name, phone } with the trimmed name and the phone in the
// "+7…" form, or { ok: false, field, code } — code is 'required' or
// 'invalid' (a name over MANAGER_NAME_MAX, a phone normalizePhone rejects).
export function checkManagerWhatsApp(rawName, rawPhone) {
  const name = (rawName || '').trim();
  if (!name) return { ok: false, field: 'name', code: 'required' };
  if (name.length > MANAGER_NAME_MAX) return { ok: false, field: 'name', code: 'invalid' };
  if (!(rawPhone || '').trim()) return { ok: false, field: 'phone', code: 'required' };
  const phone = normalizePhone(rawPhone);
  if (!phone) return { ok: false, field: 'phone', code: 'invalid' };
  return { ok: true, name, phone };
}

// The message the visitor sends to the manager themselves, in WhatsApp.
export function managerWhatsAppText(name, phone) {
  return [
    'Здравствуйте! Обращаюсь с сайта MEREYTOI.',
    `Имя: ${name}`,
    `Телефон обратной связи: ${phone}`,
    'Хочу получить консультацию по организации тоя.',
  ].join('\n');
}

// https://wa.me/77076500058?text=… with the text above, URI-encoded.
export function managerWhatsAppHref(name, phone) {
  return `https://wa.me/${MANAGER_WHATSAPP_DIGITS}?text=${encodeURIComponent(managerWhatsAppText(name, phone))}`;
}
