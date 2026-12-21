/**
 * Translation strings for state Action Kit pages (/guides/[slug]/ and /es/guides/[slug]/).
 * Note: SA-02 limits literal currency/duration claims in this file strictly to $49 and $1,000 (no trailing period).
 */

export interface GuideTranslations {
  locale: 'en' | 'es';
  brandName: string;
  brandTagline: string;
  buyNow: string;
  heroBadge: string;
  heroTitleTemplate: string;
  heroSubheadTemplate: string;
  heroPriceNote: string;
  heroCheckoutLabel: string;
  heroFreeLink: string;
  heroPrintLink: string;
  quickFactsTitle: string;
  filingAgency: string;
  llcFee: string;
  corpFee: string;
  taxClearance: string;
  processingTime: string;
  onlineFiling: string;
  yes: string;
  no: string;
  annotatedTitle: string;
  annotatedOpenPdf: string;
  contentsTitle: string;
  contentsSubtitle: string;
  contentsHot: string;
  costsTitle: string;
  costsSubtitleTemplate: string;
  comparisonTitle: string;
  comparisonSubtitleTemplate: string;
  easyLabel: string;
  hardLabel: string;
  difficultyTitle: string;
  difficultySubtitleTemplate: string;
  skipTitle: string;
  skipIntro: string;
  skipBullets: string[];
  agentTitle: string;
  agentBody: string;
  agentCta: string;
  advisorLink: string;
  ctaTitleTemplate: string;
  ctaSubtitle: string;
  ctaBuyButton: string;
  ctaFinePrint: string;
  relatedTitle: string;
  relatedViewGuide: string;
  viewFreeGuide: string;
  officialWebsite: string;
  allStates: string;
  footerRights: string;
  footerEditorial: string;
  footerTerms: string;
  footerPrivacy: string;
  footerPosthog: string;
  footerDisclaimer: string;
  footerSupport: string;
  footerDisclaimerTemplate: string;
  authorshipLead: string;
  authorshipEditor: string;
  authorshipVerified: string;
  authorshipGuidance: string;
  authorshipAbout: string;
  seoTitleTemplate: string;
  seoDescriptionTemplate: string;
}

