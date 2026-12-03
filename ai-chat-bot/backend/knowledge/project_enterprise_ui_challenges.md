# Enterprise UI — React 19 Component Library & Design System (enterprise-ui) — Engineering Challenges Faced & Solutions

An end-to-end technical retrospective documenting the dependency resolution, React 19 type-safety, Tailwind CSS v4 compilation, Storybook 8 serialization, interactive UX, and architectural cost-optimization challenges encountered and resolved while building the enterprise-ui component library (34 core UI components + 6 foundational building blocks).

## Executive Summary Matrix

| Category | Challenge / Symptom | Root Cause | Production Solution |
| --- | --- | --- | --- |
| Build & Dependencies | npm install failed with ERESOLVE & ETARGET; missing node_modules | Floating "latest" pulled vitest@5.1.0 (needs Vite 6–8) vs. vite@^5.0.0; @vitest/browser-playwright absent in v2 | Removed browser-playwright, pinned vitest@^2.1.8 & @vitest/coverage-v8@^2.1.8, regenerated clean lockfile |
| Storybook Toolchain | Startup patch skew warnings, Node [DEP0190] & 24 dev audit alerts | Caret ranges resolved @storybook/core@8.6.19 vs. addons at 8.6.14; Node 20+ shell: true warning | Verified non-blocking dev-only scope, avoided destructive npm audit fix --force, documented exact patch pinning |
| React 19 Type Safety | npm run build failed with 7 strict tsc errors across 6 components | @types/react@19.3.0 narrowed ReactElement props to unknown; DOM content/prefix/defaultChecked collisions | Applied Omit<...>, typed cloneElement generics, coerced CVA Boolean(disabled) & widened keyboard event targets |
| Tailwind v4 JIT Colors | Custom hex pickers & hover variables failed in Banner & OverflowMenu | Tailwind v4 statically scans source literals at build time, purging dynamic strings & runtime CSS-var hovers | Built isCssColorValue() inline style routing, stateful hoveredIndex inline styles & updated Colors.mdx |
| Scoped Dark Mode | Dark-on-dark unreadable text/bars in ProgressBar & RadioGroup | Tailwind v4 dark: defaults to OS media queries unless host apps define @custom-variant dark | Implemented el.closest('.dark') + MutationObserver ancestor detection with high-contrast inline fallbacks |
| Calendar CSS Grid | DateTimePicker weekdays stacked vertically & clipped popover bottom | Tailwind v4 grid-cols-7 failed to emit in isolated Storybook builds; insufficient story frame height | Applied explicit inline CSS Grid (repeat(7, minmax(0, 1fr))), 320px popover bounds & 420px+ story wrappers |
| **Storybook ReactNode** | Rating crashed with Objects are not valid as a React child ({}) | Storybook autodocs auto-generated a raw {} JSON control for icon?: React.ReactNode | Added isValidRenderableIcon() runtime guard in Rating.tsx + select/mapping control in Rating.stories.tsx |
| Menu Clipping & Args | OverflowMenu clipped off left viewport edge & dropped <Svg/> icons | Left-aligned triggers used align: 'right' (right-0); Storybook JSON arg serializer stripped JSX elements | Set align: 'left' inside padded containers & passed JSX-bearing items directly inside render functions |
| Timestamp Picker UX | Misplaced AM/PM, coarse 15m steps, no seconds & static Month/Year | AM/PM rendered before minutes; minuteStep defaulted to 15; header rendered non-interactive text | Reordered to HH : MM (00–59) : SS (00–59) [AM/PM] (minuteStep = 1) + clickable 3-col Month/Year jump grids |
| Code Quality Tooling | npm run lint crashed immediately under ESLint 9.39.5 | ESLint v9 removed legacy .eslintrc.* lookup and mandates root flat config files | Authored eslint.config.mjs (typescript-eslint, react-hooks, globals) + .prettierrc + Vitest scripts |
| Bundle & Cost Control | Radix/date-fns runtime bloat & recurring SaaS Milestone 6-8 costs | Wrapping a dozen external libraries risks React 19 churn; cloud CI/Chromatic/npm Pro incur upfront fees | Built zero-bloat native React 19 primitives (4 runtime deps, 18.00 kB gzipped ESM) & zero-cost local quality gates |

