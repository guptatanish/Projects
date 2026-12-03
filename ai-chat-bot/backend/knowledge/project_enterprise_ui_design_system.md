# Enterprise UI — React 19 Component Library & Design System (enterprise-ui)

An enterprise-grade, accessible React 19 + TypeScript component library and design system built with Vite (Library Mode), Tailwind CSS v4, and Storybook 8.

enterprise-ui delivers a standardized catalog of 34 production UI components and 6 foundational layout/interaction building blocks (40 modules total), paired with design-token MDX documentation, .dark ancestor-aware theming, and JIT-safe inline CSS/hex color overrides so consuming React applications can ship consistent enterprise interfaces without Tailwind v4 purging pitfalls, CSS specificity clashes, or third-party UI-primitive runtime bloat.

## Table of Contents

Executive Overview & Core Architecture

Build Pipeline & Repository Structure

Complete Component & Feature Catalog

Technology Stack & Dependencies

Prerequisites, Installation & CLI Workflows

Configuration, Design Tokens & Theming Conventions

Component Usage Guide & Code Examples

Key Engineering Decisions & Production Resolutions

Project Milestone Status, Known Limitations & Future Roadmap

## 1. Executive Overview & Core Architecture

### 1.1 The Problem Solved

Scaling frontend development across multiple enterprise React applications often leads to duplicated UI primitives, inconsistent accessibility (WAI-ARIA / keyboard navigation), dark-mode contrast regressions, and brittle runtime styling when teams attempt to pass dynamic brand or status hex colors into Tailwind CSS v4 utility classes that only compile static build-time tokens.

### 1.2 How enterprise-ui Works

Zero-Bloat Native React 19 Primitives: Implements complex interactive widgets (DateTimePicker, ComboBox, OverflowMenu, Rating, Checkbox, RadioGroup, NumericInput, SlideIndicator) natively in React 19 + TypeScript with WAI-ARIA semantics, full keyboard navigation, and inline SVGs—keeping react and react-dom externalized and limiting runtime dependencies to just four lightweight styling/font utilities.

Dual-Format Library Packaging: Uses Vite Library Mode and vite-plugin-dts (tsc && vite build) to emit tree-shakeable ES Modules (dist/index.mjs), CommonJS (dist/index.cjs), compiled stylesheet tokens (dist/style.css), and strict TypeScript declarations (dist/index.d.ts).

JIT-Safe Runtime Color Customization & Scoped Dark Mode: Exposes explicit hex/CSS color override props mapped to inline React style objects alongside MutationObserver-backed .dark ancestor detection so arbitrary runtime colors and embedded dark containers render deterministically without requiring custom consumer Tailwind configs.

Interactive Storybook 8 Workshop: Colocates *.stories.tsx suites with every component alongside @storybook/addon-a11y, @storybook/addon-themes, and MDX token guides (Colors.mdx, Typography.mdx).

## 2. Build Pipeline & Repository Structure

### 2.1 Authoring, Verification & Distribution Flow

```
┌─────────────────────────────────────────────────────────────────────────────────┐

│ 1. AUTHORING LAYER (src/)                                                       │

│    • 34 Core UI Components + 6 Building Blocks (React.forwardRef + CVA + cn())  │

│    • JIT-Safe Inline Color Props + .dark MutationObserver Theme Awareness       │

│    • Colocated *.stories.tsx + MDX Token Docs (Colors.mdx, Typography.mdx)      │

│    • Barrel Entry Point (src/index.ts)                                          │

└──────────────────────┬───────────────────────────────────────┬──────────────────┘

                       │                                       │

                       ▼                                       ▼

┌──────────────────────────────────────────┐ ┌────────────────────────────────────┐

│ 2A. LOCAL QUALITY GATES & WORKSHOP       │ │ 2B. PRODUCTION BUNDLER             │

│    • Typecheck: tsc --noEmit (React 19)  │ │    • npm run build (tsc && vite)   │

│    • Lint: ESLint 9 Flat Config          │ │    • Externalizes react/react-dom  │

│    • Format: Prettier (.prettierrc)      │ │    • Emits dist/index.mjs (ESM)    │

│    • Test: Vitest 2.1.8 + RTL + JSDOM    │ │    • Emits dist/index.cjs (CJS)    │

│    • Docs: Storybook 8 (127.0.0.1:6006)  │ │    • Emits dist/index.d.ts + CSS   │

└──────────────────────────────────────────┘ └─────────────────┬──────────────────┘

                                                               │

                                                               ▼

┌─────────────────────────────────────────────────────────────────────────────────┐

│ 3. CONSUMING HOST APPLICATIONS (React 19+)                                      │

│    • import { DateTimePicker, Banner, Card } from 'enterprise-ui';              │

│    • import 'enterprise-ui/dist/style.css';                                     │

└─────────────────────────────────────────────────────────────────────────────────┘

```
### 2.2 Directory Structure

