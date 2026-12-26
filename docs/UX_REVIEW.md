# UX Review: foodsafety.sadahaq.org

> **Note: this is a review of the pre-redesign baseline.** It describes the app as it was before the Gen Z friendly redesign, so the present-tense statements below are historical. Where the redesign addressed a point, it is listed here:
>
> - Item 3 (tone and copy): hero and section copy rewritten in plain, friendlier language.
> - Item 4 (visual style): rounded shapes, more colour, and motion on load and interaction.
> - Item 5 (colour system): hardcoded hex classes replaced by CSS-variable tokens exposed through Tailwind v4 `@theme inline` in `src/index.css`.
> - Item 6 (no dark mode): class-based dark mode with a pre-paint script in `index.html` and a toggle in `TopBar`.
> - Item 7 (mobile navigation): mobile menu and a floating "Share a notice" button in `TopBar`.
> - Item 9 (sharing and engagement): per-notice share buttons (Web Share API with clipboard fallback), a downloadable share card in the drawer, and motion.
> - Item 10 (accessibility): partly addressed by a global focus ring and 44px touch targets on touch devices. Contrast of muted text should still be re-audited against the new tokens.
> - Items 1, 2 and 8 (overview, feature set, information density and onboarding) are descriptive or not changed by the redesign.

This review summarises the state of the app before the redesign and its main UX gaps, based on reading `src/App.tsx`, `src/components/*`, `src/index.css` and `index.html`.

1. **What it is.** A single-page React 19 + Vite + Tailwind v4 app, served by an Express server (`server.ts`), that presents itself as a "Public-Interest Food Safety Gazette" aggregating FSSAI and State FDA advertisements (hero in `src/App.tsx`).
2. **Feature set.** The page stacks a notice archive with filters and a detail drawer, a Live Ad Sweep desk (`LiveSweepDesk.tsx`), a Haryana Hindi/English voice and text AI agent (`HaryanaCitizenAgent.tsx`), a Bare Act library, a food testing labs database, a labelling timeline and RSS/JSON syndication, plus a Publish Notice modal.
3. **Tone and copy.** The hero and section copy is legal and institutional ("statutory public notices", "labelling directives", "Tier 3 Archive Ledger", "Fig. 1 -", Section 40/43 references). It reads like a government gazette and does not tell an ordinary citizen what they can do or why they should care.
4. **Visual style.** The look is a cold beige and dark green palette, square corners (almost no `rounded-*`), small 10-12px text and mono numerals. It is consistent but flat and low on energy, and it has no imagery beyond one `EditorialImage` hero slot.
5. **Colour system.** About 20 hex values are hardcoded in roughly 900 arbitrary-value classes (for example `bg-[#FBF9F5]`, `text-[#14532D]`). `src/index.css` `@theme` defines only fonts, so there are no design tokens and any retheme means editing every component.
6. **No dark mode.** `src/index.css` sets one light background and text colour on `html`, and no `dark:` variants or `prefers-color-scheme` handling exist anywhere.
7. **Mobile navigation.** The `TopBar.tsx` nav is `hidden md:flex`, and no menu replaces it below 768px. Phone users, the likely majority, can reach the sections only by scrolling the very long page, and the Publish Notice button is the only header control left.
8. **Information density and onboarding.** There is no guided entry. The hero offers two links (the AI agent and the live sweep), then the page goes straight to stats counters and a dense filter bar (scope, status, state, category, search). The page has roughly seven anchored sections with no summary of what is in them.
9. **Sharing and engagement.** Notices have no share cards, no one-tap WhatsApp or copy-link action and no per-notice visual, even though the audience shares content mostly on WhatsApp and Instagram. Micro-interactions are limited to `transition-colors` hover states, with no motion on load, filter change or drawer open, and no skeleton loading states.
10. **Accessibility and contrast.** Foundations are good (`aria-label` on filters, `aria-live` toast, `prefers-reduced-motion` in `src/index.css`), but muted grey text such as `#57534E` and `#A8A29E` at 10-12px is borderline for contrast. Small tap targets and square low-contrast chips also hurt touch use.
