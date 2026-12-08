'use client';

import { T, useManagerChat } from '@/context/AppProviders';
import { WhatsAppIcon } from '@/components/services/ListingContactButtons';

// «Написать в WhatsApp» — the site's one call to action for contacting
// MEREYTOI (header, home, landing pages, pricing, a listing without a
// price). Always opens the shared ManagerWhatsAppModal; it never links to a
// provider's own number. `place` only tags the analytics event.
export default function WhatsAppCtaButton({ className = 'btn btn--gold', place = 'site' }) {
  const { openWhatsAppForm } = useManagerChat();
  return (
    <button
      type="button"
      className={`${className} whatsapp-cta`}
      data-testid="whatsapp-cta"
      data-place={place}
      onClick={() => {
        if (typeof window !== 'undefined') {
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({ event: 'manager_whatsapp_form', place });
        }
        openWhatsAppForm();
      }}
    >
      <WhatsAppIcon className="whatsapp-cta__icon" />
      <T ru="Написать в WhatsApp" kz="WhatsApp-қа жазу" en="Message us on WhatsApp" />
    </button>
  );
}