```
enterprise-ui/

├── .storybook/                     # Storybook 8 Vite builder, addons & preview configuration

├── dist/                           # Production build output (gitignored)

│   ├── index.mjs                   # ES Module bundle

│   ├── index.cjs                   # CommonJS bundle

│   ├── index.d.ts                  # Strict TypeScript type declarations

│   └── style.css                   # Extracted Tailwind CSS v4 + design token stylesheet

├── src/

│   ├── components/                 # 34 UI components & 6 building blocks (Component.tsx + *.stories.tsx)

│   │   ├── Accordion/

│   │   ├── Avatar/

│   │   ├── Badge/                  # Custom ReactNode content support (Omit HTML 'content')

│   │   ├── Banner/                 # Dismissible status banner + inline hex color overrides

│   │   ├── Breadcrumb/             # Compound subcomponents + asChild React.cloneElement support

│   │   ├── Button/

│   │   ├── ButtonGroup/

│   │   ├── Card/                   # Elevated/interactive surface + CardHeader/Title/Content/Footer

│   │   ├── Checkbox/               # Checked, unchecked & 'indeterminate' tri-state control

│   │   ├── Chip/                   # Tag/filter pill with CVA boolean coercion

│   │   ├── Collapsible/            # [Building Block] Expandable content container

│   │   ├── ComboBox/               # Searchable autocomplete dropdown

│   │   ├── DataTable/              # Structured tabular data display

│   │   ├── DateTimePicker/         # Date/Time/DateTime picker (12h/24h, H:M:S, Month/Year grids)

│   │   ├── Dialog/

│   │   ├── Divider/                # [Building Block] Horizontal/vertical layout separator

│   │   ├── Drawer/                 # [Building Block] Slide-over edge panel

│   │   ├── FileUpload/

│   │   ├── InputField/

│   │   ├── List/                   # [Building Block] Structured item list primitive

│   │   ├── Modal/                  # [Building Block] Overlay dialog container

│   │   ├── NumericInput/           # Stepper number input with ReactNode prefix support

│   │   ├── OverflowMenu/           # Contextual menu with viewport-safe alignment & inline hover styles

│   │   ├── Popover/                # [Building Block] Floating anchored surface

│   │   ├── ProgressBar/            # Determinate indicator with .dark ancestor observer

│   │   ├── RadioGroup/             # Accessible radio list with Selected readout & .dark contrast

│   │   ├── Rating/                 # Half-step star/custom glyph rating with ReactNode {} guard

│   │   ├── SearchInput/

│   │   ├── Select/

│   │   ├── SideNavigation/

│   │   ├── Skeleton/

│   │   ├── SlideIndicator/         # Carousel/step pagination dots with keyboard navigation

│   │   ├── Slider/

│   │   ├── Spinner/

│   │   ├── Stepper/

│   │   ├── Tabs/

│   │   ├── Textarea/

│   │   ├── ToastNotification/

│   │   ├── Toggle/

│   │   └── Tooltip/

│   ├── docs/

│   │   ├── Colors.mdx              # Light surface, dark surface, semantic tokens & override conventions

│   │   └── Typography.mdx          # Self-hosted Inter font scale & weight documentation

│   ├── styles/                     # Global CSS custom properties & Tailwind v4 entry styles

│   ├── utils/

│   │   └── cn.ts                   # clsx + tailwind-merge class composition helper

│   └── index.ts                    # Root barrel file exporting all 40 modules & TypeScript interfaces

├── .gitignore

├── .prettierrc                     # Code formatting rules (singleQuote, printWidth: 100, es5 commas)

├── eslint.config.mjs               # ESLint 9 flat config (TypeScript + React Hooks)

├── package.json                    # Scripts, peerDependencies, dependencies & locked devDependencies

├── package-lock.json

├── tsconfig.json                   # Strict React 19 TypeScript compiler configuration

├── vite.config.ts                  # Vite Library Mode + vite-plugin-dts bundler config

└── vitest.shims.d.ts               # Test environment type shims

```