## 1. Build Pipeline, Semver Resolution & Toolchain Compatibility

### 1.1 Vite 5 vs. Vitest 5 Peer Dependency Deadlock (ERESOLVE) & ETARGET Pinning Error

Category: Build & Dependency Conflicts

The Problem / Symptom: Running npm install inside enterprise-ui aborted with an ERESOLVE peer dependency conflict, leaving node_modules uncreated alongside a stale package-lock.json. After pinning the Vitest family to ^2.1.8 and clearing the lockfile, the next install failed immediately with:

```
npm error code ETARGET

npm error notarget No matching version found for @vitest/browser-playwright@^2.1.8.

```

Root Cause: package.json originally specified floating "latest" tags for vitest, @vitest/browser-playwright, @vitest/coverage-v8, and playwright. npm resolved vitest@5.1.0, whose peer dependency requires vite@^6.4.0 || ^7.0.0 || ^8.0.0—clashing directly with vite@^5.0.0 (5.4.21) and @storybook/react-vite@^8.6.14. Furthermore, @vitest/browser-playwright was only introduced in Vitest 3+ and never existed in the 2.1.x release line.

Iterations / Failed Approaches:

Iteration 1: Pinning vitest, @vitest/coverage-v8, and @vitest/browser-playwright together to ^2.1.8 (with playwright@^1.49.0) resolved the Vite 5 peer conflict but hit ETARGET on the non-existent @vitest/browser-playwright@^2.1.8 package.

