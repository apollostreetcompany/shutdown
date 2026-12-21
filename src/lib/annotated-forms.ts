export interface AnnotatedCallout {
  num: string;
  en: string;
  es: string;
}

export interface AnnotatedFormSpec {
  code: string;
  formLabel: string;
  revision: string;
  agency: string;
  image: string;
  imageWidth: number;
  imageHeight: number;
  pdfUrl: string;
  titleEn: string;
  titleEs: string;
  captionEn: string;
  captionEs: string;
  callouts: AnnotatedCallout[];
}

export const ANNOTATED_FORMS: Record<string, AnnotatedFormSpec> = {
  CA: {
    code: 'CA',
    formLabel: 'LLC-4/7',
    revision: 'REV 05/2024',
    agency: 'California Secretary of State',
    image: '/images/forms/ca-llc47.webp',
    imageWidth: 1200,
    imageHeight: 855,
    pdfUrl: 'https://bpd.cdn.sos.ca.gov/llc/forms/llc-4-7.pdf',
    titleEn: 'Annotated Official Form: Certificate of Cancellation (LLC-4/7)',
    titleEs: 'Formulario Oficial Anotado: Certificado de Cancelación (LLC-4/7)',
    captionEn: 'Key boxes verified on the official California Secretary of State PDF before filing online or by mail.',
    captionEs: 'Casillas clave verificadas en el PDF oficial de la Secretaría de Estado de California antes de presentar en línea o por correo.',
    callouts: [
      {
        num: '1',
        en: 'Filing fee is $0 online or by mail. A $15 handling fee applies only to in-person drop-off.',
        es: 'La tarifa de presentación es $0 en línea o por correo. El cargo de $15 aplica solo a entrega presencial.',
      },
      {
        num: '2',
        en: 'Item 3: Check unanimous member vote to cancel directly; otherwise file LLC-3 first.',
        es: 'Punto 3: Marca voto unánime de miembros para cancelar directo; si no, presenta LLC-3 primero.',
      },
      {
        num: '3',
        en: 'Item 4: Mandatory Tax Liability Statement confirming all required FTB final returns have been or will be filed.',
        es: 'Punto 4: Declaración obligatoria de impuestos confirmando que las declaraciones finales del FTB se presentaron o presentarán.',
      },
    ],
  },
  DE: {
    code: 'DE',
    formLabel: 'Sec. 275',
    revision: 'rev. 8/2026',
    agency: 'Delaware Division of Corporations',
    image: '/images/forms/de-sec275.webp',
    imageWidth: 1200,
    imageHeight: 699,
    pdfUrl: 'https://corpfiles.delaware.gov/Corp_Forms/Dissolution%20-%20275.pdf',
    titleEn: 'Annotated Official Instructions: Stock Corporation Dissolution (Sec. 275)',
    titleEs: 'Instrucciones Oficiales Anotadas: Disolución de Corporación con Acciones (Sec. 275)',
    captionEn: 'Fee schedule and pre-filing franchise tax gate verified on Delaware Division of Corporations Section 275 instructions.',
    captionEs: 'Tarifas y requisito previo de Franchise Tax verificados en las instrucciones oficiales de la Sección 275 de Delaware.',
    callouts: [
      {
        num: '1',
        en: 'Standard stock corporation dissolution fee is $224 plus $9 per additional page. Qualifying short form under Section 275 is $50.',
        es: 'La tarifa estándar de disolución corporativa es $224 más $9 por página adicional. El formulario corto elegible bajo la Sección 275 cuesta $50.',
      },
      {
        num: '2',
        en: 'All Delaware Franchise Taxes and Annual Reports must be paid and current before the Division accepts the filing.',
        es: 'Todos los Franchise Taxes e informes anuales de Delaware deben estar pagados y al día antes de que la División acepte la presentación.',
      },
      {
        num: '3',
        en: 'Include a Filing Cover Memo and printed signer name for Division document upload or mail submission.',
        es: 'Incluye una carátula (Filing Cover Memo) y el nombre impreso del firmante para envío por carga electrónica o correo.',
      },
    ],
  },
  TX: {
    code: 'TX',
    formLabel: '05-359',
    revision: 'Rev.2-24/14',
    agency: 'Texas Comptroller of Public Accounts',
    image: '/images/forms/tx-05359.webp',
    imageWidth: 1200,
    imageHeight: 1173,
    pdfUrl: 'https://comptroller.texas.gov/forms/05-359.pdf',
    titleEn: 'Annotated Official Form: Certificate of Account Status Request (05-359)',
    titleEs: 'Formulario Oficial Anotado: Solicitud de Certificado de Estado de Cuenta (05-359)',
    captionEn: 'Required Comptroller tax clearance request submitted before attaching the signed certificate to Form 651.',
    captionEs: 'Solicitud obligatoria de autorización fiscal ante el Contralor antes de adjuntar el certificado al Formulario 651.',
    callouts: [
      {
        num: '1',
        en: 'Section A, item 3: Confirm all final Texas Franchise Tax reports and payments are filed.',
        es: 'Sección A, punto 3: Confirma que todas las declaraciones y pagos finales de Franchise Tax de Texas están presentados.',
      },
      {
        num: '2',
        en: 'Section B: Select Termination to obtain the clearance certificate required with Form 651.',
        es: 'Sección B: Selecciona Termination para obtener el certificado de autorización requerido con el Formulario 651.',
      },
      {
        num: '3',
        en: 'Section D: Enter an email address to receive the signed certificate as a PDF instead of waiting for postal mail.',
        es: 'Sección D: Ingresa un correo electrónico para recibir el certificado firmado en PDF en lugar de esperar el correo postal.',
      },
    ],
  },
  FL: {
    code: 'FL',
    formLabel: 'CR2E048',
    revision: '4/15',
    agency: 'Florida Division of Corporations (Sunbiz)',
    image: '/images/forms/fl-cr2e048.webp',
    imageWidth: 1200,
    imageHeight: 1227,
    pdfUrl: 'https://form.sunbiz.org/pdf/cr2e048.pdf',
    titleEn: 'Annotated Official Form: LLC Articles of Dissolution (CR2E048)',
    titleEs: 'Formulario Oficial Anotado: Artículos de Disolución de LLC (CR2E048)',
    captionEn: 'Verified fields on the Florida Sunbiz LLC dissolution form before e-filing or mailing.',
    captionEs: 'Campos verificados en el formulario oficial de disolución de LLC de Florida Sunbiz antes de enviar en línea o por correo.',
    callouts: [
      {
        num: '1',
        en: 'Item 3: Optional delayed effective date cannot be more than 90 days after the filing date.',
        es: 'Punto 3: La fecha diferida opcional no puede ser mayor a 90 días después de la fecha de presentación.',
      },
      {
        num: '2',
        en: 'Item 4: Confirm the dissolution event under Section 605.0707, Florida Statutes.',
        es: 'Punto 4: Confirma el evento de disolución conforme a la Sección 605.0707 de los Estatutos de Florida.',
      },
      {
        num: '3',
        en: 'Filing fee is $25 for both Sunbiz online filing and mailed CR2E048 paper submission.',
        es: 'La tarifa de presentación es $25 tanto en el portal en línea Sunbiz como por correo con CR2E048.',
      },
    ],
  },
  NY: {
    code: 'NY',
    formLabel: 'DOS-1337-f',
    revision: 'Rev. 03/17',
    agency: 'New York Department of State',
    image: '/images/forms/ny-dos1337.webp',
    imageWidth: 1200,
    imageHeight: 264,
    pdfUrl: 'https://dos.ny.gov/system/files/documents/2023/08/1337-f.pdf',
    titleEn: 'Annotated Official Instructions: Business Corporation Dissolution (DOS-1337-f)',
    titleEs: 'Instrucciones Oficiales Anotadas: Disolución de Corporación Comercial (DOS-1337-f)',
    captionEn: 'Dual tax-consent requirement and base fee verified on New York Department of State instructions.',
    captionEs: 'Doble requisito de consentimiento fiscal y tarifa base verificados en las instrucciones del Departamento de Estado de Nueva York.',
    callouts: [
      {
        num: '1',
        en: 'Notes 3 and 4: Written consent from the NYS Department of Taxation and Finance is required — plus NYC Department of Finance consent if the corporation did business in New York City.',
        es: 'Notas 3 y 4: Se requiere consentimiento escrito del NYS Department of Taxation and Finance — más el consentimiento del NYC Department of Finance si la corporación operó en la ciudad de Nueva York.',
      },
      {
        num: '2',
        en: 'Note 5: Filing fee is $60 payable to the New York Department of State.',
        es: 'Nota 5: La tarifa de presentación es $60 pagadera al New York Department of State.',
      },
    ],
  },
};