## 3. Complete Component & Feature Catalog

### 3.1 Core UI Components (34 Implemented)

| Category | Count | Shipped Components & Subcomponents |
| --- | --- | --- |
| Inputs & Forms | 15 | Button, Button Group, Checkbox (with 'indeterminate' tri-state), Combo Box, Date & Time Picker (DateTimePicker — date / time / datetime modes, 12h/24h, HH:MM:SS columns, clickable Month & Year grids, minDate/maxDate, weekStartsOn, clearable), File Upload, Input Field, Numeric Input, Radio Group, Rating (half-ratings + custom icon support), Search Input, Select, Slider, Textarea, Toggle |
| Data Display & Surfaces | 7 | Accordion, Avatar, Badge, Card (CardHeader, CardTitle, CardDescription, CardContent, CardFooter), Chip, Data Table, Slide Indicator |
| Feedback & Status | 7 | Banner (dismissible + custom action slot + inline hex overrides), Dialog, Progress Bar, Skeleton, Spinner, Toast Notification, Tooltip |
| Navigation & Workflows | 5 | Breadcrumb (BreadcrumbList, BreadcrumbItem, BreadcrumbLink with asChild, BreadcrumbPage, BreadcrumbSeparator, BreadcrumbEllipsis), Overflow Menu (dividers, destructive actions, edge-clipping protection), Side Navigation, Stepper, Tabs |

### 3.2 Foundational Building Blocks (6 Implemented)

| Building Block | Architectural Role |
| --- | --- |
| Collapsible | Expand/collapse disclosure primitive for progressive content sections |
| Divider | Semantic horizontal and vertical visual rule |
| Drawer | Slide-out edge overlay sheet for contextual forms and secondary navigation |
| List | Standardized vertical item list container with consistent spacing and borders |
| Modal | Focus-aware centered backdrop overlay primitive |
| Popover | Anchored floating container powering pickers and contextual callouts |

### 3.3 Design System & Developer Experience Capabilities

Interactive Storybook 8 Documentation: Autodocs prop tables, custom Storybook controls (including color pickers and mapped icon selectors), @storybook/addon-a11y WCAG auditing, @storybook/addon-themes dark/light previewing, and dedicated DarkModeDocs stories.

JIT-Safe Inline Color System: Supports arbitrary hex/RGB/CSS color props (cardBg, bannerBg, contentColor, borderColor, textColor, mutedTextColor, accentColor, hoverBgColor, activeColor, trackBg, indicatorBg, menuBg, itemHoverBg) via React inline styles alongside standard Tailwind className overrides.

Automated Local Verification: Pre-wired scripts for strict TypeScript checking (tsc --noEmit), ESLint 9 flat-config linting, Prettier formatting checks, and Vitest + JSDOM unit testing.

## 4. Technology Stack & Dependencies