Final Solution Implemented: Removed @vitest/browser-playwright (unnecessary for headless jsdom unit testing), pinned vitest and @vitest/coverage-v8 to ^2.1.8 (matching Vite 5 and Storybook 8's internal @vitest/utils@^2.1.1), deleted the stale lockfile, and ran a clean install:

```
"devDependencies": {

  "@vitest/coverage-v8": "^2.1.8",

  "vite": "^5.0.0",

  "vitest": "^2.1.8"

}

```

Impact & Engineering Takeaway: npm install succeeded cleanly (388 packages added) with a deterministic package-lock.json. Never commit "latest" tags in a library manifest—unpinned devDependencies inevitably cross major peer-dependency boundaries.

### 1.2 Storybook 8 Core vs. Addon Patch Drift, Node [DEP0190] & Dev Audit Advisories

Category: Toolchain & Dependency Hygiene

The Problem / Symptom: Launching npm run storybook booted @storybook/core@8.6.19 alongside @storybook/addon-essentials@8.6.14, printing a version skew warning, Node 20+'s (DEP0190) DeprecationWarning: Passing args to a child process with shell option true, and 24 transitive devDependencies audit notices (glob@10.5.0, uuid@9.0.1).

Root Cause: Caret version ranges (^8.6.14) allowed @storybook/core to resolve to a newer patch (8.6.19) than individual addon packages, while Storybook 8's CLI spawns child processes with shell: true.

Final Solution Implemented: Confirmed Storybook booted cleanly at [http://127.0.0.1:6006/](http://127.0.0.1:6006/) (1.06s manager, 2.71s preview) with zero impact on production bundles (dist/), intentionally avoided running npm audit fix --force (which forces breaking major downgrades/upgrades across Storybook and Vite), and documented exact patch alignment (8.6.x) for scheduled dependency maintenance.

Impact & Engineering Takeaway: Protected build stability by separating build-time devDependencies noise from shipped runtime security risks.

## 2. React 19 Strict TypeScript & Component API Design

### 2.1 Seven Strict TypeScript Compilation Errors Under @types/react@19.3.0

Category: Architecture & Static Type Safety

The Problem / Symptom: Executing npm run build (tsc && vite build) failed during strict tsc compilation with 7 errors across 6 component files:

Badge.tsx:35 (TS2430): content?: React.ReactNode collided with HTMLAttributes<HTMLDivElement>.content?: string.

Breadcrumb.tsx:85 (TS2769, TS18046): React.cloneElement(children as React.ReactElement, { style: ... }) failed because children.props resolved to unknown and style did not exist on Partial<unknown> & Attributes.

Checkbox.tsx:41 (TS2430): defaultChecked?: boolean | 'indeterminate' collided with ButtonHTMLAttributes<HTMLButtonElement>.defaultChecked?: boolean.

Chip.tsx:140 (TS2322): disabled (boolean | null | undefined inferred from CVA VariantProps) was not assignable to <button disabled?: boolean | undefined>.

NumericInput.tsx:42 (TS2430): prefix?: React.ReactNode collided with HTMLAttributes<HTMLDivElement>.prefix?: string.

SlideIndicator.tsx:293 (TS2345): Passing React.KeyboardEvent<HTMLButtonElement> into handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) failed because HTMLButtonElement lacks the legacy align: string property defined on HTMLDivElement (lib.dom.d.ts:17696).

Root Cause: @types/react@19.3.0 changed the default type parameter of React.ReactElement<P unknown> from any to unknown, while extending standard DOM attribute interfaces without Omit<> collided with lesser-known native HTML attributes (content, prefix, defaultChecked), and CVA boolean variants include null in their union type.

Final Solution Implemented: Applied zero-runtime-overhead type refinements across all 6 components:

```
// 1. Omit colliding native HTML attributes (Badge, Checkbox, NumericInput)

export interface BadgeProps

  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'content'>,

    VariantProps<typeof badgeVariants> {}

export interface CheckboxProps

  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value' | 'defaultChecked'>,

    VariantProps<typeof checkboxVariants> {}

export interface NumericInputProps

  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'prefix'>,

    VariantProps<typeof wrapperVariants> {}

// 2. Explicitly parameterize React.cloneElement child props for React 19 (BreadcrumbLink)

const childElement = children as React.ReactElement<React.HTMLAttributes<HTMLElement>>;

return React.cloneElement(childElement, {

  ...props,

  style: { ...customStyle, ...(childElement.props.style || {}) },

  className: cn(combinedClassName, childElement.props.className),

  ref,

} as React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLAnchorElement> });

// 3. Coerce nullable CVA boolean variant (Chip) & generalize keyboard target (SlideIndicator)

const isDisabled = Boolean(disabled);

const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>, idx: number) => { /* ... */ };

```

Impact & Engineering Takeaway: npm run build compiled with zero errors in 4.21s, emitting dist/style.css (357.35 kB), dist/index.mjs (93.79 kB / 18.00 kB gzipped), dist/index.cjs (36.39 kB), and complete .d.ts declarations. Under React 19, always Omit<> overridden native HTML attributes and explicitly type React.ReactElement<Props> before calling React.cloneElement.

## 3. Tailwind CSS v4 Engine Constraints, Dynamic Theming & Scoped Dark Mode

### 3.1 Tailwind v4 JIT Purging & Specificity Collisions on Runtime Color Overrides

Category: Styling Engine & Component API Architecture

The Problem / Symptom:

In Banner.tsx, passing arbitrary hex colors from Storybook color pickers into bannerBg and contentColor failed because the component forwarded those strings into cn(...) as Tailwind utility class names.

In OverflowMenu.tsx, dynamic CSS-variable hover utilities (hover:bg-[var(--om-hover)]) failed to render custom hover states reliably under Tailwind v4.

Card.stories.tsx lacked elevated interactive defaults (variant="elevated", isInteractive={true}, cardBg="#f4f4f5") and DarkModeDocs coverage, while src/docs/Colors.mdx drifted from actual token values and inline override conventions.

Root Cause: Tailwind CSS v4 statically scans source files at build time for literal utility tokens; runtime-interpolated class strings and dynamic arbitrary-variable hover utilities are either never generated or lose specificity battles against compiled CVA base classes.

Final Solution Implemented: Standardized on JIT-safe React inline style overrides across configurable components:

Added an isCssColorValue() detector (#, rgb(, rgba(, hsl(, hsla(, oklch() in Banner.tsx that routes CSS color values to inline style (backgroundColor, color, borderColor) while maintaining backward compatibility when consumers pass static Tailwind utility classes:

```
const isCustomBgColor = isCssColorValue(bannerBg);

const customStyle: React.CSSProperties = {

  ...style,

  ...(isCustomBgColor ? { backgroundColor: bannerBg } : {}),

  ...(isCustomTextColor ? { color: contentColor } : {}),

  ...(isCustomBorderColor ? { borderColor } : {}),

};

```

Replaced hover:bg-[var(--om-hover)] in OverflowMenu.tsx with tracked hoveredIndex state and explicit inline styles (menuBg, itemHoverBg, borderColor, textColor).

Updated Card.stories.tsx defaults/dark stories and synchronized src/docs/Colors.mdx with Light Surface, Dark Surface, and Semantic hex tokens.

Impact & Engineering Takeaway: Runtime brand and semantic color overrides work deterministically in any host application without requiring Tailwind safelists or custom compiler plugins.

### 3.2 Localized .dark Container Contrast Failures (ProgressBar & RadioGroup)

Category: Theme Integration & Accessibility Contrast

The Problem / Symptom: Inside Storybook's scoped dark-mode preview wrappers (<div className="dark bg-zinc-950 ...">), ProgressBar rendered a nearly invisible dark 80% label and dark fill indicator against #09090b, while RadioGroup rendered black option labels (Standard Delivery, Express Delivery, Store Pickup) directly on dark surfaces.

Root Cause: In Tailwind CSS v4, dark: utility variants respond to @media (prefers-color-scheme: dark) by default unless the consuming app explicitly declares @custom-variant dark (&:where(.dark, .dark *)); in its global stylesheet. Scoped .dark wrapper divs therefore failed to activate dark:text-zinc-100 or dark:bg-zinc-800.

Final Solution Implemented: Implemented a self-contained .dark ancestor detector in both ProgressBar.tsx and RadioGroup.tsx using el.closest('.dark') paired with a MutationObserver watching class attribute mutations, applying high-contrast dark inline fallbacks automatically whenever explicit override props are absent (while preserving RadioGroup's Selected summary readout):

```
useEffect(() => {

  const checkDark = () => {

    const el = rootRef.current;

    if (!el) return;

    setIsDarkContext(Boolean(el.closest('.dark')));

  };

  checkDark();

  const el = rootRef.current;

  if (!el || typeof MutationObserver === 'undefined') return;

  const observer = new MutationObserver(checkDark);

  const ancestor = el.closest('.dark') || document.documentElement;

  observer.observe(ancestor, { attributes: true, attributeFilter: ['class'] });

  return () => observer.disconnect();

}, []);

```

Impact & Engineering Takeaway: Guaranteed WCAG-compliant dark-mode contrast inside .dark containers out of the box—even when consuming applications omit custom Tailwind v4 dark-variant configuration.

### 3.3 DateTimePicker 7-Column Calendar Grid Collapse & Popover Clipping

Category: CSS Layout & Structural Geometry

The Problem / Symptom: Opening DateTimePicker in Storybook stacked weekday headers (Mo, Tu, We, Th) and date cells vertically in a single tall column instead of a 7-column horizontal grid, clipping the bottom of the popover inside Storybook's autodocs preview frame.

Root Cause: Tailwind v4 failed to apply grid-cols-7 horizontally in the isolated Storybook stylesheet build, causing grid items to fall back to vertical block stacking and overflowing the story container.

Iterations / Failed Approaches:

Iteration 1: Relying on className="grid grid-cols-7 gap-1 text-center" with pb-80 story padding left the calendar vertically collapsed and clipped.

Final Solution Implemented: Replaced Tailwind grid classes with deterministic inline CSS Grid style objects (sevenColGridStyle for the 7-column day view and threeColGridStyle for the 3-column Month/Year views), constrained popover width (320px, maxWidth: 'calc(100vw - 32px)'), and set minHeight: '420px'–'440px' on story wrappers:

```
const sevenColGridStyle: React.CSSProperties = {

  display: 'grid',

  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',

  gap: '4px',

  textAlign: 'center',

  alignItems: 'center',

};

```

Impact & Engineering Takeaway: Critical structural geometries (such as 7-column calendar matrices) should be anchored via explicit inline CSS Grid rules so host CSS purging or build differences can never collapse the component layout.

## 4. Storybook 8 Serialization, Runtime Guards & Interactive UX Edge Cases

### 4.1 Rating Runtime Crash (Objects are not valid as a React child) From Storybook {} Controls

Category: Runtime Resilience & Storybook Integration

The Problem / Symptom: Interacting with the icon property inside Storybook's autodocs Controls table immediately crashed Rating with:

```
Error: Objects are not valid as a React child (found: object with keys {}).

```

Root Cause: Because RatingProps exposed icon?: React.ReactNode, Storybook's autodocs inferred a raw JSON object editor initialized to {}. Editing or toggling that control passed a plain object {} into Rating.tsx, where React.isValidElement({}) evaluated to false and execution fell through to <span>{icon}</span>, crashing React reconciliation.

Iterations / Failed Approaches:

Iteration 1: Adding per-item React.cloneElement glyph cloning and a dedicated CustomIcon story with a custom dropdown left argTypes.icon unguarded on the Default story, where touching the Controls table still injected {} and crashed.

Final Solution Implemented: Implemented a two-layer defense across component runtime code and Storybook metadata:

Component Runtime Guard (Rating.tsx): Added isValidRenderableIcon() to reject non-renderable plain objects and gracefully fall back to StarGlyph:

```
const isValidRenderableIcon = (val: unknown): val is React.ReactNode => {

  if (val === null || val === undefined || typeof val === 'boolean') return false;

  if (typeof val === 'string' || typeof val === 'number') return true;

  if (React.isValidElement(val)) return true;

  if (Array.isArray(val)) return val.some((item) => isValidRenderableIcon(item));

  return false;

};

```

Storybook Control Mapping (Rating.stories.tsx): Configured argTypes.icon with control: 'select', options: ['default', 'star', 'heart', 'flame', 'thumbsUp'], and a mapping dictionary resolving string keys to SVG elements.

Impact & Engineering Takeaway: Eliminated React child reconciliation crashes permanently and replaced a broken JSON input with an intuitive 4-icon selector in Storybook Controls.

### 4.2 OverflowMenu Left-Edge Viewport Clipping & Stripped SVG Icons in Storybook args

Category: Overlay Positioning & Storybook Serialization

The Problem / Symptom: Opening CustomTrigger, DisabledItems, or CustomColorsDemo in OverflowMenu.stories.tsx clipped the 192px (w-48) dropdown menu off the left edge of the Storybook canvas, while leading SVG icons vanished from defaultItems in CustomTrigger.

Root Cause: Stories mounted triggers flush against the left margin while defaulting to align: 'right' (right-0, which anchors the menu's right edge to the trigger and extends leftward off-screen). Separately, passing arrays containing JSX <Svg/> elements through Storybook args caused Storybook's JSON state serializer to strip non-serializable React elements.

Final Solution Implemented: Updated left-mounted stories to align: 'left' inside padded p-4 pb-48 flex justify-start containers, and bound JSX-containing items={defaultItems} directly inside story render functions rather than passing them through serializable args.

Impact & Engineering Takeaway: Restored full viewport visibility and crisp menu iconography across all OverflowMenu demos.

### 4.3 DateTimePicker Time Ordering, Seconds Precision & Month/Year Jump Ergonomics

Category: Enterprise Form UX & Interaction Design

The Problem / Symptom: Usability testing on DateTimePicker exposed three friction points: (1) in 12h mode, the AM/PM selector rendered awkwardly between Hour and Minute (04 [PM] : 30m); (2) minuteStep defaulted to coarse 15-minute increments (0, 15, 30, 45) with no seconds selector; and (3) jumping across years (e.g., from 2026 to 2020) required dozens of sequential < / > month clicks because November 2026 was static text.

Final Solution Implemented:

Reordered time columns to Hour : Minute (00–59) : Second (00–59) [AM/PM], updated default minuteStep from 15 to 1, added a 60-value secondOptions column, and formatted input display strings as HH:MM:SS (with trailing AM/PM in 12h mode).

Added pickerPanel: 'calendar' | 'month' | 'year' view switching triggered by clickable Month (November) and Year (2026) header buttons, opening 3-column selector grids with context-aware < / > navigation (±1 month, ±1 year, or ±12 years).

Impact & Engineering Takeaway: Upgraded DateTimePicker into a full-precision enterprise scheduling control capable of fast multi-year navigation and exact second-level timestamps.

## 5. Code Quality Tooling, Bundle Minimization & Cost-Controlled Architecture

### 5.1 ESLint 9 Flat-Config Breaking Change (eslint.config.mjs)

Category: Static Analysis & Local Quality Gates

The Problem / Symptom: After installing local Milestone 6 linting and testing packages (eslint@^9.15.0 resolving to 9.39.5, @eslint/js, typescript-eslint, eslint-plugin-react-hooks, prettier, @testing-library/react, jsdom — 131 packages), running npm run lint failed immediately:

```
ESLint: 9.39.5

ESLint couldn't find an eslint.config.(js|mjs|cjs) file.

```

Root Cause: ESLint v9 removed automatic discovery of legacy .eslintrc.* files and requires an explicit root flat configuration file (eslint.config.js / .mjs / .cjs).

Final Solution Implemented: Created eslint.config.mjs integrating @eslint/js, typescript-eslint, eslint-plugin-react-hooks, and browser/Node globals with explicit ignore patterns (dist/**, storybook-static/**, node_modules/**, coverage/**), paired with .prettierrc and package.json verification scripts (lint, format:check, typecheck, test, test:coverage).

Impact & Engineering Takeaway: Enabled complete local static analysis, formatting, type-checking, and unit-testing workflows without external CI dependencies.

### 5.2 Native React 19 Primitives Over Third-Party Bloat & Zero-Cost Infrastructure Staging (Milestones 6–8)

Category: Library Architecture, Bundle Footprint & Cost Governance

The Problem / Symptom: Initial architectural planning proposed wrapping @radix-ui/react-* packages, react-day-picker, and date-fns, followed immediately by paid cloud CI minutes, Chromatic/Percy visual regression SaaS, private npm Pro registry hosting, and Vercel Pro Storybook deployments.

Root Cause: Shipping a dozen third-party UI runtime packages inflates bundle size and introduces peer-dependency friction on major React upgrades, while activating paid SaaS tiers prior to multi-team adoption creates unnecessary recurring overhead.

Final Solution Implemented:

Engineered all 34 components and 6 building blocks natively in React 19 + TypeScript with WAI-ARIA attributes, keyboard navigation (Arrow, Home, End, Escape, Enter/Space), outside-click dismissal, and inline SVGs—restricting runtime dependencies to 4 tiny utilities (@fontsource/inter, class-variance-authority, clsx, tailwind-merge) and keeping dist/index.mjs to just 18.00 kB gzipped.

Delivered 100% of Milestones 1–5 (38 tasks, ~114.5 estimated hours) plus local Milestone 6 quality tooling at zero infrastructure cost, cleanly staging package.json "exports" maps, *.test.tsx coverage suites, and cloud publishing (Milestones 6–8) for activation once downstream adoption warrants paid tiers.

Impact & Engineering Takeaway: Produced a fast, self-contained, zero-lock-in React 19 design system with negligible bundle overhead and zero premature SaaS spend.

## 6. Key Engineering Lessons Learned

Ban Floating "latest" Specifiers in Library Manifests: Pinning exact compatible major/minor ranges (vitest@^2.1.8 paired with vite@^5.0.0) prevents multi-hour ERESOLVE and ETARGET lockfile deadlocks across Vite and Storybook toolchains.

Use Inline Styles for Runtime Customization & Critical Geometries Under Tailwind v4: Tailwind CSS v4 is strictly a static build-time utility compiler; dynamic hex theme props (bannerBg, itemHoverBg, accentColor) and rigid structural grids (repeat(7, minmax(0, 1fr)) calendars) belong in React style objects so they can never be purged or overridden.

Detect .dark Ancestors Defensively in Distributed Components: Because consuming Tailwind v4 apps may not configure @custom-variant dark, pairing el.closest('.dark') with a MutationObserver guarantees accessible dark-mode contrast in scoped .dark containers out of the box.

Harden Public Props Against Both React 19 tsc Strictness and Storybook Autodocs: Always Omit<> colliding native HTML attributes (content, prefix, defaultChecked), parameterize React.ReactElement<Props> on cloneElement calls, keep JSX-bearing arrays out of serialized Storybook args, and pair React.ReactNode props with runtime guards + argTypes select/mapping controls.

Own Core Primitives & Run Quality Gates Locally First: Implementing accessible primitives natively in React 19 yielded an 18.00 kB gzipped bundle free of third-party peer churn, while local ESLint 9, Prettier, tsc --noEmit, and Vitest scripts deliver production code quality at zero cloud cost.