export const EN: GuideTranslations = {
  locale: 'en',
  brandName: 'Shutdown Assistant',
  brandTagline: 'State Action Kit',
  buyNow: 'Get Kit — $49',
  heroBadge: 'State Action Kit',
  heroTitleTemplate: '{state} Business Shutdown Action Kit',
  heroSubheadTemplate: 'Structured dissolution sequence, official forms and filing portals, fee schedule, tax clearance rules, and statutory notice requirements for closing an LLC or corporation with the {agency}.',
  heroPriceNote: 'One-time purchase · No subscription',
  heroCheckoutLabel: 'Get the {state} Action Kit — $49',
  heroFreeLink: 'Read the free {state} manual first →',
  heroPrintLink: 'Printable US Letter checklist →',
  quickFactsTitle: 'Verified State Filing Snapshot',
  filingAgency: 'Filing agency',
  llcFee: 'LLC base filing fee',
  corpFee: 'Corporation base filing fee',
  taxClearance: 'Tax clearance',
  processingTime: 'Standard processing',
  onlineFiling: 'Online filing for LLCs',
  yes: 'Yes',
  no: 'No',
  annotatedTitle: 'Included official .gov PDF callouts',
  annotatedOpenPdf: 'Open official PDF',
  contentsTitle: 'What to check before filing',
  contentsSubtitle: '10 state-specific topics to review in filing order.',
  contentsHot: 'Key step',
  costsTitle: 'Verified state fees and obligations to check',
  costsSubtitleTemplate: 'Official filing fees, tax obligations, and optional expedite tiers verified {forState}.',
  comparisonTitle: 'What is straightforward vs. what trips founders up',
  comparisonSubtitleTemplate: 'Verified filing conditions for closing a business {inState}.',
  easyLabel: 'Straightforward',
  hardLabel: 'Watch closely',
  difficultyTitle: 'How this state compares',
  difficultySubtitleTemplate: 'Relative filing friction {forState} compared against four reference states.',
  skipTitle: 'Who should skip this $49 kit',
  skipIntro: 'Keep your money if any of these describes you:',
  skipBullets: [
    'You ran a simple single-member LLC with no employees, no creditors, and no tax clearance gate — our free state manual and printable checklist already link the official forms and filing portals.',
    'You have contested debts, active litigation, or shareholder disputes — hire a licensed business attorney in your state instead.',
    'You do not want to touch forms at all — review the flat-fee $1,000 Shutdown Agent service below.',
  ],
  agentTitle: 'Prefer to hand off the filings entirely?',
  agentBody: 'Our flat-fee $1,000 Shutdown Agent service prepares the dissolution filing, coordinates state tax clearance, sends creditor notices, and submits the IRS business account closure letter. You review and sign.',
  agentCta: 'Review Shutdown Agent ($1,000) →',
  advisorLink: 'Managing closures in multiple jurisdictions? See the Multi-State & Advisor Pass →',
  ctaTitleTemplate: 'Close cleanly {inState}.',
  ctaSubtitle: 'One-time purchase via Stripe checkout. Official forms and filing portals stay linked right in your playbook.',
  ctaBuyButton: 'Get the Action Kit — $49',
  ctaFinePrint: 'One-time payment. No recurring billing. Questions before buying? Email apollostreetcompany@gmail.com.',
  relatedTitle: 'Closing in another state too?',
  relatedViewGuide: 'View Action Kit →',
  viewFreeGuide: 'Free State Manual',
  officialWebsite: 'Official Agency Site ↗',
  allStates: 'All States',
  footerRights: '© 2026 Shutdown Assistant. All rights reserved.',
  footerEditorial: 'Editorial Standards',
  footerTerms: 'Terms',
  footerPrivacy: 'Privacy',
  footerPosthog: 'PostHog analytics choice',
  footerDisclaimer: 'Disclaimer',
  footerSupport: 'Support: apollostreetcompany@gmail.com',
  footerDisclaimerTemplate: 'This guide is for informational purposes only and does not constitute legal advice. Information is sourced from official state websites including the {agency}. Always confirm current requirements directly. Consult an attorney for advice specific to your situation.',
  authorshipLead: 'Written by the Shutdown Assistant Editorial Team.',
  authorshipEditor: 'Editorial standards overseen by Ryan Borker, founder and editor-in-chief.',
  authorshipVerified: 'Facts verified as of {date} against official records including {agency}.',
  authorshipGuidance: 'Confirm current filing rules directly with the agency before submitting.',
  authorshipAbout: 'About',
  seoTitleTemplate: 'How to Shut Down a Business {inState} — Complete Dissolution Guide',
  seoDescriptionTemplate: 'Review filing routes, fees and tax steps for dissolving an LLC or corporation {inState}. Includes links to {agency}.',
};

