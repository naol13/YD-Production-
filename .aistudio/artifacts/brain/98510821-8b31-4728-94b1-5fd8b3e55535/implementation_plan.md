# FoldText Headline Animation Integration

Add the **FoldText** 3D paper-unfold animation from React Bits (powered by GSAP) to YD Production's hero headlines and main section titles so key typography unfolds smoothly from the top edge on load and as visitors scroll. The integration preserves existing visual design, light/dark themes, screen-reader accessibility, reduced-motion preferences, and bilingual **Balderasu** Amharic spacing across the site.

## User Review & Critical Decisions

> [!IMPORTANT] All four design choices below are confirmed from your answers and will guide the build once you approve this plan.

- **Confirmed Placement**: Hero headlines and main section titles across the site (Home, About, Services, Pricing, Portfolio, Booking, Contact, project details, and closing CTA heading).
- **Confirmed Fold Style**: **Paper unfold** swinging open from the **top edge** with subtle crease shading.
- **Confirmed Trigger**: Unfold automatically **on page load** for hero headlines and **on scroll into view** for main section titles.
- **Confirmed Bilingual Split Mode**: Split by **character in English** and by **word in Amharic** so Ethiopic **Balderasu** script spacing and letterforms remain clean and legible.
- **Typography & Subtle Tuning**: Use a restrained fold angle and crisp timing (avoiding exaggerated cartoon swings) and inherit the site's existing heading sizes, weights, line heights, and Amharic word spacing rather than overriding them with tight defaults.

## 1. Overview & Core Concept

- **What It Does**: Replaces the existing simple word-slide headline reveals with a cohesive 3D paper-fold animation where letters (in English) or words (in Amharic) swing downward from their top edge into place with soft crease shading.
- **Target Audience / Persona**: Prospective wedding, ceremony, and commercial clients browsing YD Production on desktop and mobile in English or Amharic.
- **Key Value**: Elevates editorial studio polish and visual craft across every major page entry point and section transition while staying fast, readable, and accessible.

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Hero Entry (Mount)**: When a visitor opens the Home page or any inner page, the main hero headline immediately unfolds from its top edge into crisp view (character-by-character in English, word-by-word in Amharic).
  2. **Scroll Discovery**: As the visitor scrolls down the Home page or Portfolio page, each major section heading (such as workflow, services, featured work, visual diary, and closing call-to-action) unfolds once when entering the viewport—never re-hiding or jittering on scroll-back.
  3. **Language Switch (EN / አም)**: Toggling between English and Amharic cleanly re-mounts the active heading in the matching split mode (`char` vs. `word`), keeping Balderasu glyph shapes, word spacing, and vertical line rhythm intact.
  4. **Accessibility & Reduced Motion**: Screen readers receive the plain, unsplit heading text once; visitors with reduced-motion preferences enabled see crisp static text with no 3D rotation or crease shadow.
- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Editorial, restrained studio motion matching the existing dark/light surfaces and burnt-orange accents.
  - *Color Palette & Mood*: Inherits exact surrounding ink colors (`--yd-ink`, white on hero imagery, light/dark mode tokens) so contrast stays sharp in both themes; crease shading uses a subtle translucent gradient tailored to the top hinge.
  - *Typography & Hierarchy*: Preserves existing display font pairings (**Plus Jakarta Sans** for English, **Balderasu** for Amharic) by letting FoldText inherit `font-size`, `font-weight`, `line-height`, `letter-spacing`, and `word-spacing` instead of imposing fixed tight CSS defaults.
  - *Component Styling & Layout*: Retains exact page layouts, containers, widths, margins, and visual density—zero layout shifts when headings unfold because hidden pieces reserve their final resting geometry.
- **Interactive Feedback & Motion**:
  - Hero headlines: top-hinge paper unfold on mount (`foldAngle` around 85–90°, smooth `power3.out` curve, ~0.6s per panel with a brisk stagger so headlines finish settling rapidly without blocking readability).
  - Section titles: top-hinge paper unfold triggered once via GSAP ScrollTrigger when entering the lower viewport (~85%).
  - Word-mode Amharic headings use a slightly gentler stagger (since there are fewer panels than characters) so both languages feel equally poised in duration.
  - Cursor hover refolding stays **off** by default so reading headings feels calm and editorial.

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Centralize FoldText inside the existing headline components**
  - *Chosen Approach*: Upgrade the shared hero headline and scroll-reveal title primitives to render FoldText under the hood.
  - *Why*: Covers every hero banner and main section title consistently in one clean pass, avoids duplicate wiring across individual pages, and keeps future tuning effortless.
  - *Alternatives Considered*: Manually swapping individual headings on each page — rejected because it risks inconsistent timing and missed pages.