| Layer | Package | Version | Purpose |
| --- | --- | --- | --- |
| Peer Dependencies | react, react-dom | ^19.0.0 | Host application UI runtime (externalized from bundle) |
| Runtime Styling & Fonts | class-variance-authority | ^0.7.1 | Type-safe component variant definitions (cva) |
| Runtime Class Merging | clsx + tailwind-merge | ^2.1.1 / ^3.7.0 | Conflict-free Tailwind class merging via src/utils/cn.ts |
| Runtime Typography | @fontsource/inter | ^5.3.0 | Self-hosted Inter font family |
| Bundler & Declarations | vite, @vitejs/plugin-react, vite-plugin-dts | ^5.0.0 / ^4.0.0 / ^3.0.0 | Dual ESM/CJS Library Mode compilation & .d.ts generation |
| Language & Types | typescript, @types/react, @types/react-dom | ^5.7.2 / ^19.0.0 | Strict React 19 static type checking |
| CSS Engine | tailwindcss, @tailwindcss/vite, @tailwindcss/postcss, postcss, autoprefixer | ^4.3.5 / ^8.5.32 / ^10.6.2 | Tailwind CSS v4 Oxide compilation & stylesheet extraction |
| Documentation Workshop | storybook, @storybook/react-vite, addon-essentials, addon-docs, addon-a11y, addon-themes | ^8.6.14 | Interactive component catalog, MDX docs & accessibility checks |
| Linting & Formatting | eslint, @eslint/js, typescript-eslint, eslint-plugin-react-hooks, globals, prettier | ^9.15.0 / ^8.15.0 / ^5.0.0 / ^3.4.2 | ESLint 9 flat config static analysis & code formatting |
| Unit Testing | vitest, @vitest/coverage-v8, @testing-library/react, @testing-library/jest-dom, jsdom | ^2.1.8 / ^16.1.0 / ^6.6.3 / ^25.0.1 | Headless component unit testing & V8 code coverage |

## 5. Prerequisites, Installation & CLI Workflows

### 5.1 System Prerequisites