export const ES: GuideTranslations = {
  locale: 'es',
  brandName: 'Shutdown Assistant',
  brandTagline: 'Kit de Cierre Estatal',
  buyNow: 'Obtener Kit — $49',
  heroBadge: 'Kit de Cierre Estatal',
  heroTitleTemplate: 'Kit de Cierre de Negocios {inState}',
  heroSubheadTemplate: 'Secuencia estructurada de disolución, formularios oficiales y portales de presentación, tarifas, reglas de liquidación fiscal y avisos legales para cerrar una LLC o corporación ante la {agency}.',
  heroPriceNote: 'Pago único · Sin suscripción',
  heroCheckoutLabel: 'Obtener el Kit {ofState} — $49',
  heroFreeLink: 'Leer primero el manual gratuito {ofState} →',
  heroPrintLink: 'Lista imprimible (Carta EE. UU.) →',
  quickFactsTitle: 'Resumen verificado del estado',
  filingAgency: 'Agencia de presentación',
  llcFee: 'Tarifa base para LLC',
  corpFee: 'Tarifa base para corporaciones',
  taxClearance: 'Liquidación fiscal',
  processingTime: 'Procesamiento estándar',
  onlineFiling: 'Trámite en línea para LLC',
  yes: 'Sí',
  no: 'No',
  annotatedTitle: 'Notas sobre el PDF oficial .gov',
  annotatedOpenPdf: 'Abrir PDF oficial',
  contentsTitle: 'Qué revisar antes de presentar',
  contentsSubtitle: '10 puntos específicos del estado para revisar en orden de presentación.',
  contentsHot: 'Paso clave',
  costsTitle: 'Tarifas y obligaciones estatales verificadas',
  costsSubtitleTemplate: 'Tarifas oficiales, obligaciones fiscales y opciones de trámite acelerado verificadas {forState}.',
  comparisonTitle: 'Qué es directo y qué requiere mayor cuidado',
  comparisonSubtitleTemplate: 'Condiciones de presentación verificadas para cerrar un negocio {inState}.',
  easyLabel: 'Lo directo',
  hardLabel: 'Revisa con cuidado',
  difficultyTitle: 'Cómo se compara este estado',
  difficultySubtitleTemplate: 'Nivel relativo de trámites {inState} comparado con cuatro estados de referencia.',
  skipTitle: 'Quién no necesita este kit de $49',
  skipIntro: 'Ahorra tu dinero si te encuentras en alguno de estos casos:',
  skipBullets: [
    'Tuviste una LLC sencilla sin empleados, sin acreedores y sin liquidación fiscal previa: nuestro manual gratuito y la lista imprimible ya enlazan los formularios oficiales y portales de presentación.',
    'Tienes deudas en disputa, litigios activos o conflictos entre socios: consulta directamente a un abogado comercial en tu estado.',
    'Prefieres no encargarte de los formularios: revisa el servicio de Agente de Cierre de $1,000 más abajo.',
  ],
  agentTitle: '¿Prefieres delegar las presentaciones por completo?',
  agentBody: 'Nuestro servicio de Agente de Cierre ($1,000 tarifa fija) prepara la disolución, coordina la liquidación fiscal estatal, envía avisos a acreedores y remite la carta para cerrar la cuenta comercial ante el IRS. Tú revisas y firmas.',
  agentCta: 'Ver Agente de Cierre ($1,000) →',
  advisorLink: '¿Gestionas cierres en varias jurisdicciones? Ver el Pase Multiestado y para Asesores →',
  ctaTitleTemplate: 'Cierra en orden {inState}.',
  ctaSubtitle: 'Pago único mediante Stripe. Los formularios oficiales y portales de presentación se mantienen enlazados en tu guía.',
  ctaBuyButton: 'Obtener el Kit de Cierre — $49',
  ctaFinePrint: 'Pago único. Sin cobros recurrentes. ¿Dudas antes de comprar? Escribe a apollostreetcompany@gmail.com.',
  relatedTitle: '¿También cierras en otro estado?',
  relatedViewGuide: 'Ver Kit de Cierre →',
  viewFreeGuide: 'Manual Estatal Gratuito',
  officialWebsite: 'Sitio Oficial de la Agencia ↗',
  allStates: 'Todos los Estados',
  footerRights: '© 2026 Shutdown Assistant. Todos los derechos reservados.',
  footerEditorial: 'Estándares Editoriales',
  footerTerms: 'Términos',
  footerPrivacy: 'Privacidad',
  footerPosthog: 'Preferencia de analítica de PostHog',
  footerDisclaimer: 'Aviso legal',
  footerSupport: 'Soporte: apollostreetcompany@gmail.com',
  footerDisclaimerTemplate: 'Esta guía es solo para fines informativos y no constituye asesoramiento legal. La información proviene de sitios web oficiales del estado, incluyendo la {agency}. Siempre confirma los requisitos vigentes directamente. Consulta a un abogado para asesoría específica a tu situación.',
  authorshipLead: 'Escrito por el Equipo Editorial de Shutdown Assistant.',
  authorshipEditor: 'Estándares editoriales supervisados por Ryan Borker, fundador y editor en jefe.',
  authorshipVerified: 'Datos verificados al {date} con registros oficiales, incluyendo {agency}.',
  authorshipGuidance: 'Confirma las reglas vigentes directamente con la agencia antes de presentar.',
  authorshipAbout: 'Quiénes somos',
  seoTitleTemplate: 'Cómo Cerrar un Negocio {inState} — Guía Completa de Disolución',
  seoDescriptionTemplate: 'Consulta trámites, tarifas y pasos fiscales para disolver una LLC o corporación {inState}. Incluye enlaces a {agency}.',
};

export function t(translations: GuideTranslations, key: keyof GuideTranslations, replacements?: Record<string, string>): string {
  const raw = translations[key];
  let val = typeof raw === 'string' ? raw : String(key);
  if (replacements) {
    for (const [k, v] of Object.entries(replacements)) {
      val = val.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
    }
  }
  return val;
}