- **Decision 2: Language-aware splitting (`char` for English, `word` for Amharic)**
  - *Chosen Approach*: Read the active language context and automatically select character splitting for English and word splitting for Amharic (using a calibrated per-panel stagger for each).
  - *Why*: Character folding showcases crisp Latin typography, while word folding preserves Ethiopic Balderasu word rhythm, legibility, and balanced pacing.
  - *Alternatives Considered*: Character splitting everywhere — rejected because breaking Amharic words into tiny panels makes Ethiopic text feel crowded and slower to read.
- **Decision 3: Inherit typography styles rather than overriding with FoldText defaults**
  - *Chosen Approach*: Default FoldText typography variables to `inherit` and strip its opinionated tight `line-height: 0.95` and `letter-spacing: -0.04em` rules where Tailwind classes and Amharic spacing rules already govern rhythm.
  - *Why*: Prevents sudden cramped headings, clipped descenders, or broken Amharic spacing site-wide.
  - *Alternatives Considered*: Keeping FoldText's raw CSS defaults — rejected because they would override the carefully tuned Balderasu spacing rules added earlier.
- **Decision 4: Respect reduced motion and avoid hover refold distraction**
  - *Chosen Approach*: Keep `hoverRefold` disabled and honor `prefers-reduced-motion` both in JS and CSS.
  - *Why*: Keeps focus on the photography and video showcase while maintaining smooth performance on all devices.
  - *Alternatives Considered*: Enabling cursor refold on all headings — rejected because constant tilting under the cursor distracts from reading and copying text.

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:
```text
┌──────────────────────────────────────────────────────────────────────┐
│                         Global Providers                             │
│          LanguageProvider (EN / AM)  •  ThemeProvider (Light / Dark) │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ active lang + theme tokens
          ┌─────────────────────┴─────────────────────┐
          ▼                                           ▼
┌─────────────────────────────┐             ┌──────────────────────────┐
│   Shared Headline Layer     │             │    FoldText Primitive    │
│  • Hero Headline (mount)    │────────────▶│  • GSAP + ScrollTrigger  │
│  • Section Title (scroll)   │  props +    │  • Top-hinge paper fold  │
│  • Auto splitBy (char/word) │  key={lang} │  • Inherited typography  │
└──────────────┬──────────────┘             │  • Accessible sr-only    │
               │                            │  • Reduced-motion safe   │
               ▼                            └──────────────────────────┘
┌──────────────────────────────────────────────────────────────────────┐
│                          Page Surfaces                               │
│  Home (Hero + Section Titles) • PageHero Banners (About, Services,   │
│  Pricing, Portfolio, Booking, Contact) • Visual Diary • Closing CTA  │
└──────────────────────────────────────────────────────────────────────┘
```
- **Data Model & State**: Purely client-side visual presentation; no database, backend route, or persistent state changes required. Depends only on the `gsap` package (including bundled `ScrollTrigger`) and the existing language context.
- **Interactive Component & State Mapping**:
  - *Hero Headline*: Maps current `text` and `lang` to `FoldText` with `trigger="mount"`, `foldStyle="paper"`, `hinge="top"`, and automatic `splitBy` (`"char"` for EN, `"word"` for AM). Replays cleanly when the user toggles language.
  - *Section Title*: Maps current `text` and `lang` to `FoldText` with `trigger="scroll"`, `once: true`, unfolding cleanly as each section enters view. Includes the closing call-to-action heading so every main section title shares the same motion language.
  - *Cleanup & Lifecycle*: Every GSAP timeline, ScrollTrigger instance, and ticker callback is cleanly disposed on unmount or language switch to prevent memory leaks or stuck invisible text.
  - *Verification Plan*: Install `gsap`, build with TypeScript and Next.js checks, run unit tests, restart the dev server, and verify in headless Chromium across desktop and mobile in both English and Amharic (confirming no stuck opacity-0 headings, clean Balderasu spacing, and smooth scroll-triggered unfolding with zero console errors).
