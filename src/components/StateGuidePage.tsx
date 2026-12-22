import React from 'react';
import { money } from '../lib/data/money';
import type { GuideView } from '../lib/data/state-view';
import { type GuideTranslations, t } from '../lib/guide-translations';
import { ANNOTATED_FORMS } from '../lib/annotated-forms';
import { forPlace, inPlace, ofPlace } from '../lib/place-grammar';

export interface StateGuidePageProps {
  view: GuideView;
  translations: GuideTranslations;
  guidesBasePath: string;
  statesBasePath: string;
  alternateLangUrl: string;
}

export function StateGuidePage({
  view,
  translations,
  guidesBasePath,
  statesBasePath,
  alternateLangUrl,
}: StateGuidePageProps) {
  const { state, guideCheckoutUrl, difficultyScale, guideContents, costCategories, pros, cons, relatedStates } = view;
  const es = translations.locale === 'es';
  const rootPath = es ? '/es' : '';
  const annotated = ANNOTATED_FORMS[state.code];
  const placeVars = {
    state: state.name,
    agency: state.agency,
    inState: inPlace(state.code, state.name, translations.locale),
    forState: forPlace(state.code, state.name, translations.locale),
    ofState: ofPlace(state.code, state.name, translations.locale),
  };

  return (
    <div className="min-h-screen bg-paper text-ink font-sans antialiased">
      {/* Architectural Sticky Header — contains visible Stripe href even with JS disabled */}
      <header className="sticky top-0 z-50 border-b-2 border-ink bg-paper/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href={`${rootPath}/`} className="flex min-w-0 items-center gap-2.5 text-base font-bold tracking-tight text-ink sm:text-lg">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink bg-ink font-mono text-xs font-bold text-white">SA</span>
            <span className="truncate">{translations.brandName}</span>
          </a>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <a
              href={alternateLangUrl}
              rel="alternate"
              hrefLang={es ? 'en' : 'es'}
              lang={es ? 'en' : 'es'}
              className="inline-flex min-h-[42px] items-center border-2 border-ink bg-sheet px-3 font-mono text-xs font-bold text-ink hover:bg-ink hover:text-white"
            >
              {es ? 'EN' : 'ES'}
            </a>
            <a
              href={guideCheckoutUrl}
              className="inline-flex min-h-[42px] items-center border-2 border-ink bg-crimson px-3.5 py-2 text-xs font-bold text-white shadow-arch-sm transition hover:bg-crimsonhover sm:px-4 sm:text-sm"
            >
              {translations.buyNow}
            </a>
          </div>
        </div>
      </header>

      <main className="px-4 py-12 sm:px-6 lg:py-16">
        <div className="mx-auto max-w-5xl space-y-16">
          {/* HERO — Single Audubon Illustration (no 2-box clutter) + Bullets Underneath */}
          <section className="border-b-2 border-ink pb-14">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
              <div>
                <a href={`${statesBasePath}/`} className="hover:text-ink hover:underline">{translations.allStates}</a>
                <span className="mx-2">/</span>
                <a href={`${statesBasePath}/${state.slug}/`} className="hover:text-ink hover:underline">{state.name}</a>
                <span className="mx-2">/</span>
                <span className="font-semibold text-ink">{translations.heroBadge}</span>
              </div>
              <span className="font-mono text-xs text-muted">{state.freshness}</span>
            </div>

            <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:items-center">
              <div>
                <div className="mb-4 flex items-center gap-2.5">
                  <span className="step-stamp step-stamp-crimson">{state.code}</span>
                  <span className="border border-ink bg-sheet px-2.5 py-1 font-mono text-xs font-bold uppercase tracking-wider text-ink">
                    {translations.heroBadge}
                  </span>
                </div>

                <h1 className="text-3xl font-bold leading-tight tracking-tight text-ink sm:text-5xl">
                  {t(translations, 'heroTitleTemplate', placeVars)}
                </h1>

                <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
                  {t(translations, 'heroSubheadTemplate', placeVars)}
                </p>

                {/* The free manual owns the "how to dissolve" question. Send those readers there before the price. */}
                <div className="mt-6 border-l-4 border-slatebrand bg-tintslate px-5 py-4 text-sm leading-relaxed text-ink">
                  <p>{t(translations, 'freeManualPrompt', placeVars)}</p>
                  <a href={`${statesBasePath}/${state.slug}/`} className="mt-1 inline-flex min-h-[44px] items-center font-bold text-slatebrand underline underline-offset-4 hover:text-crimson">
                    {t(translations, 'freeManualLink', placeVars)}
                  </a>
                </div>

                <div className="mt-6 border-2 border-ink bg-sheet p-6 shadow-arch">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div>
                      <span className="font-mono text-4xl font-bold text-ink">$49</span>
                      <span className="ml-2 text-sm text-muted">{translations.heroPriceNote}</span>
                    </div>
                  </div>
                  <a href={guideCheckoutUrl} className="arch-btn-primary mt-5 w-full">
                    {t(translations, 'heroCheckoutLabel', placeVars)}
                  </a>
                  <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                    <a href={`${rootPath}/print/${state.slug}/`} className="font-semibold text-muted underline underline-offset-4 hover:text-ink">
                      {translations.heroPrintLink}
                    </a>
                  </div>
                </div>
              </div>

              {/* Single Locked Style A Audubon Hero Illustration */}
              <div className="flex justify-center">
                <img
                  src="/images/birds/01-contract.webp"
                  alt=""
                  width={960}
                  height={640}
                  className="audubon-art w-full max-w-md"
                />
              </div>
            </div>

            {/* Verified Filing Snapshot Strip Directly Below Hero */}
            <aside className="mt-8 border-2 border-ink bg-sheet px-5 py-4 text-sm leading-relaxed text-ink shadow-arch-sm" data-editorial-authorship="true">
              <p>
                <strong>{translations.authorshipLead}</strong>{' '}
                {translations.authorshipEditor}{' '}
                {state.verifiedAt && (
                  <>
                    {t(translations, 'authorshipVerified', { date: state.verifiedAt, agency: state.agency })}{' '}
                  </>
                )}
                {translations.authorshipGuidance}{' '}
                <span className="inline">
                  <a href={`${rootPath}/editorial/`} className="font-semibold text-slatebrand underline hover:text-crimson">
                    {translations.footerEditorialPolicy}
                  </a>
                  {' · '}
                  <a href={`${rootPath}/editorial-standards/`} className="font-semibold text-slatebrand underline hover:text-crimson">
                    {translations.footerEditorial}
                  </a>
                  {' · '}
                  <a href={`${rootPath}/about/`} className="font-semibold text-slatebrand underline hover:text-crimson">
                    {translations.authorshipAbout}
                  </a>
                  {' · '}
                  <a href="mailto:apollostreetcompany@gmail.com" className="break-all font-semibold text-slatebrand underline hover:text-crimson">
                    apollostreetcompany@gmail.com
                  </a>
                </span>
              </p>
            </aside>

            <div className="mt-8 border-2 border-ink bg-sheet">
              <div className="border-b-2 border-ink bg-paper px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-muted">
                {translations.quickFactsTitle} · {state.agency}
              </div>
              <div className="grid grid-cols-2 divide-y divide-rule md:grid-cols-4 md:divide-x md:divide-y-0">
                <div className="p-5">
                  <div className="font-mono text-[11px] font-bold uppercase text-muted">{translations.llcFee}</div>
                  <div className="mt-1 font-mono text-xl font-bold text-ink">{money(state.entities.llc.fee, translations.locale)}</div>
                  {state.entities.llc.formUrl && (
                    <a href={state.entities.llc.formUrl} target="_blank" rel="noopener" className="mt-2 inline-block text-xs font-semibold text-slatebrand underline hover:text-crimson">
                      {state.entities.llc.formNumber || state.entities.llc.formName} ↗
                    </a>
                  )}
                </div>
                <div className="p-5">
                  <div className="font-mono text-[11px] font-bold uppercase text-muted">{translations.corpFee}</div>
                  <div className="mt-1 font-mono text-xl font-bold text-ink">{money(state.entities.corporation.fee, translations.locale)}</div>
                  {state.entities.corporation.formUrl && (
                    <a href={state.entities.corporation.formUrl} target="_blank" rel="noopener" className="mt-2 inline-block text-xs font-semibold text-slatebrand underline hover:text-crimson">
                      {state.entities.corporation.formNumber || state.entities.corporation.formName} ↗
                    </a>
                  )}
                </div>
                <div className="p-5">
                  <div className="font-mono text-[11px] font-bold uppercase text-muted">{translations.taxClearance}</div>
                  <div className="mt-1 text-sm font-bold text-ink">{state.clearanceLabel}</div>
                </div>
                <div className="p-5">
                  <div className="font-mono text-[11px] font-bold uppercase text-muted">{translations.processingTime}</div>
                  <div className="mt-1 text-sm font-bold text-ink">{state.timeline.standardProcessingDays || '—'}</div>
                </div>
              </div>
            </div>
          </section>

          {/* WHAT'S INSIDE — Clean Numbered Bullets Underneath */}
          <section>
            <div className="mb-8 max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight text-ink">{translations.contentsTitle}</h2>
              <p className="mt-2 text-base text-muted">{translations.contentsSubtitle}</p>
            </div>
            <ol className="grid gap-4 md:grid-cols-2">
              {guideContents.map((item, idx) => (
                <li key={idx} className="flex items-start gap-4 border-2 border-ink bg-sheet p-5">
                  <span className={`step-stamp shrink-0 ${item.hot ? 'step-stamp-crimson' : ''}`}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    {item.hot && (
                      <span className="mb-1 inline-block font-mono text-[11px] font-bold uppercase tracking-wider text-crimson">
                        {translations.contentsHot}
                      </span>
                    )}
                    <p className="text-sm font-semibold leading-relaxed text-ink">{item.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* ANNOTATED OFFICIAL .GOV PDF PREVIEW (CA, DE, TX, FL, NY) */}
          {annotated && (
            <section>
              <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-2xl font-bold tracking-tight text-ink">
                  {translations.annotatedTitle}
                </h2>
                <span className="border border-ink bg-sheet px-2.5 py-1 font-mono text-xs font-bold text-ink">
                  {annotated.formLabel} · {annotated.revision}
                </span>
              </div>
              <div className="border-2 border-ink bg-sheet p-5 shadow-arch sm:p-6">
                <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:items-start">
                  <figure className="border-2 border-ink bg-white">
                    <img
                      src={annotated.image}
                      alt={es ? annotated.titleEs : annotated.titleEn}
                      width={annotated.imageWidth}
                      height={annotated.imageHeight}
                      loading="lazy"
                      className="block h-auto w-full"
                    />
                  </figure>
                  <div className="space-y-3">
                    {annotated.callouts.map((c) => (
                      <div key={c.num} className="flex gap-3 border-2 border-ink bg-paper p-4">
                        <span className="step-stamp step-stamp-crimson shrink-0">{c.num}</span>
                        <p className="text-sm leading-relaxed text-ink">{es ? c.es : c.en}</p>
                      </div>
                    ))}
                    <a
                      href={annotated.pdfUrl}
                      target="_blank"
                      rel="noopener"
                      className="arch-btn-secondary mt-2 w-full"
                    >
                      {translations.annotatedOpenPdf} ({annotated.formLabel}) ↗
                    </a>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* VERIFIED FEES, TAX OBLIGATIONS & EXPEDITE TIERS */}
          <section>
            <div className="mb-8 max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight text-ink">{translations.costsTitle}</h2>
              <p className="mt-2 text-base text-muted">
                {t(translations, 'costsSubtitleTemplate', placeVars)}
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              {costCategories.map((cat) => (
                <div key={cat.name} className="border-2 border-ink bg-sheet p-6">
                  <div className="mb-4 flex items-center gap-2.5 border-b border-rule pb-3">
                    <span className="inline-block h-3 w-3 shrink-0" style={{ backgroundColor: cat.color }} />
                    <h3 className="text-base font-bold text-ink">{cat.name}</h3>
                  </div>
                  <ul className="space-y-2.5 text-sm leading-relaxed text-ink">
                    {cat.items.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="mt-1 font-mono text-xs text-muted">—</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* STRAIGHTFORWARD VS. WATCH CLOSELY */}
          {(pros.length > 0 || cons.length > 0) && (
            <section>
              <div className="mb-8 max-w-2xl">
                <h2 className="text-3xl font-bold tracking-tight text-ink">{translations.comparisonTitle}</h2>
                <p className="mt-2 text-base text-muted">
                  {t(translations, 'comparisonSubtitleTemplate', placeVars)}
                </p>
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="border-2 border-ink bg-sheet p-6">
                  <h3 className="mb-4 border-b-2 border-slatebrand pb-2 font-mono text-xs font-bold uppercase tracking-wider text-slatebrand">
                    {translations.easyLabel}
                  </h3>
                  <ul className="space-y-3 text-sm leading-relaxed text-ink">
                    {pros.map((p, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="font-mono font-bold text-slatebrand">+</span>
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="border-2 border-ink bg-tintwarn p-6">
                  <h3 className="mb-4 border-b-2 border-crimson pb-2 font-mono text-xs font-bold uppercase tracking-wider text-crimson">
                    {translations.hardLabel}
                  </h3>
                  <ul className="space-y-3 text-sm leading-relaxed text-ink">
                    {cons.map((c, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="font-mono font-bold text-crimson">!</span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}

          {/* RELATIVE FILING FRICTION COMPARISON */}
          <section>
            <div className="mb-6 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-ink">{translations.difficultyTitle}</h2>
              <p className="mt-2 text-sm text-muted">
                {t(translations, 'difficultySubtitleTemplate', placeVars)}
              </p>
            </div>
            <div className="border-2 border-ink bg-sheet p-6">
              <div className="space-y-4">
                {difficultyScale.map((entry) => {
                  const isCurrent = entry.slug === state.slug;
                  return (
                    <div key={entry.slug} className={`border p-4 ${isCurrent ? 'border-2 border-ink bg-paper' : 'border-rule bg-sheet'}`}>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div className="font-bold text-ink">
                          {entry.state}{' '}
                          <span className="font-normal text-muted">· {entry.label}</span>
                        </div>
                        <span className="font-mono text-xs font-bold text-ink">{entry.difficulty}</span>
                      </div>
                      <div className="h-2.5 w-full border border-ink bg-paper">
                        <div
                          className={isCurrent ? 'h-full bg-crimson' : 'h-full bg-ink'}
                          style={{ width: `${entry.bar}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* HONEST "WHO SHOULD SKIP THIS $49 KIT" + $1,000 AGENT HANDOFF */}
          <section className="grid gap-6 md:grid-cols-2">
            <div className="border-2 border-ink bg-sheet p-6">
              <h2 className="text-xl font-bold tracking-tight text-ink">{translations.skipTitle}</h2>
              <p className="mt-2 text-sm text-muted">{translations.skipIntro}</p>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink">
                {translations.skipBullets.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-bold text-muted">■</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col justify-between border-2 border-ink bg-paper p-6">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-ink">{translations.agentTitle}</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted">{translations.agentBody}</p>
              </div>
              <div className="mt-6 space-y-3">
                <a href={`${rootPath}/shutdown-agent/`} className="arch-btn-ink w-full">
                  {translations.agentCta}
                </a>
                <a href={`${rootPath}/pricing/#advisor-pass`} className="block text-center text-xs font-semibold text-slatebrand underline hover:text-crimson">
                  {translations.advisorLink}
                </a>
              </div>
            </div>
          </section>

          {/* FINAL ARCHITECTURAL CHECKOUT CALLOUT */}
          <section className="border-2 border-ink bg-ink p-8 text-white shadow-arch-crimson sm:p-10">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight">
                {t(translations, 'ctaTitleTemplate', placeVars)}
              </h2>
              <p className="mt-3 text-base text-rule">{translations.ctaSubtitle}</p>
              <a
                href={guideCheckoutUrl}
                className="mt-7 inline-flex min-h-[54px] items-center justify-center border-2 border-white bg-crimson px-8 py-4 text-base font-bold text-white transition hover:bg-crimsonhover"
              >
                {translations.ctaBuyButton}
              </a>
              <p className="mt-4 text-xs text-rule">{translations.ctaFinePrint}</p>
            </div>
          </section>

          {/* RELATED STATES */}
          <section>
            <h2 className="mb-5 font-mono text-xs font-bold uppercase tracking-wider text-muted">
              {translations.relatedTitle}
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
              {relatedStates.map((rel) => (
                <a
                  key={rel.code}
                  href={`${guidesBasePath}/${rel.slug}/`}
                  className="group border-2 border-ink bg-sheet p-4 transition hover:shadow-arch-sm"
                >
                  <div className="font-mono text-lg font-bold text-ink group-hover:text-crimson">{rel.code}</div>
                  <div className="mt-1 truncate text-xs font-medium text-muted group-hover:text-ink">{rel.name}</div>
                </a>
              ))}
            </div>
          </section>
        </div>
      </main>

      {/* CLEAN FOOTER WITH SINGLE LEGAL-INFO NOTICE & PRIVACY/SUPPORT LINKS */}
      <footer className="mt-16 border-t-2 border-ink bg-sheet px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-6 text-sm">
            <div className="flex flex-wrap gap-x-6 gap-y-2 font-semibold">
              <a href={`${statesBasePath}/${state.slug}/`} className="text-slatebrand hover:text-crimson hover:underline">
                {t(translations, 'viewFreeGuide', placeVars)}
              </a>
              <a href={state.website} target="_blank" rel="noopener" className="text-slatebrand hover:text-crimson hover:underline">
                {translations.officialWebsite}
              </a>
              <a href={`${statesBasePath}/`} className="text-muted hover:text-ink hover:underline">
                {translations.allStates}
              </a>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
              <a href={`${rootPath}/editorial/`} className="hover:text-ink hover:underline">{translations.footerEditorialPolicy}</a>
              <a href={`${rootPath}/editorial-standards/`} className="hover:text-ink hover:underline">{translations.footerEditorial}</a>
              <a href={`${rootPath}/terms/`} className="hover:text-ink hover:underline">{translations.footerTerms}</a>
              <a href={`${rootPath}/privacy/`} className="hover:text-ink hover:underline">{translations.footerPrivacy}</a>
              <a href={`${rootPath}/privacy/#posthog-choice`} className="hover:text-ink hover:underline">{translations.footerPosthog}</a>
              <a href={`${rootPath}/disclaimer/`} className="hover:text-ink hover:underline">{translations.footerDisclaimer}</a>
              <a href="mailto:apollostreetcompany@gmail.com" className="hover:text-ink hover:underline">{translations.footerSupport}</a>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-muted">
            {t(translations, 'footerDisclaimerTemplate', { state: state.name, agency: state.agency })}
          </p>
          <p className="font-mono text-xs text-muted">{translations.footerRights}</p>
        </div>
      </footer>
    </div>
  );
}