Node.js: v20.x LTS or newer (required by Tailwind CSS v4's @tailwindcss/oxide engine, ESLint 9, and Vite 5).

npm: v10.x or newer.

### 5.2 Local Installation & Clean Reset

```
# Navigate into the project directory and install locked dependencies

cd enterprise-ui

npm install

```

If switching branches ever introduces stale node_modules or peer-dependency lockfile drift on Windows PowerShell:

```
Remove-Item -Recurse -Force node_modules, package-lock.json -ErrorAction SilentlyContinue

npm install

```
### 5.3 Standard CLI Commands

| Command | Action |
| --- | --- |
| npm run storybook | Launches the interactive Storybook 8 dev server at [http://127.0.0.1:6006](http://127.0.0.1:6006) |
| npm run build | Runs tsc && vite build to emit dist/index.mjs, dist/index.cjs, dist/index.d.ts, and dist/style.css |
| npm run build-storybook | Compiles a static deployable Storybook site into storybook-static/ |
| npm run typecheck | Runs strict TypeScript validation (tsc --noEmit) with zero file emission |
| npm run lint | Lints src/ and .storybook/ using ESLint 9 (eslint.config.mjs) |
| npm run format:check | Verifies repository formatting against .prettierrc rules |
| npm test | Runs the Vitest unit test suite once |
| npm run test:watch | Runs Vitest in interactive watch mode |
| npm run test:coverage | Generates V8 code coverage reports via @vitest/coverage-v8 |

## 6. Configuration, Design Tokens & Theming Conventions

### 6.1 Environment Variables

Milestones 1–5 (Local Development, Build & Storybook): Zero .env files or external API keys are required.

Milestone 8 (Deferred Private Publishing): Registry authentication tokens will be supplied via local .npmrc and CI secret variables when package distribution is activated.

### 6.2 Core Tooling Configuration Files

vite.config.ts: Configures Vite in Library Mode, externalizes react and react-dom, extracts dist/style.css, and invokes vite-plugin-dts for unified declaration output.

tsconfig.json: Enforces strict: true against @types/react@^19.0.0 and @types/react-dom@^19.0.0.

eslint.config.mjs: ESLint 9 flat configuration integrating @eslint/js, typescript-eslint, eslint-plugin-react-hooks, and browser/Node globals while ignoring dist/**, storybook-static/**, node_modules/**, and coverage/**.

.prettierrc: Enforces semi: true, singleQuote: true, trailingComma: "es5", printWidth: 100, and tabWidth: 2.

### 6.3 Design Tokens & Inline Color Override Conventions (src/docs/Colors.mdx)

Components respect CSS custom properties for Light Surface, Dark Surface, and Semantic/Accent states out of the box, while exposing inline hex/CSS override props that bypass Tailwind JIT purging:

| Component Family | Supported Inline Color Override Props |
| --- | --- |
| Card | cardBg (e.g., "#f4f4f5"), borderColor, textColor |
| Banner | bannerBg, contentColor, borderColor (plus backward-compatible Tailwind className support) |
| OverflowMenu | menuBg, itemHoverBg, borderColor, textColor |
| DateTimePicker | accentColor, hoverBgColor, bgColor, borderColor, textColor, mutedTextColor |
| ProgressBar / RadioGroup / Rating / Chip / Checkbox / SlideIndicator | trackBg, indicatorBg, activeColor, accentColor, bgColor, borderColor, textColor |

## 7. Component Usage Guide & Code Examples

### 7.1 DateTimePicker (Date, Time, or Combined with 12h/24h, Seconds & Month/Year Grids)

```
import { useState } from 'react';

import { DateTimePicker } from 'enterprise-ui';

import 'enterprise-ui/dist/style.css';

export function ScheduleForm() {

  const [scheduledAt, setScheduledAt] = useState<Date | null>(new Date(2026, 10, 22, 16, 30, 0));

  return (

    <DateTimePicker

      mode="datetime"

      timeFormat="12h"

      minuteStep={1}

      weekStartsOn={1}

      size="medium"

      clearable

      value={scheduledAt}

      onChange={setScheduledAt}

      accentColor="#2563eb"

      hoverBgColor="#eff6ff"

    />

  );

}

```
### 7.2 Banner (Inline Hex Overrides, Dismissible State & Custom Action Slot)

```
import { Banner } from 'enterprise-ui';

export function MaintenanceNotice({ onDismiss }: { onDismiss: () => void }) {

  return (

    <Banner

      variant="default"

      bannerBg="#4f46e5"

      contentColor="#eef2ff"

      borderColor="#4338ca"

      isDismissible

      onClose={onDismiss}

      action={

        <button className="bg-white text-[#312e81] px-4 py-2 text-xs font-bold rounded-sm">

          View Schedule

        </button>

      }

    >

      Scheduled maintenance window begins Sunday at 02:00 AM IST.

    </Banner>

  );

}

```
### 7.3 Card & OverflowMenu (Elevated Interactive Card with Right-Aligned Menu)

```
import {

  Card,

  CardHeader,

  CardTitle,

  CardDescription,

  CardContent,

  OverflowMenu,

} from 'enterprise-ui';

export function ProjectCard() {

  return (

    <Card variant="elevated" isInteractive cardBg="#f4f4f5" className="w-[350px]">

      <CardHeader className="flex-row items-start justify-between">

        <div>

          <CardTitle>Enterprise Portal</CardTitle>

          <CardDescription>Production workspace</CardDescription>

        </div>

        <OverflowMenu

          align="right"

          items={[

            { label: 'Edit', onClick: () => console.log('Edit') },

            { label: 'Duplicate', divider: true, onClick: () => console.log('Duplicate') },

            { label: 'Delete', destructive: true, onClick: () => console.log('Delete') },

          ]}

        />

      </CardHeader>

      <CardContent>

        <p className="text-sm">All deployments are healthy.</p>

      </CardContent>

    </Card>

  );

}

```
### 7.4 Rating, ProgressBar & RadioGroup

```
import { useState } from 'react';

import { Rating, ProgressBar, RadioGroup } from 'enterprise-ui';

export function FeedbackPanel() {

  const [score, setScore] = useState(4);

  const [delivery, setDelivery] = useState('standard');

  return (

    <div className="flex flex-col gap-6 max-w-md">

      <Rating value={score} onValueChange={setScore} max={5} allowHalf showValue />

      <ProgressBar value={80} showLabel size="medium" />

      <RadioGroup

        value={delivery}

        onValueChange={setDelivery}

        options={[

          { value: 'standard', label: 'Standard Delivery' },

          { value: 'express', label: 'Express Delivery' },

          { value: 'pickup', label: 'Store Pickup' },

        ]}

      />

    </div>

  );

}

```

## 8. Key Engineering Decisions & Production Resolutions

### 8.1 Self-Contained Native React 19 Primitives Over Heavy Third-Party Wrappers

Decision: Although initial design drafts considered external headless libraries (Radix UI, react-day-picker, date-fns), all 40 shipped modules were implemented directly in React 19 + TypeScript with native WAI-ARIA roles, full keyboard support (Arrow keys, Home, End, Escape, Enter/Space), outside-click listeners, and crisp inline SVGs.

Impact: Eliminated transitive peer-dependency churn on React 19 upgrades and kept the production runtime footprint minimal (class-variance-authority, clsx, tailwind-merge, and @fontsource/inter).

### 8.2 Bypassing Tailwind CSS v4 JIT Purging for Dynamic Hex Colors & Calendar Grids

Inline Color Override Architecture: Tailwind CSS v4 compiles only static utility tokens discovered in source files at build time; passing dynamic hex values through arbitrary CSS-variable classes (e.g., hover:bg-[var(--om-hover)] or dynamic bannerBg strings) failed in Storybook live controls. Components (Card, Banner, Checkbox, Chip, OverflowMenu, ProgressBar, RadioGroup, Rating, SlideIndicator, DateTimePicker) therefore bind custom colors directly through React inline style objects (backgroundColor, borderColor, color) with stateful hover handlers where needed.

Deterministic Calendar & Picker Grids (DateTimePicker): Tailwind v4's grid-cols-7 failed to lay out weekday headers and date cells horizontally in isolated Storybook builds, causing days to stack vertically. Applying explicit inline display: 'grid' with gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' for day views and repeat(3, minmax(0, 1fr)) for clickable Month/Year selector grids—alongside 3-column Hour : Minute (00–59) : Second (00–59) [AM/PM] time pickers—guaranteed rock-solid layout across every host build setup.

### 8.3 MutationObserver .dark Ancestor Detection (ProgressBar & RadioGroup)

Decision: In Tailwind CSS v4, dark: utility variants do not automatically respond to scoped .dark wrapper divs unless a consuming application configures @custom-variant dark, which caused dark-on-dark contrast failures inside Storybook dark preview blocks. Both ProgressBar and RadioGroup inspect el.closest('.dark') paired with a MutationObserver watching class mutations on ancestor nodes, automatically applying high-contrast dark track, surface, and text fallback styles while preserving explicit prop overrides and RadioGroup's Selected readout.

### 8.4 React 19 Strict TypeScript Compatibility (@types/react@^19.0.0)

Decision: Resolved 7 strict tsc compilation errors surfaced by React 19's tightened DOM and ReactElement types without breaking public component APIs:

Attribute Collisions (Omit<..., ...>): Omitted native HTML content on BadgeProps, defaultChecked on CheckboxProps (to allow 'indeterminate'), and prefix on NumericInputProps (to accept React.ReactNode icons/adornments).

Strict cloneElement Narrowing (BreadcrumbLink): Explicitly typed asChild targets as React.ReactElement<React.HTMLAttributes<HTMLElement>> to satisfy React 19's unknown element props default.

CVA & Event Widening (Chip & SlideIndicator): Coerced nullable CVA disabled variants via Boolean(disabled) in Chip.tsx and widened handleKeyDown in SlideIndicator.tsx from React.KeyboardEvent<HTMLDivElement> to React.KeyboardEvent<HTMLElement> so <button> tab elements compile cleanly.

### 8.5 Guarding Rating Against Storybook ReactNode {} Control Crashes & OverflowMenu Clipping

Storybook ReactNode Guard (Rating): Storybook autodocs renders a raw JSON {} editor for icon?: React.ReactNode props; editing it passed a plain empty object {} into React, throwing Objects are not valid as a React child. Added a runtime isValidRenderableIcon guard and safe per-item React.cloneElement glyph cloning inside Rating.tsx, plus a clean 4-option select control (Star, Heart, Flame, Thumbs Up) in Rating.stories.tsx.

Viewport-Safe Menu Positioning (OverflowMenu): Fixed left-edge dropdown clipping in CustomTrigger, DisabledItems, and CustomColorsDemo stories by adjusting container alignment and menu positioning coordinates.

### 8.6 Vite 5 & Vitest 2 Semver Lockfile Alignment

Decision: Floating "latest" version specifiers in package.json originally pulled vitest@5.1.0—which requires vite@^6.4.0 || ^7.0.0 || ^8.0.0 and broke npm install against vite@^5.0.0—while @vitest/browser-playwright@^2.1.8 failed with ETARGET (not published for Vitest 2.x). Removing @vitest/browser-playwright and pinning vitest@^2.1.8 + @vitest/coverage-v8@^2.1.8 produced a clean, reproducible lockfile.

## 9. Project Milestone Status, Known Limitations & Future Roadmap

### 9.1 Milestone Delivery Tracker

| Milestone | Scope Summary | Planned Effort | Current Status |
| --- | --- | --- | --- |
| Milestone 1 | Core Architecture & Pipeline Setup (Vite Lib Mode, TS, Tailwind, cn(), Storybook 8) | 7 tasks (12 hrs) | Completed |
| Milestone 2 | Design Tokens & Foundation (Light/Dark CSS variables, Inter font, Colors.mdx, Typography.mdx) | 8 tasks (12 hrs) | Completed |
| Milestone 3 | Level 1 Components — Stateless & Basic UI | 7 tasks (21 hrs) | Completed |
| Milestone 4 | Level 2 Components — Forms & Overlays | 8 tasks (36 hrs) | Completed |
| Milestone 5 | Level 3 Components — Data, Pickers & Layout (34 components + 6 building blocks complete) | 8 tasks (33.5 hrs) | Completed |
| Milestone 6 | CI/CD Automation, Automated Testing & Release Pipeline | 5 tasks (18 hrs) | On Hold (local ESLint 9, Prettier & Vitest wired) |
| Milestone 7 | Visual Regression Testing (Chromatic / Percy) | 4 tasks (15 hrs) | On Hold |
| Milestone 8 | Private Registry Distribution & Hosted Storybook Docs | 6 tasks (13.5 hrs) | On Hold |

### 9.2 Known Limitations & Future Roadmap

Deferred Paid Cloud/SaaS Milestones (Milestones 6–8): Hosted CI runners, Chromatic/Percy visual snapshot baselines, private npm Pro registry hosting, and cloud Storybook hosting are intentionally placed on hold to avoid recurring infrastructure costs, while keeping 100% of linting, formatting, type-checking, and test runners operational locally.

Component Unit Test Authoring (>85% Coverage Target): vitest, jsdom, and @testing-library/react are installed and wired into package.json, and next steps before Milestone 6 sign-off are adding an explicit test: { environment: 'jsdom' } block in vite.config.ts and authoring colocated *.test.tsx suites across all 40 modules.

Package "exports" Map & Tarball Verification: Prior to Milestone 8 registry publishing, expand package.json (main, module, types) with a strict "exports" map exposing ".", "./style.css", and shared token presets, verified via npm pack --dry-run.

Storybook Patch Alignment & Dev-Dependency Audits: Align minor patch skew between @storybook/core (8.6.19) and @storybook/addon-essentials (8.6.14) to silence startup warnings and periodically audit transitive Storybook/build devDependencies.

Phase 2 Component & Building Block Roadmap (8 Planned Additions):

New Core Components (5): Pagination, Command (Command Palette), Tree View, Transfer List (Dual Listbox), and Empty State.

New Building Blocks (3): Alert, Context Menu, and Scroll Area.
