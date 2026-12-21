# Shutdown Assistant Brand & Design System

Locked after four interactive TasteLab design rounds across English and Spanish viewports (`390px` mobile, `1280px` desktop, and US Letter print).

## 1. Design Thesis

**IKEA Business-Shutdown Instruction Manual meets Audubon Field-Guide Precision.**

Closing a business is bureaucratic, stressful, and easy to botch. The visual system removes anxiety through generous physical whitespace, sharp architectural geometry, numbered step sequencing, and calm, plainspoken instruction — never SaaS gradients, rounded-pill noise, or legal-caution alarmism.

## 2. Color Tokens

| Token | Hex | Role |
|---|---|---|
| `--paper` / `brand-paper` | `#FCFBF7` | Primary warm-ivory page canvas |
| `--sheet` / `brand-sheet` | `#FFFFFF` | High-contrast specification sheets, form cards, tables |
| `--ink` / `brand-ink` | `#151515` | Carbon ink for headings, body text, and `2px` architectural borders |
| `--muted` / `brand-muted` | `#525252` | Secondary labels, helper text, agency metadata (WCAG AA on `#FCFBF7` and `#FFFFFF`) |
| `--rule` / `brand-rule` | `#D6D1C7` | Hairline dividers and table rules |
| `--slate` / `brand-slate` | `#2E5378` | Blueprint slate for official agency links, informational rules, interactive hover states |
| `--crimson` / `brand-crimson` | `#B8292F` | Stamp crimson reserved strictly for primary actions, active state stamps, and verified traps/callouts |
| `--tint-warn` | `#FDF2F2` | Subtle crimson paper wash for verified state traps and annotated PDF callouts |
| `--tint-slate` | `#F1F5F9` | Subtle blueprint tint for quick-answer / federal closeout strips |

## 3. Strict 2-Font System (Self-Hosted)

No third typeface, no decorative display serifs, no external Google Fonts requests.

- **Body & Display Sans:** `IBM Plex Sans` (`/fonts/ibm-plex-sans.woff2`, variable `100 700`, OFL). Used for headings (`letter-spacing: -0.03em` to `-0.045em`), body (`>= 16px`, `line-height: 1.6`), buttons, and checklists.
- **Technical Monospace:** `IBM Plex Mono` (`/fonts/ibm-plex-mono.woff2`, `600`, OFL, `font-variant-numeric: tabular-nums`). Reserved strictly for step stamps (`01`, `02`, `03`, `04`), state codes (`CA`, `DE`), official form numbers (`LLC-4/7`, `05-359`), fees (`$0`, `$49`, `$224`), and verification dates (`2026-12-17`).

## 4. Architectural Geometry & Spacing

- **Sharp `0px` square boxes:** Every container, button, callout, badge, and map frame uses `border-radius: 0`. Structural panels use `2px solid #151515`; secondary rows and dividers use `1px solid #D6D1C7`.
- **Tactile primary actions:** Minimum `52px` height (`min-h-[52px]`), `2px solid #151515`, bold `15px–16px` copy, solid `3px 3px 0 #151515` architectural offset shadow that shifts cleanly on press (`prefers-reduced-motion` respected).
- **Wide IKEA spacing:** Generous vertical breathing room between sections (`py-14` to `py-20` on desktop, `py-10` on mobile) and clean visual separation between numbered steps.
- **Mobile-first `390px` contract:** Zero horizontal overflow (`scrollWidth === innerWidth`), H1 balanced cleanly, `>= 44px` touch targets on all interactive links/buttons, tables/grids collapse cleanly without squeezing.

## 5. Illustration & Visual Evidence Rules

### Locked Style A — Audubon Copperplate Ink & Paper Wash
Stored in `public/images/birds/` as optimized WebP (`mix-blend-mode: multiply` over `#FCFBF7` warm ivory):

1. `01-contract.webp` — Barn Swallow perched on an engraved pen over a crimson-sealed contract (Hero & Step 01: Authorize & Record).
2. `02-button.webp` — Northern Cardinal tapping the crimson key on a slate ledger calculator (Step 02: Settle Taxes & Clearances).
3. `03-envelope.webp` — Barn Swallow placing a paperclipped filing into a slate archival envelope (Step 03: File Official Dissolution).
4. `04-drive.webp` — Blue Jay calmly driving an open-top vintage roadster away with a tied archival folder (Step 04: Close Accounts & Move On).

**Strict accuracy rule:** Illustrations NEVER contain baked-in dollar amounts, deadlines, form numbers, or entity-specific legal rules. Every fact lives in live bilingual HTML bound to `data/states/*.json` and `data/federal-closeout.json`.

### Annotated Official `.gov` PDFs
Stored in `public/images/forms/` (`ca-llc47.webp`, `de-sec275.webp`, `tx-05359.webp`, `fl-cr2e048.webp`, `ny-dos1337.webp`). Each image is cropped directly from a SHA-256-verified official government PDF snapshot with numbered crimson callout boxes (`[1]`, `[2]`, `[3]`) tied to the exact reviewed form revision and paired with live bilingual EN/ES annotations.

## 6. Geographic US Map

Homepage and state directory render a real Albers USA geographic vector map (`src/lib/us-map-paths.ts`, zero runtime map libraries) with actual state outlines, Northeast & D.C. callouts, filter toggles (`All`, `$0 base fee`, `Tax clearance`), and a live selected-state bar — plus an accessible alphabetical state grid for keyboard and mobile scanning.

## 7. Voice, Offer Ladder & Safe Browsing Rules

- **Voice:** Calm, sharp, factual founder friend. No AI-slop filler (`seamless`, `navigate the complexities`, `comprehensive solution`). No fearmongering or legal-caution padding. At most one `"not legal advice"` notice per page (in the site footer).
- **Offer Ladder (4 clean rungs, 3 Stripe Payment Links):**
  - `$0` **Free State Manual & Printable Closeout Sheet** (`/states/[slug]/` + `/print/[slug]/`): official agency links, fees, traps, city/county directory, IRS federal closeout steps, and a 1-page B&W US Letter printable checklist.
  - `$49` **State Action Kit** (`/guides/[slug]/`, Stripe `14A00jdmt51r6xFfh2co007`): one Audubon hero visual, plain-English walkthrough, creditor/employee notice templates, post-dissolution checklist, and honest "who should skip this" guidance.
  - `$99` **Multi-State & Advisor Pass** (`/pricing/`, Stripe `9B67sLdmtbpPg8fgl6co008`): for founders closing multi-state entities or CPAs, bookkeepers, and attorneys handling client wind-downs across every US state.
  - `$1,000` **Shutdown Agent** (`/shutdown-agent/`, Stripe `9B6cN53LT1PfbRZc4Qco009`): flat-fee filing execution and compliance coordination where you sign and our team files.
- **Safe Browsing & Honesty:** Real `<a href>` Stripe links only; zero fake urgency, countdowns, struck-through anchor prices, fake testimonials, `AggregateRating` schema, or unsupported `"instant PDF download"` claims.
- **Bilingual EN/ES Parity:** Every verified state page, guide page, federal closeout block, and annotated PDF callout renders matching facts, amounts, form numbers, and official HTTPS links in both English and Spanish.

## 8. Print Specification

`/print/[slug]/` and `/es/print/[slug]/` (`noindex, nofollow`) use `@page { size: Letter; margin: 0.6in 0.65in }` and `@media print` for crisp monochrome black-on-white printing with `14pt` checkboxes, state + IRS Form 966/EIN closeout steps, full printed official URLs, and date-filed / confirmation-number write-in lines.
