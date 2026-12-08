// The ONE number for every contact with the MEREYTOI agency: calls (tel:)
// and WhatsApp (wa.me) — the header phone line, the «Контакты» block and the
// shared «Написать в WhatsApp» form. Providers' own numbers on their listings
// come from the provider's profile and never from here.
const AGENCY_NUMBER_DIGITS = '77076500058';

export const AGENCY_PHONE_DISPLAY = '+7 707 650 0058';
export const AGENCY_PHONE_TEL = `+${AGENCY_NUMBER_DIGITS}`;
export const AGENCY_WHATSAPP_DIGITS = AGENCY_NUMBER_DIGITS;

// The header phone line and the WhatsApp form use the same agency number.
export const HEADER_PHONE_DISPLAY = AGENCY_PHONE_DISPLAY;
export const HEADER_PHONE_TEL = AGENCY_PHONE_TEL;
export const MANAGER_WHATSAPP_DIGITS = AGENCY_NUMBER_DIGITS;
