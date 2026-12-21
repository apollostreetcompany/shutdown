import React, { useEffect, useMemo, useState } from 'react';
import { money } from '../lib/data/money';

export interface KitJurisdiction {
  code: string;
  slug: string;
  name: string;
  agency: string;
  llcFee: number | null;
  corpFee: number | null;
  clearanceLabel: string;
  clearanceRequired: boolean | null;
  llcForm: string;
  corpForm: string;
  llcUrl: string | null;
  corpUrl: string | null;
  verifiedAt: string | null;
}

interface Props {
  locale: 'en' | 'es';
  mode: 'action-kit' | 'advisor-pass';
  jurisdictions: KitJurisdiction[];
}

export default function CloseoutTemplateStudio({ locale, mode, jurisdictions }: Props) {
  const es = locale === 'es';
  const [selectedCode, setSelectedCode] = useState<string>('CA');
  const [entityType, setEntityType] = useState<'LLC' | 'Corporation' | 'Nonprofit' | 'Foreign Entity'>('LLC');
  const [companyName, setCompanyName] = useState('');
  const [ein, setEin] = useState('');
  const [closeDate, setCloseDate] = useState('');
  const [address, setAddress] = useState('');
  const [signerName, setSignerName] = useState('');
  const [signerTitle, setSignerTitle] = useState(es ? 'Socio Administrador / Presidente' : 'Managing Member / President');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [binderFilter, setBinderFilter] = useState('');
  const [clearanceOnly, setClearanceOnly] = useState(false);

  // Support optional ?state=CA or ?ref=CA-en pre-selection from links
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = (params.get('state') || params.get('ref') || '').toUpperCase().split('-')[0];
      if (raw && jurisdictions.some((j) => j.code === raw)) {
        setSelectedCode(raw);
      }
    } catch {
      // ignore
    }
  }, [jurisdictions]);

  const current = useMemo(
    () => jurisdictions.find((j) => j.code === selectedCode) || jurisdictions[0],
    [jurisdictions, selectedCode],
  );

  const filteredBinder = useMemo(() => {
    const q = binderFilter.trim().toLowerCase();
    return jurisdictions.filter((j) => {
      if (clearanceOnly && !j.clearanceRequired) return false;
      if (!q) return true;
      return (
        j.name.toLowerCase().includes(q) ||
        j.code.toLowerCase().includes(q) ||
        j.agency.toLowerCase().includes(q)
      );
    });
  }, [jurisdictions, binderFilter, clearanceOnly]);

  const nameVal = companyName.trim() || (es ? '[NOMBRE LEGAL DE LA EMPRESA]' : '[LEGAL BUSINESS NAME]');
  const einVal = ein.trim() || '[XX-XXXXXXX]';
  const dateVal = closeDate.trim() || (es ? '[AAAA-MM-DD]' : '[YYYY-MM-DD]');
  const addrVal = address.trim() || (es ? '[DIRECCIÓN POSTAL DE LA EMPRESA]' : '[BUSINESS MAILING ADDRESS]');
  const signerVal = signerName.trim() || (es ? '[NOMBRE DEL FIRMANTE AUTORIZADO]' : '[AUTHORIZED SIGNER NAME]');
  const titleVal = signerTitle.trim() || (es ? '[CARGO]' : '[TITLE]');
  const entityLabel =
    es && entityType === 'Corporation'
      ? 'Corporación'
      : es && entityType === 'Nonprofit'
        ? 'Organización sin fines de lucro'
        : es && entityType === 'Foreign Entity'
          ? 'Entidad foránea'
          : entityType;

  const templates = useMemo(() => {
    if (es) {
      return [
        {
          id: 'consent',
          num: '01',
          title: 'Consentimiento Escrito de Disolución (Socios / Accionistas)',
          note: 'Conserva este documento firmado en tus registros internos y junto con la declaración final.',
          body: `CONSENTIMIENTO ESCRITO PARA DISOLVER ${nameVal.toUpperCase()}

Jurisdicción de registro: ${current.name} (${current.code})
Tipo de entidad: ${entityLabel}
Fecha efectiva prevista: ${dateVal}

Por medio del presente documento, los socios, gerentes o accionistas abajo firmantes de ${nameVal}, actuando conforme al acuerdo operativo o los estatutos vigentes de la entidad y a la ley aplicable en ${current.name}, adoptan las siguientes resoluciones:

1. APROBACIÓN DE DISOLUCIÓN: Se aprueba la disolución voluntaria y el cierre ordenado de operaciones de ${nameVal} con fecha prevista ${dateVal}.
2. AUTORIZACIÓN DE PRESENTACIÓN: Se autoriza a ${signerVal} (${titleVal}) a preparar, firmar y presentar los documentos oficiales de disolución o cancelación ante ${current.agency}, solicitar cualquier liquidación fiscal requerida y cerrar las cuentas fiscales, laborales y licencias locales aplicables.
3. LIQUIDACIÓN DE OBLIGACIONES: Antes de distribuir activos remanentes, la entidad pagará o reservará fondos para obligaciones conocidas, impuestos finales y reclamos válidos conforme a la ley estatal.

Firmado por: ___________________________________
Nombre: ${signerVal}
Cargo: ${titleVal}
Fecha: ${dateVal}`,
        },
        {
          id: 'creditor',
          num: '02',
          title: 'Carta de Aviso de Cierre a Acreedores y Proveedores',
          note: 'Envía este aviso por correo verificable y guarda copias de recibo conforme a los plazos de tu estado.',
          body: `AVISO DE DISOLUCIÓN Y CIERRE DE OPERACIONES

Fecha: ${dateVal}
De: ${nameVal}
Dirección de contacto para reclamos: ${addrVal}

Estimado acreedor o proveedor:

Le notificamos que ${nameVal} (registrada en ${current.name}) está iniciando su disolución voluntaria y cierre ordenado de operaciones.

Si mantiene un saldo pendiente o reclamo contra ${nameVal}, por favor envíe una relación escrita con facturas de respaldo y monto exacto a la siguiente dirección:

${nameVal}
Attn: ${signerVal}
${addrVal}

Por favor incluya su razón social, número de factura, fecha y dirección de respuesta. Confirme en el manual de ${current.name} el plazo legal mínimo para presentar reclamos aplicable a su tipo de entidad antes de enviar este aviso.

Atentamente,
${signerVal}
${titleVal}, ${nameVal}`,
        },
        {
          id: 'employee',
          num: '03',
          title: 'Aviso de Separación y Lista Final para Empleados / Contratistas',
          note: 'Confirma reglas estatales de pago final y requisitos de la Ley WARN si corresponde a tu plantilla.',
          body: `AVISO DE CIERRE DE OPERACIONES Y PAGO FINAL

Fecha: ${dateVal}
Empresa: ${nameVal}
Contacto administrativo: ${signerVal} (${addrVal})

Por medio de la presente notificamos que ${nameVal} cesará operaciones el ${dateVal}.

Puntos clave de cierre laboral:
- Pago final: Se procesará conforme a los plazos obligatorios de nómina final del estado de ${current.name}.
- Formularios fiscales (W-2 / 1099): Confirme su dirección postal actual por escrito para el envío de sus formularios anuales de cierre.
- Beneficios y cuentas: Revise las notificaciones de continuidad de seguro médico (COBRA o equivalente estatal) y devuelva cualquier equipo de la empresa antes de la fecha indicada.

Para dudas sobre nómina final o comprobantes fiscales, contacte a ${signerVal} en ${addrVal}.`,
        },
        {
          id: 'irs',
          num: '04',
          title: 'Carta al IRS para Cerrar la Cuenta Comercial del EIN',
          note: 'El EIN permanece asignado permanentemente a la entidad; esta carta solicita desactivar la cuenta comercial ante el IRS.',
          body: `SOLICITUD DE CIERRE DE CUENTA COMERCIAL ANTE EL IRS

Fecha: ${dateVal}

Internal Revenue Service
(Confirmar dirección vigente del campus del IRS en https://www.irs.gov/businesses/small-businesses-self-employed/closing-a-business antes de enviar por correo)

Asunto: Solicitud de cierre de cuenta comercial — EIN ${einVal}

Estimado Servicio de Impuestos Internos:

Por medio de la presente solicito el cierre de la cuenta comercial asociada a la siguiente entidad, la cual ha cesado operaciones y está completando su disolución en ${current.name}:

- Nombre legal completo de la entidad: ${nameVal}
- Número de Identificación del Empleador (EIN): ${einVal}
- Dirección comercial registrada: ${addrVal}
- Motivo del cierre: Disolución voluntaria y cese definitivo de operaciones con fecha ${dateVal}

Confirmo que las declaraciones federales finales aplicables se han presentado o se están presentando conforme a las instrucciones del IRS (incluyendo el Formulario 966 si aplica a corporaciones). Adjunto copia de la carta de asignación de EIN si está disponible.

Atentamente,

___________________________________
${signerVal}
${titleVal}
${nameVal}`,
        },
        {
          id: 'post-close',
          num: '05',
          title: 'Lista de Control Post-Disolución y Retención de Archivos',
          note: 'Úsala después de recibir confirmación oficial de disolución estatal.',
          body: `LISTA DE CONTROL POST-DISOLUCIÓN — ${nameVal} (${current.code})

[ ] 1. Recibir y archivar el Certificado de Disolución / Cancelación oficial de ${current.agency}.
[ ] 2. Cancelar licencias comerciales locales, permisos municipales y nombres comerciales (DBA) en la ciudad o condado.
[ ] 3. Cerrar cuentas estatales de impuestos sobre ventas, retenciones de nómina y seguro de desempleo (SUTA).
[ ] 4. Presentar declaraciones finales federales y estatales (y Formulario 966 para corporaciones dentro del plazo del IRS).
[ ] 5. Enviar la carta de cierre de cuenta comercial al IRS (recordando que el EIN permanece asignado).
[ ] 6. Liquidar cobros pendientes en Stripe / procesadores de pago y cerrar cuentas bancarias empresariales tras despejar pagos y reembolsos.
[ ] 7. Cancelar suscripciones recurrentes, alojamiento y renovaciones automáticas; conservar respaldo de facturas y libros contables.
[ ] 8. Confirmar cuándo permite ${current.name} dar de baja al agente registrado (no cancelar antes de recibir el acuse oficial si el estado exige notificación).
[ ] 9. Archivar resoluciones firmadas, comprobantes de envío, declaraciones finales y acuses gubernamentales en almacenamiento seguro.`,
        },
      ];
    }

    return [
      {
        id: 'consent',
        num: '01',
        title: 'Member / Shareholder Written Consent to Dissolve',
        note: 'Sign and retain this resolution in your company records alongside your final tax returns.',
        body: `WRITTEN CONSENT TO DISSOLVE ${nameVal.toUpperCase()}

Jurisdiction of Formation / Registration: ${current.name} (${current.code})
Entity Type: ${entityLabel}
Target Effective Date: ${dateVal}

The undersigned members, managers, or shareholders of ${nameVal}, acting pursuant to the company's governing agreement or bylaws and applicable ${current.name} law, hereby adopt the following resolutions:

1. APPROVAL OF DISSOLUTION: The voluntary dissolution and winding up of ${nameVal} is hereby approved, effective on or about ${dateVal}.
2. FILING AUTHORIZATION: ${signerVal} (${titleVal}) is authorized and directed to prepare, sign, and submit the required dissolution or cancellation filings with the ${current.agency}, request any required tax clearance, and close applicable state, local, and federal business accounts.
3. WINDING UP: Prior to any final distribution of remaining assets, the company shall pay or make reasonable provision for known debts, final taxes, and statutory claims in accordance with applicable law.

Signature: ___________________________________
Printed Name: ${signerVal}
Title: ${titleVal}
Date: ${dateVal}`,
      },
      {
        id: 'creditor',
        num: '02',
        title: 'Creditor & Vendor Wind-Down Notice Letter',
        note: 'Send via trackable mail and verify your state statutory claim-notice window before finalizing.',
        body: `NOTICE OF DISSOLUTION AND WINDING UP

Date: ${dateVal}
From: ${nameVal}
Address for Written Claims: ${addrVal}

Dear Creditor or Vendor:

Please take notice that ${nameVal} (a ${current.name} ${entityLabel}) has elected to dissolve and wind up its business affairs.

If you hold an unpaid invoice or claim against ${nameVal}, please submit a written statement with supporting invoices and exact balance due to:

${nameVal}
Attn: ${signerVal}
${addrVal}

Please include your legal name, invoice numbers, dates of service, and return contact information. Confirm the statutory claim submission deadline for ${current.name} in the state manual before mailing this notice.

Sincerely,
${signerVal}
${titleVal}, ${nameVal}`,
      },
      {
        id: 'employee',
        num: '03',
        title: 'Employee & Contractor Final Separation Notice',
        note: 'Check state final-paycheck timing rules and federal/state WARN Act thresholds where applicable.',
        body: `NOTICE OF BUSINESS CLOSURE AND FINAL PAYROLL DETAILS

Date: ${dateVal}
Company: ${nameVal}
Administrative Contact: ${signerVal} (${addrVal})

This notice confirms that ${nameVal} will conclude operations effective ${dateVal}.

Key closeout items:
- Final Wages: Final pay will be issued according to mandatory ${current.name} final-paycheck timing rules.
- Tax Forms (W-2 / 1099): Please confirm your current mailing address in writing so year-end tax statements reach you without delay.
- Benefits & Property: Review any health-coverage continuation notices (COBRA or state equivalent) and return company equipment or credentials by your final day.

For payroll or tax-form questions after closure, contact ${signerVal} at ${addrVal}.`,
      },
      {
        id: 'irs',
        num: '04',
        title: 'IRS Business Account Closure Letter',
        note: 'The IRS cannot delete an assigned EIN; this letter requests deactivation of the IRS business account.',
        body: `REQUEST TO CLOSE IRS BUSINESS ACCOUNT

Date: ${dateVal}

Internal Revenue Service
(Verify the current IRS mailing address at https://www.irs.gov/businesses/small-businesses-self-employed/closing-a-business before mailing)

Re: Request to Close Business Account — EIN ${einVal}

To Whom It May Concern:

Please close the IRS business account for the entity listed below, which has ceased operations and is dissolving in ${current.name}:

- Complete Legal Name of Business: ${nameVal}
- Employer Identification Number (EIN): ${einVal}
- Business Mailing Address: ${addrVal}
- Reason for Closing Account: Voluntary dissolution and permanent cessation of business operations effective ${dateVal}

All required final federal tax returns have been filed or are being submitted in accordance with IRS instructions (including Form 966 where applicable for corporations). A copy of the original EIN assignment notice is enclosed if available.

Sincerely,

___________________________________
${signerVal}
${titleVal}
${nameVal}`,
      },
      {
        id: 'post-close',
        num: '05',
        title: 'Post-Dissolution Account & Record-Retention Checklist',
        note: 'Complete after receiving your official state dissolution confirmation.',
        body: `POST-DISSOLUTION CLOSEOUT TRACKER — ${nameVal} (${current.code})

[ ] 1. Receive and archive the official stamped Certificate of Dissolution / Cancellation from the ${current.agency}.
[ ] 2. Cancel city and county business licenses, local tax accounts, and DBA / trade names.
[ ] 3. Close state sales tax, payroll withholding, and unemployment insurance (SUTA) accounts so zero-returns stop.
[ ] 4. File final federal and state income/franchise tax returns (plus IRS Form 966 for corporations within the IRS deadline).
[ ] 5. Mail the IRS business account closure letter (noting the EIN remains permanently assigned to the entity).
[ ] 6. Clear pending payouts, disputes, or refunds in Stripe / merchant accounts, then close business bank accounts.
[ ] 7. Cancel recurring software, hosting, insurance policies, and vendor auto-renewals after exporting billing history.
[ ] 8. Confirm when ${current.name} allows releasing your registered agent (do not cancel before official approval if notices are pending).
[ ] 9. Archive signed resolutions, agency receipts, proof of creditor notices, and final tax returns in durable storage.`,
      },
    ];
  }, [es, nameVal, einVal, dateVal, addrVal, signerVal, titleVal, entityLabel, current]);

  const copyTemplate = async (id: string, body: string) => {
    try {
      await navigator.clipboard.writeText(body);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // fallback
    }
  };

  const statesBase = es ? '/es/states' : '/states';
  const printBase = es ? '/es/print' : '/print';

  return (
    <div className="space-y-12">
      {/* 1. Business Details & Jurisdiction Binder Card */}
      <section className="no-print border-2 border-ink bg-sheet p-6 shadow-arch sm:p-8">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-ink pb-4">
          <h2 className="text-2xl font-bold tracking-tight text-ink">
            {es ? '1. Configura tu jurisdicción y datos de cierre' : '1. Configure your jurisdiction & closeout details'}
          </h2>
          <span className="font-mono text-xs text-muted">
            {es ? 'Los datos permanecen solo en tu navegador' : 'Stays 100% local in your browser'}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
              {es ? 'Estado / Jurisdicción' : 'State / Jurisdiction'}
            </span>
            <select
              value={selectedCode}
              onChange={(e) => setSelectedCode(e.target.value)}
              className="mt-1.5 w-full border-2 border-ink bg-paper px-3 py-2.5 text-sm font-semibold text-ink"
            >
              {jurisdictions.map((j) => (
                <option key={j.code} value={j.code}>
                  {j.name} ({j.code})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
              {es ? 'Tipo de entidad' : 'Entity type'}
            </span>
            <select
              value={entityType}
              onChange={(e) => setEntityType(e.target.value as typeof entityType)}
              className="mt-1.5 w-full border-2 border-ink bg-paper px-3 py-2.5 text-sm font-semibold text-ink"
            >
              <option value="LLC">LLC</option>
              <option value="Corporation">{es ? 'Corporación' : 'Corporation'}</option>
              <option value="Nonprofit">{es ? 'Sin fines de lucro' : 'Nonprofit'}</option>
              <option value="Foreign Entity">{es ? 'Entidad foránea' : 'Foreign Entity'}</option>
            </select>
          </label>

          <label className="block">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
              {es ? 'Fecha efectiva prevista' : 'Target closeout date'}
            </span>
            <input
              type="date"
              value={closeDate}
              onChange={(e) => setCloseDate(e.target.value)}
              className="mt-1.5 w-full border-2 border-ink bg-paper px-3 py-2 text-sm text-ink"
            />
          </label>

          <label className="block">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
              {es ? 'Nombre legal de la empresa' : 'Legal business name'}
            </span>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder={es ? 'Ej. Acme Ventures LLC' : 'e.g. Acme Ventures LLC'}
              className="mt-1.5 w-full border-2 border-ink bg-paper px-3 py-2 text-sm text-ink"
            />
          </label>

          <label className="block">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
              EIN ({es ? 'opcional' : 'optional'})
            </span>
            <input
              type="text"
              value={ein}
              onChange={(e) => setEin(e.target.value)}
              placeholder="12-3456789"
              className="mt-1.5 w-full border-2 border-ink bg-paper px-3 py-2 font-mono text-sm text-ink"
            />
          </label>

          <label className="block">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
              {es ? 'Firmante autorizado' : 'Authorized signer'}
            </span>
            <input
              type="text"
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              placeholder={es ? 'Nombre completo' : 'Full name'}
              className="mt-1.5 w-full border-2 border-ink bg-paper px-3 py-2 text-sm text-ink"
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
              {es ? 'Dirección postal de contacto' : 'Business mailing address'}
            </span>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={es ? 'Calle, Ciudad, Estado, Código Postal' : 'Street, City, State, ZIP'}
              className="mt-1.5 w-full border-2 border-ink bg-paper px-3 py-2 text-sm text-ink"
            />
          </label>

          <label className="block">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
              {es ? 'Cargo del firmante' : 'Signer title'}
            </span>
            <input
              type="text"
              value={signerTitle}
              onChange={(e) => setSignerTitle(e.target.value)}
              className="mt-1.5 w-full border-2 border-ink bg-paper px-3 py-2 text-sm text-ink"
            />
          </label>
        </div>

        {/* Selected State Quick Packet Links */}
        <div className="mt-6 border-2 border-ink bg-paper p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="step-stamp step-stamp-crimson">{current.code}</span>
                <h3 className="text-lg font-bold text-ink">{current.name}</h3>
              </div>
              <p className="mt-1 text-xs text-muted">
                {current.agency} · LLC: <strong className="font-mono text-ink">{money(current.llcFee, locale)}</strong> · Corp:{' '}
                <strong className="font-mono text-ink">{money(current.corpFee, locale)}</strong> ·{' '}
                {es ? 'Liquidación fiscal:' : 'Tax clearance:'} <strong className="text-ink">{current.clearanceLabel}</strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <a href={`${printBase}/${current.slug}/`} className="arch-btn-primary text-xs">
                {es ? 'Abrir Hoja Imprimible (Carta EE. UU.) →' : 'Open Printable Sheet (US Letter) →'}
              </a>
              <a href={`${statesBase}/${current.slug}/`} className="arch-btn-secondary text-xs">
                {es ? 'Manual completo →' : 'Full State Manual →'}
              </a>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-4 border-t border-rule pt-3 text-xs">
            {current.llcUrl && (
              <a href={current.llcUrl} target="_blank" rel="noopener" className="font-semibold text-slatebrand underline hover:text-crimson">
                LLC: {current.llcForm} ↗
              </a>
            )}
            {current.corpUrl && (
              <a href={current.corpUrl} target="_blank" rel="noopener" className="font-semibold text-slatebrand underline hover:text-crimson">
                Corp: {current.corpForm} ↗
              </a>
            )}
            <a href={es ? '/es/cities/' : '/cities/'} className="font-semibold text-slatebrand underline hover:text-crimson">
              {es ? 'Buscar ciudad / condado →' : 'Look up city / county permits →'}
            </a>
          </div>
        </div>
      </section>

      {/* 2. Copy-Ready & Printable Templates */}
      <section className="space-y-6">
        <div className="no-print flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-ink">
              {es ? '2. Plantillas listas para copiar e imprimir' : '2. Ready-to-copy & printable closeout templates'}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {es
                ? 'Cada plantilla se actualiza automáticamente con los datos de tu empresa. Revisa antes de firmar o enviar.'
                : 'Every template auto-fills from your details above. Review against your state manual before signing or mailing.'}
            </p>
          </div>
          <button type="button" onClick={() => window.print()} className="arch-btn-ink text-xs">
            {es ? 'Imprimir paquete completo' : 'Print Full Template Pack'}
          </button>
        </div>

        <div className="space-y-6">
          {templates.map((tpl) => (
            <div key={tpl.id} className="template-card border-2 border-ink bg-sheet p-6">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-3 border-b border-rule pb-3">
                <div className="flex items-start gap-3">
                  <span className="step-stamp shrink-0">{tpl.num}</span>
                  <div>
                    <h3 className="text-lg font-bold text-ink">{tpl.title}</h3>
                    <p className="mt-0.5 text-xs text-muted">{tpl.note}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyTemplate(tpl.id, tpl.body)}
                  className="no-print border-2 border-ink bg-paper px-3 py-1.5 font-mono text-xs font-bold text-ink transition hover:bg-ink hover:text-white"
                >
                  {copiedId === tpl.id
                    ? es
                      ? 'Copiado ✓'
                      : 'Copied ✓'
                    : es
                      ? 'Copiar texto'
                      : 'Copy text'}
                </button>
              </div>
              <pre className="whitespace-pre-wrap break-words bg-paper p-4 font-mono text-xs leading-relaxed text-ink">{tpl.body}</pre>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Multi-State & Advisor Pass Binder Directory */}
      {mode === 'advisor-pass' && (
        <section className="no-print space-y-6 border-t-2 border-ink pt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-ink">
                {es
                  ? `3. Carpeta imprimible de ${jurisdictions.length} jurisdicciones`
                  : `3. Printable binder index (${jurisdictions.length} jurisdictions)`}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {es
                  ? 'Orden recomendado para cierres multiestado: presenta primero los retiros foráneos mientras la entidad conserva buen estatus, y disuelve el estado de origen al final.'
                  : 'Multi-state sequence rule: file foreign withdrawals first while your entity remains in good standing, then dissolve the domestic home state last.'}
              </p>
            </div>
            <a href="/compare/" className="arch-btn-secondary text-xs">
              {es ? 'Comparar estados lado a lado →' : 'Side-by-side state comparison →'}
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-4 border-2 border-ink bg-sheet p-4">
            <input
              type="search"
              value={binderFilter}
              onChange={(e) => setBinderFilter(e.target.value)}
              placeholder={es ? 'Filtrar por estado, código o agencia…' : 'Filter by state, code, or agency…'}
              className="min-w-[240px] flex-1 border-2 border-ink bg-paper px-3 py-2 text-sm text-ink"
            />
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={clearanceOnly}
                onChange={(e) => setClearanceOnly(e.target.checked)}
                className="h-4 w-4 accent-crimson"
              />
              {es ? 'Solo con liquidación fiscal' : 'Tax clearance required only'}
            </label>
            <span className="font-mono text-xs text-muted">
              {filteredBinder.length} / {jurisdictions.length}
            </span>
          </div>

          <div className="overflow-x-auto border-2 border-ink bg-sheet">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-ink bg-paper font-mono text-[11px] uppercase tracking-wider text-muted">
                  <th className="p-3">{es ? 'Jurisdicción' : 'Jurisdiction'}</th>
                  <th className="p-3">LLC</th>
                  <th className="p-3">Corp</th>
                  <th className="p-3">{es ? 'Liquidación fiscal' : 'Tax gate'}</th>
                  <th className="p-3">{es ? 'Hoja Carta' : 'Print Sheet'}</th>
                  <th className="p-3">{es ? 'Manual' : 'Manual'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {filteredBinder.map((j) => (
                  <tr key={j.code} className="hover:bg-paper/70">
                    <td className="p-3 font-semibold text-ink">
                      <span className="mr-2 font-mono text-xs text-muted">{j.code}</span>
                      {j.name}
                    </td>
                    <td className="p-3 font-mono text-ink">{money(j.llcFee, locale)}</td>
                    <td className="p-3 font-mono text-ink">{money(j.corpFee, locale)}</td>
                    <td className="p-3 text-xs text-muted">{j.clearanceLabel}</td>
                    <td className="p-3">
                      <a
                        href={`${printBase}/${j.slug}/`}
                        className="font-mono text-xs font-bold text-crimson underline hover:text-ink"
                      >
                        {es ? 'Imprimir →' : 'Print →'}
                      </a>
                    </td>
                    <td className="p-3">
                      <a
                        href={`${statesBase}/${j.slug}/`}
                        className="font-mono text-xs font-semibold text-slatebrand underline hover:text-crimson"
                      >
                        {es ? 'Abrir →' : 'Open →'}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
