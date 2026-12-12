---
name: sunset-full.md
version: 0.18.0
status: stable
updated: 2026-12-09
---
> @coditas-ai/sunset-ui 0.18.0. Generated, do not edit. The real copy is node_modules/@coditas-ai/sunset-ui/agents/sunset-full.md.

# Sunset UI: full documentation

- Sunset components cannot be restyled; never pass className, style, asChild or render.
- Use layout props or your own wrapper elements for layout.
- Everything must be inside SunsetProvider.
- Picture icons use weight="duotone". Glyphs (check, minus, plus, x, carets, arrows, chevrons, dots, spinner) use the default weight. Sunset gives every Phosphor icon the bold line.
- Dialog (centred) to confirm, for a one-step create or edit form of any length (`size` md/lg for a wide one; a tall one scrolls with its title and buttons in view), a blocking decision or a one-item preview; a drawer (side Sheet) for list-row detail, filters and settings, or a side task, never a create or edit form; a multi-step form gets its own page. Inside a dialog: no decorative hints or info alerts, but a field description for a needed format or limit, and one destructive Alert for an error the action returned, are fine. Never a drawer on a drawer or a dialog on a dialog; a dialog on a drawer is fine.
- Gaps between blocks in the content area are 12px. Never set your own gap: Grid, StatCardRow, a row Stack of cards, Page, Section and SidebarInset already use it.
- Cards in a GridItem or a row Stack share the row's height (CardFooter at the bottom) and, in a Stack, its width. A CardContent with a Table or a list of ListRows/Items stops at 480px with Show all. Don't set card heights or widths yourself.
- Never copy Sunset source into an app or fetch component code from upstream vendors — install the package (@coditas-ai/sunset-ui).

# Getting Started

The guide for developers: set up an app to use Sunset (once per app), then build with it inside its
rules. Designers: start with [Using Sunset](/docs/using-sunset).

## 1. Sign in to the registry

`@coditas-ai/sunset-ui` is published to a private npm registry, `https://npm.therixai.com`. Sign in
there with your Coditas account. The **Setup guide** on that page shows your personal token, ready to
copy.

The token lasts 30 days. When it expires, installs fail with a `401`: sign in again and copy the new one.

## 2. `.npmrc`

Tell npm where `@coditas-ai` packages come from. In your project's `.npmrc`, committed:

```ini
@coditas-ai:registry=https://npm.therixai.com/
```

Only `@coditas-ai` packages come from this registry. Everything else still comes from the public npm
registry.

Your token goes in `~/.npmrc`, in your home folder, never in the project:

```ini
//npm.therixai.com/:_authToken=<your token>
```

**In CI**, don't use a personal token: it expires and is tied to you. Ask the registry admin for the
read-only CI account, store its password as the secret `NPM_THERIXAI_PASSWORD`, and log in before
installing:

```sh
BODY=$(node -e 'console.log(JSON.stringify({name: "ci-reader", password: process.env.NPM_THERIXAI_PASSWORD}))')
TOKEN=$(curl -fsS -u "ci-reader:$NPM_THERIXAI_PASSWORD" -X PUT \
  -H 'content-type: application/json' -d "$BODY" \
  https://npm.therixai.com/-/user/org.couchdb.user:ci-reader \
  | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>console.log(JSON.parse(d).token))')
npm config set //npm.therixai.com/:_authToken "$TOKEN"
```

Save those lines as `scripts/npm-login.sh` in your repo. Then:

**GitHub Actions**, before `npm ci`:

```yaml
- name: Log in to npm.therixai.com
  run: sh scripts/npm-login.sh
  env:
    NPM_THERIXAI_PASSWORD: ${{ secrets.NPM_THERIXAI_PASSWORD }}
- run: npm ci
```

**Docker**: pass the password as a build secret, so it never lands in an image layer, and log in in the
same `RUN` as the install:

```dockerfile
# syntax=docker/dockerfile:1
FROM node:22-slim AS deps
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json .npmrc scripts/npm-login.sh ./
RUN --mount=type=secret,id=npm_therixai_password \
    NPM_THERIXAI_PASSWORD="$(cat /run/secrets/npm_therixai_password)" sh npm-login.sh \
    && npm ci \
    && npm config delete //npm.therixai.com/:_authToken
```

```sh
docker build --secret id=npm_therixai_password,env=NPM_THERIXAI_PASSWORD .
```

In GitHub Actions, `docker/build-push-action` takes the same secret:
`secrets: npm_therixai_password=${{ secrets.NPM_THERIXAI_PASSWORD }}`.

## 3. Install

```sh
npm install @coditas-ai/sunset-ui recharts
```

pnpm: `pnpm add @coditas-ai/sunset-ui recharts`.

`react` and `react-dom` (19.2 or later) and `recharts` (3.8 or later) are peer dependencies. You build charts from
recharts' parts yourself, and they must be the same copy Sunset's chart components use, so it's needed
even if you don't use charts.

**One component at a time.** Each component also has its own entry point, named after its file:
`import { Button } from "@coditas-ai/sunset-ui/button"`, `import { SunsetProvider } from
"@coditas-ai/sunset-ui/sunset-provider"`. They're the same components the main entry point exports.
Use them when your bundler can't drop the components you don't use: in a Next.js App Router page,
importing one component from `@coditas-ai/sunset-ui` ships them all.

## 4. `styles.css`

```ts
import "@coditas-ai/sunset-ui/styles.css"
```

Every Sunset component's own look. Import it once, at your app's entry point (a Next.js root layout, a
Vite `main.tsx`). Your own CSS can't override it, even a plain `button { background: red }`: that's
deliberate.

**Inside `SunsetProvider`, Sunset's look wins over your app's old brand.** Since 0.14.1:

- **Every button is flat.** No `button`, `[role="button"]` or button-type `input` inside the provider
  shows a background image, your own included, so an old brand's gradients disappear. Outside the
  provider your buttons keep them.
- **The provider's area always shows Sunset's background**, whatever colour or gradient your CSS
  gives it. `background={false}` still turns it off.
- **With `canvas`, the whole page does too:** `<html>` and `<body>` get Sunset's background colour and
  lose any background image your CSS sets.

These rules are `!important`, so no class, `!important` or Tailwind `!` utility in your app overrides
them.

### Theme

Every Coditas app uses the `default` theme: the Coditas palette, Coditas blue on warm light grey, ink
text, Inter and Urbanist, 12px corners, and deep navy in dark mode. `styles.css` includes it; there is
nothing else to import. The other theme files in the package (`lime`, `outfit`, `violet`) are internal
to these docs' templates: don't import them in an app.

## 5. `base.css`

```ts
import "@coditas-ai/sunset-ui/base.css"
```

Sunset's fonts, colours and typography for your own plain content inside `SunsetProvider`: body text,
headings, paragraphs, links, quotes. Nothing outside the provider is touched. **Lists are opt-in:**
bullets and numbering apply only inside an element with the `sunset-prose` class, so a navigation list
or a card built from `<ul>` isn't given bullets by accident.

**It never styles form controls** (`button`, `input`, `select`, `textarea`, `label`). Those are what
embedded third-party widgets (a checkout, a chat, a map) are built from, and restyling them by tag would
reach into those widgets. Every Coditas app imports `base.css`.

**Your own CSS wins over it.** `base.css` is in the `base` cascade layer, so your classes, Tailwind 4
utilities included, override it, and it only fills in where your app sets nothing. In a Tailwind 3 app,
Tailwind's preflight wins over it too: plain headings and links look as they do on the rest of your page.

**Keep it off a screen you haven't moved to Sunset yet.** Add `data-sunset-base="off"` to any element,
and nothing in `base.css` applies to it or inside it:

```tsx
<div data-sunset-base="off">
  <LegacyReport />
</div>
```

## 6. `SunsetProvider`

Wrap your app, or the part of it that uses Sunset, once:

```tsx
import { SunsetProvider } from "@coditas-ai/sunset-ui"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SunsetProvider theme="light">{children}</SunsetProvider>
      </body>
    </html>
  )
}
```

It does three things:

- **Scopes Sunset's styles and theme** to the element it renders, and gives dialogs, menus and toasts a
  container to open into.
- **Includes a `TooltipProvider`**, so tooltips work anywhere without their own setup.
- **Resolves the theme** for every component inside.

`theme` is `"light"` (the default), `"dark"` or `"system"` (follows the operating system live). If
your app has its own theme switch, pass its resolved value (`"light"` or `"dark"`) rather than running
two theme systems. Providers can be nested: each sets the theme for everything inside it.

**Without a provider, components that open over the page throw on their first render in development**,
naming the component: the page goes blank. In production they fall back to an unstyled, light
container and warn once.

## 7. Client-side navigation

Every Sunset component that renders a link — `Button`, `Item` and `Marker` with `href`, `BreadcrumbLink`,
`PaginationLink`, `SidebarMenuButton` and `SidebarMenuSubButton` with an `<a>` child,
`NavigationMenuLink`, `HoverCardTrigger` — renders a real `<a href>`. By default a click loads the page.
Give `SunsetProvider` your router's `navigate` function and an ordinary left click goes through your
router instead, with no full page load. Ctrl/Cmd-click, Shift-click, the middle button,
`target="_blank"`, `download`, links to other sites and jumps within the page keep the browser's
behaviour.

**Next.js (App Router).** The root layout is a server component, so put the provider in a small client
component:

```tsx
// app/providers.tsx
"use client"
import { useRouter } from "next/navigation"
import { SunsetProvider } from "@coditas-ai/sunset-ui"

export function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  return (
    <SunsetProvider theme="light" navigate={(href) => router.push(href)}>
      {children}
    </SunsetProvider>
  )
}
```

and use `<Providers>{children}</Providers>` in `app/layout.tsx` in place of `SunsetProvider`.

**React Router.** Inside the router (a component rendered by `RouterProvider` or `BrowserRouter`):

```tsx
import { useNavigate } from "react-router"
import { SunsetProvider } from "@coditas-ai/sunset-ui"

export function Providers({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  return (
    <SunsetProvider theme="light" navigate={(href) => navigate(href)}>
      {children}
    </SunsetProvider>
  )
}
```

`navigate` gets the `href` exactly as you wrote it. If your router needs rendered links to differ —
a base path, for example — pass `resolveHref` too: it turns each `href` into the one rendered in the
page, while `navigate` still gets the original. A nested `SunsetProvider` without its own `navigate`
uses its parent's.

## The styling policy

Sunset components can't be restyled. That's the point of the library: the same component looks the same
in every Coditas app.

- **No `className`, `style`, `asChild` or `render`.** TypeScript rejects them on every component, and
  at runtime they're dropped, whether they come from plain JavaScript, `as any` or a spread object. In
  development each component warns once, naming itself and the props it dropped:
  `[sunset-ui] <Button> doesn't accept className, style; dropped.` Production drops them silently.
- **No styling under other names** either: a chart tooltip's `wrapperStyle`, `classNames` on `Calendar`,
  `className` inside toast options.
- **For layout, wrap the component in your own element**:
  `<div className="mt-4"><Button>Save</Button></div>`. Some components also take [layout
  props](#layout).
- **Don't target Sunset's internals from your CSS.** Its internal classes, `data-slot` attributes and DOM
  structure can change in any release, including a patch.
- **It's a guardrail, not a security boundary.** It stops accidental and casual restyling. Someone
  determined can still reach a component through React's internals; that isn't supported.

Three components accept some of these props for structural reasons: see [Styling policy &
exceptions](/docs/exceptions).

**Status colours are yours to read.** For your own status markers (a dot, a row tint, a chart series),
use Sunset's status tokens rather than your own hex values: `--sunset-status-success`,
`--sunset-status-warning` and `--sunset-status-info`, each with `-foreground` (text on it), `-subtle` (a
tinted background) and `-subtle-foreground` (text on that), and `--sunset-destructive` with
`--sunset-destructive-subtle` for errors. They're stable: a rename or removal is a breaking change.
Read them with `var(...)`; never set them.

## Layout

For page layout, use `Page` (the blocks of a page), `PageHeader` (its title, description and actions), `Section` (vertical space between blocks), `Grid` with
`GridItem` (12 columns) and `Stack` (a row or column with a gap). A few other components take layout
props. For anything else, use the wrapper pattern above.

| Component | Layout props |
|---|---|
| `Stack` | `direction`, `gap`, `align`, `justify`, `wrap` |
| `Grid` | `gap` |
| `GridItem` | `span`, `spanMd`, `spanLg` (1 to 12) |
| `Button` | `fullWidth`, `square` (icon-only), `noHover`, `href` (renders a link) |
| `Input` | `size` (`default`, `sm`) |
| `SelectTrigger`, `ComboboxInput` | `fullWidth` |
| `Avatar` | `shape` (`circle`, `square`), `size` |
| `Card` | `size` (`default`, `sm`) |
| `SheetContent`, `DrawerContent` | `size` (`sm` to `full`) |
| `DropdownMenuContent` | `width` (`auto`, `trigger`, `sm`, `default`, `lg`) |
| `ScrollArea`, `CarouselContent` | `height`, `maxHeight` |
| `ChartContainer` | `height`, `minHeight` |
| `Carousel` | `itemsPerView` (1 to 4) |
| `SidebarProvider` | `width`, `widthIcon`, `widthMobile` |
| `SidebarMenuButton` | `variant="highlighted"` for one prominent action |

## Common mistakes

- **No `SunsetProvider`.** Components that open over the page (dialogs, menus, popovers, selects)
  need it. Without it they throw in development, so the page goes blank rather than the dialog failing
  later: most on their first render, `Select`, `Tooltip` and `DropdownMenu` when they open. In production
  they fall back to working unstyled and warn once.
- **Sunset inside your own modal.** A modal of your app's own (not Sunset's `Dialog`) that renders into
  `<body>` puts the Sunset parts inside it outside the provider's element, where Sunset's colours and
  sizes live, so they lose their look. Render it into Sunset's container instead: most modal libraries
  take a `container` prop, and `useSunsetPortalContainer("MyModal")` returns it.
- **Setting a value without its handler.** `checked` without `onCheckedChange`, `value` without
  `onValueChange`, `open` without `onOpenChange`: the control freezes, and clicking it does nothing. Pass
  both, or use the `default…` prop (`defaultChecked`, `defaultValue`, `defaultOpen`) to let the component
  manage itself.
- **Putting a control inside a trigger.** A trigger (`DialogTrigger`, `PopoverTrigger`, `TooltipTrigger`,
  …) merges onto a single Sunset control: a `Button`, a `Toggle`, an input, another trigger, a menu item.
  Anything else (text, an icon, an `Avatar` or `Badge`) is content, and the trigger renders its own button
  around it. What doesn't work is a control that isn't one of those inside a trigger, such as your own
  button or a `ToggleGroup`: it ends up nested inside the trigger's button, and Sunset logs an error in
  development. For a tooltip, `merge` on `TooltipTrigger` puts it on your own element directly.

## Testing your app

Sunset renders in jsdom (Vitest or Jest) with no `SunsetProvider` and no shims: closed overlays, `Tabs`
and `Tooltip` work as they are. Wrap the test in `SunsetProvider` when it opens a dialog, menu or select.

Sunset ships ES modules. **Vitest** needs nothing. **Jest** compiles them with your Babel setup if you let
it, with one line in `jest.config`:

```js
transformIgnorePatterns: ["/node_modules/(?!(@coditas-ai/sunset-ui|@shadcn/react)/)"],
```

`@shadcn/react` is the one package Sunset depends on that is also ES modules only.

## Lint rules

The package ships ESLint rules for these rules, so a mistake shows in the editor rather than in review.
With ESLint 9 and `typescript-eslint`'s parser for `.tsx`:

```js
// eslint.config.mjs
import sunset from "@coditas-ai/sunset-ui/eslint"
import tseslint from "typescript-eslint"

export default [
  { files: ["**/*.{jsx,tsx}"], languageOptions: { parser: tseslint.parser }, ...sunset.configs.recommended },
]
```

| Rule | Catches |
|---|---|
| `sunset/no-seal-bypass` | `className`, `style`, `asChild` or `render` on a Sunset component, also in a spread object or toast options |
| `sunset/no-raw-color` | A hex, `rgb()` or other colour value in JSX: read a Sunset token instead |
| `sunset/no-arbitrary-values` | A Tailwind arbitrary value (`w-[13px]`) in your own `className` |
| `sunset/no-token-override` | Setting a `--sunset-*` or `--sn-*` variable |
| `sunset/no-foreign-ui-imports` | Another component kit, other icon sets, or copied component source (`components/ui`); `{ allow: [...] }` lets one through |
| `sunset/require-provider` | An app root (`app/layout`, or the file that calls `createRoot`) without `SunsetProvider` |
| `sunset/controlled-pair` | `checked`, `value`, `open` or `pressed` without its handler |
| `sunset/trigger-child` | Your own `<button>`, `<a>`, `<input>` or `<select>` inside a trigger |
| `sunset/overlay-stacking` | A dialog in a dialog, or a drawer in a drawer |
| `sunset/icon-weight` (warning) | A picture icon without `weight="duotone"`, or a glyph with a weight |
| `sunset/no-own-gap` (warning) | Your own element setting `gap` |
| `sunset/card-size` (warning) | A wrapper setting a `Card`'s height or width |

## shadcn registry

The package ships a shadcn registry. An item adds a component's or template's example to your app: a page
that imports it from the package, never its source. From the app's folder, with a `components.json`:

```sh
npx shadcn add ./node_modules/@coditas-ai/sunset-ui/registry/dialog.json
```

`registry.json` there lists every item; `sunset-ui.json` adds the package itself.

## Reading the docs without a login

This site sits behind the Coditas login. The same content ships in the package, readable offline and by
coding agents: `node_modules/@coditas-ai/sunset-ui/agents/sunset-full.md` (these guides and every
component's API and examples in one file), one file per component in `agents/components/`, and
`llms-full.txt`. `CHANGELOG.md` there has every release's changes.

## Staying up to date

Sunset is at version 0.x. While it's below 1.0, a **minor** release (0.2 → 0.3) can include breaking
changes; a **patch** release (0.2.0 → 0.2.1) never does. [System Updates](/docs/system-updates#how-updates-reach-your-app)
has a Renovate config that opens a pull request for every release and merges patch releases on its own.
Read the changelog before merging a minor one.

## Asking for something, or reporting a bug

Fill in the **[Sunset request form](https://forms.gle/CDDGwNeMXHQZkq1UA)** and choose the type: **bug**, **new
variant** (a new option on an existing component), **new component**, or **question**. For a bug,
include the component, the package version, what you tried, what you expected and what happened.

Please don't work around a gap by copying Sunset's source into your app: fixes then stop reaching you.


# Using Sunset

Sunset is Coditas's library of user-interface components: buttons, forms, menus, dialogs, charts and the
parts of an AI chat. Every Coditas app builds its screens from the same pieces, so every app looks and
behaves the same way.

This guide is for designers. Developers: [Getting Started](/docs/getting-started) covers installing
Sunset and building with it. Requests and bug reports from both go through one form (see [Asking for
something new](#asking-for-something-new)).

## What Sunset is

Sunset is a set of ready-made building blocks for app screens. A button is a block. So is a text box,
a menu, a pop-up window, a table and a chart. Developers call these blocks **components**.

Every Coditas app is built from the same blocks.

## The one rule

**A Sunset block looks the same in every Coditas app. No app can change how it looks.**

For example, the Save button in one Coditas app is exactly the same as the Save button in any other
Coditas app. Same colour, same shape, same space inside.

This is on purpose. Apps stay consistent with each other. And when a block is improved in Sunset,
every app gets the improvement.

What this means for your designs:

- **Use the blocks as they are.** If a screen needs a button, pick one of Sunset's buttons. Don't draw a
  new one.
- **If a block doesn't fit, ask for a change to Sunset.** Don't design a one-off version for one app.
  Once Sunset has it, every app can use it.
- **The page layout is yours.** Where each block goes, how wide a column is, and how much space sits
  between blocks are up to the design of the page.

## What's available

The blocks are grouped by what they're for. Each one has its own page, with live examples you can try.

- [Foundations](/docs/foundations/sunset-provider): the setup every app needs.
- [Actions](/docs/components/actions/button): buttons, and on/off buttons.
- [Forms](/docs/components/forms/input): text boxes, checkboxes, switches, drop-down lists, date pickers, a step-by-step questionnaire.
- [Overlays](/docs/components/overlays/dialog): things that open over the page: pop-up windows, side panels, menus, tooltips, a search box for commands.
- [Navigation](/docs/components/navigation/sidebar): side menus, tabs, breadcrumbs ("Home › Settings"), page numbers.
- [Layout](/docs/components/layout/card): cards, sections that open and close, scrolling areas, rows in a list.
- [Data display](/docs/components/data-display/table): tables, charts, profile pictures, labels, slideshows.
- [Feedback](/docs/components/feedback/alert): messages, pop-up notifications, progress bars, loading placeholders.
- [AI Components](/docs/components/ai/composer): the parts of an AI chat: the message box, messages, chat bubbles, attached files, and animated "thinking" dots.

## What you can choose

Each block comes with a few set options. You choose from them.

**A look.** A block can have a few preset looks. Developers call them **variants**. For example, the same
button can be filled, outlined or plain text:

<!-- preview: guide/guide-button-looks -->

**A size.** Many blocks come in a few sizes. For example, a button can be small, medium or large:

<!-- preview: guide/guide-button-sizes -->

**Some layout.** A few blocks can stretch or change width in set ways. For example, a button can fill
the whole width of its column, and a side panel can be narrow or wide:

<!-- preview: guide/guide-full-width -->

**Light or dark.** Every block has a light version and a dark version. The app picks one, and every
block follows:

<!-- preview: guide/guide-light-dark -->

## What you can't change

Some things are the same in every app, and can't be changed for one app. Here is what you might want
to ask for, and what to do instead.

- **Colours.** *"Can I make this button green for my app?"* No. Every Coditas app uses the same button
  colours. If the colour doesn't work for a real reason (say, green is needed to mean "approved"),
  request a new look for the button.
- **Fonts and text size.** *"Can the text in this menu be bigger?"* No. Every app uses the same fonts
  and text sizes inside the blocks. If the text is hard to read, report it as a bug: it's then fixed
  for every app.
- **Corner roundness.** *"Can this card have square corners?"* No. Corners are the same everywhere.
  If a design really needs a different shape, request a new look.
- **Space inside a block.** *"Can this button have more space around its text, so it's bigger?"* Not
  directly, but you can choose a bigger size. If none of the sizes works, request a new size.

The space *between* blocks is different: that's the page layout, and it's up to you.

## Asking for something new

If Sunset doesn't have what your design needs, or something looks wrong, fill in the
**[Sunset request form](https://forms.gle/CDDGwNeMXHQZkq1UA)** and choose the type of request:

- **Bug:** something doesn't work, or doesn't look right.
- **New variant:** a new look or size for a block Sunset already has. For example, a green button.
- **New component:** a block Sunset doesn't have at all. For example, a star rating.
- **Question:** anything else.

Say what your design needs, and where it's used. Add a screenshot or a sketch.

## Prototyping with AI tools

An AI tool can build a clickable prototype from Sunset's real blocks. Then what you try out is what
developers will build.

Give the tool Sunset's instructions for AI tools. They come with Sunset itself: in any project that
has Sunset installed, they're in the file `node_modules/@coditas-ai/sunset-ui/llms.txt`, with the full
reference, `llms-full.txt`, next to it. Together they list every block, and tell the tool Sunset's
rules. (This site is private to Coditas, so AI tools can't read it; point them at those files instead.)

The [Prompt Library](/docs/agents/prompts) has a complete prompt you can paste into the tool: change
the screen description at its end to the screen you want.

If the tool can't install the package (it's private to Coditas), ask a developer to set up a project
the tool can work in.

## Finding a component

- Press **Search** at the top of any page (or `⌘K`) and type what you need: "date", "menu", "table".
- Or browse the sidebar: **Components** is grouped by what a block is for. **Blocks** and **Templates**
  are larger ready-made compositions.
- Each page has live examples, the options a block accepts, and **Copy page**, which copies the page as
  Markdown for an AI tool. The [Prompt Library](/docs/agents/prompts) has a complete prompt: copy it,
  then change the screen description at its end.

## Installing from the registry (developers)

Sunset is published to the private registry `https://npm.therixai.com`. Add this line to the project's
`.npmrc` and commit it:

```ini
@coditas-ai:registry=https://npm.therixai.com/
```

Then sign in (your token goes in `~/.npmrc`, not the project) and run
`npm install @coditas-ai/sunset-ui recharts`. The full setup, including CI, is in
[Getting Started](/docs/getting-started).

## Lab, Ready, Published

A request moves through three stages: **Lab** (being tried, can change or be dropped), **Ready**
(finished and merged, waiting for a release) and **Published** (released to the registry). What is
waiting for a release, and the full workflow, are on [Roadmap & Requests](/docs/roadmap). Released
changes are in [System Updates](/docs/system-updates).


# Iconography

Sunset's icons are Phosphor's (`@phosphor-icons/react`), plus twelve AI icons of Sunset's own drawn on the same grid. No other icon set.

## The line

Inside `SunsetProvider`, every Phosphor icon gets Phosphor's bold line: its outline is stroked so the 16-unit line becomes 24 (on its 256 grid). You don't pass `weight="bold"`; you get it. Sunset's AI icons are drawn with the same 24-unit line, round caps and joins.

## Weight

- **Picture icons use `weight="duotone"`:** anything that pictures a thing (a chart, a user, a folder, a bell). The 20% fill is what makes them Sunset's.
- **Glyphs use the default weight:** check, minus, plus, x, the carets, arrows and chevrons, the dots, the spinner. They're marks, not pictures, and a fill would blur them.
- Never `thin`, `light` or `fill`.

The lint rule `sunset/icon-weight` checks this.

## Size

Inside a Sunset component, the component sizes the icon: don't pass `size`.

| Where | Size |
|---|---|
| A `Button`, menu item, input, alert or sidebar item | 16px (`xs` and `sm` buttons: 14px; `lg` and `xl`: 20px) |
| Inline with body text, on its own | 16px (`size={16}`) |
| A list row's leading icon, a card's header | 20px |
| An empty state or a first run | not an icon: use an [illustration](#illustrations) |

## Colour

An icon takes the colour of the text around it (`currentColor`). Colour one only to carry meaning, with a status token: `var(--sunset-status-success)` and its siblings. Never a hex value.

## Icons by context

| Context | Use |
|---|---|
| Sidebar and navigation | A picture icon per item, duotone |
| A button with text | A glyph for the action (plus, x, arrow), or a picture for the object (download, share), before the text |
| An icon-only button | `square`, and an `aria-label` that says what it does |
| Status | The status component's own icon (`Alert`, `Badge`, `Banner`): don't add one |
| AI moments | Sunset's AI icons (below) |

## AI icons

Twelve icons for what an assistant does, which Phosphor doesn't have. They're Sunset components: import them from `@coditas-ai/sunset-ui`. Duotone by default, `weight="regular"` for the line alone; `size` like Phosphor's (default `1em`); `label` makes one an image with that name, otherwise it's decorative.

| Icon | For |
|---|---|
| `AiThinkingIcon` | The assistant is reasoning |
| `AiToolUseIcon` | It is calling a tool |
| `AiCitationIcon` | A quoted passage in an answer |
| `AiSourceIcon` | A document an answer came from |
| `AiAgentIcon` | An agent, or the assistant itself |
| `AiHandoffIcon` | Passing a task to a person or another agent |
| `AiVoiceIcon` | Voice input or output |
| `AiInterruptIcon` | Stop the answer |
| `AiRegenerateIcon` | Answer again |
| `AiBranchIcon` | Fork the conversation |
| `AiMemoryIcon` | What the assistant remembers |
| `AiContextIcon` | What the model can see |

## Illustrations

Six spot illustrations for empty and end states, drawn only in Sunset's colour tokens so they follow every theme and mode: `<Illustration name="no-data" />`, with `no-results`, `error`, `offline`, `first-run` and `done`. Put one in an `Empty`'s media slot, above its title. One per screen, never decorative filler.


# Motion

How Sunset moves, and how your own screens should move beside it. Three durations and two easings, which are tokens you can read, cover nearly all of it. Sunset's components use them; a few hand-tuned AI animations (the suggestions' deal-in, ThinkingOrb, BorderBeam) keep timings of their own. This page is for the motion you add yourself.

## The tokens

| Token | Value | For |
|---|---|---|
| `--sunset-duration-fast` | 120ms | Colour and small changes: hover, press, focus |
| `--sunset-duration-base` | 200ms | A control changing state, a menu or popover opening |
| `--sunset-duration-slow` | 320ms | Something large moving: a drawer, the sidebar, a panel |
| `--sunset-ease-standard` | `cubic-bezier(0.25, 0.1, 0.25, 1)` | Most transitions |
| `--sunset-ease-emphasised` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Things arriving: they start fast and settle |

Read them with `var()`; never set them. In your own motion, use no other durations or curves, except for an ambient loop.

## What moves, and how

| Moment | Duration | Easing | What changes | In Sunset |
|---|---|---|---|---|
| Hover, press, focus | fast | standard | colour, background, shadow only | Buttons, menu items, rows |
| State change | base | standard | position or size of one part | Switch thumb, tab indicator, accordion, checkbox |
| Enter | fast to base | emphasised | opacity from 0, scale from 95% | Dialogs, popovers, menus, tooltips, selects |
| Exit | fast | standard | the reverse of its enter, quicker | The same |
| Large move | slow | standard | a panel's position or width | Sheet, Drawer, the sidebar, AssistantPanel |
| Ambient AI | a long loop (over 1s) | linear or ease-in-out | shimmer, orbit, a travelling light | ThinkingLine, ThinkingOrb, BorderBeam, Shimmer |

- **Exits are shorter than enters.** The user has finished with it; don't make them wait.
- **Move little.** A menu scales from 95%, not from 0; a toast slides its own height, not across the page.
- **Animate opacity and transform.** Width, height and position animate only for the large moves listed above.
- **Ambient motion only while something is happening.** A shimmer or an orb runs while the assistant works and stops the moment it's done. Never loop motion on a page at rest.

## Choreography

- **Stagger** a short list as it arrives: each item 50–70ms after the one before, five items at most; the rest arrive with the fifth. Suggestions deal their pills in 70ms apart.
- **Sequence** a container before its content: the panel opens, then what's in it fades in. Never the other way round.
- **One thing at a time.** Two things entering at once in different places split the eye: delay the lesser one.
- **Nothing moves on first load** except a loading state. A page arrives as it is.

## Reduced motion

When the operating system asks for less motion (`prefers-reduced-motion: reduce`), Sunset's own motion becomes instant:

- Dialogs, menus and drawers appear and disappear at once, with no fade, scale or slide.
- Loops (shimmer, orb, border beam) stop on their still state.
- Colour changes switch at once.

This covers Sunset's components only. Your own motion inside the provider is yours: wrap it in `@media (prefers-reduced-motion: no-preference)`, or turn it off under `reduce`.


# A2UI surface

`SunsetSurface` draws a screen an agent describes in A2UI JSON, from a fixed catalog of Sunset parts. It is experimental and client-only, and it follows A2UI spec v0.9.

The agent sends messages. Sunset draws only the parts in the catalog below, so what shows up is always a sealed Sunset component. Anything else shows a fallback text instead.

<!-- preview: guide/guide-a2ui-surface -->

The demo plays a fixed stream of v0.9 messages in steps. Press Play to watch the card build up, then press the button to see the action reach the page.

## Install and use

`SunsetSurface` lives in its own entry, `@coditas-ai/sunset-ui/a2ui`. Apps that don't import it never load it. It needs the DOM, so in Next.js load it on the client only.

```tsx
"use client"
import dynamic from "next/dynamic"

const SunsetSurface = dynamic(() => import("@coditas-ai/sunset-ui/a2ui").then((m) => m.SunsetSurface), { ssr: false })

export function AgentView({ messages }) {
  return <SunsetSurface messages={messages} onAction={(action) => send(action)} fallback="Sorry, that can't be shown." />
}
```

With Vite or any client-rendered app, import it directly: `import { SunsetSurface } from "@coditas-ai/sunset-ui/a2ui"`.

| Prop | What it does |
|---|---|
| `messages` | The agent's v0.9 messages, in order. Append to the array as more arrive; the surface updates in place. |
| `onAction` | Called with the action of a clicked `Button`, an edited field (`Input`, `Textarea`, `Checkbox`, `Switch`, `Select`, `RadioGroup`) or a picked suggestion: `name`, `surfaceId`, `sourceComponentId`, `timestamp` and `context`. |
| `fallback` | The text shown when a message is bad or names something outside the catalog. |

## Send a surface

A surface is three kinds of message: `createSurface` (with this catalog's id), `updateComponents` (the parts, one of them with the id `root`) and, if the parts read data, `updateDataModel`.

```json
[
  { "version": "v0.9", "createSurface": { "surfaceId": "main", "catalogId": "https://sunset-ui.therixai.com/a2ui/catalog.json" } },
  {
    "version": "v0.9",
    "updateComponents": {
      "surfaceId": "main",
      "components": [
        { "id": "root", "component": "Card", "children": ["title", "go"] },
        { "id": "title", "component": "CardTitle", "text": "Ready to approve?" },
        { "id": "go", "component": "Button", "text": "Approve", "action": { "event": { "name": "approve", "context": { "id": 42 } } } }
      ]
    }
  }
]
```

## The catalog

Only these parts render: layout, forms, feedback, two overlays (`Dialog` and `Sheet`, each opened by its own Sunset button) and AI parts. A field's value, a checkbox's `checked` and a suggestion's pick bind to the data model with `{ "path": "/pointer" }`, and the action's `context` can read them back. A part's props are the ones Sunset's own component has: `className`, `style`, `asChild` and `render` are never accepted, and an unknown prop or value shows the fallback. The same catalog ships as JSON Schema in the package, at `@coditas-ai/sunset-ui/a2ui/catalog.json`, for the agent's prompt.

| Part | What it is | Props |
|---|---|---|
| `Card` | A card. Put CardHeader and CardContent inside. | `children`, `as` (`div`, `form`, `section`), `attention`, `floating` (`bottom-right`), `size` (`default`, `sm`), `surface` (`deep`, `default`), `tone` (`destructive`, `info`, `success`, `warning`), `variant` (`default`, `outline`) |
| `CardHeader` | The top of a card; holds a CardTitle. | `children` |
| `CardTitle` | The card's title. | `text`, `level` (`1`, `2`, `3`, `4`, `5`, `6`) |
| `CardContent` | The body of a card. | `children`, `collapse` |
| `Table` | A table of data. Send columns and rows as data, never as row or cell components. | `columns`, `rows`, `bleed`, `caption` |
| `Button` | A button. `action` is sent to the host when it is clicked. | `text`, `fullWidth`, `loading`, `pressed`, `size` (`comfortable`, `compact`, `large`, `medium`, `small`, `xsmall`), `unavailable`, `variant` (`default`, `destructive`, `ghost`, `link`, `link-destructive`, `link-muted`, `outline-destructive`, `primary-outline`, `secondary`), `wrap`, `disabled`, `action` |
| `Badge` | A small status label. | `text`, `dot`, `size` (`count`, `default`, `large`), `variant` (`default`, `destructive`, `ghost`, `gold`, `info`, `link`, `orange`, `outline`, `pink`, `secondary`, `success`, `teal`, `violet`, `warning`) |
| `Stack` | Lays its children out in a row or a column. | `children`, `align` (`center`, `end`, `start`, `stretch`), `direction` (`column`, `row`), `gap` (`0`, `1`, `2`, `3`, `4`, `6`, `8`, `12`), `justify` (`between`, `center`, `end`, `start`), `wrap` |
| `Input` | A text field. `value` binds to the data model; `onChange` is sent to the host on every edit. | `value`, `align` (`center`, `start`), `mono`, `success`, `variant` (`default`, `quiet`), `placeholder`, `disabled`, `onChange` |
| `Grid` | A 12-column grid. Put GridItems inside. | `children`, `columns` (`1`, `2`, `3`, `4`, `5`, `6`, `12`) |
| `GridItem` | A cell of a Grid: `span` columns of 12 (`spanMd`, `spanLg` from those widths up). | `children`, `span` (`1`, `2`, `3`, `4`, `5`, `6`, `7`, `8`, `9`, `10`, `11`, `12`), `spanLg` (`1`, `2`, `3`, `4`, `5`, `6`, `7`, `8`, `9`, `10`, `11`, `12`), `spanMd` (`1`, `2`, `3`, `4`, `5`, `6`, `7`, `8`, `9`, `10`, `11`, `12`) |
| `Section` | A block of a page with an optional heading. | `children`, `width` (`full`, `narrow`, `prose`, `wide`), `title` |
| `Text` | A line or paragraph of text. | `text`, `size` (`md`, `sm`, `xs`), `tone` (`default`, `muted`) |
| `Separator` | A line between blocks. |  |
| `Textarea` | A multi-line text field. `value` binds to the data model; `onChange` is sent on every edit. | `value`, `placeholder`, `disabled`, `onChange` |
| `Checkbox` | A checkbox with its label. `checked` binds to the data model; `onChange` is sent on every change. | `checked`, `label`, `disabled`, `onChange` |
| `Switch` | An on/off switch with its label. `checked` binds to the data model; `onChange` is sent on every change. | `checked`, `size` (`default`, `sm`), `label`, `disabled`, `onChange` |
| `Select` | A dropdown of options. `value` binds to the data model; `onChange` is sent when the choice changes. | `value`, `options`, `label`, `placeholder`, `onChange` |
| `RadioGroup` | One choice from a short list, all visible. `value` binds to the data model; `onChange` is sent when it changes. | `value`, `options`, `label`, `onChange` |
| `Alert` | A message about the page or a task. | `shape` (`card`, `default`), `variant` (`default`, `destructive`, `info`, `success`, `warning`), `title`, `description` |
| `Progress` | How far a task has got. | `tone` (`destructive`, `info`, `neutral`, `success`, `warning`), `variant` (`circular`, `default`, `ticked`), `value`, `label` |
| `Dialog` | A button that opens a dialog over the page; `children` are drawn inside it. | `children`, `trigger`, `title`, `description` |
| `Sheet` | A button that opens a drawer from the side; `children` are drawn inside it. | `children`, `trigger`, `title`, `description`, `side` (`left`, `right`) |
| `Message` | One chat message: the assistant's at the start, the user's (`align: end`) at the end. | `children`, `align` (`end`, `start`) |
| `Suggestions` | Suggested questions as pills. A pick writes the question to `value` (bind it to the data model) and sends `onPick`. | `value`, `items`, `onPick` |
| `ThinkingOrb` | The animated orb that shows the assistant is working. | `size` (`20`, `64`, `128`), `state` (`working`, `searching`, `solving`, `listening`, `connecting`, `weaving`, `composing`, `breathing`, `shaping`) |

## Rules

- **Only catalog parts render.** A component outside the catalog is not drawn: the fallback shows, with one warning in development.
- **Table takes data, not row nodes.** Send `columns` and `rows`. Never send rows or cells as components.
- **A bad message never crashes the app.** The surface shows the fallback.
- **Spec v0.9, experimental.** The spec version is pinned, and the catalog, props and action shape are expected to change. Pin an exact package version if you depend on it.


# Dialog or drawer

Which overlay to open. A Dialog sits in the middle of the page; a drawer is a Sheet that slides in from the side. Both stay in Sunset: pick by what the user is doing.

## Use a Dialog

- To confirm, delete or discard. For a yes/no question that must not close on an outside click, use AlertDialog.
- For a create or edit form in one step, of any length. Two columns or many fields: `size="md"` or
  `"lg"`. A tall form scrolls inside the dialog, with its title and buttons always in view. A form in
  several steps gets its own page.
- For a decision that must block the page until the user makes it.
- To preview one item that has no list around it.

## Use a drawer (Sheet)

- For the detail of a list row, while the list stays in view beside it.
- For filters and settings panels.
- For a side task the user does while still reading the page.

## What goes inside a dialog

- No decorative hint text and no informational alerts: the title and the fields say it.
- A field's own description is fine when the user must know a format or limit before acting: accepted
  file types, a maximum size, a date format.
- One destructive `Alert` is fine for an error the dialog's action returned: a failed save, or a rejected
  upload with what was wrong (the missing columns, the bad rows). Keep the dialog open so the user can
  fix it (AlertDialogAction's `closeOnClick={false}`, or don't close on a failed submit).

## On phones

Both open as a bottom drawer (Drawer), which the user can drag closed.

## Stacking

- Never a drawer on a drawer.
- Never a dialog on a dialog.
- A dialog on a drawer is allowed: for example, "Discard changes?" when the user closes a drawer with unsaved edits (Dialog's `confirmDiscard` does this for a Dialog).


# Styling policy & exceptions

Every Sunset component rejects `className`, `style`, `asChild` and `render` (see the [styling
policy](/docs/getting-started#the-styling-policy)). **Three components accept some of them**, because
they have to. Everything else is sealed.

| Component | Accepts | Why |
|---|---|---|
| [`HoverCardTrigger`](/docs/components/overlays/hover-card) | `asChild`, `className`, `style` | A *passive* trigger: it wraps existing content (a link, a name) that shows a card on hover. It doesn't create a new control, so there's no nested-button risk, and it has no styling of its own to protect. |
| [`ContextMenuTrigger`](/docs/components/overlays/context-menu) | `asChild`, `className`, `style` | Also passive: the area that opens the menu on right-click is your own content. Its only style is turning off text selection. |
| [`InputGroupButton`](/docs/components/forms/input-group) | `asChild`, `className`, `style` | Sunset's own compositions (Combobox's trigger) need `asChild` on it. It merges a `className` with its own classes rather than replacing them. |

## Sealed since 0.2.0

`Accordion`, `ToggleGroup`, `Calendar` and `InputOTP` used to be on this list, on the belief that their
prop types (discriminated unions) couldn't be sealed. They can: since 0.2.0 they're sealed like every
other component, and each variant still type-checks as before. `Calendar` also rejects react-day-picker's
`classNames`, `styles` and `modifiers*`, and `InputOTP` its `containerClassName` and `render`.

## What "sealed" means

- **In TypeScript**, the props aren't in the component's type, so passing one is a compile error.
- **At runtime**, the component drops them before they reach the DOM, and warns once in development.
- **It's a guardrail, not a security boundary.** It prevents accidental restyling. It can't stop code
  that reaches into React's internals, and that isn't supported.

## Sunset's variables

The [Tokens](/docs/foundations/tokens) page lists them. The rules:

- Inside `SunsetProvider`, your own CSS may read Sunset's colour, font and radius variables (`--sunset-*`) with `var()`.
- Never set or override any `--sunset-*` or `--sn-*` variable.
- The `--sn-*` variables are internal: `styles.css` emits one only when a component uses it, and they may change without notice.
- The layout variables (`--sunset-space-*`, `--sunset-grid-gap`, `--sunset-sidebar-width-icon`, `--sunset-topbar-height`, `--sunset-card-padding*`, `--sunset-item-padding-x*`, `--sunset-card-blur`, `--sunset-ring-width`), the motion variables (`--sunset-duration-*`, `--sunset-ease-*`), the type scale (`--sunset-text-*`), elevation (`--sunset-elevation-*`), the stacking layers (`--sunset-z-*`) and `--sunset-card-fill-opacity` are public, with the colours, fonts and radius.

## App-wide design rules

These apply to every screen built with Sunset (they come from the ORIO design review).

- **Dialogs:** no decorative hint text and no informational alerts inside a dialog. Two things are
  allowed, because the user can't act without them: a field's own description when its format or limits
  must be known first (accepted file types, a size limit), and one destructive `Alert` for an error the
  dialog's action returned (a failed save, a rejected file and why). See [Dialog or drawer](/docs/dialog-or-drawer).
- **Buttons:** no icons on primary or secondary buttons.
- **Cards:** buttons inside a card are size `small`. A card headed by text gets an icon chip: use `CardTitle`'s `chip` prop.
- **Badges:** filled only. `Badge`'s `outline` look was removed.
- **Spacing:** only from the `--sunset-space-*` variables. No other values.

Decisions on record:

- Every field is 40px high: Input, Select, NativeSelect, Combobox, DatePicker, DateRangePicker, YearPicker and InputGroup, the same as Button `medium` (30 Nov 2026; until 0.14, 32px with a 28px `sm`).
- The left primary navigation (`Sidebar`) is always present, with an expanded and a collapsed state.
- `Sheet` and `Drawer` stay available, but not for create or edit forms: a form of any length goes in a `Dialog` (wider and scrolling as it needs: `size`), and a multi-step one gets its own page. Filters and settings panels can be a `Sheet`.


# Voice patterns

How a voice turn works in Sunset: who speaks when, how the user cuts in, what happens when something goes wrong, and how to confirm an action that can't be undone. `VoiceComposer` draws the turn; your app owns the microphone, the speech recognition, the model and the speech output, and tells VoiceComposer which `state` it is in.

<!-- preview: ai/voice-composer-default -->

## The four states

| State | What the user sees | The mic button | Escape |
|---|---|---|---|
| `idle` | The orb breathing, the hint ("Press the microphone and speak.") | Start speaking (`onStart`) | Nothing |
| `listening` | The orb listening, a ring pulsing around the button, the words as they're heard | Stop listening (`onStop`) | Stop listening |
| `processing` | The orb working | Cancel (`onInterrupt`) | Cancel |
| `speaking` | The orb composing, the wave, the words being spoken | Interrupt (`onInterrupt`) | Interrupt |

Screen readers hear the state once each time it changes ("Listening", "Thinking", "Speaking"), and the transcript as it arrives, politely. The mic button keeps focus through every state; only its name and icon change.

## Turn-taking

- One side speaks at a time. Set `listening` only while the microphone is open, and `speaking` only while audio is playing.
- End the user's turn on silence (about 700ms to 1s after the last word) or on the Stop button, whichever comes first. Don't wait for a second silence.
- Go to `processing` the moment the user's turn ends, even if the answer is quick: the orb tells them they were heard.
- After the answer, go back to `idle`. Reopen the microphone by itself only in a hands-free mode the user turned on.

## Barge-in (interrupting)

- The user can always interrupt: the mic button, Escape, or (if your recognition supports it) starting to talk while the assistant speaks.
- On `onInterrupt`, stop the audio at once (no fade longer than 100ms), drop the rest of the answer, and go to `listening` if the user is talking, `idle` if not.
- Keep what was already said in the conversation; mark the answer as cut short rather than deleting it.

## Error recovery

- Didn't catch it (no words, or low confidence): stay in the turn and say so briefly ("Sorry, I didn't catch that."), then go to `idle`. Never guess at a risky request.
- Microphone blocked or missing: open the text fallback (`onSubmit`, "Type instead") and say why in the transcript area.
- Network or model error: go to `idle`, show the error in words in the transcript, and keep what the user said so they don't have to repeat it.
- Every voice flow has the text fallback: some users can't speak, some places are loud, some are quiet.

## Confirming a risky action

- Before anything that spends money, sends a message for the user, deletes, or can't be undone: read back what will happen with the specifics ("Book a table for two at 8pm at Lumen, and charge the card ending 4412?") and wait for a yes.
- Accept a clear yes only ("yes", "confirm", "do it"). Treat anything else, silence included, as no.
- Show the same confirmation on screen with buttons (an AlertDialog), so a user can confirm by touch or keyboard too.
- Say what happened after: "Booked. You'll get an email."

## Mobile

- **Bottom-sheet composer.** On a phone, put the Composer or VoiceComposer in a `Drawer` from the bottom, so it sits under the thumb and over the conversation.
- **Safe area.** VoiceComposer and a bottom Drawer pad themselves by `env(safe-area-inset-bottom)`, so nothing sits under the home indicator. Your page must allow it: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.
- **Touch targets.** The voice and chat composers' buttons are at least 44px on a touch screen (`npm run check` in the package enforces it): the mic button is 56px, "Type instead" 48px, the composer's buttons grow from 32px to 44px.

<!-- preview: ai/voice-composer-sheet -->

## Motion

The listening pulse and the speaking wave use their own durations, `--sunset-duration-voice-pulse` (1600ms) and `--sunset-duration-voice-wave` (900ms): slow ambient loops, not transitions. Under reduced motion the ring stands still, half-grown, and the bars hold a fixed shape; the state still shows, and it's still said in words.


# Accessibility

## The standard

Sunset meets **WCAG 2.2 level AA** in every respect, with two exceptions in its default look. Both are
about contrast, and both are met when you pass `contrast="aa"` to `SunsetProvider`:

| | Default look | `contrast="aa"` |
|---|---|---|
| Outlines of fields (Input, Select, Textarea, InputGroup, Combobox, DatePicker), icon-only secondary Buttons and ButtonGroups (WCAG 1.4.11, 3:1) | Below 3:1: the field is told apart by its label, fill and focus ring | 3:1 or more on the page, cards and popovers |
| Text on the brand blue (a primary Button, a selected day) and blue text (links, outline and link Buttons, breadcrumbs, selected states) (WCAG 1.4.3, 4.5:1) | 3.0:1 (white on #4A93FF) and 2.7–3.0:1 (blue on light surfaces) | 6.3:1: dark text on the blue, and a darker blue for text |

The brand blue itself (#4A93FF) never changes: `contrast="aa"` changes only the text and the outlines
around it.

### When to choose `contrast="aa"`

Choose it for public, regulated or accessibility-audited products, and whenever a customer or a
procurement checklist asks for WCAG 2.2 AA. Set it once, on the root `SunsetProvider`; overlays follow it,
and a nested provider inherits it unless it sets its own. The default look suits internal tools where the
lighter outlines and the white-on-blue buttons are the house style.

## How it is tested

Each check below fails CI when it finds a problem, and each was shown to fail on a planted fault before it
was trusted.

- **axe** (WCAG 2.2 A and AA rules) over every docs preview, in the light theme, in both contrast modes:
  `apps/docs/tests/a11y.spec.ts`, on `main` and releases. Any serious or critical violation fails it,
  except the brand-blue exception above, and only in the default mode. Dark is left to the token
  contrast check below: axe's other rules (names, roles, labels) don't depend on the theme.
- **Contrast of the tokens**, which axe can't measure for borders: `packages/sunset-ui/scripts/check-themes.mjs`.
  Rule 4 checks text on every surface (4.5:1) in every theme and mode, rule 5 checks boundaries under
  `contrast="aa"` (3:1), and rule 7 checks text on and in the brand colour under `contrast="aa"` (4.5:1).
- **Lint**: `eslint-plugin-jsx-a11y` (recommended rules) on the shipped components, in `npm run check`.
  Every rule broken on purpose has an inline reason; a reason that no longer silences anything fails.
- **Keyboard**: the interaction suite (`apps/docs/scripts/interactions.mjs`, on `main` and releases) uses
  the keyboard where a check needs it, for example EventCalendar's arrow keys and the Suggestions list.
  Unit tests cover the rest (Escape order in the AssistantPanel, roving focus, names).
- **Names and types**: unit tests check the accessible names components build (Slider thumbs, date
  pickers, calendar days); `AvatarImage` without `alt` warns once in development.

Firefox and Safari are not tested yet: the checks run in Chromium.

## Per component

Every component's page and agent doc (`agents/components/<name>.md`) has an **Accessibility** section: its
roles, its keyboard map and what your app must supply (labels, `alt`, a title). The text lives in
`apps/docs/lib/a11y.ts`; the docs build fails for a component without one.

What your app always supplies:

- A **label** for every field (Label, Field, or `aria-label`), and an `aria-label` for every icon-only button.
- **`alt`** for every image: always pass it to `AvatarImage` (`""` when the name is beside it; leaving it out warns in development); give your own `<img>` in AttachmentMedia one too.
- A **title** for every Dialog, Sheet, Drawer and AlertDialog (visually hidden if it must be).
- **Headings in order**: `CardTitle` is an `h3` by default; set `level` to fit your page.
- **Text for meaning**: say a status in words (a Badge's text, an Alert's title), not only in colour.

## Known exceptions

- **Default contrast**: the two rows in the table above, met by `contrast="aa"`.
- **Clickable Timeline entries** take focus and Enter or Space, but stay `listitem`s so the list keeps its
  structure; a screen reader doesn't call them buttons. Put a Button in the entry if that matters.
- **Calendar days with a count**: axe's label-in-name rule reads the date and the count as one word
  ("76"). The name holds both ("7 December 2026, Monday, 6 slots"), so the a11y spec skips that rule
  for those cells only.
- **Context menus** open from a right-click or the context-menu key over a focusable trigger. Keep every
  action they hold reachable another way too.


# System Updates

Every change to Sunset, release by release, and how new releases reach your app.

## How updates reach your app

### How versions work while Sunset is 0.x

Sunset follows semantic versioning's rules for 0.x releases:

- **A patch release (0.2.0 → 0.2.1)** fixes things. It never breaks your app.
- **A minor release (0.2 → 0.3)** can include breaking changes: a removed prop, a renamed variant, a
  changed default. The changelog lists each one and what to do about it.
- Once Sunset reaches 1.0, only a major release will break things.

### Renovate

This Renovate config, shipped with the package, opens a pull request for every Sunset release, merges
patch releases on its own once your checks pass, and leaves minor and major ones for you to review. Copy
it into your `renovate.json`, or merge its `packageRules` into your existing config:

```json
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": ["config:recommended"],
  "packageRules": [
    {
      "description": "@coditas-ai/sunset-ui: always open an update PR, but only auto-merge patch releases while the package is still 0.x. Per semver's own 0.x convention, a 0.1 -> 0.2 minor bump can contain breaking changes (this package's own CONTRIBUTING.md documents the same: removed/renamed exports, props, or variant values are breaking, regardless of which version-number column they land in while pre-1.0). Renovate's default handling of 0.x updateType classification varies by config and shouldn't be relied on implicitly here - this rule is explicit on purpose.",
      "matchPackageNames": ["@coditas-ai/sunset-ui"],
      "matchUpdateTypes": ["patch"],
      "automerge": true,
      "automergeType": "pr"
    },
    {
      "description": "@coditas-ai/sunset-ui: minor and major updates open a PR but never auto-merge, while the package is 0.x - review the changeset/changelog before merging. Once sunset-ui reaches 1.0, revisit this rule (a real minor bump then follows normal semver and may be safe to auto-merge too, at the maintainer's discretion).",
      "matchPackageNames": ["@coditas-ai/sunset-ui"],
      "matchUpdateTypes": ["minor", "major"],
      "automerge": false
    }
  ]
}
```

## Upgrading from 0.16 to 0.17

0.17 is a minor release: new components, props and tokens, nothing removed. Two changes are visible in
every app; check them first, then the rest of the list, then drop the workarounds the new props replace
(each app's gap file names them).

**Two visible changes:**
1. **The Tabs pill is the page grey**, with the selected tab in white, as its docs always said. `tone="accent"` keeps the light-blue pill.
2. **Field and icon-button outlines are lighter**: Input, Textarea, NativeSelect, SelectTrigger, InputGroup, the Combobox input, DatePicker, icon-only secondary Buttons and every Button in a ButtonGroup. They are now below 3:1. To keep every boundary at 3:1 or more (WCAG 2.2 AA), set `contrast="aa"` on your root SunsetProvider; it also darkens text on and in the brand blue to 4.5:1. The blue itself is unchanged. See [Accessibility](/docs/accessibility).

**Also check:**
1. **`CardTitle` is a heading**, an `h3` by default; set `level` to fit your page. Tests that find titles by role now see a heading.
2. **`AvatarImage` without `alt` warns once in development**: pass one (`alt=""` when the name is beside it). A later release will require it in the type.
3. **SidebarProvider adds a skip link** as the first Tab stop ("Skip to content"); keyboard tests that tab into a sidebar meet it first.
4. **TopBar is always 70px tall** (it was 66px without a sidebar trigger); read `--sunset-topbar-height` instead of measuring.
5. **An Input with `type="number"`** has no spin buttons, and the mouse wheel no longer changes a focused value; the arrow keys still step it.
6. **NavigationMenu's current link** has the accent fill and a heavier weight; below 48rem the list scrolls sideways.
7. **InputGroupButton `size="icon-sm"`** (and ComposerAction, ComposerSubmitButton) is 32×32, as documented; it was 32×28.
8. **Composer is no longer experimental.** Enter no longer sends while an input method is composing.

**New components:** **Banner** (a full-width notice for the top of a page), **Text**, **InlineCode**, **CopyableText**, **ColorSwatch** and **ColorSwatchGroup**, **MonthRangePicker**, **DropdownMenuSearch**.

**New tokens:** a palette (`--sunset-palette-<hue>-<step>`), elevation (`--sunset-elevation-0` to `-4`), stacking layers (`--sunset-z-*`), a type scale (`--sunset-text-<role>`), sizes (`--sunset-topbar-height`, `--sunset-card-padding`, `--sunset-item-padding-x`), `--sunset-card-fill` at the root, `--sunset-primary-text`, the `-aa` boundary and text tokens, and `tokens.css` for documents without a SunsetProvider.

**New, by component:**
- **SunsetProvider:** `contrast` (`"default"`, `"aa"`); type `SunsetContrast`.
- **Tabs:** `fill`, `bare`. **TabsList:** `size="comfortable"`, `end`, `dividers`, `sticky`. **TabsTrigger:** `square`. **TabsContent:** `keepMounted`.
- **Card:** `href`, `attention`, `as`, `floating="bottom-right"`. **CardTitle:** `href`, `truncate`, `level`. **CardFooter:** `justify`. **Collapsible:** `maxHeight`. **CollapsibleTrigger:** `row`. **StatCard:** `action`, `rows`.
- **AccordionTrigger:** `icon`.
- **Grid:** `rail`, `railWidth`. **GridItem:** `sticky`, `scrollbar`. **ScrollArea / SidebarInset:** `scrollbar="hidden"`. **Page / Section:** `width`; Page `padded`. **PageState:** `compact`. **TopBar:** `title`, `date`, `status`, and it works without a SidebarProvider.
- **FieldLegend:** `required`. **InputGroup:** `variant="filled"`. **Input:** `success`, `align`, `mono`, `icon`, `iconEnd`. **Textarea:** `counter`, `maxHeight`. **SelectItem:** `icon`, `description`. **SelectTrigger:** `wrap`, `success`. **ComboboxInput:** `icon`. **ComboboxChips:** `singleLine`. **RadioGroup:** `readOnly`. **DatePicker / DateRangePicker:** `footer`, `open`, `onOpenChange`; their props types are exported.
- **Dropzone:** `action`, `compact`, `fill`, `preview`. **Empty:** `variant="dashed"`. **EmptyTitle:** `size="lg"`. **EmptyMedia / ItemMedia:** `tone`. **Item:** `nowrap`, `variant="dashed"`. **ItemDescription:** `lines`. **ListRow:** `href`.
- **Button:** `size="compact"` and `"comfortable"`, `wrap`, `variant="link-muted"` and `"link-destructive"`, `unavailable`, `trailing`. **ToggleGroup:** `overflow`. **DropdownMenuContent:** `maxHeight`. **DropdownMenuCheckboxItem:** `keepOpen`. **SidebarMenuButton:** `expandable`. **SidebarProvider:** `persist` takes a cookie name. **CommandDialog:** `closeOnSelect`.
- **Alert:** `shape="card"`, `href`. **AlertTitle:** `size="lg"`, `label`. **Spinner:** `size`, `label`. **Progress:** `variant="circular"`, `target`. **Avatar:** `size="xl"`. **AvatarBadge:** `status`. **Toaster:** `width`.
- **DescriptionList:** `layout="split"`, `columns`, `dividers`. **DescriptionItem:** `muted`. **Stepper:** `numbered`. **Step:** `viewing`. **ShareBar:** `format`, a `destructive` tone. **TableRow:** `highlight`. **EventCalendar:** `view="day"`. **Calendar:** `fill`. **CalendarCard:** `refreshable`, `range`. **CarouselItem:** `width`.
- **Composer:** `submitOn`, `shadow`. **ComposerTextarea:** `rows`. **ComposerSubmitButton:** `label`.

## Upgrading from 0.15 to 0.16

0.16 is a minor release: new components and props, nothing removed. Most apps need no edits; check these
three things, then drop the workarounds the new parts replace (each app's gap file names them).

**Check:**
1. **AuthSplit is 50/50 on wide screens** (1024px and up); the wall took 60% before.
2. **Calendar without a `mode`** shows `markers` and `counts` now, and its dates are sized and centred like a picking calendar's.
3. **Combobox keep-open recipe from 0.15:** it kept the list open but still cleared the typed text. Use the new `keepOpen` and `keepSearch` props instead.

**New components:** **EventCalendar** (month grid with event pills, week with an hour axis), **FlowDiagram** and **FlowDiagramMini**, **CodeBlock**, **Tree** and **TreeItem**, **FilterChip**, **RatingGroup**, **YearPicker**, **NotificationRow**.

**New, by component:**
- **TimelineItem:** `collapsible`, `defaultOpen`; a nested Timeline keeps its own line.
- **Table:** `mutedHeader`. **StatCardRow:** `arrows`, `minTileWidth` (`200`, `250`).
- **SidebarBrand:** `description`. **Tabs:** `variant="nav"` and **TabsLabel**. **ItemGroup:** `label`. **ListRow:** `leadingChip`. **Card:** `variant="outline"`.
- **TooltipContent:** `variant="light"`. **PopoverContent:** `flush`. **Combobox:** `keepOpen`, `keepSearch`.
- **Chart** (fix): axis numbers use the muted text colour again.

## Upgrading from 0.14 to 0.15

0.15 is a minor release: new props and parts, nothing removed. Most apps need no edits; check these four
things, then drop the workarounds the new props replace (each app's gap file names them).

**Check:**
1. **Sheet `size="sm"` is 360px** (it was 320px).
2. **Table sets `border-collapse: collapse` itself.** In an app without Tailwind's preflight, row dividers now show.
3. **DataTablePager's range uses an en dash** ("1–10 of 124"); update tests that read "1-10".
4. **StatCard's supporting line wraps** instead of being cut with an ellipsis.

**New, by component:**
- **Table:** `stickyHeader`, `stickyFirstColumn`, `stickyLastColumn`, `maxHeight`, `density` (`compact`, `default`, `comfortable`), `striped`. **TableHead / TableCell:** `width`, `minWidth`, `maxWidth`, `truncate`; TableCell `wrap` and `verticalAlign` (also on TableRow). **TableRow:** `detail`, `expanded`, `defaultExpanded`, `onExpandedChange`, with the new **TableExpandButton**. **DataTablePager:** `label`, `pageNumbers`, `inset`.
- **DialogContent:** `size="xl"` and `"full"`, `height`, `closeDisabled`. **Dialog / Sheet:** `confirmDiscard` notices Select, Combobox, Checkbox, Switch, RadioGroup, Slider, DatePicker and Dropzone, resets on reopen, and works on Sheet. **AlertDialogContent:** `size="md"`. **SheetFooter:** `layout="row"`. **PopoverContent:** `size` (`default`, `md`, `lg`).
- **AuthSplit:** `footer`, `errorTitle`; `description` and `error` take markup; a logo in `brand`.
- **Badge:** `dot`, `onRemove`, `removeLabel`, variants `orange`, `teal`, `pink`, `outline`, `size="count"`. Types `BadgeProps` and `AlertProps`.
- **StatCard:** `tone`, `progress`, `href`, `target`, `onClick`, `loading`, `iconPlacement`, `iconSize`. **StatCardRow:** `wrap`.
- **SidebarBrand:** `logo`, `collapsedLogo`, `href`, `themeToggle`. **PageHeader:** `back`, `eyebrow`, `badge`, `meta`. **Section:** `title`, `action`.
- **TooltipContent:** `size="lg"`; every tooltip wraps long words and keeps line breaks. **TimelineItem:** `tone`, `current`, `onClick`. **Calendar:** `markers`, `counts`. **ComboboxChips:** `maxChips`; new **ComboboxSelectAll**.
- **Button:** variants `primary-outline` and `outline-destructive`, `pressed`. **DatePicker / DateRangePicker:** `format`, `clearable`, `markers`, `counts`. **Dropzone:** `invalid`. **Field** links its label, description and error to the control by itself.

## Upgrading to 0.14.2

Nothing to edit. 0.14.2 fixes regressions the apps found in 0.14.x, so you can delete these
workarounds: CSS that recoloured sidebar link rows or the AuthSplit wall text back (base.css no longer
matches any Sunset part, whatever layer you import it into); wrappers that covered the strips above a
Dialog's header and below its footer, or pushed its footer off a description; ShareBar warning colours;
TooltipTrigger merge onto a wrapper element; rules that hid SidebarInset's bottom fade or its scrollbar;
Switch track padding; ToggleGroup pressed fills; padding added for focus rings in SheetBody and
ScrollArea. Check: the pressed Toggle and ToggleGroup item is now a light primary tint, and ScrollArea's
content sits 4px in from its edge.

## Upgrading to 0.14.1

Nothing to edit, but check screens that still carry your old brand. Inside `SunsetProvider`, every
button is now flat (your own lose their gradients) and the provider's area always shows Sunset's
background. With `canvas`, `<html>` and `<body>` do too, over your own colour and gradients. Outside
the provider nothing changes. To keep an old look for now, move that part outside the provider or
give the provider `background={false}` (which turns off the background, not the flat buttons).

## Upgrading from 0.13 to 0.14

0.14 is a minor release with breaking changes. Most apps need two edits; the rest is checking how
screens look.

1. **Remove `size` from fields.** `Input`, `SelectTrigger`, `NativeSelect`, `InputGroup` and
   `ComboboxInput` no longer take `size`: every field is 40px. TypeScript flags each place; delete the
   prop. Check rows that lined a field up with a small button: buttons beside a field are `medium` (40px).
2. **Check `base.css` on screens you haven't migrated.** It is now in the `base` cascade layer, so your
   own CSS wins over it everywhere. In a Tailwind 3 app, Tailwind's preflight now wins too: plain
   headings and links look as they do in the rest of your app. To keep it off a legacy screen entirely,
   add `data-sunset-base="off"` to an element around it, and delete any overrides you wrote to beat it.
3. **Warning is pink.** Warning badges, alerts, card and table tones, progress and stepper states change
   from olive to pink. If your own CSS hard-coded the old olive next to them, read
   `--sunset-status-warning` (and its `-foreground`, `-subtle`, `-subtle-foreground`) instead.
4. **Primary fills are flat.** Nothing to change; anything of yours that read
   `--sunset-gradient-primary` now gets the flat colour.
5. **Use the `default` theme.** If you import `themes/lime.css`, `outfit.css` or `violet.css`, remove
   the import: those are internal from 0.14.
6. **Drop workarounds 0.14 makes unneeded:**
   - a `Dialog` you widened or made scroll with your own wrapper: use `size` and let it scroll;
   - a wrapper that let a Combobox list scroll inside a Dialog or Sheet;
   - an `AlertDialog` you rebuilt to keep it open while deleting: `closeOnClick={false}` and `loading`;
   - a Tooltip workaround for a disabled Button, or for text or an icon (`TooltipTrigger merge`);
   - shims and a `SunsetProvider` wrapper you added only so closed Selects, Tooltips, DropdownMenus and
     Tabs render in unit tests;
   - your own `h1` or `main` around `AuthSplit`;
   - a height you forced on `Skeleton` (give its wrapper the size).
7. **Optional: import one component at a time.** `@coditas-ai/sunset-ui/button` and the like, to keep a
   Next.js App Router page small.

Every change, with its tags, is in the changelog below and in `CHANGELOG.md` in the package.


# MCP server

An MCP server for coding agents (Claude Code, Cursor and others) working in an app that uses Sunset. Instead of reading every doc up front, the agent looks up what it needs while it works, and lints the code it writes before handing it back. The server reads the copy of `@coditas-ai/sunset-ui` your app has installed, so the agent sees the docs for your version.

It's private: it isn't published to the registry. Run it from a checkout of the Sunset repository, as below.

## Tools

Every tool only reads; none changes a file.

| Tool | What the agent gets |
|---|---|
| `list_components` | Every component and page template, one line each |
| `get_component_doc` | One component's or template's doc: import, props, examples (`name`: `Button` or `data-table`) |
| `get_tokens` | The design tokens and the rules for reading them; `group` for one section (`radius`, `motion`) |
| `get_rules` | The rules in full (`agents/rules.md`) |
| `search_patterns` | The examples that best match a query (`"confirm delete"`), with their code |
| `validate_snippet` | Sunset's lint rules (`@coditas-ai/sunset-ui/eslint`) run on a `.tsx` file: each problem and its line |

## Set it up in Claude Code

Needs `@coditas-ai/sunset-ui` 0.18 or later in the app (the lint rules came in 0.18).

1. In a checkout of the Sunset repository, install the server's dependencies once:

   ```sh
   cd packages/sunset-mcp && npm ci
   ```

2. In your app's folder (Claude Code starts the server there, and it finds the installed package from that folder):

   ```sh
   claude mcp add sunset -- node /path/to/sunset-ui/packages/sunset-mcp/src/server.js
   ```

   Add `--scope project` to write it to the app's `.mcp.json` and share it with the team.

3. Check it with `claude mcp list`, or `/mcp` inside a session.

When the package isn't in the app's own `node_modules` (a monorepo where Claude Code starts in another folder), say where it is:

```sh
claude mcp add sunset -e SUNSET_UI_DIR=/path/to/app/node_modules/@coditas-ai/sunset-ui -- node /path/to/sunset-ui/packages/sunset-mcp/src/server.js
```

Other MCP clients take the same command: `node /path/to/sunset-ui/packages/sunset-mcp/src/server.js` over stdio, with `SUNSET_UI_DIR` when needed.

## When to use it

- **With the server:** the agent fetches only the docs a task needs, and can check its own code against Sunset's rules before you see it.
- **Without it:** point the agent at `node_modules/@coditas-ai/sunset-ui/llms.txt` (see Getting Started), and add the lint rules to your ESLint config so the same checks run in your editor and CI.

Both work. How much the server helps is measured by the evals' condition D (the same 30 tasks, with only these tools): see [Evals](/docs/agents/evals). No run has been recorded yet.


# Roadmap & Requests

What's coming to Sunset, and how to ask for something.

## Asking for something, or reporting a bug

Fill in the **[Sunset request form](https://forms.gle/CDDGwNeMXHQZkq1UA)** and choose the type: bug, new variant, new
component, or question. For a bug, include the component, the version, what you tried, what you
expected and what happened.




# SunsetProvider

The root every Sunset component needs: theme, style scope, portal container and tooltips.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { SunsetProvider, ResolvedSunsetTheme, SunsetContrast, SunsetTheme, … } from "@coditas-ai/sunset-ui"
```

## Accessibility

- **Roles:** None of its own.
- **Keyboard:** None.
- **Notes:** `contrast="aa"` raises boundaries to 3:1 and text on the brand colour to 4.5:1 (WCAG 2.2 AA in full); the default look is AA except those (see ACCESSIBILITY.md).

## Default

Wrap your app, or the part of it that uses Sunset, once.

```tsx
"use client"

import * as React from "react"
import { Button, SunsetProvider, useSunsetTheme, type SunsetTheme, Stack } from "@coditas-ai/sunset-ui"

function CurrentTheme() {
  return <p style={{ margin: 0 }}>Resolved theme: {useSunsetTheme()}</p>
}

export default function SunsetProviderDefault() {
  const [theme, setTheme] = React.useState<SunsetTheme>("light")
  return (
    <SunsetProvider theme={theme}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "var(--sunset-space-3)", padding: "var(--sunset-space-6)" }}>
        <CurrentTheme />
        <Stack direction="row" gap={2}>
          {(["light", "dark", "system"] as const).map((t) => (
            <Button key={t} variant={t === theme ? "default" : "secondary"} size="small" onClick={() => setTheme(t)}>
              {t}
            </Button>
          ))}
        </Stack>
      </div>
    </SunsetProvider>
  )
}
```

#### SunsetProvider

| Prop | Type | Default | Description |
|---|---|---|---|
| `background?` | `boolean` | `true` | Paints the provider's area in `--sunset-background`. Set it to false when Sunset sits inside a page that keeps its own background (a screen not yet migrated), so no Sunset-coloured block shows behind Sunset's parts. |
| `canvas?` | `boolean` | `false` | Paints the page itself, not just the part inside the provider: gives `<html>` and `<body>` the `--sunset-background` colour and no background image, over the app's own colour and gradients, and sets `<html>`'s `color-scheme` to the theme, so overscroll, short pages and the browser's own scrollbars match. Use it when Sunset owns the whole page; the previous values come back when the provider unmounts. |
| `children` | `ReactNode` | — | The part of your app that uses Sunset, usually all of it. It renders inside the `.sunset-root` element that scopes Sunset's styles and theme, and Sunset's dialogs, menus and toasts portal into a container there. |
| `contrast?` | `SunsetContrast` | — | How strong boundaries are. `"default"` keeps the light look: field outlines (Input, Select, Textarea, InputGroup, Combobox) and icon-only and grouped secondary Buttons are drawn below 3:1, and are told apart by their labels, fill and focus ring. `"aa"` draws every boundary at 3:1 or more (WCAG 2.2 AA, 1.4.11): choose it for public, regulated or accessibility-audited products. Overlays follow it. Default: the enclosing provider's, or `"default"`. |
| `navigate?` | `(href: string) => void` | — | Your router's navigate function, e.g. Next.js's `router.push` or React Router's `navigate`. Every link Sunset renders (Button with `href`, BreadcrumbLink, PaginationLink, Item and Marker with `href`, a SidebarMenuButton's `<a>`, …) then calls it on a plain left click instead of loading the page. Cmd/Ctrl-click, middle click and `target="_blank"` keep the browser's behaviour. It receives the `href` as written. A nested provider without one inherits its parent's. Default: none (links load pages normally). |
| `resolveHref?` | `(href: string) => string` | `none` | Turns a link's `href` into the one rendered in the page, e.g. adding a base path. `navigate` still receives the original `href`. |
| `storageKey?` | `string` | — | Remembers the theme a ThemeToggle sets, in `localStorage` under this key, and applies it before the first paint on the next visit. Default: none (the theme is not saved). |
| `theme?` | `SunsetTheme` | — | "light" (default) \| "dark" pin the theme; "system" follows prefers-color-scheme live. With `storageKey`, the theme used until the user has chosen one. |

#### ResolvedSunsetTheme

```ts
"dark" | "light"
```

#### SunsetContrast

`default`: the light look (field and icon-button outlines below 3:1). `aa`: every boundary at least 3:1 (WCAG 1.4.11).

```ts
"aa" | "default"
```

#### SunsetTheme

```ts
"dark" | "light" | "system"
```

#### useSetSunsetTheme

Sets the resolved theme from inside a SunsetProvider, and saves it when the provider has a `storageKey`. For ThemeToggle; `null` outside a provider.

```ts
() => ((theme: SunsetTheme) => void) | null
```

#### useSunsetOverlayPortal

The same, for an overlay that renders while closed (Select, Tooltip, DropdownMenu): the missing-provider error waits until the overlay opens, so a closed one renders anywhere, e.g. in an app's own unit tests (CODISOC G12). Returns the container and a ref for the overlay's content element, merged with the caller's own `ref`; the check runs when that element mounts.

```ts
<T extends HTMLElement>(componentName: string, ref: Ref<T> | undefined) => [HTMLElement | null, (instance: T | null) => void | (() => VoidOrUndefinedOnly)]
```

#### useSunsetPortalContainer

Portal container for the calling component — must be called from inside <SunsetProvider>. In development, rendering outside the provider throws with a message naming the component. In production it instead logs one warning and falls back to a lazily-created, light-themed container appended to document.body, so a consumer's missing provider degrades rather than crashes the app (decision 5).

```ts
(componentName: string) => HTMLElement | null
```

#### useSunsetTheme

The resolved (never "system") theme — used by Toaster instead of next-themes.

```ts
() => ResolvedSunsetTheme
```

#### useSunsetThemeIfPresent

Same resolved theme, but `null` when called outside a SunsetProvider — unlike useSunsetTheme(), which can't distinguish "no provider" from "a provider resolved to light". For components that need to know whether a SunsetProvider exists at all before deciding how to detect theme themselves (e.g. components/ai/thinking-orb, which is vendored and must still work standalone with its own ancestor/OS-preference detection when there's no SunsetProvider).

```ts
() => ResolvedSunsetTheme | null
```

## Contrast

`contrast` sets how strong boundaries are, for everything inside the provider and its overlays. `"default"` is the light look: the outlines of fields (Input, Select, Textarea, InputGroup, Combobox, DatePicker), of icon-only secondary Buttons and of ButtonGroups are drawn below 3:1, and a field is told apart by its label, fill and focus ring. `"aa"` draws every boundary at 3:1 or more, which WCAG 2.2 AA asks of a control's outline (1.4.11). It also darkens text on the brand blue (a primary Button, a selected day) and blue text (links, outline Buttons) to 4.5:1 or more; the blue itself stays. In `"default"`, white on the blue is 3:1. Choose `aa` for public, regulated or accessibility-audited products. A nested provider takes its parent's contrast unless it sets its own. Labelled secondary Buttons, Checkbox and Radio keep the strong outline in both.

```tsx
"use client"

import { DotsThreeIcon } from "@phosphor-icons/react/ssr"
import { Button, ButtonGroup, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Stack, SunsetProvider, useSunsetTheme, type SunsetContrast } from "@coditas-ai/sunset-ui"

function Controls({ contrast }: { contrast: SunsetContrast }) {
  // A nested provider starts in light; follow the page's theme so dark mode shows dark controls.
  const theme = useSunsetTheme()
  return (
    <SunsetProvider theme={theme} contrast={contrast} background={false}>
      <Stack gap={3}>
        <strong>contrast=&quot;{contrast}&quot;</strong>
        <Input aria-label={`Name (${contrast})`} placeholder="Name" />
        <Select defaultValue="weekly">
          <SelectTrigger aria-label={`Frequency (${contrast})`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="daily">Daily</SelectItem>
            <SelectItem value="weekly">Weekly</SelectItem>
          </SelectContent>
        </Select>
        <Stack direction="row" gap={2} align="center">
          <ButtonGroup>
            <Button variant="secondary">Day</Button>
            <Button variant="secondary">Week</Button>
          </ButtonGroup>
          <Button variant="secondary" square aria-label="More">
            <DotsThreeIcon />
          </Button>
        </Stack>
      </Stack>
    </SunsetProvider>
  )
}

export default function SunsetProviderContrast() {
  return (
    <Stack direction="row" gap={8}>
      <Controls contrast="default" />
      <Controls contrast="aa" />
    </Stack>
  )
}
```


# Sunset tokens

The design tokens `@coditas-ai/sunset-ui` defines, generated from its stylesheet source. The same data is in `tokens.json` (W3C Design Tokens Format, 2025.10) next to this file.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render`, and don't target Sunset's internals from your CSS (its internal classes, `data-slot` attributes and DOM structure can change in any release).

## Using these variables

- Inside `SunsetProvider`, your own CSS may read Sunset's colour, font and radius variables (`--sunset-*`) with `var()`.
- Never set or override any `--sunset-*` or `--sn-*` variable.
- The `--sn-*` variables are internal: `styles.css` emits one only when a component uses it, and they may change without notice.
- The layout variables (`--sunset-space-*`, `--sunset-grid-gap`, `--sunset-sidebar-width-icon`, `--sunset-topbar-height`, `--sunset-card-padding*`, `--sunset-item-padding-x*`, `--sunset-card-blur`, `--sunset-ring-width`), the motion variables (`--sunset-duration-*`, `--sunset-ease-*`), the type scale (`--sunset-text-*`), elevation (`--sunset-elevation-*`), the stacking layers (`--sunset-z-*`) and `--sunset-card-fill-opacity` are public, with the colours, fonts and radius.

Light values are declared on `.sunset-root`, dark values on `.sunset-root[data-sunset-theme=dark]`. A token with no dark value is the same in both modes; a token that is a `var()` follows the mode.

## Palette (156)

The primitive layer: a ramp from 50 (lightest) to 950 for each hue, plus white and black. Every colour of the default theme is one of these steps, and its semantic colours below are `var()` references to them (`$value` aliases such as `{palette.blue.500}` in tokens.json). Read the semantic colours in your CSS, not the palette: a theme changes which step a semantic colour points to, never the steps.

| Token | CSS variable | Value |
|---|---|---|
| `palette.white` | `--sunset-palette-white` | `#FFFFFF` |
| `palette.black` | `--sunset-palette-black` | `#000000` |
| `palette.neutral.50` | `--sunset-palette-neutral-50` | `#F5F5F5` |
| `palette.neutral.100` | `--sunset-palette-neutral-100` | `#F2F2EF` |
| `palette.neutral.200` | `--sunset-palette-neutral-200` | `#EDEDED` |
| `palette.neutral.300` | `--sunset-palette-neutral-300` | `#C7C7C7` |
| `palette.neutral.400` | `--sunset-palette-neutral-400` | `#A3A3A3` |
| `palette.neutral.500` | `--sunset-palette-neutral-500` | `#7F7F7F` |
| `palette.neutral.600` | `--sunset-palette-neutral-600` | `#5D5D5D` |
| `palette.neutral.700` | `--sunset-palette-neutral-700` | `#3D3D3D` |
| `palette.neutral.800` | `--sunset-palette-neutral-800` | `#1F2023` |
| `palette.neutral.900` | `--sunset-palette-neutral-900` | `#171717` |
| `palette.neutral.950` | `--sunset-palette-neutral-950` | `#0A0A0A` |
| `palette.slate.50` | `--sunset-palette-slate-50` | `#FBF9FE` |
| `palette.slate.100` | `--sunset-palette-slate-100` | `#F6F4FA` |
| `palette.slate.200` | `--sunset-palette-slate-200` | `#EBE9EF` |
| `palette.slate.300` | `--sunset-palette-slate-300` | `#B2B4C4` |
| `palette.slate.400` | `--sunset-palette-slate-400` | `#758499` |
| `palette.slate.500` | `--sunset-palette-slate-500` | `#736A85` |
| `palette.slate.600` | `--sunset-palette-slate-600` | `#504F6A` |
| `palette.slate.700` | `--sunset-palette-slate-700` | `#2F354E` |
| `palette.slate.800` | `--sunset-palette-slate-800` | `#0F1D33` |
| `palette.slate.900` | `--sunset-palette-slate-900` | `#0F172A` |
| `palette.slate.950` | `--sunset-palette-slate-950` | `#070F1A` |
| `palette.red.50` | `--sunset-palette-red-50` | `#FFEFED` |
| `palette.red.100` | `--sunset-palette-red-100` | `#FED1CB` |
| `palette.red.200` | `--sunset-palette-red-200` | `#FFB0A7` |
| `palette.red.300` | `--sunset-palette-red-300` | `#FF8D80` |
| `palette.red.400` | `--sunset-palette-red-400` | `#FF7071` |
| `palette.red.500` | `--sunset-palette-red-500` | `#FF5C4A` |
| `palette.red.600` | `--sunset-palette-red-600` | `#B24034` |
| `palette.red.700` | `--sunset-palette-red-700` | `#90342B` |
| `palette.red.800` | `--sunset-palette-red-800` | `#6F2821` |
| `palette.red.900` | `--sunset-palette-red-900` | `#501D18` |
| `palette.red.950` | `--sunset-palette-red-950` | `#33120F` |
| `palette.orange.50` | `--sunset-palette-orange-50` | `#FFEDE5` |
| `palette.orange.100` | `--sunset-palette-orange-100` | `#FFD1BD` |
| `palette.orange.200` | `--sunset-palette-orange-200` | `#FEB495` |
| `palette.orange.300` | `--sunset-palette-orange-300` | `#FF9466` |
| `palette.orange.400` | `--sunset-palette-orange-400` | `#E87F53` |
| `palette.orange.500` | `--sunset-palette-orange-500` | `#D06941` |
| `palette.orange.600` | `--sunset-palette-orange-600` | `#BA552E` |
| `palette.orange.700` | `--sunset-palette-orange-700` | `#A3401A` |
| `palette.orange.800` | `--sunset-palette-orange-800` | `#813214` |
| `palette.orange.900` | `--sunset-palette-orange-900` | `#6D2A11` |
| `palette.orange.950` | `--sunset-palette-orange-950` | `#461A0A` |
| `palette.amber.50` | `--sunset-palette-amber-50` | `#FFF4E2` |
| `palette.amber.100` | `--sunset-palette-amber-100` | `#FEE5BC` |
| `palette.amber.200` | `--sunset-palette-amber-200` | `#FED084` |
| `palette.amber.300` | `--sunset-palette-amber-300` | `#EEA900` |
| `palette.amber.400` | `--sunset-palette-amber-400` | `#FB9500` |
| `palette.amber.500` | `--sunset-palette-amber-500` | `#B9752D` |
| `palette.amber.600` | `--sunset-palette-amber-600` | `#956433` |
| `palette.amber.700` | `--sunset-palette-amber-700` | `#7B5734` |
| `palette.amber.800` | `--sunset-palette-amber-800` | `#604934` |
| `palette.amber.900` | `--sunset-palette-amber-900` | `#4D3F33` |
| `palette.amber.950` | `--sunset-palette-amber-950` | `#33271C` |
| `palette.lime.50` | `--sunset-palette-lime-50` | `#FAFFC9` |
| `palette.lime.100` | `--sunset-palette-lime-100` | `#EDFF4A` |
| `palette.lime.200` | `--sunset-palette-lime-200` | `#D4E542` |
| `palette.lime.300` | `--sunset-palette-lime-300` | `#BCCB3B` |
| `palette.lime.400` | `--sunset-palette-lime-400` | `#A5B233` |
| `palette.lime.500` | `--sunset-palette-lime-500` | `#8E992C` |
| `palette.lime.600` | `--sunset-palette-lime-600` | `#767F25` |
| `palette.lime.700` | `--sunset-palette-lime-700` | `#5F661E` |
| `palette.lime.800` | `--sunset-palette-lime-800` | `#4D5318` |
| `palette.lime.900` | `--sunset-palette-lime-900` | `#414614` |
| `palette.lime.950` | `--sunset-palette-lime-950` | `#292C0B` |
| `palette.teal.50` | `--sunset-palette-teal-50` | `#E2F7F1` |
| `palette.teal.100` | `--sunset-palette-teal-100` | `#A7EBD9` |
| `palette.teal.200` | `--sunset-palette-teal-200` | `#5CDDC0` |
| `palette.teal.300` | `--sunset-palette-teal-300` | `#49D3A1` |
| `palette.teal.400` | `--sunset-palette-teal-400` | `#00C0B5` |
| `palette.teal.500` | `--sunset-palette-teal-500` | `#0BA192` |
| `palette.teal.600` | `--sunset-palette-teal-600` | `#0F8372` |
| `palette.teal.700` | `--sunset-palette-teal-700` | `#0F6655` |
| `palette.teal.800` | `--sunset-palette-teal-800` | `#0C5B4C` |
| `palette.teal.900` | `--sunset-palette-teal-900` | `#094E40` |
| `palette.teal.950` | `--sunset-palette-teal-950` | `#043128` |
| `palette.cyan.50` | `--sunset-palette-cyan-50` | `#EDFDFF` |
| `palette.cyan.100` | `--sunset-palette-cyan-100` | `#80F2FF` |
| `palette.cyan.200` | `--sunset-palette-cyan-200` | `#4AEDFF` |
| `palette.cyan.300` | `--sunset-palette-cyan-300` | `#00CEE7` |
| `palette.cyan.400` | `--sunset-palette-cyan-400` | `#22AEBF` |
| `palette.cyan.500` | `--sunset-palette-cyan-500` | `#2C8E99` |
| `palette.cyan.600` | `--sunset-palette-cyan-600` | `#277E88` |
| `palette.cyan.700` | `--sunset-palette-cyan-700` | `#236E77` |
| `palette.cyan.800` | `--sunset-palette-cyan-800` | `#1E5F66` |
| `palette.cyan.900` | `--sunset-palette-cyan-900` | `#17464C` |
| `palette.cyan.950` | `--sunset-palette-cyan-950` | `#0F2F33` |
| `palette.sky.50` | `--sunset-palette-sky-50` | `#EDF7FE` |
| `palette.sky.100` | `--sunset-palette-sky-100` | `#D4EDFE` |
| `palette.sky.200` | `--sunset-palette-sky-200` | `#B2DFFF` |
| `palette.sky.300` | `--sunset-palette-sky-300` | `#7CCAFF` |
| `palette.sky.400` | `--sunset-palette-sky-400` | `#00A5EF` |
| `palette.sky.500` | `--sunset-palette-sky-500` | `#1B90CE` |
| `palette.sky.600` | `--sunset-palette-sky-600` | `#2578A8` |
| `palette.sky.700` | `--sunset-palette-sky-700` | `#28668C` |
| `palette.sky.800` | `--sunset-palette-sky-800` | `#29536E` |
| `palette.sky.900` | `--sunset-palette-sky-900` | `#28465A` |
| `palette.sky.950` | `--sunset-palette-sky-950` | `#1F2B34` |
| `palette.blue.50` | `--sunset-palette-blue-50` | `#EDF4FF` |
| `palette.blue.100` | `--sunset-palette-blue-100` | `#CADFFF` |
| `palette.blue.200` | `--sunset-palette-blue-200` | `#A6C9FF` |
| `palette.blue.300` | `--sunset-palette-blue-300` | `#80B3FF` |
| `palette.blue.400` | `--sunset-palette-blue-400` | `#67A3FE` |
| `palette.blue.500` | `--sunset-palette-blue-500` | `#4A93FF` |
| `palette.blue.600` | `--sunset-palette-blue-600` | `#3467B2` |
| `palette.blue.700` | `--sunset-palette-blue-700` | `#2D5898` |
| `palette.blue.800` | `--sunset-palette-blue-800` | `#25497E` |
| `palette.blue.900` | `--sunset-palette-blue-900` | `#1E3B66` |
| `palette.blue.950` | `--sunset-palette-blue-950` | `#162C4C` |
| `palette.indigo.50` | `--sunset-palette-indigo-50` | `#F3F4FF` |
| `palette.indigo.100` | `--sunset-palette-indigo-100` | `#E3E7FE` |
| `palette.indigo.200` | `--sunset-palette-indigo-200` | `#CFD5FF` |
| `palette.indigo.300` | `--sunset-palette-indigo-300` | `#B2BBFF` |
| `palette.indigo.400` | `--sunset-palette-indigo-400` | `#8C94FE` |
| `palette.indigo.500` | `--sunset-palette-indigo-500` | `#7071FE` |
| `palette.indigo.600` | `--sunset-palette-indigo-600` | `#5C4AFF` |
| `palette.indigo.700` | `--sunset-palette-indigo-700` | `#4D40D7` |
| `palette.indigo.800` | `--sunset-palette-indigo-800` | `#3F36AF` |
| `palette.indigo.900` | `--sunset-palette-indigo-900` | `#352E93` |
| `palette.indigo.950` | `--sunset-palette-indigo-950` | `#201F5B` |
| `palette.violet.50` | `--sunset-palette-violet-50` | `#EFEDFF` |
| `palette.violet.100` | `--sunset-palette-violet-100` | `#DBD7FF` |
| `palette.violet.200` | `--sunset-palette-violet-200` | `#C6C0FE` |
| `palette.violet.300` | `--sunset-palette-violet-300` | `#B1A9FF` |
| `palette.violet.400` | `--sunset-palette-violet-400` | `#9D92FF` |
| `palette.violet.500` | `--sunset-palette-violet-500` | `#8D80FF` |
| `palette.violet.600` | `--sunset-palette-violet-600` | `#6A63B9` |
| `palette.violet.700` | `--sunset-palette-violet-700` | `#5A559A` |
| `palette.violet.800` | `--sunset-palette-violet-800` | `#4A477A` |
| `palette.violet.900` | `--sunset-palette-violet-900` | `#3F3D63` |
| `palette.violet.950` | `--sunset-palette-violet-950` | `#282837` |
| `palette.fuchsia.50` | `--sunset-palette-fuchsia-50` | `#FBEAFB` |
| `palette.fuchsia.100` | `--sunset-palette-fuchsia-100` | `#F8D2F7` |
| `palette.fuchsia.200` | `--sunset-palette-fuchsia-200` | `#F4B9F2` |
| `palette.fuchsia.300` | `--sunset-palette-fuchsia-300` | `#F0A0EC` |
| `palette.fuchsia.400` | `--sunset-palette-fuchsia-400` | `#ED66E5` |
| `palette.fuchsia.500` | `--sunset-palette-fuchsia-500` | `#E068D8` |
| `palette.fuchsia.600` | `--sunset-palette-fuchsia-600` | `#BC48B5` |
| `palette.fuchsia.700` | `--sunset-palette-fuchsia-700` | `#982693` |
| `palette.fuchsia.800` | `--sunset-palette-fuchsia-800` | `#7B1E77` |
| `palette.fuchsia.900` | `--sunset-palette-fuchsia-900` | `#691A65` |
| `palette.fuchsia.950` | `--sunset-palette-fuchsia-950` | `#430F41` |
| `palette.pink.50` | `--sunset-palette-pink-50` | `#FFF1F6` |
| `palette.pink.100` | `--sunset-palette-pink-100` | `#FFD6E7` |
| `palette.pink.200` | `--sunset-palette-pink-200` | `#FFC9DF` |
| `palette.pink.300` | `--sunset-palette-pink-300` | `#FFB8D5` |
| `palette.pink.400` | `--sunset-palette-pink-400` | `#F18FB7` |
| `palette.pink.500` | `--sunset-palette-pink-500` | `#E26498` |
| `palette.pink.600` | `--sunset-palette-pink-600` | `#D02F78` |
| `palette.pink.700` | `--sunset-palette-pink-700` | `#AD2B67` |
| `palette.pink.800` | `--sunset-palette-pink-800` | `#8B2656` |
| `palette.pink.900` | `--sunset-palette-pink-900` | `#6B2045` |
| `palette.pink.950` | `--sunset-palette-pink-950` | `#4D1A33` |

## Base colours (81)

| Token | CSS variable | Light | Dark |
|---|---|---|---|
| `color.background` | `--sunset-background` | `var(--sunset-palette-neutral-100)` | `var(--sunset-palette-slate-950)` |
| `color.foreground` | `--sunset-foreground` | `var(--sunset-palette-neutral-900)` | `var(--sunset-palette-neutral-50)` |
| `color.card` | `--sunset-card` | `var(--sunset-palette-white)` | `var(--sunset-palette-slate-800)` |
| `color.card-foreground` | `--sunset-card-foreground` | `var(--sunset-palette-neutral-900)` | `var(--sunset-palette-neutral-50)` |
| `color.popover` | `--sunset-popover` | `var(--sunset-palette-white)` | `var(--sunset-palette-slate-800)` |
| `color.popover-foreground` | `--sunset-popover-foreground` | `var(--sunset-palette-neutral-900)` | `var(--sunset-palette-neutral-50)` |
| `color.primary` | `--sunset-primary` | `var(--sunset-palette-blue-500)` | `var(--sunset-palette-blue-500)` |
| `color.primary-foreground` | `--sunset-primary-foreground` | `var(--sunset-palette-white)` | `var(--sunset-palette-white)` |
| `color.primary-text-aa` | `--sunset-primary-text-aa` | `var(--sunset-palette-blue-700)` | `var(--sunset-palette-blue-300)` |
| `color.primary-foreground-aa` | `--sunset-primary-foreground-aa` | `var(--sunset-palette-slate-950)` | `var(--sunset-palette-slate-950)` |
| `color.secondary` | `--sunset-secondary` | `var(--sunset-palette-blue-50)` | `var(--sunset-palette-blue-950)` |
| `color.secondary-foreground` | `--sunset-secondary-foreground` | `var(--sunset-palette-neutral-900)` | `var(--sunset-palette-neutral-50)` |
| `color.muted` | `--sunset-muted` | `var(--sunset-palette-neutral-50)` | `var(--sunset-palette-blue-950)` |
| `color.muted-foreground` | `--sunset-muted-foreground` | `var(--sunset-palette-slate-500)` | `color-mix(in oklab, var(--sunset-foreground) 68%, transparent)` |
| `color.accent` | `--sunset-accent` | `var(--sunset-palette-blue-50)` | `var(--sunset-palette-blue-950)` |
| `color.accent-foreground` | `--sunset-accent-foreground` | `var(--sunset-palette-neutral-900)` | `var(--sunset-palette-neutral-50)` |
| `color.destructive` | `--sunset-destructive` | `var(--sunset-palette-red-600)` | `var(--sunset-palette-red-300)` |
| `color.border` | `--sunset-border` | `var(--sunset-palette-slate-200)` | `var(--sunset-palette-blue-950)` |
| `color.border-strong` | `--sunset-border-strong` | `var(--sunset-palette-slate-400)` | `var(--sunset-palette-blue-900)` |
| `color.input` | `--sunset-input` | `var(--sunset-palette-slate-400)` | `var(--sunset-palette-slate-400)` |
| `color.ring` | `--sunset-ring` | `var(--sunset-palette-blue-600)` | `var(--sunset-palette-blue-300)` |
| `color.highlight` | `--sunset-highlight` | `var(--sunset-palette-blue-500)` | `var(--sunset-palette-blue-500)` |
| `color.destructive-subtle` | `--sunset-destructive-subtle` | `var(--sunset-palette-red-50)` | `var(--sunset-palette-red-950)` |
| `color.status-success` | `--sunset-status-success` | `var(--sunset-palette-cyan-800)` | `var(--sunset-palette-cyan-200)` |
| `color.status-success-foreground` | `--sunset-status-success-foreground` | `var(--sunset-palette-white)` | `var(--sunset-palette-neutral-900)` |
| `color.status-success-subtle` | `--sunset-status-success-subtle` | `var(--sunset-palette-cyan-50)` | `var(--sunset-palette-cyan-950)` |
| `color.status-success-subtle-foreground` | `--sunset-status-success-subtle-foreground` | `var(--sunset-palette-cyan-800)` | `var(--sunset-palette-cyan-100)` |
| `color.status-warning` | `--sunset-status-warning` | `var(--sunset-palette-pink-600)` | `var(--sunset-palette-pink-300)` |
| `color.status-warning-foreground` | `--sunset-status-warning-foreground` | `var(--sunset-palette-white)` | `var(--sunset-palette-neutral-900)` |
| `color.status-warning-subtle` | `--sunset-status-warning-subtle` | `var(--sunset-palette-pink-100)` | `var(--sunset-palette-pink-950)` |
| `color.status-warning-subtle-foreground` | `--sunset-status-warning-subtle-foreground` | `var(--sunset-palette-neutral-900)` | `var(--sunset-palette-pink-200)` |
| `color.status-info` | `--sunset-status-info` | `var(--sunset-palette-blue-600)` | `var(--sunset-palette-blue-300)` |
| `color.status-info-foreground` | `--sunset-status-info-foreground` | `var(--sunset-palette-white)` | `var(--sunset-palette-neutral-900)` |
| `color.status-info-subtle` | `--sunset-status-info-subtle` | `var(--sunset-palette-blue-50)` | `var(--sunset-palette-blue-950)` |
| `color.status-info-subtle-foreground` | `--sunset-status-info-subtle-foreground` | `var(--sunset-palette-blue-600)` | `var(--sunset-palette-blue-300)` |
| `color.card-deep` | `--sunset-card-deep` | `var(--sunset-palette-neutral-50)` | `var(--sunset-palette-slate-800)` |
| `color.assistant-user-bubble` | `--sunset-assistant-user-bubble` | `var(--sunset-palette-neutral-900)` | `var(--sunset-palette-neutral-50)` |
| `color.assistant-user-bubble-foreground` | `--sunset-assistant-user-bubble-foreground` | `var(--sunset-palette-white)` | `var(--sunset-palette-neutral-900)` |
| `color.chart-1` | `--sunset-chart-1` | `var(--sunset-palette-blue-500)` | `var(--sunset-palette-blue-500)` |
| `color.chart-2` | `--sunset-chart-2` | `var(--sunset-palette-red-500)` | `var(--sunset-palette-red-500)` |
| `color.chart-3` | `--sunset-chart-3` | `var(--sunset-palette-indigo-600)` | `var(--sunset-palette-violet-500)` |
| `color.chart-4` | `--sunset-chart-4` | `var(--sunset-palette-lime-500)` | `var(--sunset-palette-lime-100)` |
| `color.chart-5` | `--sunset-chart-5` | `var(--sunset-palette-cyan-500)` | `var(--sunset-palette-cyan-200)` |
| `color.sidebar` | `--sunset-sidebar` | `var(--sunset-palette-white)` | `var(--sunset-palette-slate-950)` |
| `color.sidebar-foreground` | `--sunset-sidebar-foreground` | `var(--sunset-palette-neutral-900)` | `var(--sunset-palette-neutral-50)` |
| `color.sidebar-primary` | `--sunset-sidebar-primary` | `var(--sunset-palette-blue-500)` | `var(--sunset-palette-blue-500)` |
| `color.sidebar-primary-foreground` | `--sunset-sidebar-primary-foreground` | `var(--sunset-palette-white)` | `var(--sunset-palette-white)` |
| `color.sidebar-accent` | `--sunset-sidebar-accent` | `var(--sunset-palette-neutral-200)` | `var(--sunset-palette-blue-950)` |
| `color.sidebar-accent-foreground` | `--sunset-sidebar-accent-foreground` | `var(--sunset-palette-neutral-900)` | `var(--sunset-palette-neutral-50)` |
| `color.sidebar-border` | `--sunset-sidebar-border` | `var(--sunset-palette-slate-200)` | `var(--sunset-palette-blue-950)` |
| `color.sidebar-ring` | `--sunset-sidebar-ring` | `var(--sunset-palette-blue-600)` | `var(--sunset-palette-blue-300)` |
| `color.sidebar-rail-active` | `--sunset-sidebar-rail-active` | `var(--sunset-palette-blue-500)` | `var(--sunset-palette-blue-500)` |
| `color.sidebar-rail-active-foreground` | `--sunset-sidebar-rail-active-foreground` | `var(--sunset-palette-white)` | `var(--sunset-palette-white)` |
| `color.field-border-aa` | `--sunset-field-border-aa` | `var(--sunset-palette-slate-400)` | `var(--sunset-palette-slate-400)` |
| `color.input-aa` | `--sunset-input-aa` | `var(--sunset-palette-slate-400)` | `var(--sunset-palette-slate-400)` |
| `color.switch-thumb` | `--sunset-switch-thumb` | `var(--sunset-palette-white)` | `var(--sunset-foreground)` |
| `color.switch-thumb-checked` | `--sunset-switch-thumb-checked` | `var(--sunset-palette-white)` | `var(--sunset-primary-foreground)` |
| `color.badge-violet` | `--sunset-badge-violet` | `var(--sunset-palette-violet-50)` | `var(--sunset-palette-violet-400)` |
| `color.badge-violet-foreground` | `--sunset-badge-violet-foreground` | `var(--sunset-palette-indigo-600)` | `var(--sunset-palette-neutral-900)` |
| `color.badge-gold` | `--sunset-badge-gold` | `var(--sunset-palette-lime-50)` | `var(--sunset-palette-lime-100)` |
| `color.badge-gold-foreground` | `--sunset-badge-gold-foreground` | `var(--sunset-palette-lime-700)` | `var(--sunset-palette-neutral-900)` |
| `color.badge-orange` | `--sunset-badge-orange` | `var(--sunset-palette-orange-50)` | `var(--sunset-palette-orange-300)` |
| `color.badge-orange-foreground` | `--sunset-badge-orange-foreground` | `var(--sunset-palette-orange-700)` | `var(--sunset-palette-neutral-900)` |
| `color.badge-teal` | `--sunset-badge-teal` | `var(--sunset-palette-teal-50)` | `var(--sunset-palette-teal-200)` |
| `color.badge-teal-foreground` | `--sunset-badge-teal-foreground` | `var(--sunset-palette-teal-700)` | `var(--sunset-palette-neutral-900)` |
| `color.badge-pink` | `--sunset-badge-pink` | `var(--sunset-palette-fuchsia-50)` | `var(--sunset-palette-fuchsia-300)` |
| `color.badge-pink-foreground` | `--sunset-badge-pink-foreground` | `var(--sunset-palette-fuchsia-700)` | `var(--sunset-palette-neutral-900)` |
| `color.on-dark-foreground` | `--sunset-on-dark-foreground` | `var(--sunset-palette-neutral-50)` | same |
| `color.on-dark-muted-foreground` | `--sunset-on-dark-muted-foreground` | `var(--sunset-palette-neutral-400)` | same |
| `color.shadow` | `--sunset-shadow` | `var(--sunset-palette-slate-900)` | same |
| `color.gradient-auth-pane` | `--sunset-gradient-auth-pane` | `color-mix(in oklab, var(--sunset-palette-white) 4%, transparent)` | same |
| `color.auth-wall` | `--sunset-auth-wall` | `var(--sunset-palette-neutral-800)` | `var(--sunset-palette-neutral-800)` |
| `color.gradient-beam-1` | `--sunset-gradient-beam-1` | `var(--sunset-palette-fuchsia-400)` | same |
| `color.gradient-beam-2` | `--sunset-gradient-beam-2` | `var(--sunset-palette-cyan-300)` | same |
| `color.gradient-beam-3` | `--sunset-gradient-beam-3` | `var(--sunset-palette-amber-300)` | same |
| `color.gradient-beam-ocean-1` | `--sunset-gradient-beam-ocean-1` | `var(--sunset-palette-teal-400)` | same |
| `color.gradient-beam-ocean-2` | `--sunset-gradient-beam-ocean-2` | `var(--sunset-palette-sky-400)` | same |
| `color.gradient-beam-ocean-3` | `--sunset-gradient-beam-ocean-3` | `var(--sunset-palette-teal-300)` | same |
| `color.gradient-beam-sunset-1` | `--sunset-gradient-beam-sunset-1` | `var(--sunset-palette-red-400)` | same |
| `color.gradient-beam-sunset-2` | `--sunset-gradient-beam-sunset-2` | `var(--sunset-palette-amber-400)` | same |
| `color.gradient-beam-sunset-3` | `--sunset-gradient-beam-sunset-3` | `var(--sunset-palette-fuchsia-500)` | same |

## Derived colours (30)

| Token | CSS variable | Light | Dark |
|---|---|---|---|
| `derived.primary-text` | `--sunset-primary-text` | `var(--sunset-primary)` | `var(--sunset-primary)` |
| `derived.field` | `--sunset-field` | `transparent` | `color-mix(in oklab, var(--sunset-input) 30%, transparent)` |
| `derived.field-subtle` | `--sunset-field-subtle` | `transparent` | `color-mix(in oklab, var(--sunset-input) 20%, transparent)` |
| `derived.field-raised` | `--sunset-field-raised` | `var(--sunset-background)` | `color-mix(in oklab, var(--sunset-input) 30%, transparent)` |
| `derived.field-hover` | `--sunset-field-hover` | `var(--sunset-muted)` | `color-mix(in oklab, var(--sunset-input) 50%, transparent)` |
| `derived.field-hover-subtle` | `--sunset-field-hover-subtle` | `transparent` | `color-mix(in oklab, var(--sunset-input) 50%, transparent)` |
| `derived.field-disabled` | `--sunset-field-disabled` | `color-mix(in oklab, var(--sunset-input) 50%, transparent)` | `color-mix(in oklab, var(--sunset-input) 80%, transparent)` |
| `derived.field-border` | `--sunset-field-border` | `color-mix(in oklab, var(--sunset-field-border-aa) 45%, transparent)` | `color-mix(in oklab, var(--sunset-field-border-aa) 45%, transparent)` |
| `derived.ghost-hover` | `--sunset-ghost-hover` | `var(--sunset-muted)` | `color-mix(in oklab, var(--sunset-muted) 50%, transparent)` |
| `derived.invalid-border` | `--sunset-invalid-border` | `var(--sunset-destructive)` | `color-mix(in oklab, var(--sunset-destructive) 50%, transparent)` |
| `derived.destructive-ring` | `--sunset-destructive-ring` | `color-mix(in oklab, var(--sunset-destructive) 20%, transparent)` | `color-mix(in oklab, var(--sunset-destructive) 40%, transparent)` |
| `derived.destructive-soft` | `--sunset-destructive-soft` | `var(--sunset-destructive-subtle)` | `var(--sunset-destructive-subtle)` |
| `derived.destructive-soft-hover` | `--sunset-destructive-soft-hover` | `color-mix(in oklab, var(--sunset-destructive) 20%, transparent)` | `color-mix(in oklab, var(--sunset-destructive) 30%, transparent)` |
| `derived.tab-foreground` | `--sunset-tab-foreground` | `color-mix(in oklab, var(--sunset-foreground) 64%, transparent)` | `var(--sunset-muted-foreground)` |
| `derived.tab-active-border` | `--sunset-tab-active-border` | `transparent` | `var(--sunset-input)` |
| `derived.choice-checked` | `--sunset-choice-checked` | `color-mix(in oklab, var(--sunset-primary) 5%, transparent)` | `color-mix(in oklab, var(--sunset-primary) 10%, transparent)` |
| `derived.choice-checked-border` | `--sunset-choice-checked-border` | `color-mix(in oklab, var(--sunset-primary) 30%, transparent)` | `color-mix(in oklab, var(--sunset-primary) 20%, transparent)` |
| `derived.switch-track` | `--sunset-switch-track` | `var(--sunset-input)` | `color-mix(in oklab, var(--sunset-input) 80%, transparent)` |
| `derived.kbd-in-tooltip` | `--sunset-kbd-in-tooltip` | `color-mix(in oklab, var(--sunset-background) 20%, transparent)` | `color-mix(in oklab, var(--sunset-background) 10%, transparent)` |
| `derived.badge-secondary` | `--sunset-badge-secondary` | `var(--sunset-accent)` | `var(--sunset-palette-slate-200)` |
| `derived.badge-secondary-foreground` | `--sunset-badge-secondary-foreground` | `var(--sunset-secondary-foreground)` | `var(--sunset-palette-neutral-900)` |
| `derived.badge-destructive` | `--sunset-badge-destructive` | `var(--sunset-destructive-soft)` | `var(--sunset-destructive)` |
| `derived.badge-destructive-foreground` | `--sunset-badge-destructive-foreground` | `var(--sunset-destructive)` | `var(--sunset-palette-black)` |
| `derived.badge-success` | `--sunset-badge-success` | `var(--sunset-status-success-subtle)` | `var(--sunset-status-success)` |
| `derived.badge-success-foreground` | `--sunset-badge-success-foreground` | `var(--sunset-status-success-subtle-foreground)` | `var(--sunset-status-success-foreground)` |
| `derived.badge-warning` | `--sunset-badge-warning` | `var(--sunset-status-warning-subtle)` | `var(--sunset-status-warning)` |
| `derived.badge-warning-foreground` | `--sunset-badge-warning-foreground` | `var(--sunset-status-warning-subtle-foreground)` | `var(--sunset-status-warning-foreground)` |
| `derived.badge-info` | `--sunset-badge-info` | `var(--sunset-status-info-subtle)` | `var(--sunset-status-info)` |
| `derived.badge-info-foreground` | `--sunset-badge-info-foreground` | `var(--sunset-status-info-subtle-foreground)` | `var(--sunset-status-info-foreground)` |
| `derived.card-fill` | `--sunset-card-fill` | `var(--sunset-card)` | same |

Status colours: `status-success`, `status-warning` and `status-info` are the solid colours for a state (with `-foreground` on top of them), and `status-*-subtle` with `-subtle-foreground` are the tinted versions for a background. Use them for a state in your own CSS; `destructive` is the fourth state. `border-strong` is a darker line than `border`, for a divider that must stand out.

## Fonts

| Token | CSS variable | Value |
|---|---|---|
| `font.inter` | `--sunset-font-inter` | `"Sunset Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` |
| `font.urbanist` | `--sunset-font-urbanist` | `"Sunset Urbanist", var(--sunset-font-inter)` |
| `font.heading` | `--sunset-font-heading` | `var(--sunset-font-urbanist)` |
| `font.geist-mono` | `--sunset-font-geist-mono` | `"Sunset Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace` |

## Radius

Seven steps, each a multiple of 4 (a pill is `9999px`). `radius.base` (`--sunset-radius`) is the `lg` step. Three more are for one family each: `radius.sidebar` for the sidebar's rows and account card, `radius.sidebar-item` for its sub-items, and `radius.card` for Card, StatCard, PageHeader and TopBar. A theme sets all of them.

| Token | CSS variable | Value |
|---|---|---|
| `radius.base` | `--sunset-radius` | `12px` |
| `radius.sm` | `--sunset-radius-sm` | `4px` |
| `radius.md` | `--sunset-radius-md` | `8px` |
| `radius.lg` | `--sunset-radius-lg` | `12px` |
| `radius.xl` | `--sunset-radius-xl` | `16px` |
| `radius.2xl` | `--sunset-radius-2xl` | `20px` |
| `radius.3xl` | `--sunset-radius-3xl` | `24px` |
| `radius.4xl` | `--sunset-radius-4xl` | `28px` |
| `radius.sidebar` | `--sunset-radius-sidebar` | `16px` |
| `radius.sidebar-item` | `--sunset-radius-sidebar-item` | `12px` |
| `radius.card` | `--sunset-radius-card` | `24px` |

## Themes

A theme sets only colours, typefaces, gradients and radius; spacing, motion, icons and components stay Sunset's. Import one theme file after `styles.css`; the default theme is part of `styles.css`. Gradients are listed under "Not expressible as DTCG tokens" below.

| Theme | Modes | Import | Look |
|---|---|---|---|
| `default` | light, dark | `@coditas-ai/sunset-ui/styles.css (included)` | The Coditas palette: Primary Blue on warm light grey, ink text, Inter and Urbanist, 12px corners. |
| `lime` | light | `@coditas-ai/sunset-ui/themes/lime.css` | Lime and deep green on white cards, Sunset's fonts, 24px cards (Dashboard A and B). |
| `outfit` | light | `@coditas-ai/sunset-ui/themes/outfit.css` | Bright blue on soft blue-grey, the Outfit typeface, 28px cards and 16px controls (Dashboard skin 2). |
| `violet` | light | `@coditas-ai/sunset-ui/themes/violet.css` | Electric violet on lavender, Sunset's fonts, 8px fields and 24px cards (Login A). |

## Layout

The spacing scale `Stack` and `Grid` take their gap from (`gap={4}` is `layout.space-4`) (and the gap `Grid` uses). They are the same in light and dark.

| Token | CSS variable | Value |
|---|---|---|
| `layout.space-1` | `--sunset-space-1` | `0.25rem` |
| `layout.space-2` | `--sunset-space-2` | `0.5rem` |
| `layout.space-3` | `--sunset-space-3` | `0.75rem` |
| `layout.space-4` | `--sunset-space-4` | `1rem` |
| `layout.space-6` | `--sunset-space-6` | `1.5rem` |
| `layout.space-8` | `--sunset-space-8` | `2rem` |
| `layout.space-12` | `--sunset-space-12` | `3rem` |
| `layout.grid-gap` | `--sunset-grid-gap` | `0.75rem` |
| `layout.sidebar-width-icon` | `--sunset-sidebar-width-icon` | `3.5rem` |
| `layout.topbar-height` | `--sunset-topbar-height` | `4.375rem` |
| `layout.card-padding` | `--sunset-card-padding` | `1.5rem` |
| `layout.card-padding-sm` | `--sunset-card-padding-sm` | `1rem` |
| `layout.item-padding-x` | `--sunset-item-padding-x` | `0.75rem` |
| `layout.item-padding-x-xs` | `--sunset-item-padding-x-xs` | `0.625rem` |
| `layout.card-blur` | `--sunset-card-blur` | `12px` |
| `layout.ring-width` | `--sunset-ring-width` | `3px` |

Content gap: every gap between blocks in the page content area is `layout.space-3` (`--sunset-space-3`, 12px), both ways: card to card in a row, row to row, a header card to the KPI row, and the content area's edge to the first card. `Grid`, `StatCardRow`, a row `Stack` of cards, `Page`, `Section` and `SidebarInset` use it already: never set your own gap. Inside a card, its own padding applies.

## Motion

Three durations and two easings, the same in light and dark. Sunset's own transitions and animations use them where the value matched exactly; every Sunset animation stops under `prefers-reduced-motion: reduce`.

| Token | CSS variable | Value |
|---|---|---|
| `motion.duration-fast` | `--sunset-duration-fast` | `120ms` |
| `motion.duration-base` | `--sunset-duration-base` | `200ms` |
| `motion.duration-slow` | `--sunset-duration-slow` | `320ms` |
| `motion.ease-standard` | `--sunset-ease-standard` | `cubic-bezier(0.25, 0.1, 0.25, 1)` |
| `motion.ease-emphasised` | `--sunset-ease-emphasised` | `cubic-bezier(0.2, 0.8, 0.2, 1)` |
| `motion.duration-voice-pulse` | `--sunset-duration-voice-pulse` | `1600ms` |
| `motion.duration-voice-wave` | `--sunset-duration-voice-wave` | `900ms` |

## Type scale

Ten roles. `sn:text-<role>` sets all four values; your own CSS reads `--sunset-text-<role>` (size), `--sunset-text-<role>--line-height`, `--sunset-text-<role>--font-weight` and `--sunset-text-<role>--letter-spacing`. display and h1–h4 are in the heading font, code in the mono font, the rest in the body font. Sunset's own titles use them: PageHeader h1, CardTitle h2 (`size="sm"`: h4), DialogTitle and SheetTitle h3, a Section's title h4.

| Token | CSS variable | Size / line height, weight, letter spacing |
|---|---|---|
| `typography.display` | `--sunset-text-display` | `2.25rem / 1.2, 700, -0.02em` |
| `typography.h1` | `--sunset-text-h1` | `1.75rem / 1.2, 700, -0.01em` |
| `typography.h2` | `--sunset-text-h2` | `1.5rem / calc(2 / 1.5), 700, -0.01em` |
| `typography.h3` | `--sunset-text-h3` | `1.125rem / calc(1.75 / 1.125), 600, -0.01em` |
| `typography.h4` | `--sunset-text-h4` | `1rem / calc(1.5 / 1), 600, -0.01em` |
| `typography.body-lg` | `--sunset-text-body-lg` | `1rem / calc(1.5 / 1), 400, 0em` |
| `typography.body` | `--sunset-text-body` | `0.875rem / calc(1.25 / 0.875), 400, 0em` |
| `typography.body-sm` | `--sunset-text-body-sm` | `0.75rem / calc(1 / 0.75), 400, 0em` |
| `typography.caption` | `--sunset-text-caption` | `0.6875rem / calc(1 / 0.6875), 400, 0em` |
| `typography.code` | `--sunset-text-code` | `0.8125rem / calc(1.25 / 0.8125), 400, 0em` |

## Elevation

How far a surface sits above the page, as a box-shadow. 0 is flat; 1 a control's own lift (Slider's thumb); 2 popovers, menus, Select, Combobox and tooltips; 3 submenus and Sheet; 4 the chart tooltip. Read `var(--sunset-elevation-<n>)` for your own raised surface. Same in light and dark.

| Token | CSS variable | Value |
|---|---|---|
| `elevation.0` | `--sunset-elevation-0` | `none` |
| `elevation.1` | `--sunset-elevation-1` | `0 1px 3px 0 color-mix(in oklab, var(--sunset-palette-black) 10%, transparent), 0 1px 2px -1px color-mix(in oklab, var(--sunset-palette-black) 10%, transparent)` |
| `elevation.2` | `--sunset-elevation-2` | `0 4px 6px -1px color-mix(in oklab, var(--sunset-palette-black) 10%, transparent), 0 2px 4px -2px color-mix(in oklab, var(--sunset-palette-black) 10%, transparent)` |
| `elevation.3` | `--sunset-elevation-3` | `0 10px 15px -3px color-mix(in oklab, var(--sunset-palette-black) 10%, transparent), 0 4px 6px -4px color-mix(in oklab, var(--sunset-palette-black) 10%, transparent)` |
| `elevation.4` | `--sunset-elevation-4` | `0 20px 25px -5px color-mix(in oklab, var(--sunset-palette-black) 10%, transparent), 0 8px 10px -6px color-mix(in oklab, var(--sunset-palette-black) 10%, transparent)` |

## Stacking layers

Sunset's overlays all sit at 50 and stack among themselves in the order they open; a sticky TopBar and the Sidebar sit at 10. An app's own modal goes above every Sunset layer with `z-index: calc(var(--sunset-z-tooltip) + 1)`. Outside a SunsetProvider (a legacy modal at the end of `body`), load `tokens.css` for the same values on `:root`. Inside one component, the order of its own parts is local to that component and stays a plain number.

| Token | CSS variable | Value |
|---|---|---|
| `zIndex.sticky` | `--sunset-z-sticky` | `10` |
| `zIndex.dropdown` | `--sunset-z-dropdown` | `50` |
| `zIndex.popover` | `--sunset-z-popover` | `50` |
| `zIndex.modal` | `--sunset-z-modal` | `50` |
| `zIndex.tooltip` | `--sunset-z-tooltip` | `50` |

## Opacity

How opaque the card fill (`derived.card-fill`) is over the page: frosted in light, solid in dark. Content outside a card that should match a card's colour draws `--sunset-card-fill` at this opacity.

| Token | CSS variable | Light | Dark |
|---|---|---|---|
| `opacity.card-fill-opacity` | `--sunset-card-fill-opacity` | `70%` | `100%` |

## Tailwind variables (`--sn-*`): internal

Internal: emitted on `:root, :host` by `styles.css` only when a component uses them, and they may change without notice. Not for use in your own CSS. `sn.spacing` is one of these; the public spacing scale is `layout.space-*`.

| Token | CSS variable | Value | DTCG type | Status |
|---|---|---|---|---|
| `sn.color-black` | `--sn-color-black` | `#000` | color | internal |
| `sn.color-white` | `--sn-color-white` | `#fff` | color | internal |
| `sn.spacing` | `--sn-spacing` | `0.25rem` | dimension | internal |
| `sn.container-xs` | `--sn-container-xs` | `20rem` | dimension | internal |
| `sn.container-sm` | `--sn-container-sm` | `24rem` | dimension | internal |
| `sn.container-lg` | `--sn-container-lg` | `32rem` | dimension | internal |
| `sn.container-xl` | `--sn-container-xl` | `36rem` | dimension | internal |
| `sn.container-3xl` | `--sn-container-3xl` | `48rem` | dimension | internal |
| `sn.container-5xl` | `--sn-container-5xl` | `64rem` | dimension | internal |
| `sn.container-7xl` | `--sn-container-7xl` | `80rem` | dimension | internal |
| `sn.text-xl` | `--sn-text-xl` | `1.25rem` | dimension | internal |
| `sn.font-weight-normal` | `--sn-font-weight-normal` | `400` | fontWeight | internal |
| `sn.font-weight-medium` | `--sn-font-weight-medium` | `500` | fontWeight | internal |
| `sn.font-weight-semibold` | `--sn-font-weight-semibold` | `600` | fontWeight | internal |
| `sn.font-weight-bold` | `--sn-font-weight-bold` | `700` | fontWeight | internal |
| `sn.leading-tight` | `--sn-leading-tight` | `1.25` | number | internal |
| `sn.leading-snug` | `--sn-leading-snug` | `1.375` | number | internal |
| `sn.leading-normal` | `--sn-leading-normal` | `1.5` | number | internal |
| `sn.leading-relaxed` | `--sn-leading-relaxed` | `1.625` | number | internal |
| `sn.ease-out` | `--sn-ease-out` | `cubic-bezier(0, 0, 0.2, 1)` | cubicBezier | internal |
| `sn.ease-in-out` | `--sn-ease-in-out` | `cubic-bezier(0.4, 0, 0.2, 1)` | cubicBezier | internal |
| `sn.blur-xs` | `--sn-blur-xs` | `4px` | dimension | internal |
| `sn.default-transition-duration` | `--sn-default-transition-duration` | `150ms` | duration | internal |
| `sn.default-transition-timing-function` | `--sn-default-transition-timing-function` | `cubic-bezier(0.4, 0, 0.2, 1)` | cubicBezier | internal |

## Not expressible as DTCG tokens

Kept here, and in `tokens.json` under the root `$extensions` `cssOnly`, so nothing is dropped.

| CSS variable | Value | Status | Why |
|---|---|---|---|
| `--sunset-gradient-wordmark` | `linear-gradient(100deg, color-mix(in srgb, var(--sunset-primary-foreground) 62%, transparent) 38%, var(--sunset-primary-foreground) 50%, color-mix(in srgb, var(--sunset-primary-foreground) 62%, transparent) 62%)` | — | a CSS gradient (a theme sets it); DTCG's gradient type has no geometry |
| `--sunset-gradient-auth-mesh` | `radial-gradient(ellipse 55% 50% at 78% 14%, rgba(238, 150, 214, 0.6), transparent 70%), radial-gradient(ellipse 55% 50% at 12% 22%, rgba(170, 140, 240, 0.5), transparent 70%), radial-gradient(ellipse 55% 50% at 88% 60%, rgba(255, 150, 110, 0.5), transparent 70%), radial-gradient(ellipse 55% 50% at 18% 80%, rgba(255, 190, 80, 0.45), transparent 70%)` | — | a CSS gradient (a theme sets it); DTCG's gradient type has no geometry |
| `--sunset-gradient-primary` | `linear-gradient(var(--sunset-primary), var(--sunset-primary))` | — | a CSS gradient (a theme sets it); DTCG's gradient type has no geometry |
| `--sunset-gradient-primary-hover` | `linear-gradient(color-mix(in oklab, white 14%, transparent), color-mix(in oklab, white 14%, transparent)), var(--sunset-gradient-primary)` | — | a CSS gradient (a theme sets it); DTCG's gradient type has no geometry |
| `--sunset-avatar-ring-blend` | `darken (dark: lighten)` | internal | a blend-mode keyword; DTCG has no type for it |
| `--sn-text-xl--line-height` | `calc(1.75 / 1.25)` | internal | a calc() expression, kept as written |
| `--sn-tracking-tight` | `-0.025em` | internal | an em length; DTCG dimensions are px or rem only |
| `--sn-tracking-widest` | `0.1em` | internal | an em length; DTCG dimensions are px or rem only |
| `--sn-drop-shadow-sm` | `0 1px 2px rgb(0 0 0 / 0.15)` | internal | not mapped to a DTCG type by gen-tokens.mjs |
| `--sn-animate-spin` | `spin 1s linear infinite` | internal | a shorthand animation; DTCG has no type for it |
| `--sn-animate-pulse` | `pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite` | internal | a shorthand animation; DTCG has no type for it |
| `--sn-aspect-video` | `16 / 9` | internal | a ratio; DTCG has no type for it |
| `--sn-shadow` | `var(--sunset-elevation-1)` | internal | not mapped to a DTCG type by gen-tokens.mjs |

# Button

A clickable action, as a button or a link, in five styles and four sizes.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Button, ButtonProps } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `button` (or a link, with `href`).
- **Keyboard:** Tab reaches it; Enter or Space activates it.
- **Notes:** An icon-only one needs `aria-label`. `loading` keeps the name and sets `aria-busy`.

## Variants

Five visual styles, from the filled primary action to a text link.

```tsx
import { Button, Stack } from "@coditas-ai/sunset-ui"

export default function ButtonVariants() {
  return (
    <Stack direction="row" justify="center" wrap gap={3}>
      <Button>Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="destructive">Destructive</Button>
      <Button variant="link">Link</Button>
    </Stack>
  )
}
```

#### Button

| Prop | Type | Default | Description |
|---|---|---|---|
| `fullWidth?` | `boolean` | — | Stretch to fill the width of its container. |
| `href?` | `string` | — | Render an `<a>` instead of a `<button>`, e.g. for a Button used as a link. |
| `loading?` | `boolean` | `false` | Shows a spinner in place of the label and ignores clicks. The button keeps its width, so nothing around it moves. |
| `noHover?` | `boolean` | — | Suppress hover feedback entirely — for controls that shouldn't visually react on hover. |
| `pressed?` | `boolean` | — | For a button that toggles something on and off (a filter, Bold): `true` shows it pressed (a light primary tint) and sets `aria-pressed`; `false` sets `aria-pressed="false"`. Leave it out for an ordinary button (PMS2-G009). |
| `size?` | `"comfortable" \| "compact" \| "large" \| "medium" \| "small" \| "xsmall"` | `"medium"` | Height, padding and text size: `xsmall` is 24px tall (with `square`, a 24px icon button), `small` 28px, `compact` 32px, `medium` 40px, `comfortable` 48px, `large` 56px (icons scale with it). |
| `square?` | `boolean` | — | Equal width/height for that size, no horizontal padding — an icon-only button. |
| `target?` | `string` | — | Where to open the link (e.g. `"_blank"`). Only meaningful together with `href`. |
| `trailing?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | At the end of the button, after the label: a count, a shortcut, a chevron. The label then starts at the left and this sits at the right: with `fullWidth`, a menu-like row. |
| `unavailable?` | `boolean` | `false` | Looks unavailable (faded, `aria-disabled`) but still takes clicks and focus: for an action that explains on click why it can't run yet ("Add a source first"). Use `disabled` when it should do nothing. |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "link-destructive" \| "link-muted" \| "outline-destructive" \| "primary-outline" \| "secondary"` | `"default"` | Visual style. `default` is the filled primary button; `secondary` is lower-emphasis (white, with an outline); `primary-outline` is a primary-blue outline with no fill; `ghost` has no background until hovered; `destructive` is tinted for dangerous actions and `outline-destructive` is a red outline with no fill; `link` looks like an underlined text link, `link-muted` the same in the muted text colour and `link-destructive` in red. |
| `wrap?` | `boolean` | `false` | Lets a long label take more lines (the button grows) instead of staying on one. |
| … | | | Plus 287 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Sizes

Extra small (24px, for dense icon buttons), small (28px), compact (32px), medium (40px), comfortable (48px) and large (56px). Icons scale with the size.

```tsx
import { ArrowRightIcon } from "@phosphor-icons/react/ssr"
import { Button, Stack } from "@coditas-ai/sunset-ui"

export default function ButtonSizes() {
  return (
    <Stack direction="row" align="center" justify="center" wrap gap={3}>
      <Button size="xsmall">
        Extra small <ArrowRightIcon />
      </Button>
      <Button size="small">
        Small <ArrowRightIcon />
      </Button>
      <Button size="compact">
        Compact <ArrowRightIcon />
      </Button>
      <Button size="medium">
        Medium <ArrowRightIcon />
      </Button>
      <Button size="comfortable">
        Comfortable <ArrowRightIcon />
      </Button>
      <Button size="large">
        Large <ArrowRightIcon />
      </Button>
    </Stack>
  )
}
```

## Layout props

`square` for icon-only buttons (with `size="xsmall"`, a 24px square), `fullWidth` to fill the container, and `noHover` to turn off hover feedback.

```tsx
import { PlusIcon, TrashIcon } from "@phosphor-icons/react/ssr"
import { Button, Stack } from "@coditas-ai/sunset-ui"

export default function ButtonLayout() {
  return (
    <Stack gap={4}>
      <Stack direction="row" gap={3}>
        <Button square aria-label="Add">
          <PlusIcon />
        </Button>
        <Button square variant="secondary" aria-label="Delete">
          <TrashIcon weight="duotone" />
        </Button>
        <Button square size="xsmall" variant="ghost" aria-label="Add, extra small">
          <PlusIcon />
        </Button>
        <Button variant="ghost" noHover>
          No hover feedback
        </Button>
      </Stack>
      <Button fullWidth>Fills its container</Button>
    </Stack>
  )
}
```

## As a link

With `href`, the button renders an `<a>`, with `target` and `rel` passed through.

```tsx
import { ArrowSquareOutIcon } from "@phosphor-icons/react/ssr"
import { Button, Stack } from "@coditas-ai/sunset-ui"

export default function ButtonLink() {
  return (
    <Stack direction="row" gap={3}>
      <Button href="#link">Go to a page</Button>
      <Button href="https://github.com/coditas-ai" target="_blank" rel="noreferrer" variant="secondary">
        Open in a new tab <ArrowSquareOutIcon />
      </Button>
    </Stack>
  )
}
```

## Muted links, unavailable, wrapping and rows

`variant="link-muted"` and `"link-destructive"` are links in the muted text colour and in red. `unavailable` fades the button and sets `aria-disabled` but keeps it clickable and focusable, for an action that explains why it can't run yet; `disabled` does nothing. `wrap` lets a long label take more lines. `trailing` puts a count, a shortcut or a chevron at the end, with the label at the start: with `fullWidth`, a menu-like row.

```tsx
import { CaretRightIcon, FolderIcon } from "@phosphor-icons/react/ssr"
import { Button, Stack } from "@coditas-ai/sunset-ui"

export default function ButtonStates() {
  return (
    <Stack gap={3}>
      <Stack direction="row" align="center" wrap gap={3}>
        <Button variant="link-muted">Skip for now</Button>
        <Button variant="link-destructive">Delete draft</Button>
        <Button unavailable title="Add a source first">Publish</Button>
      </Stack>
      <Button variant="secondary" wrap fullWidth>Export every section of the report as a PDF</Button>
      <Button variant="ghost" fullWidth trailing={<>12 <CaretRightIcon /></>}>
        <FolderIcon /> Drafts
      </Button>
    </Stack>
  )
}
```

## Loading

`loading` swaps the label for a spinner and ignores clicks. The button keeps its width, so nothing around it moves.

```tsx
import { Button, Stack } from "@coditas-ai/sunset-ui"

export default function ButtonLoading() {
  return (
    <Stack direction="row" wrap gap={3}>
      <Button loading>Save changes</Button>
      <Button loading variant="secondary">Save changes</Button>
      <Button loading variant="destructive" size="small">Delete</Button>
    </Stack>
  )
}
```

#### ButtonProps

```ts
Omit<Sealed<DetailedHTMLProps<ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>>, "ref"> & ButtonOwnProps & { ref?: Ref<HTMLButtonElement | HTMLAnchorElement> | undefined; }
```

## With a tooltip

Put a Button (or a ToggleGroupItem) inside a TooltipTrigger; the trigger merges onto it. Give an icon-only button an `aria-label` too.

```tsx
import { PlusIcon, TextBIcon } from "@phosphor-icons/react/ssr"
import { Button, Tooltip, TooltipContent, TooltipTrigger, ToggleGroup, ToggleGroupItem, Stack } from "@coditas-ai/sunset-ui"

export default function ButtonTooltip() {
  return (
    <Stack direction="row" align="center" gap={4}>
      <Tooltip>
        <TooltipTrigger>
          <Button variant="secondary" square aria-label="Add to library">
            <PlusIcon />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Add to library</TooltipContent>
      </Tooltip>
      <ToggleGroup type="multiple" aria-label="Formatting">
        <Tooltip>
          <TooltipTrigger>
            <ToggleGroupItem value="bold" aria-label="Bold">
              <TextBIcon />
            </ToggleGroupItem>
          </TooltipTrigger>
          <TooltipContent>Bold</TooltipContent>
        </Tooltip>
      </ToggleGroup>
    </Stack>
  )
}
```

## Outline variants and pressed

`primary-outline` is a primary-blue outline with no fill, beside a filled primary; `outline-destructive` a red outline for a dangerous action that shouldn't shout. `pressed` shows a toggle button pressed (a light primary tint) and sets `aria-pressed`.

```tsx
"use client"

import * as React from "react"
import { Button, Stack } from "@coditas-ai/sunset-ui"

export default function ButtonOutline() {
  const [bold, setBold] = React.useState(true)
  return (
    <Stack direction="row" justify="center" wrap gap={2}>
      <Button variant="primary-outline">Export</Button>
      <Button variant="outline-destructive">Remove vendor</Button>
      <Button variant="secondary" pressed={bold} onClick={() => setBold(!bold)}>
        Bold
      </Button>
    </Stack>
  )
}
```


# ButtonGroup

Joins related buttons into one control with shared borders.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { ButtonGroup, ButtonGroupSeparator, ButtonGroupText } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `group`.
- **Keyboard:** Tab moves through the buttons in order.
- **Notes:** Name the group with `aria-label` when its purpose isn't clear from the buttons.

## Default

Buttons in a group share their edges; a separator or text can sit between them.

```tsx
import { Button, ButtonGroup, ButtonGroupSeparator, ButtonGroupText, Stack } from "@coditas-ai/sunset-ui"

export default function ButtonGroupDefault() {
  return (
    <Stack align="center" gap={4}>
      <ButtonGroup>
        <Button variant="secondary">Archive</Button>
        <Button variant="secondary">Report</Button>
        <Button variant="secondary">Snooze</Button>
      </ButtonGroup>
      <ButtonGroup>
        <ButtonGroupText>Page</ButtonGroupText>
        <Button variant="secondary">Previous</Button>
        <ButtonGroupSeparator />
        <Button variant="secondary">Next</Button>
      </ButtonGroup>
      <ButtonGroup orientation="vertical">
        <Button variant="secondary">Top</Button>
        <Button variant="secondary">Bottom</Button>
      </ButtonGroup>
    </Stack>
  )
}
```

#### ButtonGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| `orientation?` | `"horizontal" \| "vertical"` | `"horizontal"` | `horizontal` joins the children into a row with a pill-shaped outline; `vertical` stacks them into a column with 16px outer corners. Inner borders and corners are removed so they read as one control. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ButtonGroupSeparator

| Prop | Type | Default | Description |
|---|---|---|---|
| `decorative?` | `boolean` | — | Whether or not the component is purely decorative. When true, accessibility-related attributes are updated so that that the rendered element is removed from the accessibility tree. |
| `orientation?` | `"horizontal" \| "vertical"` | — | Either `vertical` or `horizontal`. Defaults to `horizontal`. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ButtonGroupText

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Add menu

A pattern, not a component: a primary medium group of `[Add][chevron]` with a DropdownMenu aligned to the end. The chevron is the menu's trigger; the Add button opens the same menu through a controlled `open`, so either segment opens it. A `ButtonGroupSeparator` between primary segments is white at 20%.

```tsx
"use client"

import { useState } from "react"
import { CaretDownIcon } from "@phosphor-icons/react/ssr"
import { Button, ButtonGroup, ButtonGroupSeparator, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@coditas-ai/sunset-ui"

export default function ButtonGroupAddMenu() {
  const [open, setOpen] = useState(false)
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <ButtonGroup>
        <Button size="medium" onClick={() => setOpen(true)}>Add</Button>
        <ButtonGroupSeparator />
        <DropdownMenuTrigger>
          <Button size="medium" aria-label="More ways to add">
            <CaretDownIcon />
          </Button>
        </DropdownMenuTrigger>
      </ButtonGroup>
      <DropdownMenuContent align="end">
        <DropdownMenuItem>Contact</DropdownMenuItem>
        <DropdownMenuItem>Company</DropdownMenuItem>
        <DropdownMenuItem>Deal</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
```


# FilterChip

A chip that switches a filter on and off, with an optional coloured dot and count.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { FilterChip } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A toggle `button` (`aria-pressed`).
- **Keyboard:** Tab reaches it; Enter or Space activates it.

## Default

A pressed or unpressed button: `pressed` and `onPressedChange` control it (or `defaultPressed`). `dot` adds a dot in one of Badge's tones, `count` a number after the label. A pressed chip has a primary border and tint. Put chips in a row of your own; for one-at-a-time filters, set `pressed` from the filter you keep.

```tsx
"use client"

import * as React from "react"
import { FilterChip, Stack } from "@coditas-ai/sunset-ui"

const CHIPS = [
  { id: "all", label: "All", count: 48 },
  { id: "active", label: "Active", count: 31, dot: "success" as const },
  { id: "bench", label: "On bench", count: 9, dot: "warning" as const },
  { id: "notice", label: "On notice", count: 8, dot: "destructive" as const },
]

export default function FilterChipDefault() {
  const [active, setActive] = React.useState("all")
  return (
    <Stack direction="row" wrap gap={2}>
      {CHIPS.map((chip) => (
        <FilterChip key={chip.id} dot={chip.dot} count={chip.count} pressed={active === chip.id} onPressedChange={() => setActive(chip.id)}>
          {chip.label}
        </FilterChip>
      ))}
    </Stack>
  )
}
```

#### FilterChip

A chip that switches a filter on and off: a pressed button with an optional coloured dot and count. Put several in a row.

| Prop | Type | Default | Description |
|---|---|---|---|
| `count?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A number in a small pill after the label, such as how many rows the filter matches. |
| `dot?` | `"default" \| "destructive" \| "gold" \| "info" \| "orange" \| "pink" \| "secondary" \| "success" \| "teal" \| "violet" \| "warning"` | `none` | A small dot before the label, in one of Badge's tones: `default`, `secondary`, `destructive`, `success`, `warning`, `info`, `violet`, `gold`, `orange`, `teal` or `pink`. |
| `defaultPressed?` | `boolean` | — | The state of the toggle when initially rendered. Use `defaultPressed` if you do not need to control the state of the toggle. |
| `onPressedChange?` | `(pressed: boolean) => void` | — | The callback that fires when the state of the toggle changes. |
| `pressed?` | `boolean` | — | The controlled state of the toggle. |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Link

A text link for a sentence or a line of its own, underlined on hover.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Link } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `link`.
- **Keyboard:** Tab reaches it; Enter follows it.
- **Notes:** An external link says so in its name (it adds "opens in a new tab" for `target="_blank"`).

## Default

Renders an `<a>` and, like `Button` with `href`, goes through SunsetProvider's `navigate` for client-side routing. An `http(s)://` address opens in a new tab with `rel="noopener noreferrer"`; `target` and `rel` override that. For a link that looks like a button, use `Button` with `href`.

```tsx
import { Link } from "@coditas-ai/sunset-ui"

export default function LinkDefault() {
  return (
    <p style={{ margin: 0, fontSize: "0.875rem" }}>
      Read the <Link href="#terms">terms of service</Link> or the{" "}
      <Link href="https://github.com/coditas-ai">source on GitHub</Link>.
    </p>
  )
}
```

#### Link

A text link for use inside a sentence or on its own line. Renders an `<a>` with the primary colour, underlined on hover, and goes through SunsetProvider's `navigate` like Button's `href`. For a link that looks like a button, use `Button` with `href`.

| Prop | Type | Default | Description |
|---|---|---|---|
| `href` | `string` | — | Where the link goes. |
| … | | | Plus 285 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# ThemeToggle

A button that switches the page between light and dark. Off in this release: it renders nothing, and apps show the theme their SunsetProvider sets.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { ThemeToggle } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `button`, named by its `aria-label`.
- **Keyboard:** Tab reaches it; Enter or Space activates it.

## Default

Off in this release: Sunset's maintainer turns it on in a later version. When it's on, it sets the theme of the SunsetProvider it's in; give the provider a `storageKey` to remember the choice.

```tsx
import { SunsetProvider, ThemeToggle } from "@coditas-ai/sunset-ui"

export default function ThemeToggleDefault() {
  return (
    <SunsetProvider theme="light">
      <ThemeToggle />
    </SunsetProvider>
  )
}
```

#### ThemeToggle

A button that switches the page between light and dark. It sets the theme of the `SunsetProvider` it's in, and the provider's `storageKey` (if any) keeps the choice.

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 285 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Toggle

A button that stays pressed or unpressed.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Toggle } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `button` with `aria-pressed`.
- **Keyboard:** Tab reaches it; Enter or Space activates it.
- **Notes:** An icon-only one needs `aria-label`.

## Default

Pressing switches it on and off; `pressed` and `onPressedChange` control it.

```tsx
import { TextBIcon, TextItalicIcon, TextUnderlineIcon } from "@phosphor-icons/react/ssr"
import { Toggle, Stack } from "@coditas-ai/sunset-ui"

export default function ToggleDefault() {
  return (
    <Stack direction="row" align="center" gap={2}>
      <Toggle aria-label="Bold" defaultPressed>
        <TextBIcon weight="duotone" />
      </Toggle>
      <Toggle aria-label="Italic" variant="outline">
        <TextItalicIcon weight="duotone" />
      </Toggle>
      <Toggle aria-label="Underline" size="sm">
        <TextUnderlineIcon weight="duotone" />
      </Toggle>
      <Toggle size="lg">With text</Toggle>
    </Stack>
  )
}
```

#### Toggle

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"default" \| "lg" \| "sm"` | `"default"` | Height: `sm` 28px, `default` 32px, `lg` 36px. |
| `variant?` | `"default" \| "outline"` | `"default"` | `default` has no border; `outline` adds a border. Both fill with a light primary tint when pressed. |
| `defaultPressed?` | `boolean` | — | The state of the toggle when initially rendered. Use `defaultPressed` if you do not need to control the state of the toggle. |
| `onPressedChange?` | `(pressed: boolean) => void` | — | The callback that fires when the state of the toggle changes. |
| `pressed?` | `boolean` | — | The controlled state of the toggle. |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# ToggleGroup

A set of toggles where one, or several, can be on.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { ToggleGroup, ToggleGroupItem } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `group` of toggle buttons (`aria-pressed`, or `radio` when only one can be on).
- **Keyboard:** Tab enters the group; arrows move between items; Space or Enter turns one on or off.

## Default

`type="single"` allows one item on at a time, `"multiple"` any number.

```tsx
import {
  TextAlignCenterIcon,
  TextAlignLeftIcon,
  TextAlignRightIcon,
} from "@phosphor-icons/react/ssr"
import { ToggleGroup, ToggleGroupItem, Stack } from "@coditas-ai/sunset-ui"

export default function ToggleGroupDefault() {
  return (
    <Stack align="center" gap={4}>
      <ToggleGroup type="single" defaultValue="left" aria-label="Alignment">
        <ToggleGroupItem value="left" aria-label="Left"><TextAlignLeftIcon weight="duotone" /></ToggleGroupItem>
        <ToggleGroupItem value="center" aria-label="Center"><TextAlignCenterIcon weight="duotone" /></ToggleGroupItem>
        <ToggleGroupItem value="right" aria-label="Right"><TextAlignRightIcon weight="duotone" /></ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup type="multiple" variant="outline" spacing={0} defaultValue={["b"]} aria-label="Formatting">
        <ToggleGroupItem value="b">Bold</ToggleGroupItem>
        <ToggleGroupItem value="i">Italic</ToggleGroupItem>
        <ToggleGroupItem value="u">Underline</ToggleGroupItem>
      </ToggleGroup>
    </Stack>
  )
}
```

#### ToggleGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| `overflow?` | `"none" \| "scroll" \| "wrap"` | — | When the items don't fit the width: `wrap` puts the rest on the next line; `scroll` keeps one line that scrolls sideways (no scrollbar shown). Default: `"none"` (one line that can overflow). |
| `size?` | `"default" \| "lg" \| "sm"` | — | Size for every item, as for Toggle. When set, it overrides each item's own `size`. |
| `spacing?` | `number` | `2` | Gap between items in 4px steps (`2` = 8px). `0` joins them into one segmented control with shared borders and square inner corners. |
| `variant?` | `"default" \| "outline"` | — | Variant for every item, as for Toggle. When set, it overrides each item's own `variant`. |
| `defaultValue?` | `string \| string[]` | — | The value of the item that is pressed when initially rendered. Use `defaultValue` if you do not need to control the state of a toggle group. The value of the items that are pressed when initially rendered. Use `defaultValue` if you do not need to control the state of a toggle group. |
| `dir?` | `Direction` | — | — |
| `disabled?` | `boolean` | — | Whether the group is disabled from user interaction. |
| `loop?` | `boolean` | — | — |
| `onValueChange?` | `((value: string) => void) \| ((value: string[]) => void)` | — | The callback that fires when the value of the toggle group changes. The callback that fires when the state of the toggle group changes. |
| `orientation?` | `"horizontal" \| "vertical"` | — | — |
| `rovingFocus?` | `boolean` | — | Whether the group should maintain roving focus of its buttons. |
| `type` | `"multiple" \| "single"` | — | — |
| `value?` | `string \| string[]` | — | The controlled stateful value of the item that is pressed. The controlled stateful value of the items that are pressed. |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ToggleGroupItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"default" \| "lg" \| "sm"` | `"default"` | As for Toggle. Ignored when the ToggleGroup sets its own `size`. |
| `variant?` | `"default" \| "outline"` | `"default"` | As for Toggle. Ignored when the ToggleGroup sets its own `variant`. |
| `value` | `string` | — | A string value for the toggle group item. All items within a toggle group should use a unique value. |
| … | | | Plus 287 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Many items

`overflow="wrap"` puts the items that don't fit on the next line; `overflow="scroll"` keeps one line that scrolls sideways, with no scrollbar shown.

```tsx
import { Stack, ToggleGroup, ToggleGroupItem } from "@coditas-ai/sunset-ui"

const TAGS = ["All", "Design", "Engineering", "Marketing", "Sales", "Support", "Finance"]

export default function ToggleGroupOverflow() {
  return (
    <Stack gap={4}>
      <ToggleGroup type="single" defaultValue="All" variant="outline" overflow="wrap" aria-label="Team, wrapping">
        {TAGS.map((t) => <ToggleGroupItem key={t} value={t}>{t}</ToggleGroupItem>)}
      </ToggleGroup>
      <ToggleGroup type="single" defaultValue="All" variant="outline" overflow="scroll" aria-label="Team, scrolling">
        {TAGS.map((t) => <ToggleGroupItem key={t} value={t}>{t}</ToggleGroupItem>)}
      </ToggleGroup>
    </Stack>
  )
}
```


# AI icons

Twelve icons for what an assistant does, on Phosphor's grid and Sunset's line.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { AiAgentIcon, AiBranchIcon, AiCitationIcon, AiContextIcon, AiHandoffIcon, AiInterruptIcon, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Hidden from screen readers (`aria-hidden`) unless `label` names it; then `img` with that name.
- **Keyboard:** None: an icon is never a control. Put it in a Button, which carries the name.
- **Notes:** In an icon-only Button, name the button (`aria-label`), not the icon.

## Default

Thinking, tool use, citation, source, agent, hand-off, voice, interrupt, regenerate, branch, memory and context: what Phosphor doesn't draw. Each is `Ai<Name>Icon`, drawn on Phosphor's 256 grid with the 24-unit line Sunset gives Phosphor icons, so they sit beside Phosphor's in a row. Duotone by default, like every picture icon in Sunset.

```tsx
import {
  AiAgentIcon,
  AiBranchIcon,
  AiCitationIcon,
  AiContextIcon,
  AiHandoffIcon,
  AiInterruptIcon,
  AiMemoryIcon,
  AiRegenerateIcon,
  AiSourceIcon,
  AiThinkingIcon,
  AiToolUseIcon,
  AiVoiceIcon,
  Grid,
  GridItem,
  Stack,
  Text,
} from "@coditas-ai/sunset-ui"

const ICONS = [
  ["Thinking", AiThinkingIcon],
  ["Tool use", AiToolUseIcon],
  ["Citation", AiCitationIcon],
  ["Source", AiSourceIcon],
  ["Agent", AiAgentIcon],
  ["Hand-off", AiHandoffIcon],
  ["Voice", AiVoiceIcon],
  ["Interrupt", AiInterruptIcon],
  ["Regenerate", AiRegenerateIcon],
  ["Branch", AiBranchIcon],
  ["Memory", AiMemoryIcon],
  ["Context", AiContextIcon],
] as const

export default function AiIconsDefault() {
  return (
    <Grid columns={4}>
      {ICONS.map(([name, Icon]) => (
        <GridItem key={name}>
          <Stack align="center" gap={2}>
            <Icon size={32} />
            <Text size="xs" tone="muted">{name}</Text>
          </Stack>
        </GridItem>
      ))}
    </Grid>
  )
}
```

#### AiAgentIcon

An agent, or the assistant itself.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | — | Its accessible name. Without one, the icon is decorative and hidden from screen readers. |
| `size?` | `string \| number` | `"1em"` | Width and height, as Phosphor's `size`: a number of pixels or any CSS length. |
| `weight?` | `"duotone" \| "regular"` | — | `"duotone"` (the default, like every picture icon in Sunset) or `"regular"`, the line alone. |

#### AiBranchIcon

Fork the conversation.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | — | Its accessible name. Without one, the icon is decorative and hidden from screen readers. |
| `size?` | `string \| number` | `"1em"` | Width and height, as Phosphor's `size`: a number of pixels or any CSS length. |
| `weight?` | `"duotone" \| "regular"` | — | `"duotone"` (the default, like every picture icon in Sunset) or `"regular"`, the line alone. |

#### AiCitationIcon

A quoted passage in an answer.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | — | Its accessible name. Without one, the icon is decorative and hidden from screen readers. |
| `size?` | `string \| number` | `"1em"` | Width and height, as Phosphor's `size`: a number of pixels or any CSS length. |
| `weight?` | `"duotone" \| "regular"` | — | `"duotone"` (the default, like every picture icon in Sunset) or `"regular"`, the line alone. |

#### AiContextIcon

What the model can see.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | — | Its accessible name. Without one, the icon is decorative and hidden from screen readers. |
| `size?` | `string \| number` | `"1em"` | Width and height, as Phosphor's `size`: a number of pixels or any CSS length. |
| `weight?` | `"duotone" \| "regular"` | — | `"duotone"` (the default, like every picture icon in Sunset) or `"regular"`, the line alone. |

#### AiHandoffIcon

Passing a task to a person or another agent.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | — | Its accessible name. Without one, the icon is decorative and hidden from screen readers. |
| `size?` | `string \| number` | `"1em"` | Width and height, as Phosphor's `size`: a number of pixels or any CSS length. |
| `weight?` | `"duotone" \| "regular"` | — | `"duotone"` (the default, like every picture icon in Sunset) or `"regular"`, the line alone. |

#### AiInterruptIcon

Stop the answer.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | — | Its accessible name. Without one, the icon is decorative and hidden from screen readers. |
| `size?` | `string \| number` | `"1em"` | Width and height, as Phosphor's `size`: a number of pixels or any CSS length. |
| `weight?` | `"duotone" \| "regular"` | — | `"duotone"` (the default, like every picture icon in Sunset) or `"regular"`, the line alone. |

#### AiMemoryIcon

What the assistant remembers.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | — | Its accessible name. Without one, the icon is decorative and hidden from screen readers. |
| `size?` | `string \| number` | `"1em"` | Width and height, as Phosphor's `size`: a number of pixels or any CSS length. |
| `weight?` | `"duotone" \| "regular"` | — | `"duotone"` (the default, like every picture icon in Sunset) or `"regular"`, the line alone. |

#### AiRegenerateIcon

Answer again.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | — | Its accessible name. Without one, the icon is decorative and hidden from screen readers. |
| `size?` | `string \| number` | `"1em"` | Width and height, as Phosphor's `size`: a number of pixels or any CSS length. |
| `weight?` | `"duotone" \| "regular"` | — | `"duotone"` (the default, like every picture icon in Sunset) or `"regular"`, the line alone. |

#### AiSourceIcon

A document an answer came from.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | — | Its accessible name. Without one, the icon is decorative and hidden from screen readers. |
| `size?` | `string \| number` | `"1em"` | Width and height, as Phosphor's `size`: a number of pixels or any CSS length. |
| `weight?` | `"duotone" \| "regular"` | — | `"duotone"` (the default, like every picture icon in Sunset) or `"regular"`, the line alone. |

#### AiThinkingIcon

The assistant is reasoning.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | — | Its accessible name. Without one, the icon is decorative and hidden from screen readers. |
| `size?` | `string \| number` | `"1em"` | Width and height, as Phosphor's `size`: a number of pixels or any CSS length. |
| `weight?` | `"duotone" \| "regular"` | — | `"duotone"` (the default, like every picture icon in Sunset) or `"regular"`, the line alone. |

#### AiToolUseIcon

The assistant is calling a tool.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | — | Its accessible name. Without one, the icon is decorative and hidden from screen readers. |
| `size?` | `string \| number` | `"1em"` | Width and height, as Phosphor's `size`: a number of pixels or any CSS length. |
| `weight?` | `"duotone" \| "regular"` | — | `"duotone"` (the default, like every picture icon in Sunset) or `"regular"`, the line alone. |

#### AiVoiceIcon

Voice input or output.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | — | Its accessible name. Without one, the icon is decorative and hidden from screen readers. |
| `size?` | `string \| number` | `"1em"` | Width and height, as Phosphor's `size`: a number of pixels or any CSS length. |
| `weight?` | `"duotone" \| "regular"` | — | `"duotone"` (the default, like every picture icon in Sunset) or `"regular"`, the line alone. |

## Weights and sizes

`weight="regular"` drops the 20% fill. `size` is Phosphor's: a number of pixels or any CSS length (default `1em`, so it follows the text). Inside a Button or a menu item the component sizes it. An icon is decorative unless you pass `label`, which makes it an image with that name.

```tsx
import { AiThinkingIcon, AiToolUseIcon, Button, Stack } from "@coditas-ai/sunset-ui"

export default function AiIconsWeightsSizes() {
  return (
    <Stack gap={4}>
      <Stack direction="row" align="center" gap={4}>
        <AiThinkingIcon size={48} />
        <AiThinkingIcon size={48} weight="regular" />
        <AiThinkingIcon size={24} />
        <AiThinkingIcon size={16} />
      </Stack>
      <Stack direction="row" gap={2}>
        <Button variant="secondary"><AiToolUseIcon /> Run tool</Button>
        <Button variant="ghost" square aria-label="Thinking"><AiThinkingIcon /></Button>
      </Stack>
    </Stack>
  )
}
```


# AnswerActions

The row under an answer: copy it, and rate it good or bad.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { AnswerActions } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Named icon buttons (copy, "Good answer", "Bad answer"); the rating buttons use `aria-pressed`.
- **Keyboard:** Tab moves through them; Enter or Space activates.

## Default

Copy shows a check for a moment. A thumb stays filled once pressed; pressing it again clears the rating. `onRate` hears the change.

```tsx
"use client"

import * as React from "react"
import { AnswerActions, Stack } from "@coditas-ai/sunset-ui"

export default function AnswerActionsDefault() {
  const [rating, setRating] = React.useState<string>("none")
  return (
    <Stack gap={2}>
      <div>Three deals are at risk this quarter.</div>
      <AnswerActions text="Three deals are at risk this quarter." onRate={(r) => setRating(r ?? "none")} />
      <div style={{ fontSize: "0.75rem" }}>Rating: {rating}</div>
    </Stack>
  )
}
```

#### AnswerActions

The row under an assistant's answer: copy it, and rate it good or bad. Copy shows a check for 1.5 seconds. A rating is pressed in (filled); pressing the same thumb again clears it. Where the clipboard is missing, copy does nothing.

| Prop | Type | Default | Description |
|---|---|---|---|
| `onRate?` | `(rating: "down" \| "up" \| null) => void` | — | Called with `"up"`, `"down"` or `null` (cleared) when the rating changes. Without it the rating is only shown on screen. |
| `text` | `string` | — | The answer's text, which the copy button puts on the clipboard. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Attachment

A file attached to a message, with upload progress.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Attachment, AttachmentAction, AttachmentActions, AttachmentContent, AttachmentDescription, AttachmentGroup, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A row with the file's name, state and named actions.
- **Keyboard:** Tab moves through its actions.
- **Notes:** An image in AttachmentMedia is your `<img>`: give it `alt` (the jsx-a11y lint catches a missing one).

## Default

Media, a title, a description and actions.

```tsx
import { FileTextIcon, XIcon } from "@phosphor-icons/react/ssr"
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@coditas-ai/sunset-ui"

export default function AttachmentDefault() {
  return (
    <AttachmentGroup>
      {(["done", "uploading", "error"] as const).map((state) => (
        <Attachment key={state} state={state}>
          <AttachmentMedia variant="icon"><FileTextIcon weight="duotone" /></AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>report.pdf</AttachmentTitle>
            <AttachmentDescription>{state}</AttachmentDescription>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction square aria-label="Remove"><XIcon /></AttachmentAction>
          </AttachmentActions>
        </Attachment>
      ))}
    </AttachmentGroup>
  )
}
```

#### Attachment

| Prop | Type | Default | Description |
|---|---|---|---|
| `orientation?` | `"horizontal" \| "vertical"` | `"horizontal"` | `horizontal`: a row, at least 160px wide. `vertical`: a 96px-wide tile (120px with a title) with the media on top and actions pinned to the corner. |
| `size?` | `"default" \| "sm" \| "xs"` | `"default"` | Padding, gap and text size: `default` (14px text), `sm` (12px text, 32px media) or `xs` (12px text, 28px media, tighter corners). |
| `state?` | `"done" \| "error" \| "idle" \| "processing" \| "uploading"` | `"done"` | Upload lifecycle, shown through styling only (no spinner or progress bar is rendered for you): `idle` has a dashed border; `uploading` and `processing` shimmer the title and dim image media to 60%; `error` tints the border, media and description red; `done` is the plain finished look. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AttachmentAction

| Prop | Type | Default | Description |
|---|---|---|---|
| `fullWidth?` | `boolean` | — | Stretch to fill the width of its container. |
| `href?` | `string` | — | Render an `<a>` instead of a `<button>`, e.g. for a Button used as a link. |
| `loading?` | `boolean` | `false` | Shows a spinner in place of the label and ignores clicks. The button keeps its width, so nothing around it moves. |
| `noHover?` | `boolean` | — | Suppress hover feedback entirely — for controls that shouldn't visually react on hover. |
| `pressed?` | `boolean` | — | For a button that toggles something on and off (a filter, Bold): `true` shows it pressed (a light primary tint) and sets `aria-pressed`; `false` sets `aria-pressed="false"`. Leave it out for an ordinary button (PMS2-G009). |
| `size?` | `"comfortable" \| "compact" \| "large" \| "medium" \| "small" \| "xsmall"` | `"small"` | Height: `small` 28px, `medium` 40px, `large` 56px, as for Button. |
| `square?` | `boolean` | — | Equal width/height for that size, no horizontal padding — an icon-only button. |
| `target?` | `string` | — | Where to open the link (e.g. `"_blank"`). Only meaningful together with `href`. |
| `trailing?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | At the end of the button, after the label: a count, a shortcut, a chevron. The label then starts at the left and this sits at the right: with `fullWidth`, a menu-like row. |
| `unavailable?` | `boolean` | `false` | Looks unavailable (faded, `aria-disabled`) but still takes clicks and focus: for an action that explains on click why it can't run yet ("Add a source first"). Use `disabled` when it should do nothing. |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "link-destructive" \| "link-muted" \| "outline-destructive" \| "primary-outline" \| "secondary"` | `"ghost"` | Visual style, as for Button's `variant`. |
| `wrap?` | `boolean` | `false` | Lets a long label take more lines (the button grows) instead of staying on one. |
| … | | | Plus 287 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AttachmentActions

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AttachmentContent

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AttachmentDescription

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AttachmentGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AttachmentMedia

| Prop | Type | Default | Description |
|---|---|---|---|
| `variant?` | `"icon" \| "image"` | `"icon"` | `icon`: a 40px muted square for an icon or spinner. `image`: fills the square with a child `<img>`, cropped to cover, and dimmed to 60% until the attachment's `state` is `done` or `idle`. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AttachmentTitle

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AttachmentTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# BorderBeam

A beam of light that travels around its content's border.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { BorderBeam, BorderBeamColorSequence, BorderBeamSize, BorderBeamTone } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A wrapper: the beam is drawn in CSS and isn't read; its children keep their roles.
- **Keyboard:** None of its own.

## Default

Draws attention to an active element, such as a composer that's generating. `tone`, `size`, `duration` and `colors` shape the beam; `active={false}` pauses it.

```tsx
import { BorderBeam, Button, Stack } from "@coditas-ai/sunset-ui"

export default function BorderBeamDefault() {
  return (
    <Stack direction="row" align="center" justify="center" wrap gap={6}>
      <BorderBeam radius="12px">
        <div style={{ width: "13.75rem", padding: "1.25rem" }}>Colorful, the default</div>
      </BorderBeam>
      <BorderBeam radius="12px" tone="ocean" size="sm" duration="3s">
        <div style={{ width: "13.75rem", padding: "1.25rem" }}>Ocean, small, 3s a lap</div>
      </BorderBeam>
      <BorderBeam radius="9999px" tone="mono" size="line">
        <Button variant="ghost">A pill</Button>
      </BorderBeam>
    </Stack>
  )
}
```

#### BorderBeam

| Prop | Type | Default | Description |
|---|---|---|---|
| `active?` | `boolean` | `true` | `false` pauses the beam where it is (it stays visible). |
| `colors?` | `BorderBeamColorSequence` | — | One to three CSS colours for the beam, overriding `tone`. With fewer than three, the last colour is repeated. |
| `duration?` | `string` | — | Time for one lap of the border, as a CSS time (`"4s"`, `"800ms"`). Default: `"4s"`. Must be written in `s` or `ms` for `speed` to apply. |
| `intensity?` | `number` | `1` | Opacity multiplier for the beam and its glow: `0.5` is half as strong. Values above about `1.1` have no further visible effect. |
| `length?` | `number` | `24` | How much of the border the beam covers, as a percentage from 1 to 100 (clamped). |
| `radius?` | `string` | — | Corner radius of the beam's track, as a CSS length (`"12px"`, `"9999px"` for a pill). The content follows it. Default: inherited from the parent element. |
| `size?` | `BorderBeamSize` | `"md"` | Beam thickness and glow: `sm` 1px with a 6px glow, `md` 2px/10px, `line` 1px with no glow, `pulse-inner` 2px/4px, `pulse-outside` 2px/16px. |
| `speed?` | `number` | `1` | Multiplier on the lap speed: `2` laps twice as fast, `0.5` half as fast. Has no effect unless `duration` is in `s` or `ms`. |
| `tone?` | `BorderBeamTone` | `"colorful"` | Beam palette: `colorful` (magenta → cyan → amber), `mono` (the theme's foreground colour), `ocean` (teal/blue) or `sunset` (red/orange/pink). Ignored when `colors` is set. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### BorderBeamColorSequence

```ts
readonly [string] | readonly [string, string] | readonly [string, string, string]
```

#### BorderBeamSize

```ts
"line" | "md" | "pulse-inner" | "pulse-outside" | "sm"
```

#### BorderBeamTone

```ts
"colorful" | "mono" | "ocean" | "sunset"
```


# Bubble

A chat bubble for a message's text, with reactions.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Plain content.
- **Keyboard:** None of its own.

## Default

One look: black with white text in the light theme, white with black text in the dark theme, with a tight top-right corner. `align` sets the side.

```tsx
import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from "@coditas-ai/sunset-ui"

export default function BubbleDefault() {
  return (
    <BubbleGroup>
      <Bubble>
        <BubbleContent>Which deals are at risk this quarter?</BubbleContent>
      </Bubble>
      <Bubble align="end">
        <BubbleContent>With reactions</BubbleContent>
        <BubbleReactions>👍 2</BubbleReactions>
      </Bubble>
    </BubbleGroup>
  )
}
```

#### Bubble

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `"end" \| "start"` | `"start"` | `start` sits the bubble on the left, `end` on the right (e.g. the current user's messages). Inside a Message with `align="end"` it goes right regardless. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### BubbleContent

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### BubbleGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### BubbleReactions

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `"end" \| "start"` | `"end"` | Which corner the reactions pin to: `start` is 12px from the bubble's left edge, `end` from its right. |
| `side?` | `"bottom" \| "top"` | `"bottom"` | Whether the reactions overlap the bubble's top or bottom edge. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# ChainOfThought

The working behind an answer: a card that opens into the steps, joined by a branching trail.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { ChainOfThought } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A `button` with `aria-expanded` and the list of steps it shows.
- **Keyboard:** Tab reaches it; Enter or Space activates it.

## Default

Closed until the person opens it; it says how many steps there are. It renders nothing when `steps` is empty.

```tsx
import { ChainOfThought, Stack } from "@coditas-ai/sunset-ui"

export default function ChainOfThoughtDefault() {
  return (
    <Stack gap={3}>
      <ChainOfThought
        steps={[
          "Read the 9 open deals in the pipeline.",
          "Kept the ones with no activity in 14 days, which are the ones at risk this quarter.",
          "Sorted them by value.",
        ]}
      />
      <ChainOfThought steps={["Read the one record you asked about."]} />
    </Stack>
  )
}
```

#### ChainOfThought

The working behind an answer: an outlined card that says "3 steps to get this" and opens into the steps, joined by a git-branch style trail. Closed until the person opens it. Renders nothing when `steps` is empty.

| Prop | Type | Default | Description |
|---|---|---|---|
| `steps` | `string[]` | — | What was done to get the answer, in order. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Composer

The message box of a chat interface: text, actions and a send button.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Composer, ComposerAction, ComposerSubmitButton, ComposerTextarea, ComposerToolbar } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- <this component /> must be used inside <Composer />

## Accessibility

- **Roles:** A `textbox` in a group, with named action buttons; the submit button reads "Send message".
- **Keyboard:** Enter sends; Shift+Enter adds a line (with `submitOn="mod-enter"`, Cmd/Ctrl+Enter sends and Enter adds a line); Tab reaches the actions.
- **Notes:** Label the textarea (`aria-label`) when no visible label names it.

## Default

Enter sends, Shift+Enter adds a line. Uncontrolled, it clears itself after sending; controlled, set `value` back to an empty string in `onSubmit`.

```tsx
"use client"

import * as React from "react"
import { PaperclipIcon } from "@phosphor-icons/react/ssr"
import { Composer, ComposerAction, ComposerSubmitButton, ComposerTextarea, ComposerToolbar, toast, Stack } from "@coditas-ai/sunset-ui"

export default function ComposerDefault() {
  const [sent, setSent] = React.useState<string[]>([])
  return (
    <Stack gap={3}>
      {sent.map((m, i) => (
        <p key={i} style={{ margin: 0 }}>You: {m}</p>
      ))}
      <Composer onSubmit={(text) => setSent((s) => [...s, text])}>
        <ComposerTextarea placeholder="Ask anything… (Enter sends, Shift+Enter adds a line)" />
        <ComposerToolbar>
          <ComposerAction aria-label="Attach a file" onClick={() => toast("Attach a file")}>
            <PaperclipIcon weight="duotone" />
          </ComposerAction>
          <ComposerSubmitButton />
        </ComposerToolbar>
      </Composer>
    </Stack>
  )
}
```

#### Composer

A chat input: a growing textarea, a toolbar for actions and a submit button. Enter sends; Shift+Enter is a new line.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` | `ReactNode` | — | The composer's parts: a ComposerTextarea, usually followed by a ComposerToolbar. |
| `defaultValue?` | `string` | `""` | The starting text when `value` isn't controlled. |
| `disabled?` | `boolean` | `false` | Disable the textarea and submit button, and ignore Enter. |
| `onSubmit?` | `(value: string) => void` | — | Called with the text when the user presses Enter (without Shift) or the submit button. Not called if the text is only whitespace, or while `disabled`. Receives the text as typed, not trimmed. An uncontrolled Composer clears itself afterwards. |
| `onValueChange?` | `(value: string) => void` | — | Called with the new text on every keystroke, controlled or not. |
| `shadow?` | `boolean` | `true` | The composer's small shadow; `false` leaves only its border, for a composer on a card. |
| `submitOn?` | `"enter" \| "mod-enter"` | `"enter"` | `enter` sends on Enter (Shift+Enter for a new line); `mod-enter` sends only on Cmd+Enter (Ctrl+Enter on Windows and Linux), so Enter makes a new line. |
| `value?` | `string` | — | The textarea's text, when controlled. Pair with `onValueChange`: set without it, the textarea ignores typing. After a submit, a controlled Composer does not clear itself; set this back to `""` in `onSubmit` if you want it cleared. |
| … | | | Plus 275 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComposerAction

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"icon-sm" \| "icon-xs" \| "sm" \| "xs"` | `"icon-sm"` | Size, as for InputGroupButton: `xs`, `sm`, `icon-xs` (24px square) or `icon-sm` (32px square). |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "secondary"` | `"ghost"` | Visual style, as for Button's `variant`. |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComposerSubmitButton

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | — | A visible label, such as "Start", in place of the arrow; the button is then a text button. Without it: an arrow named "Send message". |
| `size?` | `"icon-sm" \| "icon-xs" \| "sm" \| "xs"` | — | Size, as for InputGroupButton: `xs`, `sm`, `icon-xs` (24px square) or `icon-sm` (32px square). Default: `"icon-sm"`, or `"sm"` with a `label`. |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "secondary"` | `"default"` | Visual style, as for Button's `variant`. |
| … | | | Plus 287 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComposerTextarea

| Prop | Type | Default | Description |
|---|---|---|---|
| `rows?` | `number` | — | The field's starting height in lines, such as `8` for a tall compose box; it still grows as you type. Without it the field starts at about two lines. |
| … | | | Plus 291 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComposerToolbar

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Send with Cmd+Enter

`submitOn="mod-enter"` sends only on Cmd+Enter (Ctrl+Enter on Windows and Linux), so Enter makes a new line: for longer messages and notes.

```tsx
"use client"

import * as React from "react"
import { Composer, ComposerSubmitButton, ComposerTextarea, ComposerToolbar, Stack } from "@coditas-ai/sunset-ui"

export default function ComposerSubmitOn() {
  const [sent, setSent] = React.useState<string[]>([])
  return (
    <Stack gap={3}>
      {sent.map((m, i) => (
        <p key={i} style={{ margin: 0, whiteSpace: "pre-wrap" }}>You: {m}</p>
      ))}
      <Composer submitOn="mod-enter" onSubmit={(text) => setSent((s) => [...s, text])}>
        <ComposerTextarea placeholder="Write a longer note… (Cmd+Enter sends)" />
        <ComposerToolbar>
          <span />
          <ComposerSubmitButton />
        </ComposerToolbar>
      </Composer>
    </Stack>
  )
}
```

## Tall field, labelled button, no shadow

`rows` on ComposerTextarea sets its starting height in lines (it still grows as you type), for a compose screen. `label` on ComposerSubmitButton shows a word such as "Start" in place of the arrow. `shadow={false}` on Composer leaves only its border, for a composer on a card. Toolbar buttons at `icon-sm` are 32px squares.

```tsx
import { PaperclipIcon } from "@phosphor-icons/react/ssr"
import { Composer, ComposerAction, ComposerSubmitButton, ComposerTextarea, ComposerToolbar } from "@coditas-ai/sunset-ui"

export default function ComposerOptions() {
  return (
    <Composer shadow={false} defaultValue="Acme Corp: expand into two new regions next year.">
      <ComposerTextarea rows={6} aria-label="Brief" />
      <ComposerToolbar>
        <ComposerAction aria-label="Attach files">
          <PaperclipIcon />
        </ComposerAction>
        <ComposerSubmitButton label="Start" />
      </ComposerToolbar>
    </Composer>
  )
}
```


# Message

One message in a conversation, with avatar, header and footer.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Message, MessageAvatar, MessageContent, MessageFooter, MessageGroup, MessageHeader } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Plain content: author, avatar and text.
- **Keyboard:** Tab reaches any actions inside.

## Default

Messages from the user align to the end.

```tsx
import { Bubble, BubbleContent, Message, MessageAvatar, MessageContent, MessageFooter, MessageGroup, MessageHeader, Avatar, AvatarFallback } from "@coditas-ai/sunset-ui"

export default function MessageDefault() {
  return (
    <MessageGroup>
      <Message>
        <MessageAvatar>
          <Avatar size="sm"><AvatarFallback>AI</AvatarFallback></Avatar>
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>Assistant</MessageHeader>
          <div>How can I help?</div>
          <MessageFooter>10:02</MessageFooter>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageContent>
          <Bubble><BubbleContent>Summarise this thread.</BubbleContent></Bubble>
        </MessageContent>
      </Message>
    </MessageGroup>
  )
}
```

#### Message

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `"end" \| "start"` | `"start"` | `end` mirrors the message for the current user: avatar on the right, and bubbles, header and footer right-aligned. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MessageAvatar

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MessageContent

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MessageFooter

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MessageGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MessageHeader

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# MessageScroller

The scrolling list of a conversation that follows new messages.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A `log`: a message added at the end is announced. Its jump-to-latest button is named.
- **Keyboard:** Tab reaches the jump button; Enter scrolls to the latest message.

## Default

Stays at the bottom as messages arrive; a button returns there after scrolling up.

```tsx
import { Bubble, BubbleContent, Message, MessageContent, MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport } from "@coditas-ai/sunset-ui"

const messages = Array.from({ length: 12 }, (_, i) => ({ id: i, mine: i % 2 === 1, text: `Message ${i + 1}` }))

export default function MessageScrollerDefault() {
  return (
    <MessageScrollerProvider>
      <MessageScroller>
        <MessageScrollerViewport>
          <MessageScrollerContent>
            {messages.map((m) => (
              <MessageScrollerItem key={m.id}>
                <Message align={m.mine ? "end" : "start"}>
                  <MessageContent>
                    {m.mine ? <Bubble><BubbleContent>{m.text}</BubbleContent></Bubble> : <div>{m.text}</div>}
                  </MessageContent>
                </Message>
              </MessageScrollerItem>
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  )
}
```

#### MessageScroller

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MessageScrollerButton

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"comfortable" \| "compact" \| "large" \| "medium" \| "small" \| "xsmall"` | `"small"` | Height: `small` 28px, `medium` 40px, `large` 56px, as for Button. |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "link-destructive" \| "link-muted" \| "outline-destructive" \| "primary-outline" \| "secondary"` | `"secondary"` | Visual style, as for Button's `variant`. |
| `behavior?` | `ScrollBehavior` | — | — |
| `direction?` | `MessageScrollerButtonDirection` | — | — |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MessageScrollerContent

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MessageScrollerItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `messageId?` | `string` | — | — |
| `scrollAnchor?` | `boolean` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MessageScrollerProvider

| Prop | Type | Default | Description |
|---|---|---|---|
| `autoScroll?` | `boolean` | — | — |
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `defaultScrollPosition?` | `MessageScrollerDefaultScrollPosition` | — | — |
| `scrollEdgeThreshold?` | `number` | — | — |
| `scrollMargin?` | `number` | — | — |
| `scrollPreviousItemPeek?` | `number` | — | — |

#### MessageScrollerViewport

| Prop | Type | Default | Description |
|---|---|---|---|
| `preserveScrollOnPrepend?` | `boolean` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### useMessageScroller

```ts
() => { scrollToEnd: (options?: MessageScrollerScrollOptions | undefined) => boolean; scrollToMessage: (messageId: string, options?: MessageScrollerScrollOptions | undefined) => boolean; scrollToStart: (options?: MessageScrollerScrollOptions | undefined) => boolean; }
```

#### useMessageScrollerScrollable

```ts
() => MessageScrollerScrollable
```

#### useMessageScrollerVisibility

```ts
() => MessageScrollerVisibilityState
```


# Suggestions

Questions to ask, as pills or as a tab on the top edge of an input.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Suggestions } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Pills: buttons. Tab mode: a tab `button` (`aria-expanded`) opening a `menu` of `menuitem`.
- **Keyboard:** ArrowDown on the open tab enters the list; ArrowDown/ArrowUp move (wrapping); Home/End jump; Enter picks; closing returns focus to the tab.

## Pills

A row of small pills that rise in one after another each time it appears. `onPick` gets the question and the pill that was clicked.

```tsx
"use client"

import * as React from "react"
import { Suggestions, Stack } from "@coditas-ai/sunset-ui"

const ITEMS = ["What is moving in the pipeline?", "Which deals are at risk this quarter?", "Which risks need me today?"]

export default function SuggestionsPills() {
  const [asked, setAsked] = React.useState<string>("Nothing yet")
  return (
    <Stack gap={3}>
      <Suggestions items={ITEMS} onPick={(text) => setAsked(text)} />
      <div style={{ fontSize: "0.75rem" }}>Asked: {asked}</div>
    </Stack>
  )
}
```

#### Suggestions

Questions to ask, offered in two shapes. `pills` is a row of small pills that rise in one after another, like cards dealt off a stack, each time the row appears. `tab` is a "Suggestions" tab for the top edge of an input, whose chevron opens the questions as a list above it. Renders nothing when `items` is empty.

| Prop | Type | Default | Description |
|---|---|---|---|
| `disabled?` | `boolean` | `false` | Disable every suggestion, for example while an answer is on its way. |
| `items` | `string[]` | — | The questions. |
| `mode?` | `"pills" \| "tab"` | `"pills"` | `pills`: a row of pills. `tab`: a tab with a list. |
| `onOpenChange?` | `(open: boolean) => void` | — | `tab` mode: called with the new state when the tab is clicked or a question is picked. |
| `onPick` | `(text: string, anchor: HTMLElement) => void` | — | Called with the question and the element that was clicked (for example, to animate from where it was). In `tab` mode the list closes too. |
| `open?` | `boolean` | `false` | `tab` mode: whether the list is open. Pair with `onOpenChange`. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Tab

`mode="tab"` is a "Suggestions" tab for the top edge of an input; its chevron opens the questions as a list above it. You hold the open state with `open` and `onOpenChange`.

```tsx
"use client"

import * as React from "react"
import { Composer, ComposerTextarea, Suggestions } from "@coditas-ai/sunset-ui"

const ITEMS = ["Which risks need me today?", "What did we promise customers this week?"]

export default function SuggestionsTab() {
  const [open, setOpen] = React.useState(true)
  return (
    <>
      <Suggestions mode="tab" items={ITEMS} open={open} onOpenChange={setOpen} onPick={() => {}} />
      <Composer>
        <ComposerTextarea placeholder="Ask anything…" />
      </Composer>
    </>
  )
}
```


# ThinkingLine

What an assistant shows while its answer is on the way: a small orb and a shimmering line that steps through what it is doing.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { ThinkingLine } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `status` (`aria-live="polite"`): the step text is announced as it changes.
- **Keyboard:** None.

## Default

The line steps through `lines` over 5 seconds and holds on the last one. With reduced motion it is plain muted text.

```tsx
import { ThinkingLine, Stack } from "@coditas-ai/sunset-ui"

export default function ThinkingLineDefault() {
  return (
    <Stack gap={4}>
      <ThinkingLine />
      <ThinkingLine lines={["Searching the pipeline…", "Counting what is at risk…"]} />
    </Stack>
  )
}
```

#### ThinkingLine

What an assistant shows while its answer is on the way: a small working orb beside one line of text that shimmers and steps through `lines`. The steps are not real progress, just a plausible trace; it reaches the last line after 5 seconds and stays there. Announced politely to screen readers.

| Prop | Type | Default | Description |
|---|---|---|---|
| `lines?` | `string[]` | — | The lines to step through, in order. Default: four lines about reading records and putting the answer together. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# ThinkingOrb

An animated orb that shows an assistant listening, thinking or answering.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { ThinkingOrb, MODE_DRAWS, ModeKey, OrbSize, OrbState, OrbTheme, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `img`, named for its state (or by its `aria-label`).
- **Keyboard:** None.

## States

Nine states, each its own animation. Several orbs on a page stay in step, and each pauses while off-screen or while the tab is hidden.

```tsx
import { ThinkingOrb, type OrbState } from "@coditas-ai/sunset-ui"

const STATES: OrbState[] = ["working", "searching", "solving", "listening", "connecting", "weaving", "composing", "breathing", "shaping"]

export default function ThinkingOrbStates() {
  return (
    <>
      {STATES.map((state) => (
        <div key={state} style={{ display: "grid", justifyItems: "center", gap: "0.375rem" }}>
          <ThinkingOrb state={state} />
          <span style={{ fontSize: "0.75rem" }}>{state}</span>
        </div>
      ))}
    </>
  )
}
```

#### ThinkingOrb

| Prop | Type | Default | Description |
|---|---|---|---|
| `paused?` | `boolean` | — | Freeze the animation on the current frame. |
| `size?` | `OrbSize` | — | Size preset — 64, 20 or 128 CSS px. Any other value (possible only from JavaScript) renders at the nearest preset, 64 for a non-number, and warns in development. |
| `speed?` | `number` | — | Animation speed multiplier on top of the preset's baked speed. |
| `state?` | `OrbState` | — | Which animation to show. |
| `theme?` | `OrbTheme` | — | Theme mode; `auto` detects from the host project. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MODE_DRAWS

Canvas painters, derived from the geometry. The 2D-canvas binding.

```ts
Record<ModeKey, ModeDraw>
```

#### ModeKey

```ts
"braid" | "globe" | "morph" | "orbits" | "ribbon" | "ring" | "rubik" | "wave" | "web"
```

#### OrbSize

Rendered size in CSS pixels. Two tuned presets ship: 64 (chat-avatar scale) and 20 (inline-text scale). Each carries its own dot count, dot size and speed tuning — they are separate designs, not a scale factor. 128 is the one exception (Sunset): the 64 design drawn at double scale, for empty states.

```ts
64 | 20 | 128
```

#### OrbState

The nine shipped states — each a hand-tuned animation: - `working` — particles on tilted orbits - `searching` — a scan meridian sweeps a dotted globe - `solving` — bands scramble in quarter turns, then click back - `listening` — a waveform rolls through latitude rings - `connecting` — a constellation wires itself, packets running the edges - `weaving` — three strands plait around the sphere - `composing` — an undulating multi-band sash - `breathing` — a face-on ring slowly morphing - `shaping` — a dotted outline morphs circle → triangle → square

```ts
"breathing" | "composing" | "connecting" | "listening" | "searching" | "shaping" | "solving" | "weaving" | "working"
```

#### OrbTheme

Theme mode.

```ts
"auto" | "dark" | "light"
```

#### Resolved

| Prop | Type | Default | Description |
|---|---|---|---|
| `mode` | `ModeKey` | — | — |
| `speed` | `number` | — | — |
| `opts` | `ModeOpts` | — | — |

#### STATE_TO_MODE

```ts
Record<OrbState, ModeKey>
```

#### ThinkingOrbProps

Props for the ThinkingOrb React component.

| Prop | Type | Default | Description |
|---|---|---|---|
| `state?` | `OrbState` | — | Which animation to show. |
| `size?` | `OrbSize` | — | Size preset — 64, 20 or 128 CSS px. Any other value (possible only from JavaScript) renders at the nearest preset, 64 for a non-number, and warns in development. |
| `theme?` | `OrbTheme` | — | Theme mode; `auto` detects from the host project. |
| `speed?` | `number` | — | Animation speed multiplier on top of the preset's baked speed. |
| `paused?` | `boolean` | — | Freeze the animation on the current frame. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### resolvePreset

Resolve a (state, size) pair to its mode + fully-scaled draw options.

```ts
(state: OrbState, size: DesignSize) => Resolved
```

## Sizes

Three sizes: `64` for an avatar, `20` for inline text and `128` for an empty state. 64 and 20 are tuned separately, not scaled; 128 is the 64 orb drawn twice as large. Other values are rejected by the types.

```tsx
import { ThinkingOrb, Stack } from "@coditas-ai/sunset-ui"

export default function ThinkingOrbSizes() {
  return (
    <Stack direction="row" align="center" gap={8}>
      <ThinkingOrb size={128} state="listening" />
      <ThinkingOrb size={64} state="composing" />
      <p style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.375rem" }}>
        <ThinkingOrb size={20} state="composing" /> Thinking…
      </p>
    </Stack>
  )
}
```

## Theme

`auto` (the default) follows the nearest SunsetProvider's theme; without one, a `data-theme` or `dark`/`light` class on an ancestor, then the system setting. `dark` and `light` pin the ink colour for a known background.

```tsx
import { ThinkingOrb, Stack } from "@coditas-ai/sunset-ui"

export default function ThinkingOrbTheme() {
  return (
    <Stack direction="row" align="center" gap={6}>
      <div style={{ display: "grid", justifyItems: "center", gap: "0.375rem" }}>
        <ThinkingOrb state="weaving" />
        <span style={{ fontSize: "0.75rem" }}>auto: follows this frame&apos;s theme</span>
      </div>
      <div style={{ display: "grid", justifyItems: "center", gap: "0.375rem", padding: "var(--sunset-space-3)", borderRadius: "0.75rem", background: "#111" }}>
        <ThinkingOrb state="weaving" theme="dark" />
        <span style={{ fontSize: "0.75rem", color: "#eee" }}>theme=&quot;dark&quot;</span>
      </div>
      <div style={{ display: "grid", justifyItems: "center", gap: "0.375rem", padding: "var(--sunset-space-3)", borderRadius: "0.75rem", background: "#fafafa" }}>
        <ThinkingOrb state="weaving" theme="light" />
        <span style={{ fontSize: "0.75rem", color: "#111" }}>theme=&quot;light&quot;</span>
      </div>
    </Stack>
  )
}
```


# VoiceComposer

A voice turn: the orb, the live transcript, one large mic button and a text fallback.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { VoiceComposer, VoiceState } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- <this component /> must be used inside <Composer />

## Accessibility

- **Roles:** A `group` named Voice. The state is announced in a `status` region (Listening, Thinking, Speaking); the transcript is a polite live region. The mic button's name says what it will do (Start speaking, Stop listening, Cancel, Interrupt).
- **Keyboard:** Tab to the mic button and Enter or Space; Escape anywhere in it stops listening or interrupts. "Type instead" opens a text Composer and moves focus to it.
- **Notes:** Always pass `onSubmit`: the text fallback is how users who can't or won't speak take part.

## Default

Four states you set from your audio and model events: `idle`, `listening`, `processing` and `speaking`. The orb shows each (breathing, listening, working, composing); listening pulses a ring around the button and speaking shows a wave. The mic button does what the state calls for: start, stop, cancel or interrupt. Escape stops or interrupts too. Press the microphone to try a pretend turn. The [Voice patterns](/docs/voice) guide covers turn-taking, barge-in, errors and confirmation.

```tsx
"use client"

import * as React from "react"
import { VoiceComposer, type VoiceState } from "@coditas-ai/sunset-ui"

// A pretend voice turn: listening, then thinking, then speaking, then back to idle. A real app sets
// `state` from its microphone, recognition and speech events.
const HEARD = "Book a table for two tonight at eight"
const SAID = "Lumen has a table for two at 8pm. Shall I book it?"

export default function VoiceComposerDefault() {
  const [state, setState] = React.useState<VoiceState>("idle")
  const [transcript, setTranscript] = React.useState("")
  const timers = React.useRef<number[]>([])
  const clear = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  React.useEffect(() => clear, [])
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))

  const answer = () => {
    clear()
    setState("processing")
    later(1200, () => {
      setState("speaking")
      setTranscript(SAID)
      later(3500, () => setState("idle"))
    })
  }

  return (
    <VoiceComposer
      state={state}
      transcript={transcript}
      onStart={() => {
        clear()
        setState("listening")
        setTranscript("")
        HEARD.split(" ").forEach((_, i, words) => later(350 * (i + 1), () => setTranscript(words.slice(0, i + 1).join(" "))))
        later(350 * HEARD.split(" ").length + 700, answer)
      }}
      onStop={answer}
      onInterrupt={() => {
        clear()
        setState("idle")
      }}
      onSubmit={(text) => {
        setTranscript(text)
        answer()
      }}
    />
  )
}
```

#### VoiceComposer

A voice turn: the orb, the live transcript, one large mic button and a text fallback. You own the audio; VoiceComposer shows the `state` you pass and tells you what the user pressed. Escape stops listening or interrupts; the state is announced to screen readers as it changes.

| Prop | Type | Default | Description |
|---|---|---|---|
| `hint?` | `string` | `"Press the microphone and speak."` | Shown in place of the transcript when there is none. |
| `onInterrupt` | `() => void` | — | The mic button or Escape while processing or speaking: stop the answer (barge-in). |
| `onStart` | `() => void` | — | The mic button was pressed while idle: start listening. |
| `onStop` | `() => void` | — | The mic button or Escape while listening: stop listening and send what was heard. |
| `onSubmit?` | `(text: string) => void` | — | The text fallback was sent. Without it there is no "Type instead" button. |
| `state` | `VoiceState` | — | What the voice turn is doing now. You set it from your audio and model events. |
| `transcript?` | `string` | — | The words heard so far (while listening) or being spoken (while speaking). Shown as they arrive and read out politely. |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### VoiceState

Where a voice turn is: waiting, hearing the user, working out an answer, or answering aloud.

```ts
"idle" | "listening" | "processing" | "speaking"
```

## In a bottom sheet

On a phone, put it in a `Drawer` from the bottom, under the thumb. A bottom Drawer and a VoiceComposer pad themselves by the safe area, so nothing sits under the home indicator; every button is 44px or more on a touch screen.

```tsx
"use client"

import * as React from "react"
import { Button, Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger, VoiceComposer, type VoiceState } from "@coditas-ai/sunset-ui"

// On a phone: the voice composer in a bottom sheet, under the thumb. The sheet pads itself by the safe area.
export default function VoiceComposerSheet() {
  const [state, setState] = React.useState<VoiceState>("idle")
  return (
    <Drawer>
      <DrawerTrigger>
        <Button variant="secondary">Ask by voice</Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Ask by voice</DrawerTitle>
          <DrawerDescription>Speak, or type instead.</DrawerDescription>
        </DrawerHeader>
        <div className="p-4">
          <VoiceComposer
            state={state}
            onStart={() => setState("listening")}
            onStop={() => setState("idle")}
            onInterrupt={() => setState("idle")}
            onSubmit={() => setState("idle")}
          />
        </div>
      </DrawerContent>
    </Drawer>
  )
}
```


# Avatar

A person's picture, with initials when there's no picture.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Avatar, AvatarBadge, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `img` named by its `alt`; the fallback initials are text.
- **Keyboard:** None.
- **Notes:** Always pass `alt`: `""` when the name is already beside it. Without it, development builds warn once.

## Default

A picture with a fallback, a status badge, and a group with an overflow count.

```tsx
import { Avatar, AvatarBadge, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage, Stack } from "@coditas-ai/sunset-ui"

// An inline picture, so the preview needs no network.
const PHOTO =
  "data:image/svg+xml," +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#f59e0b"/><circle cx="20" cy="16" r="7" fill="#fff"/><rect x="8" y="26" width="24" height="14" rx="7" fill="#fff"/></svg>')

export default function AvatarDefault() {
  return (
    <Stack direction="row" align="center" gap={6}>
      <Avatar>
        <AvatarImage src={PHOTO} alt="Ada" />
        <AvatarFallback>CN</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>AL</AvatarFallback>
        <AvatarBadge />
      </Avatar>
      <AvatarGroup>
        <Avatar><AvatarFallback>AB</AvatarFallback></Avatar>
        <Avatar><AvatarFallback>CD</AvatarFallback></Avatar>
        <Avatar><AvatarFallback>EF</AvatarFallback></Avatar>
        <AvatarGroupCount>+3</AvatarGroupCount>
      </AvatarGroup>
    </Stack>
  )
}
```

#### Avatar

| Prop | Type | Default | Description |
|---|---|---|---|
| `shape?` | `"circle" \| "square"` | `"circle"` | `circle`, or `square` with rounded corners; applies to the image and fallback too. |
| `size?` | `"default" \| "lg" \| "sm" \| "xl"` | `"default"` | Diameter: `sm` 24px, `default` 32px, `lg` 40px, `xl` 48px. The fallback text and badge scale with it. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AvatarBadge

| Prop | Type | Default | Description |
|---|---|---|---|
| `status?` | `"away" \| "busy" \| "offline" \| "online"` | — | Colours the dot for presence: `online` green, `away` amber, `busy` red, `offline` grey. Default: the primary colour. Give the person's status in text too. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AvatarFallback

| Prop | Type | Default | Description |
|---|---|---|---|
| `delayMs?` | `number` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AvatarGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AvatarGroupCount

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AvatarImage

| Prop | Type | Default | Description |
|---|---|---|---|
| `onLoadingStatusChange?` | `(status: ImageLoadingStatus) => void` | — | — |
| … | | | Plus 290 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Shape and size

`shape` is `circle` or `square`; `size` is `sm`, `default` or `lg`.

```tsx
import { Avatar, AvatarFallback, Stack } from "@coditas-ai/sunset-ui"

export default function AvatarShape() {
  return (
    <Stack gap={4}>
      {(["circle", "square"] as const).map((shape) => (
        <Stack direction="row" align="center" gap={4} key={shape}>
          {(["sm", "default", "lg"] as const).map((size) => (
            <Avatar key={size} shape={shape} size={size}>
              <AvatarFallback>{size === "sm" ? "S" : size === "lg" ? "L" : "D"}</AvatarFallback>
            </Avatar>
          ))}
          <span style={{ fontSize: "0.8125rem" }}>shape=&quot;{shape}&quot;, sm / default / lg</span>
        </Stack>
      ))}
    </Stack>
  )
}
```

## Extra large and status

`size="xl"` is 48px. `status` on AvatarBadge colours the dot: `online` green, `away` amber, `busy` red, `offline` grey. Say the status in text too, such as in a tooltip or the name's line.

```tsx
import { Avatar, AvatarBadge, AvatarFallback, Stack } from "@coditas-ai/sunset-ui"

export default function AvatarStatus() {
  return (
    <Stack direction="row" align="center" justify="center" gap={4}>
      <Avatar size="xl"><AvatarFallback>AL</AvatarFallback><AvatarBadge status="online" /></Avatar>
      <Avatar size="xl"><AvatarFallback>GH</AvatarFallback><AvatarBadge status="away" /></Avatar>
      <Avatar size="xl"><AvatarFallback>KJ</AvatarFallback><AvatarBadge status="busy" /></Avatar>
      <Avatar size="xl"><AvatarFallback>TB</AvatarFallback><AvatarBadge status="offline" /></Avatar>
    </Stack>
  )
}
```


# Badge

A small label for status or a count.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Badge, BadgeProps } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Text.
- **Keyboard:** None.
- **Notes:** Its words carry the meaning; the colour only supports them.

## Default

Five styles: filled, secondary, destructive, ghost and link.

```tsx
import { Badge, Stack } from "@coditas-ai/sunset-ui"

export default function BadgeDefault() {
  return (
    <Stack direction="row" justify="center" wrap gap={2}>
      <Badge>Default</Badge>
      <Badge variant="secondary">Secondary</Badge>
      <Badge variant="destructive">Destructive</Badge>
      <Badge variant="ghost">Ghost</Badge>
      <Badge variant="link">Link</Badge>
    </Stack>
  )
}
```

#### Badge

| Prop | Type | Default | Description |
|---|---|---|---|
| `dot?` | `boolean` | `false` | A small dot in the badge's text colour before the text, for a live state (Active, Overdue) rather than a category. |
| `onRemove?` | `() => void` | — | Adds an × button after the text that calls this, for a value the user can take back out (a filter, a picked tag). |
| `removeLabel?` | `string` | — | The × button's accessible name. Default: `"Remove"` followed by the badge's text when it is a string ("Remove React"). |
| `size?` | `"count" \| "default" \| "large"` | `"default"` | `default` is 20px tall; `large` is 28px tall with wider side padding (the text stays 12px); `count` is an 18px round pill for a number in a tab, a chip or on an icon's corner. |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "gold" \| "info" \| "link" \| "orange" \| "outline" \| "pink" \| "secondary" \| "success" \| "teal" \| "violet" \| "warning"` | `"default"` | Visual style: `default` (filled primary), `secondary`, `destructive`, `success`, `warning`, `info`, `violet`, `gold`, `orange`, `teal` and `pink` (tinted pills; pink is a magenta, apart from warning's raspberry), `outline` (a border, no fill: a quiet label), `ghost` (no background until hovered) or `link` (text that underlines on hover). |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### BadgeProps

```ts
Sealed<DetailedHTMLProps<HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>> & { variant?: "default" | "destructive" | "ghost" | "gold" | "info" | "link" | "orange" | "outline" | "pink" | "secondary" | "success" | "teal" | "violet" | "warning" | null | undefined; size?: "count" | "default" | "large" | null | undefined; dot?: boolean | undefined; onRemove?: (() => void) | undefined; removeLabel?: string | undefined; }
```

## Status

`success`, `warning` and `info` for a state, next to `destructive`; `violet` and `gold` are for categories that are not a state.

```tsx
import { Badge, Stack } from "@coditas-ai/sunset-ui"

export default function BadgeStatus() {
  return (
    <Stack direction="row" justify="center" wrap gap={2}>
      <Badge variant="success">Success</Badge>
      <Badge variant="warning">Warning</Badge>
      <Badge variant="info">Info</Badge>
      <Badge variant="destructive">Destructive</Badge>
      <Badge variant="violet">Violet</Badge>
      <Badge variant="gold">Gold</Badge>
    </Stack>
  )
}
```

## Size

`size="large"` is 28px tall with 12px side padding; the default is 20px. The text stays 12px.

```tsx
import { Badge, Stack } from "@coditas-ai/sunset-ui"

export default function BadgeSize() {
  return (
    <Stack direction="row" align="center" gap={2}>
      <Badge>Default</Badge>
      <Badge size="large">Large</Badge>
      <Badge size="large" variant="warning">Act now</Badge>
    </Stack>
  )
}
```

## More tones

`orange`, `teal` and `pink` (a magenta, apart from warning's raspberry) tell more categories apart; `outline` is a quiet label with a border and no fill.

```tsx
import { Badge, Stack } from "@coditas-ai/sunset-ui"

export default function BadgeTones() {
  return (
    <Stack direction="row" justify="center" wrap gap={2}>
      <Badge variant="orange">Orange</Badge>
      <Badge variant="teal">Teal</Badge>
      <Badge variant="pink">Pink</Badge>
      <Badge variant="outline">Read only</Badge>
    </Stack>
  )
}
```

## Dot, remove and count

`dot` puts a small dot in the text colour before the text, for a live state. `onRemove` adds an × that takes the value back out (its name is "Remove" and the text, or `removeLabel`). `size="count"` is an 18px round pill for a number in a tab, a chip or on an icon's corner.

```tsx
"use client"

import * as React from "react"
import { Badge, Stack } from "@coditas-ai/sunset-ui"

export default function BadgeDot() {
  const [tags, setTags] = React.useState(["React", "TypeScript", "Node"])
  return (
    <Stack direction="row" align="center" justify="center" wrap gap={2}>
      <Badge variant="success" dot>Active</Badge>
      <Badge variant="warning" dot>Overdue</Badge>
      {tags.map((tag) => (
        <Badge key={tag} variant="secondary" onRemove={() => setTags(tags.filter((t) => t !== tag))}>
          {tag}
        </Badge>
      ))}
      <Badge size="count">3</Badge>
      <Badge size="count" variant="destructive">12</Badge>
    </Stack>
  )
}
```


# Carousel

Slides content horizontally or vertically, one or several at a time.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, CarouselApi, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- useCarousel must be used within a <Carousel />

## Accessibility

- **Roles:** `region` with `aria-roledescription="carousel"`; slides are `group`s; previous/next are named buttons.
- **Keyboard:** Tab reaches the buttons; ArrowLeft/ArrowRight move between slides when it has focus.

## Default

Arrow keys and the previous and next buttons move it.

```tsx
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@coditas-ai/sunset-ui"

const slide = { display: "grid", placeItems: "center", height: "8.75rem", borderRadius: "0.75rem", border: "1px solid var(--sunset-border)", fontSize: "1.75rem" }

export default function CarouselDefault() {
  return (
    <Carousel>
      <CarouselContent>
        {[1, 2, 3, 4, 5].map((n) => (
          <CarouselItem key={n}>
            <div style={slide}>{n}</div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  )
}
```

#### Carousel

| Prop | Type | Default | Description |
|---|---|---|---|
| `itemsPerView?` | `1 \| 2 \| 4 \| 3` | `1` | How many items are visible at once — translates to each CarouselItem's basis. |
| `opts?` | `Partial<OptionsType>` | — | Options passed to Embla Carousel (e.g. `{ loop: true, align: "start" }`). Its `axis` is ignored: `orientation` decides the direction. |
| `orientation?` | `"horizontal" \| "vertical"` | `"horizontal"` | Scroll direction. `vertical` stacks the items and moves the arrows above and below. The keyboard follows the axis: Left/Right arrow keys when horizontal, Up/Down when vertical. A vertical carousel only scrolls with a `height` or `maxHeight` on CarouselContent. |
| `plugins?` | `CreatePluginType<LoosePluginType, {}>[]` | — | Embla Carousel plugins, e.g. `[Autoplay({ delay: 4000 })]`. |
| `setApi?` | `(api: EmblaCarouselType \| undefined) => void` | — | Called with the Embla API once the carousel has mounted, for driving it yourself (`scrollTo`, `selectedScrollSnap`, `on("select", …)`). |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CarouselContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `height?` | `string \| number` | — | Fixed height of the slide track (number = px, or any CSS length string), as on ScrollArea. **This is what makes a vertical carousel scroll**: without `height` or `maxHeight` the track grows to fit every slide, so there is nothing to scroll. Slides then fill it. The visible area is 16px shorter than `height`, because the 16px gap between slides comes out of the top. On a horizontal carousel it fixes the carousel's height instead, and slides stretch to it. |
| `maxHeight?` | `string \| number` | — | Maximum height of the slide track, as on ScrollArea. On a vertical carousel, slides keep their own height and the track shows up to this much of them (less the same 16px gap), scrolling through the rest. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CarouselItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `width?` | `string \| number` | `none` | A fixed width for this slide (a number in px or any CSS length), such as cards of 280px, instead of a share of `itemsPerView`. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CarouselNext

| Prop | Type | Default | Description |
|---|---|---|---|
| `fullWidth?` | `boolean` | — | Stretch to fill the width of its container. |
| `loading?` | `boolean` | `false` | Shows a spinner in place of the label and ignores clicks. The button keeps its width, so nothing around it moves. |
| `noHover?` | `boolean` | — | Suppress hover feedback entirely — for controls that shouldn't visually react on hover. |
| `pressed?` | `boolean` | — | For a button that toggles something on and off (a filter, Bold): `true` shows it pressed (a light primary tint) and sets `aria-pressed`; `false` sets `aria-pressed="false"`. Leave it out for an ordinary button (PMS2-G009). |
| `size?` | `"comfortable" \| "compact" \| "large" \| "medium" \| "small" \| "xsmall"` | `"small"` | Height: `small` 28px, `medium` 40px, `large` 56px, as for Button. |
| `square?` | `boolean` | — | Equal width/height for that size, no horizontal padding — an icon-only button. |
| `target?` | `string` | — | Where to open the link (e.g. `"_blank"`). Only meaningful together with `href`. |
| `trailing?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | At the end of the button, after the label: a count, a shortcut, a chevron. The label then starts at the left and this sits at the right: with `fullWidth`, a menu-like row. |
| `unavailable?` | `boolean` | `false` | Looks unavailable (faded, `aria-disabled`) but still takes clicks and focus: for an action that explains on click why it can't run yet ("Add a source first"). Use `disabled` when it should do nothing. |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "link-destructive" \| "link-muted" \| "outline-destructive" \| "primary-outline" \| "secondary"` | `"secondary"` | Visual style, as for Button's `variant`. |
| `wrap?` | `boolean` | `false` | Lets a long label take more lines (the button grows) instead of staying on one. |
| … | | | Plus 287 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CarouselPrevious

| Prop | Type | Default | Description |
|---|---|---|---|
| `fullWidth?` | `boolean` | — | Stretch to fill the width of its container. |
| `loading?` | `boolean` | `false` | Shows a spinner in place of the label and ignores clicks. The button keeps its width, so nothing around it moves. |
| `noHover?` | `boolean` | — | Suppress hover feedback entirely — for controls that shouldn't visually react on hover. |
| `pressed?` | `boolean` | — | For a button that toggles something on and off (a filter, Bold): `true` shows it pressed (a light primary tint) and sets `aria-pressed`; `false` sets `aria-pressed="false"`. Leave it out for an ordinary button (PMS2-G009). |
| `size?` | `"comfortable" \| "compact" \| "large" \| "medium" \| "small" \| "xsmall"` | `"small"` | Height: `small` 28px, `medium` 40px, `large` 56px, as for Button. |
| `square?` | `boolean` | — | Equal width/height for that size, no horizontal padding — an icon-only button. |
| `target?` | `string` | — | Where to open the link (e.g. `"_blank"`). Only meaningful together with `href`. |
| `trailing?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | At the end of the button, after the label: a count, a shortcut, a chevron. The label then starts at the left and this sits at the right: with `fullWidth`, a menu-like row. |
| `unavailable?` | `boolean` | `false` | Looks unavailable (faded, `aria-disabled`) but still takes clicks and focus: for an action that explains on click why it can't run yet ("Add a source first"). Use `disabled` when it should do nothing. |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "link-destructive" \| "link-muted" \| "outline-destructive" \| "primary-outline" \| "secondary"` | `"secondary"` | Visual style, as for Button's `variant`. |
| `wrap?` | `boolean` | `false` | Lets a long label take more lines (the button grows) instead of staying on one. |
| … | | | Plus 287 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CarouselApi

```ts
EmblaCarouselType | undefined
```

#### useCarousel

```ts
() => CarouselContextProps
```

## Items per view

`itemsPerView` shows 1, 2, 3 or 4 slides at a time.

```tsx
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@coditas-ai/sunset-ui"

const slide = { display: "grid", placeItems: "center", height: "6.25rem", borderRadius: "0.75rem", border: "1px solid var(--sunset-border)", fontSize: "1.375rem" }

export default function CarouselItemsPerView() {
  return (
    <Carousel itemsPerView={3}>
      <CarouselContent>
        {Array.from({ length: 8 }, (_, i) => (
          <CarouselItem key={i}>
            <div style={slide}>{i + 1}</div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  )
}
```

## Vertical

`orientation="vertical"` needs a `height` (or `maxHeight`) on CarouselContent to scroll. Up and Down move it.

```tsx
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@coditas-ai/sunset-ui"

const slide = { display: "grid", placeItems: "center", height: "100%", borderRadius: "0.75rem", border: "1px solid var(--sunset-border)", fontSize: "1.375rem" }

export default function CarouselVertical() {
  return (
    <Carousel orientation="vertical">
      <CarouselContent height={200}>
        {[1, 2, 3, 4].map((n) => (
          <CarouselItem key={n}>
            <div style={slide}>{n}</div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  )
}
```

## Fixed slide width

`width` on CarouselItem fixes a slide's width (a number in px or any CSS length), such as cards of 220px, instead of a share of `itemsPerView`. Slides then show as many as fit.

```tsx
import { Card, CardContent, CardHeader, CardTitle, Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@coditas-ai/sunset-ui"

const ITEMS = ["Onboarding", "Billing", "Reports", "Teams", "Security"]

export default function CarouselItemWidth() {
  return (
    <Carousel>
      <CarouselContent>
        {ITEMS.map((t) => (
          <CarouselItem key={t} width={220}>
            <Card size="sm">
              <CardHeader><CardTitle>{t}</CardTitle></CardHeader>
              <CardContent>A guide in five steps.</CardContent>
            </Card>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  )
}
```


# Chart

Themed charts built from recharts parts, with Sunset's tooltip and legend.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, ChartConfig } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- useChart must be used within a <ChartContainer />

## Accessibility

- **Roles:** An SVG drawing.
- **Keyboard:** None.
- **Notes:** Put the figures in text near the chart (a caption, a table or a summary): the drawing alone isn't read.

## Default

You compose the chart from recharts' parts (install recharts yourself); ChartContainer themes it, and ChartTooltip and ChartLegend take Sunset's content.

```tsx
"use client"

import { Bar, BarChart, CartesianGrid, XAxis } from "recharts"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@coditas-ai/sunset-ui"

const data = [
  { month: "Jan", desktop: 186, mobile: 80 },
  { month: "Feb", desktop: 305, mobile: 200 },
  { month: "Mar", desktop: 237, mobile: 120 },
  { month: "Apr", desktop: 173, mobile: 190 },
]
const config = {
  desktop: { label: "Desktop", color: "var(--sunset-chart-1)" },
  mobile: { label: "Mobile", color: "var(--sunset-chart-2)" },
} satisfies ChartConfig

export default function ChartDefault() {
  return (
    <ChartContainer config={config} height={220}>
      <BarChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="desktop" fill="var(--color-desktop)" radius={4} />
        <Bar dataKey="mobile" fill="var(--color-mobile)" radius={4} />
      </BarChart>
    </ChartContainer>
  )
}
```

#### ChartContainer

| Prop | Type | Default | Description |
|---|---|---|---|
| `config` | `ChartConfig` | — | Label, colour and optional icon for each data series, keyed by the series' `dataKey`. Each colour becomes a `--color-<key>` CSS variable you can use in the chart (`fill="var(--color-desktop)"`). Give `theme: { light, dark }` instead of `color` to switch with Sunset's theme. Tooltips and legends read their labels and icons from here. |
| `height?` | `string \| number` | — | Fixed height (number = px, or any CSS length string). Recharts' ResponsiveContainer needs a resolved ancestor height to render at all — without this or minHeight, it falls back to a 16:9 aspect ratio. |
| `initialDimension?` | `{ width: number; height: number; }` | `320×200` | The size the chart renders at before its container has been measured (on the server and the first client render). |
| `minHeight?` | `string \| number` | — | Minimum height, letting the chart grow past it. Takes precedence over the aspect-ratio fallback the same way `height` does. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ChartLegend

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `HorizontalAlignmentType` | — | — |
| `content?` | `ContentType` | — | Renders the content of the legend. |
| `formatter?` | `Formatter` | — | Function to customize how content is serialized before rendering. |
| `height?` | `string \| number` | — | Height of the legend. Accept CSS style string values like `100%` or `fit-content`, or number values like `400`. |
| `iconSize?` | `number` | — | The size of icon in each legend item. |
| `iconType?` | `LegendType` | — | The type of icon in each legend item. |
| `inactiveColor?` | `string` | — | The color of the icon when the item is inactive. |
| `itemSorter?` | `LegendItemSorter` | — | Sorts Legend items. Defaults to `value` which means it will sort alphabetically by the label. |
| `layout?` | `"auto" \| CartesianLayout` | — | The layout of legend items inside the legend container. |
| `offset?` | `number` | — | The offset to the specified `position`. Direction of the offset depends on the position. |
| `onBBoxUpdate?` | `(box: ElementOffset \| null) => void` | — | — |
| `onClick?` | `(data: LegendPayload, index: number, event: MouseEvent<HTMLElement, MouseEvent>) => void` | — | The customized event handler of click on the items in this group |
| `onMouseEnter?` | `(data: LegendPayload, index: number, event: MouseEvent<HTMLElement, MouseEvent>) => void` | — | The customized event handler of mouseenter on the items in this group |
| `onMouseLeave?` | `(data: LegendPayload, index: number, event: MouseEvent<HTMLElement, MouseEvent>) => void` | — | The customized event handler of mouseleave on the items in this group |
| `payloadUniqBy?` | `UniqueOption<LegendPayload>` | — | — |
| `portal?` | `HTMLElement` | — | If portal is defined, then Legend will use this element as a target for rendering using React Portal. |
| `position?` | `CartesianPosition` | — | The position of the legend relative to the chart. If this is defined, it overrides `align` and `verticalAlign`. |
| `verticalAlign?` | `VerticalAlignmentType` | — | — |
| `width?` | `string \| number` | — | Width of the legend. Accept CSS style string values like `100%` or `fit-content`, or number values like `400`. |
| … | | | Plus 211 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ChartLegendContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `hideIcon?` | `boolean` | `false` | Show the plain colour swatch even for series whose `config` entry has an `icon`. |
| `nameKey?` | `string` | — | Which `config` key to use for each entry's label and icon, when it isn't the series' `dataKey`. |
| `align?` | `HorizontalAlignmentType` | — | — |
| `formatter?` | `Formatter` | — | Function to customize how content is serialized before rendering. |
| `iconSize?` | `number` | — | The size of icon in each legend item. |
| `iconType?` | `LegendType` | — | The type of icon in each legend item. |
| `inactiveColor?` | `string` | — | The color of the icon when the item is inactive. |
| `layout?` | `CartesianLayout` | — | The layout of legend items inside the legend container. |
| `payload?` | `readonly LegendPayload[]` | — | DefaultLegendContent.payload is omitted from Legend props. A custom payload can be passed here if desired, or it can be passed from the Legend "content" callback. |
| `verticalAlign?` | `VerticalAlignmentType` | — | — |
| … | | | Plus 280 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ChartTooltip

| Prop | Type | Default | Description |
|---|---|---|---|
| `cursor?` | `boolean` | `true` | Draw the highlight behind the hovered point: a muted band on bar charts, a line on line and area charts. `false` hides it. |
| `active?` | `boolean` | — | If true, then Tooltip is always displayed, once an activeIndex is set by mouse over, or programmatically. If false, then Tooltip is never displayed. If undefined, Recharts will control when the Tooltip displays. This includes mouse and keyboard controls. |
| `allowEscapeViewBox?` | `AllowInDimension` | — | This option allows the tooltip to extend beyond the viewBox of the chart itself. |
| `animationDuration?` | `number` | — | Specifies the duration of animation, the unit of this option is ms. |
| `animationEasing?` | `EasingInput` | — | The type of easing function. |
| `axisId?` | `AxisId` | — | Tooltip always attaches itself to the "Tooltip" axis. Which axis is it? Depends on the layout: - horizontal layout -> X axis - vertical layout -> Y axis - radial layout -> radial axis - centric layout -> angle axis |
| `content?` | `ContentType<ValueType, NameType>` | — | Renders the content of the tooltip. |
| `defaultIndex?` | `string \| number` | — | — |
| `filterNull?` | `boolean` | — | When an item of the payload has value null or undefined, this item won't be displayed. |
| `formatter?` | `Formatter<ValueType, NameType> & ((value: ValueType, name: NameType, item: TooltipPayloadEntry, index: number, payload: TooltipPayload) => ReactNode \| [...])` | — | Function to customize the value in the tooltip. If you return an array, the first entry will be the formatted "value", and the second entry will be the formatted "name" |
| `includeHidden?` | `boolean` | — | If true, the tooltip will display information about hidden series. Defaults to false. Interacting with the hide property of Area, Bar, Line, Scatter. |
| `isAnimationActive?` | `boolean \| "auto"` | — | If set false, animation of tooltip will be disabled. If set "auto", the animation will be disabled in SSR and will respect the user's prefers-reduced-motion system preference for accessibility. |
| `itemSorter?` | `TooltipItemSorter<ValueType, NameType> & TooltipItemSorter` | — | Sorts tooltip items. Defaults to 'name' which means it sorts alphabetically by graphical item `name` property. |
| `labelFormatter?` | `((label: ReactNode, payload: readonly Payload<ValueType, NameType>[]) => ReactNode) & ((label: ReactNode, payload: TooltipPayload) => ReactNode)` | — | The formatter function of label in tooltip. |
| `offset?` | `number \| Coordinate` | — | The offset size between the position of tooltip and the mouse cursor position. When a number is provided, the same offset is applied to both x and y axes. |
| `payloadUniqBy?` | `UniqueOption<TooltipPayloadEntry>` | — | — |
| `portal?` | `HTMLElement` | — | If portal is defined, then Tooltip will use this element as a target for rendering using React Portal: https://react.dev/reference/react-dom/createPortal |
| `position?` | `Partial<Coordinate>` | — | If this field is set, the tooltip will be displayed at the specified position regardless of the mouse position. |
| `reverseDirection?` | `AllowInDimension` | — | — |
| `separator?` | `string` | — | The separator between name and value. |
| `shared?` | `boolean` | — | Defines whether the tooltip is reacting to the current data point, or to all data points at the current axis coordinate. |
| `trigger?` | `TooltipTrigger` | — | If `hover` then the Tooltip shows on mouse enter and hides on mouse leave. |
| `useTranslate3d?` | `boolean` | — | — |

#### ChartTooltipContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `cursor?` | `boolean` | `true` | Draw the highlight behind the hovered point: a muted band on bar charts, a line on line and area charts. `false` hides it. |
| `hideIndicator?` | `boolean` | `false` | Hide the colour marker beside each value. |
| `hideLabel?` | `boolean` | `false` | Hide the tooltip's heading (the hovered x-axis value). |
| `indicator?` | `"dashed" \| "dot" \| "line"` | `"dot"` | Shape of the colour marker: `dot` (10px square), `line` (a 4px bar the height of the row) or `dashed` (a dashed outline). With a single series and `line` or `dashed`, the heading moves beside the marker. |
| `labelKey?` | `string` | — | Which `config` key to use for the heading's label. Without it, a string heading is looked up in `config` by its own value. |
| `nameKey?` | `string` | — | Which `config` key to use for each row's name and icon, when it isn't the series' own `name`/`dataKey` (e.g. a field in your data). |
| `active?` | `boolean` | — | If true, then Tooltip is always displayed, once an activeIndex is set by mouse over, or programmatically. If false, then Tooltip is never displayed. If undefined, Recharts will control when the Tooltip displays. This includes mouse and keyboard controls. |
| `allowEscapeViewBox?` | `AllowInDimension` | — | This option allows the tooltip to extend beyond the viewBox of the chart itself. |
| `animationDuration?` | `number` | — | Specifies the duration of animation, the unit of this option is ms. |
| `animationEasing?` | `EasingInput` | — | The type of easing function. |
| `axisId?` | `AxisId` | — | Tooltip always attaches itself to the "Tooltip" axis. Which axis is it? Depends on the layout: - horizontal layout -> X axis - vertical layout -> Y axis - radial layout -> radial axis - centric layout -> angle axis |
| `content?` | `ContentType<ValueType, NameType> & string` | — | Renders the content of the tooltip. |
| `defaultIndex?` | `string \| number` | — | — |
| `filterNull?` | `boolean` | — | When an item of the payload has value null or undefined, this item won't be displayed. |
| `formatter?` | `Formatter<ValueType, NameType> & ((value: ValueType, name: NameType, item: TooltipPayloadEntry, index: number, payload: TooltipPayload) => ReactNode \| [...]) & Formatter<...>` | — | Function to customize the value in the tooltip. If you return an array, the first entry will be the formatted "value", and the second entry will be the formatted "name" |
| `includeHidden?` | `boolean` | — | If true, the tooltip will display information about hidden series. Defaults to false. Interacting with the hide property of Area, Bar, Line, Scatter. |
| `isAnimationActive?` | `boolean \| "auto"` | — | If set false, animation of tooltip will be disabled. If set "auto", the animation will be disabled in SSR and will respect the user's prefers-reduced-motion system preference for accessibility. |
| `itemSorter?` | `(TooltipItemSorter<ValueType, NameType> & TooltipItemSorter) & TooltipItemSorter<ValueType, TooltipNameType>` | — | Sorts tooltip items. Defaults to 'name' which means it sorts alphabetically by graphical item `name` property. |
| `labelFormatter?` | `((label: ReactNode, payload: readonly Payload<ValueType, NameType>[]) => ReactNode) & ((label: ReactNode, payload: TooltipPayload) => ReactNode) & ((label: ReactNode, payload: readonly Payload<...>[]) => ReactNode)` | — | The formatter function of label in tooltip. |
| `offset?` | `number \| Coordinate` | — | The offset size between the position of tooltip and the mouse cursor position. When a number is provided, the same offset is applied to both x and y axes. |
| `payload?` | `readonly Payload<ValueType, TooltipNameType>[]` | — | — |
| `payloadUniqBy?` | `UniqueOption<TooltipPayloadEntry>` | — | — |
| `portal?` | `HTMLElement` | — | If portal is defined, then Tooltip will use this element as a target for rendering using React Portal: https://react.dev/reference/react-dom/createPortal |
| `position?` | `Partial<Coordinate>` | — | If this field is set, the tooltip will be displayed at the specified position regardless of the mouse position. |
| `reverseDirection?` | `AllowInDimension` | — | — |
| `separator?` | `string` | — | The separator between name and value. |
| `shared?` | `boolean` | — | Defines whether the tooltip is reacting to the current data point, or to all data points at the current axis coordinate. |
| `trigger?` | `TooltipTrigger` | — | If `hover` then the Tooltip shows on mouse enter and hides on mouse leave. |
| `useTranslate3d?` | `boolean` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ChartConfig

```ts
{ [x: string]: { label?: ReactNode; icon?: ComponentType<{}> | undefined; } & ({ color?: string | undefined; theme?: undefined; } | { color?: undefined; theme: Record<"dark" | "light", string>; }); }
```

## Height and minHeight

ChartContainer's `height` fixes the chart's height; `minHeight` sets a floor and lets it grow with its container. A number (px) or any CSS length.

```tsx
"use client"

import { Area, AreaChart, XAxis } from "recharts"
import { ChartContainer, type ChartConfig, Stack } from "@coditas-ai/sunset-ui"

const data = [{ d: 1, v: 3 }, { d: 2, v: 7 }, { d: 3, v: 5 }, { d: 4, v: 9 }]
const config = { v: { label: "Visits", color: "var(--sunset-chart-3)" } } satisfies ChartConfig

export default function ChartHeight() {
  return (
    <Stack gap={4}>
      <p style={{ margin: 0, fontSize: "0.75rem" }}>height=&#123;120&#125;</p>
      <ChartContainer config={config} height={120}>
        <AreaChart data={data}>
          <XAxis dataKey="d" hide />
          <Area dataKey="v" fill="var(--color-v)" stroke="var(--color-v)" />
        </AreaChart>
      </ChartContainer>
      <p style={{ margin: 0, fontSize: "0.75rem" }}>minHeight=&quot;12rem&quot;</p>
      <ChartContainer config={config} minHeight="12rem">
        <AreaChart data={data}>
          <XAxis dataKey="d" hide />
          <Area dataKey="v" fill="var(--color-v)" stroke="var(--color-v)" />
        </AreaChart>
      </ChartContainer>
    </Stack>
  )
}
```


# CodeBlock

A block of code or JSON in the mono font, on a muted surface that scrolls sideways. Optional line numbers and a highlighted range.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { CodeBlock } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Preformatted code; line numbers are hidden from screen readers.
- **Keyboard:** The block takes focus, so arrows scroll it.

## Default

Pass the code as one string. It keeps its spacing and line breaks and scrolls sideways when a line is too long; nothing wraps and nothing is coloured.

```tsx
import { CodeBlock } from "@coditas-ai/sunset-ui"

export default function CodeBlockDefault() {
  return (
    <CodeBlock>
      {`{
  "id": "run_8f2c41",
  "status": "succeeded",
  "input": { "customer": "Acme Corp", "items": 3, "currency": "INR", "notes": "Deliver to the Pune warehouse before Friday" }
}`}
    </CodeBlock>
  )
}
```

#### CodeBlock

A block of code or JSON in the mono font, on a muted surface that scrolls sideways. No syntax colouring. `lineNumbers` adds a number column (from `startLine`), and `highlight` lights up a range of lines and scrolls it into view each time it changes (for a source view that follows the cursor elsewhere on the page).

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` | `string` | — | The code, as one string. Lines split on `\n`. |
| `highlight?` | `{ from: number; to?: number \| undefined; }` | `none` | Lines `from` to `to` (inclusive, in the same numbering as `startLine`; `to` defaults to `from`) get a tinted background. When it changes, the block scrolls (itself, never the page) to show it. |
| `lineNumbers?` | `boolean` | `false` | Shows a line number before each line. |
| `maxHeight?` | `string \| number` | — | The tallest the block grows (number = px, or any CSS length) before it scrolls down too. Default: as tall as the code. |
| `startLine?` | `number` | `1` | The number of the first line, when the block is part of a longer file. |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Line numbers and a highlighted range

`lineNumbers` numbers each line, from `startLine` when the block is part of a longer file. `highlight={{ from, to }}` tints those lines, and each time it changes the block scrolls to show them (the block only, never the page, and not on the first render). `maxHeight` caps the height so a long file scrolls down too. Click the buttons to move the range.

```tsx
"use client"

import { useState } from "react"
import { Button, CodeBlock, Stack } from "@coditas-ai/sunset-ui"

const SOURCE = `export async function quote(input) {
  const customer = await lookup(input.customerId)
  const [price, stock] = await Promise.all([
    pricing(input.items),
    inventory(input.items),
  ])
  if (!stock.ok) return { status: "waitlist" }
  return { status: "quoted", price, customer }
}`

const STEPS = [
  { label: "Look up", from: 13 },
  { label: "Price and stock", from: 14, to: 17 },
  { label: "Return", from: 18, to: 19 },
]

export default function CodeBlockLines() {
  const [lit, setLit] = useState(STEPS[1])
  return (
    <Stack gap={3}>
      <Stack direction="row" gap={2}>
        {STEPS.map((step) => (
          <Button key={step.label} size="small" variant={lit === step ? "default" : "secondary"} onClick={() => setLit(step)}>
            {step.label}
          </Button>
        ))}
      </Stack>
      <CodeBlock lineNumbers startLine={12} highlight={lit} maxHeight={160}>
        {SOURCE}
      </CodeBlock>
    </Stack>
  )
}
```


# ContactCard

A person's contact details in a card: avatar, name, role and company, email and phone, and an optional row of actions.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { ContactCard } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Plain content with `mailto:` and `tel:` links, and the actions you pass.
- **Keyboard:** Tab moves through the links and actions.

## Default

`name` gives the heading and the avatar's initials (`src` adds a picture). `role` and `company` share a line; `email` and `phone` are links. Everything but `name` is optional. Display only.

```tsx
import { ContactCard } from "@coditas-ai/sunset-ui"

export default function ContactCardDefault() {
  return (
    <ContactCard name="Asha Rao" role="Chief Technology Officer" company="Acme Corp" email="asha.rao@acme.example" phone="+91 98765 43210" />
  )
}
```

#### ContactCard

A person's contact details in a card: a 40px avatar, the name, the role and company, and the email and phone as links. Display only. Pass `Button`s (size small) as `actions` for a row at the bottom.

| Prop | Type | Default | Description |
|---|---|---|---|
| `actions?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A row of `Button`s at the bottom (use size small). |
| `as?` | `"div" \| "form" \| "section"` | `"div"` | The element it renders: `section` for a region of a page, `form` for a card that is a form (it then takes `onSubmit`). |
| `attention?` | `boolean` | `false` | Draws a 2px brand ring round the card, to call attention to it (a step to finish, a new result). |
| `company?` | `string` | `none` | Their company, after the role with a dot between. |
| `email?` | `string` | `none` | An email address, shown as a `mailto:` link. |
| `floating?` | `"bottom-right"` | `none` | `bottom-right` floats the card over the page, 24px from the screen's bottom-right corner, 340px wide (narrower on a small screen) and at most half the screen tall, scrolling inside when taller. For a panel that stays in view (issues, a chat). |
| `href?` | `string` | `none` | Makes the whole card a link: its CardTitle becomes the link (so the name read out is the title), stretched over the card, with a hover and a focus ring. Buttons and links inside the card still work on their own. |
| `name` | `string` | — | The person's name: shown as the heading, and the source of the avatar's initials. |
| `phone?` | `string` | `none` | A phone number, shown as a `tel:` link. |
| `size?` | `"default" \| "sm"` | `"default"` | `sm` tightens the card's spacing (16px instead of 24px) and shrinks the title text (16px instead of 24px). |
| `src?` | `string` | `none` | The avatar's picture URL. Without it, or if it fails to load, the initials show. |
| `surface?` | `"deep" \| "default"` | `"default"` | `deep` is a card with its own surface: one step darker than a normal card in dark, one step tinted in light. Text, badges and buttons inside follow it with no extra styling, and cards nested inside keep the normal surface. |
| `target?` | `string` | — | Where the link opens (with `href`), e.g. `"_blank"`. |
| `tone?` | `"destructive" \| "info" \| "success" \| "warning"` | `none` | Tints the card's background and outline for a state: `success`, `warning`, `info` or `destructive`. |
| `variant?` | `"default" \| "outline"` | `"default"` | `outline` is a card with a 1px border and no fill, blur or shadow: for grouping content inside another card (a day in an activity feed, a set of settings). It takes the colours of what it sits on. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Actions

`actions` adds a row of buttons at the bottom. Use size small buttons inside a card.

```tsx
import { Button, ContactCard } from "@coditas-ai/sunset-ui"

export default function ContactCardActions() {
  return (
    <ContactCard
      name="Dev Patel"
      role="Head of Procurement"
      company="Northwind"
      email="dev.patel@northwind.example"
      phone="+91 91234 56789"
      actions={
        <>
          <Button size="small">Message</Button>
          <Button size="small" variant="secondary">
            Schedule call
          </Button>
        </>
      }
    />
  )
}
```


# Data table

Small parts that sit on Table: toolbar, filters, sortable headers, selection, row actions and a pager. You keep the data and the state.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { DataTableFilterBar, DataTablePager, DataTableSelectionBar, DataTableToolbar, RowActions, SelectAllCheckbox, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `RowActions` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** `table`; sortable headers are buttons with `aria-sort`; row checkboxes are named.
- **Keyboard:** Tab moves through the header buttons, checkboxes and pager; Enter or Space sorts or selects.

## Default

A table with every part. Sorting, filtering, paging and selection are state in your page; the parts only show it and report changes. `selected` on a TableRow fills the row.

```tsx
"use client"

import * as React from "react"
import {
  Button,
  Checkbox,
  DataTableFilterBar,
  DataTablePager,
  DataTableSelectionBar,
  DataTableToolbar,
  DropdownMenuItem,
  Input,
  NativeSelect,
  NativeSelectOption,
  RowActions,
  SelectAllCheckbox,
  SortableTableHead,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHead,
  TableRow,
} from "@coditas-ai/sunset-ui"

type Sort = "none" | "asc" | "desc"

const names = ["Ada", "Grace", "Linus", "Margaret", "Dennis", "Barbara", "Alan", "Radia", "Ken", "Frances", "Tim", "Hedy"]
const roles = ["Engineer", "Designer", "Manager"]
const rows = Array.from({ length: 36 }, (_, i) => ({
  id: i + 1,
  name: `${names[i % names.length]} ${i < names.length ? "Lovelace" : "Hopper"}`,
  role: roles[i % roles.length],
  seats: ((i * 37) % 90) + 10,
}))

export default function DataTableDefault() {
  const [search, setSearch] = React.useState("")
  const [role, setRole] = React.useState("")
  const [sortKey, setSortKey] = React.useState<"name" | "seats">("name")
  const [sort, setSort] = React.useState<Sort>("none")
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(10)
  const [selected, setSelected] = React.useState<number[]>([])

  const filtered = rows.filter((r) => r.name.toLowerCase().includes(search.toLowerCase()) && (!role || r.role === role))
  const sorted =
    sort === "none"
      ? filtered
      : [...filtered].sort((a, b) => (sortKey === "name" ? a.name.localeCompare(b.name) : a.seats - b.seats) * (sort === "asc" ? 1 : -1))
  const visible = sorted.slice((page - 1) * pageSize, page * pageSize)
  const visibleIds = visible.map((r) => r.id)
  const selectedVisible = visibleIds.filter((id) => selected.includes(id)).length
  const activeFilters = (search ? 1 : 0) + (role ? 1 : 0)

  const sortBy = (key: "name" | "seats") => (next: Sort) => {
    setSortKey(key)
    setSort(next)
  }
  const filter = (apply: () => void) => {
    apply()
    setPage(1)
    setSelected([])
  }

  return (
    <>
      <DataTableToolbar actions={<Button>Invite</Button>}>
        <Input
          aria-label="Search people"
          placeholder="Search people"
          value={search}
          onChange={(e) => filter(() => setSearch(e.target.value))}
        />
      </DataTableToolbar>
      <DataTableFilterBar
        activeCount={activeFilters}
        onClear={() => filter(() => { setSearch(""); setRole("") })}
      >
        <NativeSelect aria-label="Role" value={role} onChange={(e) => filter(() => setRole(e.target.value))}>
          <NativeSelectOption value="">All roles</NativeSelectOption>
          {roles.map((r) => <NativeSelectOption key={r} value={r}>{r}</NativeSelectOption>)}
        </NativeSelect>
      </DataTableFilterBar>
      <DataTableSelectionBar count={selected.length}>
        <Button size="small" variant="secondary" onClick={() => setSelected([])}>Clear selection</Button>
      </DataTableSelectionBar>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <SelectAllCheckbox
                selectedCount={selectedVisible}
                total={visible.length}
                onSelectAllChange={(all) =>
                  setSelected((s) => (all ? [...new Set([...s, ...visibleIds])] : s.filter((id) => !visibleIds.includes(id))))
                }
              />
            </TableHead>
            <SortableTableHead sort={sortKey === "name" ? sort : "none"} onSortChange={sortBy("name")}>Name</SortableTableHead>
            <TableHead>Role</TableHead>
            <SortableTableHead align="numeric" sort={sortKey === "seats" ? sort : "none"} onSortChange={sortBy("seats")}>Seats</SortableTableHead>
            <TableHead align="right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.map((r) => (
            <TableRow key={r.id} selected={selected.includes(r.id)}>
              <TableCell>
                <Checkbox
                  aria-label={`Select ${r.name}`}
                  checked={selected.includes(r.id)}
                  onCheckedChange={(on) => setSelected((s) => (on === true ? [...s, r.id] : s.filter((id) => id !== r.id)))}
                />
              </TableCell>
              <TableCell>{r.name}</TableCell>
              <TableCell>{r.role}</TableCell>
              <TableCell align="numeric">{r.seats}</TableCell>
              <TableCell align="right">
                <RowActions label={`Actions for ${r.name}`}>
                  <DropdownMenuItem>Edit</DropdownMenuItem>
                  <DropdownMenuItem>Remove</DropdownMenuItem>
                </RowActions>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <DataTablePager
        page={page}
        pageSize={pageSize}
        total={sorted.length}
        onPageChange={setPage}
        onPageSizeChange={(n) => { setPageSize(n); setPage(1) }}
      />
    </>
  )
}
```

#### DataTableFilterBar

| Prop | Type | Default | Description |
|---|---|---|---|
| `activeCount?` | `number` | `0` | How many filters are set. The clear action shows it ("Clear filters (2)") and appears only above zero. |
| `onClear?` | `() => void` | — | Called when "Clear filters" is pressed. Without it the action is not shown. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DataTablePager

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | `false` | Insets the pager from the table's edges, level with the cells' text. |
| `label?` | `string` | — | What the rows are, after the range: `label="vendors"` shows "1–25 of 140 vendors". Default: none ("1–25 of 140"). |
| `onPageChange` | `(page: number) => void` | — | Called with the new page (from 1) when previous or next is pressed. |
| `onPageSizeChange?` | `(pageSize: number) => void` | — | Called with the new size when a rows-per-page option is picked. Without it the rows-per-page select is not shown. Going back to page 1 is yours to do. |
| `page` | `number` | — | The current page, counting from 1. |
| `pageNumbers?` | `boolean` | `false` | Numbered page buttons between previous and next, with "…" for the pages in between, so a user can jump to a page. |
| `pageSize` | `number` | — | Rows per page. |
| `pageSizeOptions?` | `number[]` | `[10, 25, 50]` | The rows-per-page choices; any sizes, 5 included. |
| `total` | `number` | — | Rows in all, across pages. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DataTableSelectionBar

| Prop | Type | Default | Description |
|---|---|---|---|
| `count` | `number` | — | How many rows are selected. The bar shows only above zero. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DataTableToolbar

| Prop | Type | Default | Description |
|---|---|---|---|
| `actions?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | Controls on the right: buttons, a menu. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### RowActions

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | The menu's items: DropdownMenuItem, DropdownMenuSeparator. |
| `label?` | `string` | `"Row actions"` | The accessible name of the trigger button. |

#### SelectAllCheckbox

| Prop | Type | Default | Description |
|---|---|---|---|
| `onSelectAllChange` | `(selectAll: boolean) => void` | — | Called with `true` to select every row, `false` to clear the selection. |
| `selectedCount` | `number` | — | How many rows are selected now. Shows checked when it equals `total`, a dash when it is between. |
| `total` | `number` | — | How many rows can be selected. |
| `required?` | `boolean` | — | — |
| … | | | Plus 287 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SortableTableHead

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `"center" \| "left" \| "numeric" \| "right"` | `"left"` | Text alignment: `left`, `center`, `right`, or `numeric` (right, with figures of equal width). |
| `maxWidth?` | `Length` | `none` | The cell's maximum width (number = px, or any CSS length). With `truncate`, longer text ends in "…". |
| `minWidth?` | `Length` | `none` | The column's minimum width (number = px, or any CSS length), e.g. so names don't wrap into a narrow column. |
| `onSortChange?` | `(sort: SortDirection) => void` | — | Called with the next direction when the header is pressed: none, then asc, then desc, then none again. |
| `sort?` | `SortDirection` | `"none"` | The column's current sort: `none`, `asc` or `desc`. You keep it in state; the header only shows it. |
| `truncate?` | `boolean` | `false` | Cuts text that doesn't fit to one line ending in "…". Needs a `width` or `maxWidth`. |
| `width?` | `Length` | — | The column's width (number = px, or any CSS length). Set it on the header cell; the rest of the column follows. Default: sized to content. |
| … | | | Plus 282 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Pager

`label` names the rows after the range (“11–15 of 140 vendors”). `pageNumbers` adds numbered pages, with … for the pages between. `inset` lines the pager up with the cells' text. `pageSizeOptions` takes any sizes, 5 included.

```tsx
"use client"

import * as React from "react"
import { DataTablePager } from "@coditas-ai/sunset-ui"

export default function DataTablePagerPreview() {
  const [page, setPage] = React.useState(3)
  const [pageSize, setPageSize] = React.useState(5)
  return (
    <DataTablePager
      page={page}
      pageSize={pageSize}
      total={140}
      label="vendors"
      pageNumbers
      inset
      pageSizeOptions={[5, 10, 25]}
      onPageChange={setPage}
      onPageSizeChange={(size) => {
        setPageSize(size)
        setPage(1)
      }}
    />
  )
}
```


# DescriptionList

Label and value pairs as a definition list, with a closing total row.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { DescriptionItem, DescriptionList } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `dl` of `dt`/`dd` pairs.
- **Keyboard:** None.

## Default

Each `DescriptionItem` takes a `label` and its value as children. `horizontal` (the default) puts the label in a 160px column beside the value.

```tsx
import { DescriptionItem, DescriptionList } from "@coditas-ai/sunset-ui"

export default function DescriptionListDefault() {
  return (
    <DescriptionList>
      <DescriptionItem label="Client">Northwind Traders</DescriptionItem>
      <DescriptionItem label="Owner">Priya Shah</DescriptionItem>
      <DescriptionItem label="Start date">3 March 2026</DescriptionItem>
      <DescriptionItem label="Status">In progress</DescriptionItem>
    </DescriptionList>
  )
}
```

#### DescriptionItem

One label and its value. The label is the `label` prop, the value is the children.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` | `ReactNode` | — | The value. |
| `label` | `ReactNode` | — | What the value is. Muted, in the label column. |
| `muted?` | `boolean` | `false` | Sets the value in the muted colour, for an empty or secondary value ("Not set"). |
| `summary?` | `boolean` | `false` | Makes this the closing row, such as a total: a line above it and the label and value in bold. Put it last. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DescriptionList

Label and value pairs as a `<dl>`: an order's details, a record's fields. Fill it with `DescriptionItem`s.

| Prop | Type | Default | Description |
|---|---|---|---|
| `columns?` | `1 \| 2 \| 3` | `1` | Items side by side in 2 or 3 columns, from 40rem wide (3 from 64rem); one column below. |
| `dividers?` | `boolean` | `false` | A line between the items. |
| `layout?` | `"horizontal" \| "split" \| "stacked"` | `"horizontal"` | `horizontal` puts each label (fixed width) beside its value; `stacked` puts the value under its label; `split` puts the label at the left and the value at the right of one row. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Stacked

`layout="stacked"` puts each value under its label, for narrow places.

```tsx
import { DescriptionItem, DescriptionList } from "@coditas-ai/sunset-ui"

export default function DescriptionListStacked() {
  return (
    <DescriptionList layout="stacked">
      <DescriptionItem label="Client">Northwind Traders</DescriptionItem>
      <DescriptionItem label="Owner">Priya Shah</DescriptionItem>
      <DescriptionItem label="Start date">3 March 2026</DescriptionItem>
    </DescriptionList>
  )
}
```

## Summary

`summary` on the last item makes it the closing row, such as a total: a line above it and bold text.

```tsx
import { DescriptionItem, DescriptionList } from "@coditas-ai/sunset-ui"

export default function DescriptionListSummary() {
  return (
    <DescriptionList>
      <DescriptionItem label="Design">$4,200</DescriptionItem>
      <DescriptionItem label="Development">$11,800</DescriptionItem>
      <DescriptionItem label="Tax">$1,600</DescriptionItem>
      <DescriptionItem label="Total" summary>$17,600</DescriptionItem>
    </DescriptionList>
  )
}
```

## Split rows, columns and dividers

`layout="split"` puts the label at the left and the value at the right of one row. `columns` sets 2 or 3 columns from 40rem wide (3 from 64rem). `dividers` draws a line between items. `muted` on DescriptionItem sets an empty or secondary value in the muted colour.

```tsx
import { DescriptionItem, DescriptionList } from "@coditas-ai/sunset-ui"

export default function DescriptionListSplit() {
  return (
    <DescriptionList layout="split" columns={2} dividers>
      <DescriptionItem label="Plan">Team</DescriptionItem>
      <DescriptionItem label="Seats">12 of 15</DescriptionItem>
      <DescriptionItem label="Billing">Yearly</DescriptionItem>
      <DescriptionItem label="Tax ID" muted>Not set</DescriptionItem>
    </DescriptionList>
  )
}
```


# EntityHeader

The top of a page about one thing: a picture, a name, a line of detail, figures and actions.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { EntityHeader } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A heading for the entity, with its meta and actions.
- **Keyboard:** Tab moves through the actions.

## Default

Pass an `Avatar` as `media`, a `title`, a `meta` line, `stats` as label and value pairs, and `Button`s as `actions`. Every slot but `title` is optional.

```tsx
import { Avatar, AvatarFallback, Button, EntityHeader } from "@coditas-ai/sunset-ui"

export default function EntityHeaderDefault() {
  return (
    <EntityHeader
      media={
        <Avatar size="lg" shape="square">
          <AvatarFallback>AC</AvatarFallback>
        </Avatar>
      }
      title="Acme Corp"
      meta="Customer since 2024 · Pune"
      stats={[
        { label: "Plan", value: "Enterprise" },
        { label: "Seats", value: "240" },
        { label: "Renews", value: "1 Mar 2027" },
      ]}
      actions={
        <>
          <Button variant="secondary">Edit</Button>
          <Button>Contact</Button>
        </>
      }
    />
  )
}
```

#### EntityHeader

| Prop | Type | Default | Description |
|---|---|---|---|
| `actions?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | Buttons on the right, such as a `Button`: at the end of the breadcrumb row when there is a `breadcrumb`, otherwise beside the title. They drop to the next line when the row is too narrow. |
| `badge?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | A `Badge` next to the title, such as a status. |
| `breadcrumb?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | A row above everything else, such as a `Breadcrumb`. |
| `media?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | The picture: an `Avatar` or a logo. |
| `meta?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | One line under the title, such as a type, an owner or a date. |
| `stats?` | `{ label: ReactNode; value: ReactNode; hint?: ReactNode; }[]` | — | A row of figures under the title, each a `label` over a `value`, with an optional `hint` under the value. |
| `surface?` | `"dark" \| "default"` | `"default"` | `dark` is for a header on a dark surface (an inverted band or hero) in either theme: the title, meta and figures use the light text colours. It paints no background of its own, and the `badge` and `actions` you pass keep their own colours. |
| `title` | `ReactNode` | — | The entity's name, rendered as the page's `h1`. |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Hero card

Pass a `Breadcrumb` as `breadcrumb` for a row above the title, and a `badge` next to it. With a breadcrumb, the `actions` sit at the right end of the breadcrumb row. Put the header inside a `Card` for one hero card: the breadcrumb, the title and the figures share one surface.

```tsx
import {
  Avatar,
  AvatarFallback,
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Card,
  CardContent,
  EntityHeader,
} from "@coditas-ai/sunset-ui"

export default function EntityHeaderHero() {
  return (
    <Card>
      <CardContent>
        <EntityHeader
          breadcrumb={
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="#">Companies</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Acme Corp</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          }
          media={
            <Avatar size="lg" shape="square">
              <AvatarFallback>AC</AvatarFallback>
            </Avatar>
          }
          title="Acme Corp"
          badge={<Badge variant="success">Active</Badge>}
          meta="Customer since 2024 · Pune"
          stats={[
            { label: "Plan", value: "Enterprise" },
            { label: "Seats", value: "240" },
            { label: "Renews", value: "1 Mar 2027" },
          ]}
          actions={
            <>
              <Button variant="secondary">Edit</Button>
              <Button>Contact</Button>
            </>
          }
        />
      </CardContent>
    </Card>
  )
}
```

## On a dark surface

`surface="dark"` is for a header on a dark band or hero, in either theme: the title, meta and figures switch to the light text colours. It paints no background; the `badge` and `actions` you pass keep their own colours.

```tsx
import { Avatar, AvatarFallback, Badge, Button, EntityHeader } from "@coditas-ai/sunset-ui"

export default function EntityHeaderDark() {
  return (
    <EntityHeader
      surface="dark"
      media={
        <Avatar size="lg" shape="square">
          <AvatarFallback>AC</AvatarFallback>
        </Avatar>
      }
      title="Acme Corp"
      badge={<Badge variant="success">Active</Badge>}
      meta="Customer since 2024 · Pune"
      stats={[
        { label: "Plan", value: "Enterprise" },
        { label: "Seats", value: "240" },
        { label: "Renews", value: "1 Mar 2027" },
      ]}
      actions={<Button>Contact</Button>}
    />
  )
}
```


# EventCalendar

A schedule: a month grid with event pills, or a week against an hour axis.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { EventCalendar, EventCalendarEvent, EventCalendarTone, EventCalendarView } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Month: a `grid` of days; week and day: day headers and event buttons. Events are named by their visible text.
- **Keyboard:** Arrows move by day and week; PageUp/PageDown by month; Home/End to the week's ends; Enter selects the day; Tab reaches the events.

## Month

Each day lists its events as pills (start time and title), coloured by `tone`: `info` (the default), `success`, `warning`, `violet`, `gold`, `orange`, `teal` or `pink`. Give events of one kind the same tone. After three pills a "+N more" link calls `onDaySelect`, as clicking a day does; `selectedDate` marks the day the app has selected. Arrow keys move between days (Page Up and Page Down by month, Home and End to the ends of the week), and the header holds Today, previous/next and the Month/Week switch. Events are `{ id, title, start, end, tone? }` with local `"YYYY-MM-DDTHH:mm"` times; pass `today` in docs and tests so the calendar never changes.

```tsx
"use client"

import * as React from "react"
import { EventCalendar } from "@coditas-ai/sunset-ui"

const events = [
  { id: "1", title: "React fundamentals", start: "2026-12-01T10:00", end: "2026-12-01T12:00", tone: "info" as const },
  { id: "2", title: "Design review", start: "2026-12-02T09:30", end: "2026-12-02T10:30", tone: "violet" as const },
  { id: "3", title: "React fundamentals", start: "2026-12-03T10:00", end: "2026-12-03T12:00", tone: "info" as const },
  { id: "4", title: "Leadership circle", start: "2026-12-03T13:00", end: "2026-12-03T14:00", tone: "teal" as const },
  { id: "5", title: "Security basics", start: "2026-12-03T15:00", end: "2026-12-03T16:00", tone: "orange" as const },
  { id: "6", title: "Mentor hour", start: "2026-12-03T17:00", end: "2026-12-03T18:00", tone: "pink" as const },
  { id: "7", title: "Quarterly demo", start: "2026-12-09T11:00", end: "2026-12-09T12:30", tone: "gold" as const },
  { id: "8", title: "Security basics", start: "2026-12-15T15:00", end: "2026-12-15T16:00", tone: "orange" as const },
  { id: "9", title: "Leadership circle", start: "2026-12-17T13:00", end: "2026-12-17T14:00", tone: "teal" as const },
]

export default function EventCalendarMonth() {
  const [selected, setSelected] = React.useState<string | null>("2026-12-03")
  return (
    <EventCalendar
      events={events}
      today="2026-12-02"
      defaultDate="2026-12-02"
      selectedDate={selected}
      onDaySelect={(day) => setSelected(day === selected ? null : day)}
    />
  )
}
```

#### EventCalendar

A schedule: a month grid where each day lists its events as tone-coloured pills (three, then "+N more"), or a week of seven days against an hour axis with events placed by time and overlapping events side by side. A header holds Today, previous/next, the range on show and a Month/Week switch. Arrow keys move between days. The app passes the events; it can control the view and the date or leave them to the calendar.

| Prop | Type | Default | Description |
|---|---|---|---|
| `date?` | `string` | — | The day the calendar is on (`"YYYY-MM-DD"`), when the app controls it. Its month or week is shown, and it holds the keyboard's place. |
| `defaultDate?` | `string` | `today` | The first day when the calendar controls it. |
| `defaultView?` | `EventCalendarView` | `"month"` | The first view when the calendar controls it. |
| `events` | `EventCalendarEvent[]` | — | The events to show. Pass the ones for the range on show (or more); each sits on its start day. |
| `loading?` | `boolean` | `false` | Shows a spinner beside the range while the app fetches events. |
| `onDateChange?` | `(date: string) => void` | — | Called with the new day (`"YYYY-MM-DD"`) when arrows, the header's previous/next or Today move it. Fetch the new range's events here. |
| `onDaySelect?` | `(date: string) => void` | — | Called with a day (`"YYYY-MM-DD"`) when it is clicked, or its "+N more" is. |
| `onEventClick?` | `(event: EventCalendarEvent) => void` | — | Called with an event when its pill or block is clicked. |
| `onViewChange?` | `(view: EventCalendarView) => void` | — | Called with the new view when the Month/Week/Day switch is used. |
| `selectedDate?` | `string` | — | The day shown as selected (`"YYYY-MM-DD"`). The app sets it, usually from `onDaySelect`. |
| `selectedEventId?` | `string` | — | The event shown as selected (a ring), by `id`. |
| `today?` | `string` | — | The day that counts as today (`"YYYY-MM-DD"`). Pass one in docs and tests so the calendar never changes. Default: the browser's date. |
| `view?` | `EventCalendarView` | — | The view, when the app controls it. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### EventCalendarEvent

One event on the calendar.

```ts
{ id: string; title: string; start: string; end: string; tone?: EventCalendarTone | undefined; }
```

#### EventCalendarTone

An event's colour: one of Sunset's tinted tones.

```ts
"gold" | "info" | "orange" | "pink" | "success" | "teal" | "violet" | "warning"
```

#### EventCalendarView

`month` is a grid of days with event pills; `week` is seven days against an hour axis; `day` is one day against it.

```ts
"day" | "month" | "week"
```

## Week

`view="week"` shows Monday to Sunday against an hour axis from 7 AM to 10 PM. Each event is a block placed by its start and end; events that overlap sit side by side. Clicking a block calls `onEventClick`; `selectedEventId` rings it. `view`/`onViewChange` and `date`/`onDateChange` control the calendar from the app (fetch the new range's events in `onDateChange`); `defaultView` and `defaultDate` leave it to the calendar. `loading` shows a spinner beside the range.

```tsx
"use client"

import * as React from "react"
import { EventCalendar } from "@coditas-ai/sunset-ui"

const events = [
  { id: "1", title: "React fundamentals", start: "2026-12-01T09:00", end: "2026-12-01T11:00", tone: "info" as const },
  { id: "2", title: "Design review", start: "2026-12-02T09:30", end: "2026-12-02T10:30", tone: "violet" as const },
  { id: "3", title: "Leadership circle", start: "2026-12-02T10:00", end: "2026-12-02T11:30", tone: "teal" as const },
  { id: "4", title: "Mentor hour", start: "2026-12-02T10:30", end: "2026-12-02T11:00", tone: "pink" as const },
  { id: "5", title: "Security basics", start: "2026-12-03T14:00", end: "2026-12-03T15:30", tone: "orange" as const },
  { id: "6", title: "Quarterly demo", start: "2026-12-04T11:00", end: "2026-12-04T12:30", tone: "gold" as const },
]

export default function EventCalendarWeek() {
  const [picked, setPicked] = React.useState<string | null>(null)
  return (
    <EventCalendar
      events={events}
      today="2026-12-02"
      defaultDate="2026-12-02"
      defaultView="week"
      selectedEventId={picked}
      onEventClick={(event) => setPicked(event.id)}
    />
  )
}
```

## Day

`view="day"` (or Day in the switch) shows one day against the hour axis. It has no minimum width, so it fits a phone; the arrows move a day at a time.

```tsx
"use client"

import { EventCalendar } from "@coditas-ai/sunset-ui"

const events = [
  { id: "1", title: "Design review", start: "2026-12-02T09:30", end: "2026-12-02T10:30", tone: "violet" as const },
  { id: "2", title: "Leadership circle", start: "2026-12-02T10:00", end: "2026-12-02T11:30", tone: "teal" as const },
  { id: "3", title: "Security basics", start: "2026-12-02T14:00", end: "2026-12-02T15:30", tone: "orange" as const },
]

export default function EventCalendarDay() {
  return <EventCalendar events={events} today="2026-12-02" defaultDate="2026-12-02" defaultView="day" />
}
```


# FlowDiagram

A workflow body drawn as a graph: steps in sequence, parallel fans, branches, loops and try/catch, with each step's run status. Plus a one-line mini for a list row.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { FlowDiagram, FlowDiagramMini, Flow, FlowNode, FlowStatus } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A list of steps; FlowDiagramMini is an `img` named by its `aria-label`.
- **Keyboard:** Clickable steps are buttons: Tab and Enter.
- **Notes:** Give FlowDiagramMini an `aria-label` that says the flow in words.

## Default

`flow` is a list of nodes run top to bottom, each with an `id` and a `kind`. A `step` is a box with a `label`, an optional mono `description`, `meta` at the right (a duration, a line) and `badges`; its `status` (`pending`, `running`, `success`, `failed` or `skipped`) colours the bar at its left, and a failed step gets a red ring, a skipped one fades. `quiet` makes it a small plain code step; `flagged` adds a dashed warning outline. A `terminal` is a start or end pill. A `parallel` fans its `branches` into columns between two rails (`label`, `joinLabel`; `fanOut` for a fan over a run-time list, drawn once and stacked). A `branch` splits into labelled `arms`; when one is `taken`, the others dim. A `loop` boxes its `body` under a `label`, and a `try` draws its `body`, then its `catch` on a dashed connector (`catchLabel`) and its `finally`. Groups nest to any depth. `empty` is shown when `flow` has no nodes. No graph library: it lays itself out and fills its container's width.

```tsx
import { Badge, FlowDiagram } from "@coditas-ai/sunset-ui"

export default function FlowDiagramDefault() {
  return (
    <FlowDiagram
      flow={[
        { kind: "terminal", id: "in", label: "input" },
        { kind: "step", id: "lookup", label: "lookup", description: "customer(input.customerId)", meta: "0.4s", status: "success" },
        {
          kind: "parallel",
          id: "fan",
          joinLabel: "waits for every one",
          branches: [
            [{ kind: "step", id: "pricing", label: "pricing", meta: "1.8s", status: "success" }],
            [{ kind: "step", id: "inventory", label: "inventory", meta: "2.1s", status: "failed", badges: <Badge variant="warning">retried</Badge> }],
          ],
        },
        {
          kind: "branch",
          id: "stock",
          label: "stock.ok",
          arms: [
            { label: "then", flow: [{ kind: "step", id: "quote", label: "quote", status: "skipped" }] },
            { label: "else", flow: [{ kind: "step", id: "waitlist", label: "waitlist", status: "running" }], taken: true },
          ],
        },
        {
          kind: "loop",
          id: "each",
          label: "once per item",
          detail: "input.items",
          body: [{ kind: "step", id: "reserve", label: "reserve", status: "pending" }],
        },
        {
          kind: "try",
          id: "send",
          body: [{ kind: "step", id: "email", label: "email", status: "pending" }],
          catch: [{ kind: "step", id: "log", label: "log.warn(err)", quiet: true }],
          catchLabel: "if it throws · err",
        },
        { kind: "terminal", id: "out", label: "returns", detail: "{ status, price }" },
      ]}
    />
  )
}
```

#### FlowDiagram

A workflow body drawn as a graph, from a nested list of nodes: steps run top to bottom, a `parallel` fans out into columns and joins again, a `branch` splits into labelled arms, a `loop` and a `try` box their bodies. Each step shows its run `status` as a coloured bar. Lays itself out (no graph library); it fills its container's width.

| Prop | Type | Default | Description |
|---|---|---|---|
| `empty?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | Shown instead of the diagram when `flow` is empty. Default: "Nothing to draw." |
| `flow` | `Flow` | — | The body, as a sequence of nodes (see `FlowNode`). |
| `onNodeClick?` | `(id: string) => void` | `none` | Makes every step a button that calls this with its id. |
| `onNodeHover?` | `(id: string \| undefined) => void` | `none` | Called with a step's id when the pointer (or focus) enters it, and with `undefined` when it leaves. |
| `selected?` | `string` | `none` | The id of the step drawn as selected (a 2px primary ring). |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### Flow

A sequence: nodes that run one after another, drawn top to bottom.

```ts
FlowNode[]
```

#### FlowNode

One node of a `FlowDiagram`. A `step` is a box; a `terminal` is a start or end pill; `parallel`, `branch`, `loop` and `try` hold sequences of their own, so the whole body is one nested tree.

```ts
{ kind: "step"; id: string; label: ReactNode; description?: ReactNode; meta?: ReactNode; badges?: ReactNode; status?: FlowStatus | undefined; quiet?: boolean | undefined; flagged?: boolean | undefined; } | { kind: "terminal"; id: string; label: ReactNode; detail?: ReactNode; } | { kind: "parallel"; id: string; label?: ReactNode; joinLabel?: ReactNode; branches: Flow[]; fanOut?: ReactNode; } | { kind: "branch"; id: string; label: ReactNode; joinLabel?: ReactNode; arms: { label: ReactNode; flow: Flow; taken?: boolean | undefined; }[]; } | { kind: "loop"; id: string; label: ReactNode; detail?: ReactNode; badge?: ReactNode; body: Flow; } | { kind: "try"; id: string; body: Flow; catch?: Flow | undefined; catchLabel?: ReactNode; finally?: Flow | undefined; finallyLabel?: ReactNode; }
```

#### FlowStatus

A node's run status: `pending` (not run yet), `running`, `success`, `failed` or `skipped`.

```ts
"failed" | "pending" | "running" | "skipped" | "success"
```

## Hover and click

`onNodeHover` is called with a step's id when the pointer or focus enters it and `undefined` when it leaves; `onNodeClick` makes each step a button; `selected` rings one step in primary. Here hovering a step lights its lines in a `CodeBlock`, and clicking selects it.

```tsx
"use client"

import { useState } from "react"
import { CodeBlock, FlowDiagram, Stack } from "@coditas-ai/sunset-ui"

const SOURCE = `export async function quote(input) {
  const customer = await lookup(input.customerId)
  const [price, stock] = await Promise.all([
    pricing(input.items),
    inventory(input.items),
  ])
  return { customer, price, stock }
}`

// Each step's lines in the file.
const LINES: Record<string, { from: number; to?: number }> = {
  lookup: { from: 2 },
  pricing: { from: 4 },
  inventory: { from: 5 },
}

export default function FlowDiagramSource() {
  const [hovered, setHovered] = useState<string>()
  const [selected, setSelected] = useState<string>()
  return (
    <Stack direction="row" align="start" gap={4}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <FlowDiagram
          selected={selected}
          onNodeHover={setHovered}
          onNodeClick={(id) => setSelected(selected === id ? undefined : id)}
          flow={[
            { kind: "step", id: "lookup", label: "lookup", meta: "L2", status: "success" },
            {
              kind: "parallel",
              id: "fan",
              branches: [
                [{ kind: "step", id: "pricing", label: "pricing", meta: "L4", status: "success" }],
                [{ kind: "step", id: "inventory", label: "inventory", meta: "L5", status: "running" }],
              ],
            },
            { kind: "terminal", id: "out", label: "returns" },
          ]}
        />
      </div>
      <div style={{ width: "22.5rem" }}>
        <CodeBlock lineNumbers highlight={hovered ? LINES[hovered] : undefined}>
          {SOURCE}
        </CodeBlock>
        <p style={{ margin: "var(--sunset-space-2) 0 0", fontSize: "0.75rem", color: "var(--sunset-muted-foreground)" }}>Selected: {selected ?? "none"}</p>
      </div>
    </Stack>
  )
}
```

## Mini

`FlowDiagramMini` takes the same `flow` and draws it on one line for a list row: a dot per step in its status colour (primary without one), stacked dots for a parallel fan, ringed dots for a branch's arms, a circle for a loop. Give it an `aria-label` that says what it shows.

```tsx
import { FlowDiagramMini, Stack } from "@coditas-ai/sunset-ui"

export default function FlowDiagramMiniPreview() {
  return (
    <>
      <Stack direction="row" align="center" justify="between" gap={0}>
        <span>quote</span>
        <FlowDiagramMini
          aria-label="lookup, then pricing and inventory together, then a branch"
          flow={[
            { kind: "step", id: "a", label: "lookup", status: "success" },
            {
              kind: "parallel",
              id: "b",
              branches: [
                [{ kind: "step", id: "c", label: "pricing", status: "success" }],
                [{ kind: "step", id: "d", label: "inventory", status: "failed" }],
              ],
            },
            {
              kind: "branch",
              id: "e",
              label: "stock.ok",
              arms: [
                { label: "then", flow: [{ kind: "step", id: "f", label: "quote" }] },
                { label: "else", flow: [] },
              ],
            },
          ]}
        />
      </Stack>
      <Stack direction="row" align="center" justify="between" gap={0}>
        <span>inbound</span>
        <FlowDiagramMini
          aria-label="classify, then a loop, then a reply"
          flow={[
            { kind: "step", id: "a", label: "classify", status: "running" },
            { kind: "loop", id: "b", label: "once per item", body: [{ kind: "step", id: "c", label: "route" }] },
            { kind: "step", id: "d", label: "reply", status: "pending" },
          ]}
        />
      </Stack>
    </>
  )
}
```

#### FlowDiagramMini

The same body on one line, for a list row: a dot per step in its status colour, stacked dots for a parallel fan, ringed dots for a branch's arms, a circle for a loop. Enough to tell workflows apart at a glance.

| Prop | Type | Default | Description |
|---|---|---|---|
| `flow` | `Flow` | — | The same nodes as `FlowDiagram` takes. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# GoalCard

A goal and its progress: a title with an icon chip, the current figure out of the target, a ticked bar and a status line.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { GoalCard } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A card with a heading and a `progressbar` named by the goal's title.
- **Keyboard:** None of its own.

## Default

`current` and `target` are numbers: the figure shows `current` of `target` (with an optional `unit`) and the ticked bar fills to match. `status` is the line under the bar. Display only: nothing is computed.

```tsx
import { TargetIcon } from "@phosphor-icons/react/ssr"
import { GoalCard } from "@coditas-ai/sunset-ui"

export default function GoalCardDefault() {
  return (
    <GoalCard title="Quarterly deals" icon={<TargetIcon weight="duotone" />} current={14} target={20} unit="deals" status="On track, 12 days left" />
  )
}
```

#### GoalCard

A goal and how far along it is: a title with an icon chip, the current figure out of the target, a ticked Progress bar and a status line. Display only: pass the numbers in, nothing is computed here.

| Prop | Type | Default | Description |
|---|---|---|---|
| `as?` | `"div" \| "form" \| "section"` | `"div"` | The element it renders: `section` for a region of a page, `form` for a card that is a form (it then takes `onSubmit`). |
| `attention?` | `boolean` | `false` | Draws a 2px brand ring round the card, to call attention to it (a step to finish, a new result). |
| `current` | `number` | — | How far along: the large figure, and the bar's value. |
| `floating?` | `"bottom-right"` | `none` | `bottom-right` floats the card over the page, 24px from the screen's bottom-right corner, 340px wide (narrower on a small screen) and at most half the screen tall, scrolling inside when taller. For a panel that stays in view (issues, a chat). |
| `icon` | `ReactNode` | — | The icon in the title's 32px chip. |
| `size?` | `"default" \| "sm"` | `"default"` | `sm` tightens the card's spacing (16px instead of 24px) and shrinks the title text (16px instead of 24px). |
| `status?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | The line under the bar, such as "On track, 12 days left". |
| `surface?` | `"deep" \| "default"` | `"default"` | `deep` is a card with its own surface: one step darker than a normal card in dark, one step tinted in light. Text, badges and buttons inside follow it with no extra styling, and cards nested inside keep the normal surface. |
| `target` | `number` | — | The goal: shown as "of {target}", and the bar's full length. |
| `title` | `string` | — | The goal's name, in the card's title style. |
| `tone?` | `"destructive" \| "info" \| "success" \| "warning"` | — | Tints the card's background and outline for a state: `success`, `warning`, `info` or `destructive`. Default: none. Colours the bar: `neutral`, or a state: `success`, `warning`, `info` or `destructive`. Default: the primary colour. |
| `unit?` | `string` | `none` | A word after the target, such as `"hrs"` or `"deals"`. |
| `variant?` | `"default" \| "outline"` | `"default"` | `outline` is a card with a 1px border and no fill, blur or shadow: for grouping content inside another card (a day in an activity feed, a set of settings). It takes the colours of what it sits on. |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Tone

`tone` colours the bar: `success` for a goal that is met, `warning` or `destructive` for one at risk.

```tsx
import { FlagIcon } from "@phosphor-icons/react/ssr"
import { GoalCard } from "@coditas-ai/sunset-ui"

export default function GoalCardTone() {
  return (
    <>
      <GoalCard title="Training hours" icon={<FlagIcon weight="duotone" />} current={40} target={40} unit="hrs" tone="success" status="Goal met" />
      <GoalCard title="Support backlog" icon={<FlagIcon weight="duotone" />} current={12} target={50} unit="tickets" tone="destructive" status="Behind, 3 days left" />
    </>
  )
}
```


# Kbd

Shows a keyboard key or shortcut.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Kbd, KbdGroup } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `kbd` text.
- **Keyboard:** None.

## Default

Keys combine in a group.

```tsx
import { Kbd, KbdGroup } from "@coditas-ai/sunset-ui"

export default function KbdDefault() {
  return (
    <p style={{ margin: 0 }}>
      Press{" "}
      <KbdGroup>
        <Kbd>⌘</Kbd>
        <Kbd>K</Kbd>
      </KbdGroup>{" "}
      to search, or <Kbd>Esc</Kbd> to close.
    </p>
  )
}
```

#### Kbd

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### KbdGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Marker

An inline label with an icon, for status or category.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Marker, MarkerContent, MarkerIcon } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Plain content (no interactive role).
- **Keyboard:** None: nothing to operate.

## Default

With `href` it's a link.

```tsx
import { CheckCircleIcon, TagIcon } from "@phosphor-icons/react/ssr"
import { Marker, MarkerContent, MarkerIcon, Stack } from "@coditas-ai/sunset-ui"

export default function MarkerDefault() {
  return (
    <Stack direction="row" align="center" wrap gap={4}>
      <Marker>
        <MarkerIcon><CheckCircleIcon weight="duotone" /></MarkerIcon>
        <MarkerContent>Deployed</MarkerContent>
      </Marker>
      <Marker variant="border">
        <MarkerIcon><TagIcon weight="duotone" /></MarkerIcon>
        <MarkerContent>Design</MarkerContent>
      </Marker>
      <Marker variant="separator">
        <MarkerContent>Separator</MarkerContent>
      </Marker>
      <Marker href="#tag">
        <MarkerContent>A link</MarkerContent>
      </Marker>
    </Stack>
  )
}
```

#### Marker

| Prop | Type | Default | Description |
|---|---|---|---|
| `href?` | `string` | — | Render an `<a>` instead of a `<div>`, e.g. for a clickable Marker row. |
| `target?` | `string` | — | Where to open the link (e.g. `"_blank"`). Only meaningful together with `href`. |
| `variant?` | `"border" \| "default" \| "separator"` | `"default"` | `default` is a plain muted row; `separator` draws a line on each side with the content centred (e.g. a date divider in a chat); `border` adds a bottom border. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MarkerContent

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MarkerIcon

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# NotificationRow

One notification as a clickable row: a category badge, the time, an unread dot, a title, a description and name pills.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { NotificationRow } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A row, a button or link when clickable; unread is said in text, not only by the dot.
- **Keyboard:** Tab and Enter when clickable.

## Default

`category` is a Badge in `categoryVariant` while the row is `unread`, grey once read. `time` is text your app writes ("2h ago"). `unread` adds a dot and makes the title bold. `pills` is a wrapping line of names. The row is a button: `onClick` opens the notification. Rows sit edge to edge with a line between them, so put them straight into a bordered box or a page's list.

```tsx
"use client"

import * as React from "react"
import { NotificationRow } from "@coditas-ai/sunset-ui"

export default function NotificationRowDefault() {
  const [read, setRead] = React.useState<string[]>(["3"])
  const open = (id: string) => setRead((ids) => (ids.includes(id) ? ids : [...ids, id]))
  return (
    <>
      <NotificationRow
        unread={!read.includes("1")}
        onClick={() => open("1")}
        category="Nomination"
        categoryVariant="info"
        time="2h ago"
        title="Three people were nominated for React advanced"
        description="Review the nominations before the batch starts on 8 December."
        pills={["Asha Rao", "Ravi Kumar", "Meera Iyer"]}
      />
      <NotificationRow
        unread={!read.includes("2")}
        onClick={() => open("2")}
        category="Feedback"
        categoryVariant="violet"
        time="Yesterday"
        title="Feedback is due for Cloud basics"
        description="Two sessions are waiting for your rating."
      />
      <NotificationRow
        unread={!read.includes("3")}
        onClick={() => open("3")}
        category="Batch"
        categoryVariant="success"
        time="3 days ago"
        title="Your batch was approved"
        description="Data engineering, cohort 4."
      />
    </>
  )
}
```

#### NotificationRow

One notification as a clickable row: a category badge, the time and an unread dot, then a title, a description and a wrapping line of name pills. Rows sit edge to edge with a line between them, in a popover's list or a page's.

| Prop | Type | Default | Description |
|---|---|---|---|
| `category` | `ReactNode` | — | The category, shown as a Badge at the start of the top line. |
| `categoryVariant?` | `"default" \| "destructive" \| "ghost" \| "gold" \| "info" \| "link" \| "orange" \| "outline" \| "pink" \| "secondary" \| "success" \| "teal" \| "violet" \| "warning"` | `"secondary"` | The category Badge's `variant` while the row is unread; a read row's badge is always `secondary`. |
| `description?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A muted line or two under the title. |
| `pills?` | `string[]` | `none` | Names shown as small grey pills on a line of their own, wrapping as needed. |
| `time?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | When it happened, as your app writes it ("2h ago"), after the badge. |
| `title` | `ReactNode` | — | The notification's title: bold while unread, muted once read. |
| `unread?` | `boolean` | `false` | Shows the unread dot and the bold title. |
| … | | | Plus 285 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## In a popover

The same rows in a `PopoverContent` with `size="lg"`, under a `PopoverHeader`.

```tsx
import { BellIcon } from "@phosphor-icons/react/ssr"
import { Button, NotificationRow, Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "@coditas-ai/sunset-ui"

export default function NotificationRowPopover() {
  return (
    <Popover>
      <PopoverTrigger>
        <Button variant="secondary" square aria-label="Notifications"><BellIcon /></Button>
      </PopoverTrigger>
      <PopoverContent size="lg" align="end">
        <PopoverHeader>
          <PopoverTitle>Notifications</PopoverTitle>
        </PopoverHeader>
        <div>
          <NotificationRow unread category="Nomination" categoryVariant="info" time="2h ago" title="Three people were nominated" pills={["Asha Rao", "Ravi Kumar", "Meera Iyer"]} />
          <NotificationRow category="Batch" categoryVariant="success" time="3 days ago" title="Your batch was approved" description="Data engineering, cohort 4." />
        </div>
      </PopoverContent>
    </Popover>
  )
}
```


# ShareBar

One bar split into parts, each as wide as its share of the whole, with a legend.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { ShareBar, ShareBarSegment } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `img` named by its `aria-label`: the shares in words.
- **Keyboard:** None.

## Default

Each segment's width is its `value` divided by the sum of all values, in any unit. `tone` colours it with the status colours (`success`, `info`, `warning`), `muted` or the foreground colour. Segments with a value of 0 are left out. `legend={false}` hides the legend.

```tsx
import { ShareBar } from "@coditas-ai/sunset-ui"

export default function ShareBarDefault() {
  return (
    <ShareBar
      segments={[
        { label: "Won", value: 18, tone: "success" },
        { label: "In progress", value: 12, tone: "info" },
        { label: "Stalled", value: 5, tone: "warning" },
        { label: "Lost", value: 7, tone: "muted" },
      ]}
    />
  )
}
```

#### ShareBar

One solid bar split into parts, each as wide as its share of the whole, with a legend of dot, name and value. A share of a whole, not progress: use Progress for that.

| Prop | Type | Default | Description |
|---|---|---|---|
| `format?` | `(value: number, segment: ShareBarSegment) => ReactNode` | — | Writes a value in the legend, such as a currency or a percentage. Default: the number as given. |
| `legend?` | `boolean` | `true` | Shows the legend under the bar. |
| `segments` | `ShareBarSegment[]` | — | The parts, in order. Parts with a value of 0 or less are left out. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ShareBarSegment

```ts
{ label: string; value: number; tone?: "default" | "destructive" | "info" | "muted" | "success" | "warning" | undefined; }
```

## Formatted values

`format` writes each value in the legend, such as a currency or a percentage. `tone="destructive"` colours a part red, for an overdue or failed share.

```tsx
import { ShareBar } from "@coditas-ai/sunset-ui"

export default function ShareBarFormat() {
  return (
    <ShareBar
      segments={[
        { label: "Paid", value: 42, tone: "success" },
        { label: "Due", value: 18, tone: "warning" },
        { label: "Overdue", value: 6, tone: "destructive" },
      ]}
      format={(v) => `$${v}k`}
    />
  )
}
```


# StatCard

A KPI tile: a large figure, its label and a supporting line, with an optional change badge and icon.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { StatCard, StatCardRow } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `StatCard` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** Plain content; its progress bar is a `progressbar` named by the card's label; `rows` is a description list.
- **Keyboard:** A row that scrolls sideways takes focus so arrows scroll it; arrow buttons are named. An `action` is its own Tab stop.
- **Notes:** Name an icon-only `action` (`aria-label`).

## Default

`value` comes first, then `label` and `description`. `change` adds a badge in the top-right corner; hover or focus it for the sentence in `change.description`, which is also its accessible label. `icon` sits at the top left.

```tsx
import { BriefcaseIcon } from "@phosphor-icons/react/ssr"
import { StatCard, formatCompact } from "@coditas-ai/sunset-ui"

export default function StatCardDefault() {
  return (
    <StatCard
      icon={<BriefcaseIcon weight="duotone" />}
      value={formatCompact(4820000, { currency: "USD" })}
      label="Open pipeline"
      description="38 deals in progress"
      change={{ pct: 5, description: "Open pipeline is up 5% on last month: $4.82M now, $4.59M a month ago." }}
    />
  )
}
```

#### StatCard

A KPI tile: a large figure with its label and a supporting line, an optional change badge in the top-right corner and an optional icon. At least 200px wide and fills the height of its cell. The figure and label stay on one line (cut with an ellipsis); the supporting line wraps.

| Prop | Type | Default | Description |
|---|---|---|---|
| `action?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A control at the top right (a DropdownMenu of actions, a small icon Button): a KPI card you can act on. After the change badge when both are set. Not on a tile with `href` or `onClick` (a control can't sit inside a link). |
| `change?` | `{ pct: number; lowerIsBetter?: boolean \| undefined; description?: string \| undefined; }` | — | The change on the previous period, as a badge in the top-right corner: `+5%`, `0%` or `-14%` (one decimal at most). Green when it is good news, red when bad, grey for 0; `lowerIsBetter` flips that for figures like open risks. `description` is a sentence shown in a tooltip on hover or focus and read out as the badge's label. |
| `description?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | A supporting line under the label (14px, muted). |
| `href?` | `string` | — | Makes the whole tile a link to this address, with a hover and a focus ring. |
| `icon?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | An icon, muted and hidden from screen readers: above the figure, or with `iconPlacement="right"` at the right of it. |
| `iconPlacement?` | `"right" \| "top"` | `"top"` | Where the icon sits: `top` (above the figure, at the left) or `right` (beside the figure and label). |
| `iconSize?` | `"default" \| "lg"` | `"default"` | `default` 20px or `lg` 32px. |
| `label` | `ReactNode` | — | What the figure measures, under it (16px, muted). |
| `loading?` | `boolean` | `false` | Shows grey bars in place of the figure, label and supporting line while the numbers load; the tile keeps its size. |
| `onClick?` | `() => void` | — | Makes the whole tile a button (apply a filter, open a panel); Enter and Space press it. |
| `progress?` | `number` | `none` | A share of a whole, 0 to 100, shown as a thin bar under the figure (MISA-G014). |
| `rows?` | `{ label: ReactNode; value: ReactNode; }[]` | `none` | Supporting figures under the main one, each a label and a value on one line, below a divider ("Target 1.2M", "Last year 980K"). |
| `target?` | `string` | — | Where the link opens (with `href`), e.g. `"_blank"`. |
| `tone?` | `"destructive" \| "info" \| "success" \| "warning"` | `none` | What the figure means: `success`, `warning`, `destructive` or `info` draws a 3px line in that colour along the top and tints the figure and the icon (BENTO-G026, MISA-G013). |
| `value` | `ReactNode` | — | The figure itself, in the heading font at 28px with equal-width digits. Format it first, for example with `formatCompact`. |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### formatCompact

A large amount in short form: `4820000` → `4.82M`, and with `currency: "USD"` → `$4.82M`. Up to 2 decimals, the narrow currency symbol, and the suffix always in `en-US` (`K`, `M`, `B`).

```ts
(value: number, { currency }?: { currency?: string | undefined; } | undefined) => string
```

## Change

`pct` shows as `+5%`, `0%` or `-14%` (one decimal at most). A rise is green and a fall red; `lowerIsBetter` flips that for figures like open risks. 0 is grey.

```tsx
import { StatCard, Stack } from "@coditas-ai/sunset-ui"

export default function StatCardChange() {
  return (
    <Stack direction="row" wrap gap={4}>
      <div style={{ width: "12.5rem" }}><StatCard value="212" label="Customers" change={{ pct: 12.34 }} /></div>
      <div style={{ width: "12.5rem" }}><StatCard value="9" label="Deals lost" change={{ pct: -14 }} /></div>
      <div style={{ width: "12.5rem" }}><StatCard value="31" label="Open risks" change={{ pct: -14, lowerIsBetter: true }} /></div>
      <div style={{ width: "12.5rem" }}><StatCard value="7" label="Tasks due" change={{ pct: 40, lowerIsBetter: true }} /></div>
      <div style={{ width: "12.5rem" }}><StatCard value="64" label="Meetings" change={{ pct: 0 }} /></div>
    </Stack>
  )
}
```

## A row of tiles

`StatCardRow` holds the tiles. Up to 6 are visible at once, all the same width and height; with more, the row scrolls sideways and a fade at its right edge says so (it goes at the end of the scroll in browsers with scroll-driven animation, and stays elsewhere). A tile is never under 200px, so a narrow row shows fewer than 6. Every tile has the same parts in the same order: `icon`, `value`, `label`, `description`, with `change` in the corner. A tile without an `icon` gets the icon's space when another tile in the row has one, so the figures line up. `formatCompact` shortens the amounts.

```tsx
import { BriefcaseIcon, CheckSquareIcon, HeartIcon, TrendUpIcon, UsersIcon, WarningIcon } from "@phosphor-icons/react/ssr"
import { StatCard, StatCardRow, formatCompact } from "@coditas-ai/sunset-ui"

export default function StatCardRowPreview() {
  return (
    <StatCardRow>
      <StatCard icon={<BriefcaseIcon weight="duotone" />} value={formatCompact(4820000, { currency: "USD" })} label="Open pipeline" description="38 deals" change={{ pct: 5 }} />
      <StatCard icon={<TrendUpIcon weight="duotone" />} value={formatCompact(1460000, { currency: "USD" })} label="Commit" description="12 deals" change={{ pct: 0 }} />
      <StatCard icon={<HeartIcon weight="duotone" />} value="212" label="Customers" description="4 new this month" change={{ pct: 2.5 }} />
      <StatCard icon={<WarningIcon weight="duotone" />} value="9" label="Open risks" description="3 are high" change={{ pct: 30, lowerIsBetter: true }} />
      <StatCard icon={<CheckSquareIcon weight="duotone" />} value="17" label="Tasks due" description="This week" change={{ pct: -14, lowerIsBetter: true }} />
      <StatCard icon={<UsersIcon weight="duotone" />} value="64" label="Meetings" description="Next 7 days" />
      <StatCard value="3" label="Renewals" description="No icon: still lines up" />
    </StatCardRow>
  )
}
```

#### StatCardRow

A row of StatCards, 12px apart, all the same height and width. With 6 or fewer, the tiles share the row's full width (each at least 200px, or `minTileWidth`). With more than 6, the row scrolls sideways and a fade at its right edge says there is more; it goes as you reach the end. Tiles with no `icon` line up with the ones that have one.

| Prop | Type | Default | Description |
|---|---|---|---|
| `arrows?` | `boolean` | `false` | Round arrow buttons over the row's ends page a row that scrolls sideways, one screenful at a time. Each shows only while there is more that way. |
| `children` | `ReactNode` | — | The `StatCard`s. |
| `minTileWidth?` | `200 \| 250` | `200` | The narrowest a tile gets, in px: `200`, or `250` for tiles with long labels. |
| `wrap?` | `boolean` | `false` | On a narrow screen the tiles drop to as many columns as fit (each at least 160px, or `minTileWidth` if 250) instead of scrolling sideways. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Filling the row

With 6 tiles or fewer, the tiles share the row's full width equally (each at least 200px), so the row has no gap at its end. With more than 6, the row scrolls (above). The gap between tiles is 12px.

```tsx
import { CheckSquareIcon, HeartIcon, TrendUpIcon, WarningIcon } from "@phosphor-icons/react/ssr"
import { StatCard, StatCardRow } from "@coditas-ai/sunset-ui"

export default function StatCardFill() {
  return (
    <StatCardRow>
      <StatCard icon={<TrendUpIcon weight="duotone" />} value="76%" label="Average score" description="Q4 so far" change={{ pct: 3 }} />
      <StatCard icon={<CheckSquareIcon weight="duotone" />} value="312" label="Reviews done" description="Of 421" change={{ pct: 12 }} />
      <StatCard icon={<WarningIcon weight="duotone" />} value="18" label="At risk" description="Under 50%" change={{ pct: -10, lowerIsBetter: true }} />
      <StatCard icon={<HeartIcon weight="duotone" />} value="4.2" label="Engagement" description="Out of 5" />
    </StatCardRow>
  )
}
```

## Tone, progress, links and loading

`tone` (`success`, `warning`, `destructive`, `info`) draws a 3px line in that colour along the top and tints the figure and icon. `progress` (0 to 100) is a thin bar under the figure, for a share of a whole. `href` makes the tile a link and `onClick` a button. `loading` shows grey bars until the numbers arrive. `iconPlacement="right"` and `iconSize="lg"` put a 32px icon beside the figure. The supporting line wraps instead of being cut. `wrap` on StatCardRow drops the tiles to as many columns as fit (each at least 160px) instead of scrolling sideways.

```tsx
import { ClockIcon, CurrencyInrIcon, UsersIcon } from "@phosphor-icons/react/ssr"
import { StatCard, StatCardRow } from "@coditas-ai/sunset-ui"

export default function StatCardTone() {
  return (
    <StatCardRow wrap>
      <StatCard label="Collected" value="₹4.82M" tone="success" progress={72} description="72% of the year's expected revenue" icon={<CurrencyInrIcon />} />
      <StatCard label="Overdue" value="₹0.9M" tone="destructive" progress={18} description="18% of what is outstanding" icon={<ClockIcon />} href="#overdue" />
      <StatCard label="On the bench" value="34" icon={<UsersIcon />} iconPlacement="right" iconSize="lg" description="People not on a billable project this week" />
      <StatCard label="Unbilled" value="0" loading />
    </StatCardRow>
  )
}
```

## Actions and supporting figures

`action` puts a control at the top right, after the change badge: a DropdownMenu of actions or a small icon Button. `rows` adds supporting figures under a divider, each a label and a value on one line. Not on a tile with `href` or `onClick`: a control can't sit inside a link.

```tsx
import { Button, StatCard } from "@coditas-ai/sunset-ui"
import { DotsThreeIcon } from "@phosphor-icons/react/ssr"

export default function StatCardKpi() {
  return (
    <div style={{ width: "17.5rem" }}>
      <StatCard
        value="1.1M"
        label="Revenue this quarter"
        change={{ pct: 8 }}
        action={
          <Button variant="ghost" size="xsmall" square aria-label="Revenue actions">
            <DotsThreeIcon />
          </Button>
        }
        rows={[
          { label: "Target", value: "1.2M" },
          { label: "Same quarter last year", value: "980K" },
        ]}
      />
    </div>
  )
}
```

## Arrows and wider tiles

`arrows` on StatCardRow puts round arrow buttons over the ends of a row that scrolls sideways; each pages the row a screenful at a time, and shows only while there is more that way. `minTileWidth={250}` makes 250px the narrowest a tile gets (instead of 200px), for long labels.

```tsx
import { StatCard, StatCardRow } from "@coditas-ai/sunset-ui"

export default function StatCardArrows() {
  return (
    <StatCardRow arrows minTileWidth={250}>
      <StatCard value="140" label="Vendors invited to the onboarding portal" />
      <StatCard value="96" label="Vendors who submitted their company profile" />
      <StatCard value="71" label="Documents verified by the compliance team" />
      <StatCard value="38" label="Vendors waiting for a background check" />
      <StatCard value="24" label="Contracts sent for signature this quarter" />
      <StatCard value="19" label="Vendors approved and ready to invoice" />
      <StatCard value="7" label="Applications rejected after review" />
      <StatCard value="3" label="Vendors blocked for missing tax documents" />
    </StatCardRow>
  )
}
```


# Table

Rows and columns of data.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Table, TableBody, TableCaption, TableCell, TableExpandButton, TableFooter, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- TableExpandButton must be inside a TableRow that has `detail`.

## Accessibility

- **Roles:** `table` with `columnheader`s; a clickable row is focusable.
- **Keyboard:** A clickable row: Tab reaches it, Enter activates it.

## Default

Header, body, footer and caption.

```tsx
import { Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@coditas-ai/sunset-ui"

const invoices = [
  { id: "INV001", status: "Paid", amount: "$250.00" },
  { id: "INV002", status: "Pending", amount: "$150.00" },
  { id: "INV003", status: "Unpaid", amount: "$350.00" },
]

export default function TableDefault() {
  return (
    <Table>
      <TableCaption>Recent invoices.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((i) => (
          <TableRow key={i.id}>
            <TableCell>{i.id}</TableCell>
            <TableCell>{i.status}</TableCell>
            <TableCell>{i.amount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={2}>Total</TableCell>
          <TableCell>$750.00</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  )
}
```

#### Table

| Prop | Type | Default | Description |
|---|---|---|---|
| `bleed?` | `boolean` | `false` | Inside a Card, CardContent: runs the table edge to edge, past the card's side padding (the first and last column keep that padding for their text). |
| `density?` | `"comfortable" \| "compact" \| "default"` | `"default"` | Row height and cell padding: `compact` (32px rows), `default` (40px) or `comfortable` (48px, wider gaps between columns). |
| `maxHeight?` | `Length` | — | The table scrolls inside a box this tall (number = px, or any CSS length), in both directions. Default: none (as tall as its rows). |
| `mutedHeader?` | `boolean` | — | The header row in small uppercase muted text on a light tint, with the line under it. Default: `false` (normal-case header text on the table's background). |
| `stickyFirstColumn?` | `boolean` | `false` | The first column stays in view while a wide table scrolls sideways (an invoice number, a name). |
| `stickyHeader?` | `boolean` | `false` | The header row stays in view while the rows scroll. With `maxHeight` it pins to the top of the table's own scroll box; without it, to the top of the page (or of the nearest box that scrolls), and the table then doesn't scroll sideways, so give a wide table a `maxHeight`. |
| `stickyLastColumn?` | `boolean` | `false` | The last column stays at the right edge, with a soft shadow, while a wide table scrolls sideways (a row's actions). |
| `striped?` | `boolean` | `false` | Shades every other body row, so a long row is easy to follow. |
| … | | | Plus 287 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TableBody

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TableCaption

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TableCell

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `"center" \| "left" \| "numeric" \| "right"` | `inherits (left)` | Text alignment: `left`, `center`, `right`, or `numeric` (right, with figures of equal width). |
| `maxWidth?` | `Length` | `none` | The cell's maximum width (number = px, or any CSS length). With `truncate`, longer text ends in "…". |
| `minWidth?` | `Length` | `none` | The column's minimum width (number = px, or any CSS length), e.g. so names don't wrap into a narrow column. |
| `tone?` | `"destructive" \| "info" \| "success" \| "warning"` | `none` | Tints the cell for a state: `success`, `warning`, `info` or `destructive`. |
| `truncate?` | `boolean` | `false` | Cuts text that doesn't fit to one line ending in "…". Needs a `width` or `maxWidth`. |
| `verticalAlign?` | `"middle" \| "top"` | — | Vertical alignment: `top` (for a cell whose neighbours run to several lines) or `middle`. Default: the row's, else `"middle"`. |
| `width?` | `Length` | — | The column's width (number = px, or any CSS length). Set it on the header cell; the rest of the column follows. Default: sized to content. |
| `wrap?` | `boolean` | `false` | Lets long text wrap onto several lines (notes, descriptions) instead of keeping to one. |
| … | | | Plus 285 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TableExpandButton

The caret that opens and closes an expandable row's detail (TableRow `detail`). Put it in one of that row's cells. It turns to point down while the detail is open.

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 287 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TableFooter

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TableHead

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `"center" \| "left" \| "numeric" \| "right"` | `"left"` | Text alignment: `left`, `center`, `right`, or `numeric` (right, with figures of equal width). |
| `maxWidth?` | `Length` | `none` | The cell's maximum width (number = px, or any CSS length). With `truncate`, longer text ends in "…". |
| `minWidth?` | `Length` | `none` | The column's minimum width (number = px, or any CSS length), e.g. so names don't wrap into a narrow column. |
| `truncate?` | `boolean` | `false` | Cuts text that doesn't fit to one line ending in "…". Needs a `width` or `maxWidth`. |
| `width?` | `Length` | — | The column's width (number = px, or any CSS length). Set it on the header cell; the rest of the column follows. Default: sized to content. |
| … | | | Plus 283 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TableHeader

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TableRow

| Prop | Type | Default | Description |
|---|---|---|---|
| `clickable?` | `boolean` | `false` | The row acts as a button: pointer cursor, focusable, and Enter does what a click does (put the action in `onClick`). |
| `defaultExpanded?` | `boolean` | `false` | Whether the detail row starts open (uncontrolled). |
| `detail?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | Makes the row expandable: this content opens in a full-width row under it. Put a `TableExpandButton` in one of the row's cells (usually the first) to open and close it. |
| `expanded?` | `boolean` | `uncontrolled` | Whether the detail row is open, if you control it. |
| `highlight?` | `"destructive" \| "info" \| "success" \| "warning"` | `none` | Tints the row in a state's light colour, kept on hover: a new row, one needing attention, one that failed. Say why in the row's text too. |
| `onExpandedChange?` | `(expanded: boolean) => void` | — | Called with the new state when the detail row opens or closes. |
| `selected?` | `boolean` | `false` | Marks the row as selected: a filled background and `aria-selected`. |
| `verticalAlign?` | `"middle" \| "top"` | `"middle"` | Vertical alignment of every cell in the row: `top` for rows with multi-line content, or `middle`. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Tone

`tone` on a TableCell tints that cell: success, warning, info or destructive.

```tsx
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@coditas-ai/sunset-ui"

const rows = [
  { id: "INV001", status: "Paid", tone: "success" },
  { id: "INV002", status: "Pending", tone: "warning" },
  { id: "INV003", status: "Draft", tone: "info" },
  { id: "INV004", status: "Overdue", tone: "destructive" },
] as const

export default function TableTone() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.id}>
            <TableCell>{r.id}</TableCell>
            <TableCell tone={r.tone}>{r.status}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
```

## Alignment

`align` on TableHead and TableCell: `left`, `center`, `right`, or `numeric` (right, with figures of equal width). Header rows don't tint on hover.

```tsx
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@coditas-ai/sunset-ui"

export default function TableAlign() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Item</TableHead>
          <TableHead align="center">Qty</TableHead>
          <TableHead align="numeric">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Licence</TableCell>
          <TableCell align="center">2</TableCell>
          <TableCell align="numeric">1,200.00</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Support</TableCell>
          <TableCell align="center">11</TableCell>
          <TableCell align="numeric">88.50</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  )
}
```

## Clickable rows

`clickable` on TableRow gives a pointer cursor, makes the row focusable and lets Enter do what a click does. Put the action in `onClick`.

```tsx
"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Stack } from "@coditas-ai/sunset-ui"

export default function TableClickable() {
  const [opened, setOpened] = useState("nothing yet")
  return (
    <Stack gap={2}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Role</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow clickable onClick={() => setOpened("Ada")}>
            <TableCell>Ada</TableCell>
            <TableCell>Engineer</TableCell>
          </TableRow>
          <TableRow clickable onClick={() => setOpened("Grace")}>
            <TableCell>Grace</TableCell>
            <TableCell>Admiral</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <div style={{ fontSize: "0.875rem" }}>Opened: {opened}. Click a row, or Tab to it and press Enter.</div>
    </Stack>
  )
}
```

## Bleed

`bleed` inside a CardContent runs the table edge to edge, past the card's side padding. The first and last column keep that padding for their text.

```tsx
import { Card, CardContent, CardHeader, CardTitle, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@coditas-ai/sunset-ui"

export default function TableBleed() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Team</CardTitle>
      </CardHeader>
      <CardContent>
        <Table bleed>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>Ada</TableCell>
              <TableCell>Engineer</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Grace</TableCell>
              <TableCell>Admiral</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
```

## Sticky header and columns

`stickyHeader` keeps the header row in view, `stickyFirstColumn` the first column and `stickyLastColumn` the last (with a soft shadow), while the rows scroll. `maxHeight` makes the table scroll inside a box that tall, both ways; without it a sticky header pins to the page and the table doesn't scroll sideways.

```tsx
import { Button, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@coditas-ai/sunset-ui"

const invoices = [
  "INV-1001", "INV-1002", "INV-1003", "INV-1004", "INV-1005", "INV-1006", "INV-1007", "INV-1008",
  "INV-1009", "INV-1010", "INV-1011", "INV-1012",
]

export default function TableSticky() {
  return (
    <Table stickyHeader stickyFirstColumn stickyLastColumn maxHeight={240}>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Client</TableHead>
          <TableHead>Project</TableHead>
          <TableHead>Issued</TableHead>
          <TableHead>Due</TableHead>
          <TableHead>Owner</TableHead>
          <TableHead align="numeric">Amount</TableHead>
          <TableHead align="right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow key={invoice}>
            <TableCell>{invoice}</TableCell>
            <TableCell>Northwind Traders</TableCell>
            <TableCell>Data platform rebuild</TableCell>
            <TableCell>1 Nov 2026</TableCell>
            <TableCell>1 Dec 2026</TableCell>
            <TableCell>Priya Sharma</TableCell>
            <TableCell align="numeric">12,400.00</TableCell>
            <TableCell align="right">
              <Button variant="ghost" size="small">View</Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
```

## Column width, truncation and wrapping

`width`, `minWidth` and `maxWidth` on TableHead and TableCell (a number is px). `truncate` cuts text to one line ending in … (it needs a width). `wrap` lets a cell's text run onto several lines; `verticalAlign="top"` on a TableRow or TableCell lines the other cells up with its first line.

```tsx
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@coditas-ai/sunset-ui"

export default function TableColumns() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead minWidth={160}>Employee</TableHead>
          <TableHead width={190}>Email</TableHead>
          <TableHead>Notes</TableHead>
          <TableHead width={96} align="numeric">Hours</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow verticalAlign="top">
          <TableCell>Ananya Deshpande</TableCell>
          <TableCell maxWidth={190} truncate>ananya.deshpande@northwind.example</TableCell>
          <TableCell wrap>Moved to the data platform team mid-month; the hours before the move are billed to the old project.</TableCell>
          <TableCell align="numeric">164</TableCell>
        </TableRow>
        <TableRow verticalAlign="top">
          <TableCell>Rahul Iyer</TableCell>
          <TableCell maxWidth={190} truncate>rahul.iyer@northwind.example</TableCell>
          <TableCell wrap>On leave for a week.</TableCell>
          <TableCell align="numeric">120</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  )
}
```

## Density and stripes

`density`: `compact` (32px rows), `default` (40px) or `comfortable` (48px, more room between columns). `striped` shades every other row.

```tsx
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Stack } from "@coditas-ai/sunset-ui"

export default function TableDensity() {
  return (
    <Stack gap={6}>
      <Table density="compact" striped>
        <TableHeader>
          <TableRow>
            <TableHead>Compact, striped</TableHead>
            <TableHead align="numeric">Actuals</TableHead>
            <TableHead align="numeric">Forecast</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow><TableCell>October</TableCell><TableCell align="numeric">4.2</TableCell><TableCell align="numeric">4.0</TableCell></TableRow>
          <TableRow><TableCell>November</TableCell><TableCell align="numeric">4.6</TableCell><TableCell align="numeric">4.4</TableCell></TableRow>
          <TableRow><TableCell>December</TableCell><TableCell align="numeric">3.9</TableCell><TableCell align="numeric">4.1</TableCell></TableRow>
          <TableRow><TableCell>January</TableCell><TableCell align="numeric">4.8</TableCell><TableCell align="numeric">4.5</TableCell></TableRow>
        </TableBody>
      </Table>
      <Table density="comfortable">
        <TableHeader>
          <TableRow>
            <TableHead>Comfortable</TableHead>
            <TableHead align="numeric">Actuals</TableHead>
            <TableHead align="numeric">Forecast</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow><TableCell>October</TableCell><TableCell align="numeric">4.2</TableCell><TableCell align="numeric">4.0</TableCell></TableRow>
          <TableRow><TableCell>November</TableCell><TableCell align="numeric">4.6</TableCell><TableCell align="numeric">4.4</TableCell></TableRow>
        </TableBody>
      </Table>
    </Stack>
  )
}
```

## Muted header

`mutedHeader` sets the header row in small uppercase muted text on a light tint, with the line under it, for dense report tables. Rows keep their dividers.

```tsx
import { Badge, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@coditas-ai/sunset-ui"

export default function TableMutedHeader() {
  return (
    <Table mutedHeader>
      <TableHeader>
        <TableRow>
          <TableHead>Project</TableHead>
          <TableHead>Owner</TableHead>
          <TableHead>Health</TableHead>
          <TableHead align="numeric">Budget used</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow><TableCell>Atlas</TableCell><TableCell>Asha Rao</TableCell><TableCell><Badge variant="success">On track</Badge></TableCell><TableCell align="numeric">62%</TableCell></TableRow>
        <TableRow><TableCell>Beacon</TableCell><TableCell>Dev Patel</TableCell><TableCell><Badge variant="warning">At risk</Badge></TableCell><TableCell align="numeric">88%</TableCell></TableRow>
        <TableRow><TableCell>Compass</TableCell><TableCell>Meera Shah</TableCell><TableCell><Badge variant="success">On track</Badge></TableCell><TableCell align="numeric">41%</TableCell></TableRow>
      </TableBody>
    </Table>
  )
}
```

## Expandable rows

`detail` on a TableRow makes it open a full-width row of detail under it; a `TableExpandButton` in one of its cells opens and closes it. `defaultExpanded` starts it open; `expanded` and `onExpandedChange` control it.

```tsx
import { Table, TableBody, TableCell, TableExpandButton, TableHead, TableHeader, TableRow } from "@coditas-ai/sunset-ui"

export default function TableExpand() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead width={40} aria-label="Details" />
          <TableHead>Field</TableHead>
          <TableHead>Value</TableHead>
          <TableHead>Layer</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow defaultExpanded detail="Set to 0.2 by the agent default, then 0.4 by the workflow, then 0.7 by this run.">
          <TableCell><TableExpandButton /></TableCell>
          <TableCell>temperature</TableCell>
          <TableCell>0.7</TableCell>
          <TableCell>Run</TableCell>
        </TableRow>
        <TableRow detail="Set to 2,048 by the agent default; nothing overrides it.">
          <TableCell><TableExpandButton /></TableCell>
          <TableCell>max_tokens</TableCell>
          <TableCell>2,048</TableCell>
          <TableCell>Agent</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  )
}
```

## Highlighted rows

`highlight` on TableRow tints the row in a state's light colour, kept on hover: `info`, `success`, `warning` or `destructive`. Say why in the row's text too.

```tsx
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@coditas-ai/sunset-ui"

export default function TableHighlight() {
  return (
    <Table>
      <TableHeader>
        <TableRow><TableHead>Invoice</TableHead><TableHead>Status</TableHead><TableHead align="numeric">Amount</TableHead></TableRow>
      </TableHeader>
      <TableBody>
        <TableRow><TableCell>INV-1041</TableCell><TableCell>Paid</TableCell><TableCell align="numeric">$1,200</TableCell></TableRow>
        <TableRow highlight="warning"><TableCell>INV-1042</TableCell><TableCell>Overdue 3 days</TableCell><TableCell align="numeric">$860</TableCell></TableRow>
        <TableRow highlight="success"><TableCell>INV-1043</TableCell><TableCell>New</TableCell><TableCell align="numeric">$2,400</TableCell></TableRow>
      </TableBody>
    </Table>
  )
}
```


# Text

Text on the type scale, inline code, and a value to copy.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { CopyableText, InlineCode, Text } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Text: a `span`, `p` or `div`; InlineCode a `code` element; CopyableText a `code` element and a button.
- **Keyboard:** CopyableText: Tab reaches the copy button; Enter or Space copies.
- **Notes:** The copy button's name is `label` ("Copy invoice ID"); it changes to "Copied" after copying. A truncated value keeps its full text for screen readers.

## Default

`Text` sets a run of text on the type scale: `size` `md` (14px), `sm` (12px) or `xs` (11px), `tone="muted"` for hints and metadata, `truncate` for one line with an ellipsis (the full text on hover). `as` makes it a `p` or a `div`.

```tsx
import { Stack, Text } from "@coditas-ai/sunset-ui"

export default function TextDefault() {
  return (
    <Stack gap={2}>
      <Text as="p">Body text, 14px, for a paragraph inside a card.</Text>
      <Text as="p" size="sm" tone="muted">A hint under a value, 12px and muted.</Text>
      <Text size="xs" tone="muted">Updated 2 hours ago</Text>
      <Text as="div" truncate>A long file name that doesn't fit on one line.pdf</Text>
    </Stack>
  )
}
```

#### CopyableText

A value to copy, such as an ID, a path or a key, in the code font with a copy button after it. A long value is cut with an ellipsis and shows in full on hover; the button always copies all of it.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | `"Copy"` | The copy button's accessible name, such as "Copy invoice ID". It says "Copied" for a moment after copying. |
| `value` | `string` | — | The text shown and copied. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### InlineCode

A short piece of code inside a sentence: a prop name, a path, a command. For a block of code, use CodeBlock.

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### Text

A run of text on the type scale: body (14px), `sm` (12px) or `xs` (11px), in the text or the muted colour. For a hint, a caption, a timestamp or a count beside other content; headings come from the components that own them.

| Prop | Type | Default | Description |
|---|---|---|---|
| `as?` | `"div" \| "p" \| "span"` | `"span"` | The element: `span` inline, `p` a paragraph, `div` a block. |
| `size?` | `"md" \| "sm" \| "xs"` | `"md"` | `md` 14px (body), `sm` 12px, `xs` 11px (caption). |
| `tone?` | `"default" \| "muted"` | `"default"` | `muted` is the secondary text colour, for hints and metadata. |
| `truncate?` | `boolean` | `false` | One line, cut with an ellipsis; the full text shows on hover. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Inline code and copyable values

`InlineCode` sets a prop name, a path or a command inside a sentence. `CopyableText` shows an ID, a path or a key in the code font with a copy button; `label` names the button ("Copy invoice ID"), which says "Copied" for a moment after.

```tsx
import { CopyableText, Stack, Text, InlineCode } from "@coditas-ai/sunset-ui"

export default function TextCode() {
  return (
    <Stack gap={3}>
      <Text as="p">
        Run <InlineCode>npm run build</InlineCode> before you publish.
      </Text>
      <CopyableText value="inv_01HZX9K4M2PQ" label="Copy invoice ID" />
      <CopyableText value="/projects/coditas/reports/2026/q4-summary.pdf" label="Copy path" />
    </Stack>
  )
}
```


# Timeline

A vertical timeline with a line and a dot per entry: a day's schedule, or an activity log.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Timeline, TimelineGroup, TimelineItem } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A list of entries.
- **Keyboard:** A clickable entry takes focus; Enter or Space activates it.
- **Notes:** A clickable entry keeps the listitem role (known exception, ACCESSIBILITY.md).

## Day

`variant="day"` (the default) is a schedule: `time` on the left, then the `title`, with the optional meta line as children. `TimelineGroup` adds a label such as "Morning" above a run of entries.

```tsx
import { Timeline, TimelineGroup, TimelineItem } from "@coditas-ai/sunset-ui"

export default function TimelineDay() {
  return (
    <Timeline variant="day">
      <TimelineGroup label="Morning">
        <TimelineItem time="09:00" title="Stand-up">
          Team room · 15 min
        </TimelineItem>
        <TimelineItem time="10:30" title="Design review">
          Dashboard cards · Room 4
        </TimelineItem>
      </TimelineGroup>
      <TimelineGroup label="Afternoon">
        <TimelineItem time="13:00" title="Customer call">
          Acme Corp · Video
        </TimelineItem>
        <TimelineItem time="16:00" title="Release check" />
      </TimelineGroup>
    </Timeline>
  )
}
```

#### Timeline

A vertical timeline with a line and a dot (or icon) per entry. `variant="day"` is a schedule: the time on the left, then the title and an optional meta line. `variant="log"` is an activity log: an icon or dot, who did what, an optional detail, and the timestamp on the right. The variant is set once, here; `TimelineItem` follows it.

| Prop | Type | Default | Description |
|---|---|---|---|
| `variant?` | `"day" \| "log"` | `"day"` | `day`: a schedule with the time on the left. `log`: an activity log with the timestamp on the right. |
| … | | | Plus 281 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TimelineGroup

A labelled run of entries inside a `Timeline`, such as "Morning" or "Yesterday". Put `TimelineItem`s inside it.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `label` | `ReactNode` | — | The heading above the entries (12px, muted, uppercase). |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TimelineItem

One entry. `children` is the optional meta line (`day`) or detail (`log`); with `collapsible` it opens and closes, and can hold a nested `Timeline`.

| Prop | Type | Default | Description |
|---|---|---|---|
| `actor?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | `log` only: who did it, shown bold before the `title`. |
| `collapsible?` | `boolean` | `false` | The title becomes a button that opens and closes the `children` (a tool call's arguments and result). The children can hold a nested `Timeline` (same `variant`), which draws its own trail. Don't combine with `onClick`. |
| `current?` | `boolean` | `false` | Marks the latest or current entry: its dot is primary blue with a ring. |
| `defaultOpen?` | `boolean` | `false` | With `collapsible`: the entry starts open. |
| `icon?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `the dot` | `log` only: an icon in a 24px circle instead of the dot. Muted, hidden from screen readers. |
| `onClick?` | `() => void` | `none` | Makes the entry a button that does this (open the submission). |
| `time?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | The time label: on the left in `day`, the timestamp on the right in `log`. Shown with equal-width digits. |
| `title` | `ReactNode` | — | `day`: the entry's title (medium weight). `log`: the action text, after the `actor`. |
| `tone?` | `"destructive" \| "gold" \| "info" \| "success" \| "violet" \| "warning"` | `grey` | The dot's (or icon circle's) colour, for the entry's kind: `success`, `warning`, `destructive`, `info`, `violet` or `gold`. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Log

`variant="log"` is an activity log: an `actor` in bold before the `title`, a `time` on the right, a dot or an `icon` on the line, and an optional detail as children.

```tsx
import { CheckCircleIcon, NotePencilIcon, UserPlusIcon } from "@phosphor-icons/react/ssr"
import { Timeline, TimelineItem } from "@coditas-ai/sunset-ui"

export default function TimelineLog() {
  return (
    <Timeline variant="log">
      <TimelineItem icon={<CheckCircleIcon />} actor="Asha Rao" title="approved the quote" time="10:42" />
      <TimelineItem icon={<NotePencilIcon />} actor="Dev Patel" title="edited the contract" time="09:15">
        Changed the payment terms from 30 to 45 days.
      </TimelineItem>
      <TimelineItem icon={<UserPlusIcon />} actor="Meera Shah" title="added Ravi Kulkarni as a reviewer" time="Yesterday" />
      <TimelineItem actor="System" title="created the account" time="Mon" />
    </Timeline>
  )
}
```

## Tone, current and click

`tone` colours an entry's dot (or icon circle) by its kind: `success`, `warning`, `destructive`, `info`, `violet` or `gold`. `current` marks the latest entry in primary blue with a ring. `onClick` makes the entry a button (Enter and Space too).

```tsx
import { Timeline, TimelineItem } from "@coditas-ai/sunset-ui"

export default function TimelineTone() {
  return (
    <Timeline variant="log">
      <TimelineItem actor="Asha" title="sent an offer" time="10:42" tone="success" current />
      <TimelineItem actor="Ben" title="scheduled the final interview" time="Yesterday" tone="info" />
      <TimelineItem actor="Chen" title="moved the candidate to screening" time="Mon" tone="violet" />
    </Timeline>
  )
}
```

## Expandable entries

`collapsible` turns the title into a button that opens and closes the entry's detail (the children), with a caret that turns when open; `defaultOpen` starts it open. The detail can hold a nested `Timeline` of the same variant, which draws its own trail inside the entry.

```tsx
import { Timeline, TimelineItem } from "@coditas-ai/sunset-ui"

export default function TimelineExpand() {
  return (
    <Timeline variant="log">
      <TimelineItem actor="Agent" title="called search_orders" time="10:42" tone="info" collapsible>
        Arguments: customer 4821, last 30 days. Result: 3 orders.
      </TimelineItem>
      <TimelineItem actor="Agent" title="started a sub-run: refund check" time="10:43" tone="violet" collapsible defaultOpen>
        <Timeline variant="log">
          <TimelineItem title="read the refund policy" time="10:43" />
          <TimelineItem title="asked for approval" time="10:44" tone="warning" />
          <TimelineItem title="approved by Asha" time="10:46" tone="success" />
        </Timeline>
      </TimelineItem>
      <TimelineItem actor="Agent" title="sent the reply" time="10:47" current />
    </Timeline>
  )
}
```


# Tree

A hierarchy drawn as a tree with branch lines: each node a label, with an optional figure at the right.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Tree, TreeItem } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A nested list (`ul`/`li`) of labels and values.
- **Keyboard:** None: nothing to operate.

## Default

Nest `TreeItem`s inside `Tree`: each takes a `label` and an optional `value` (a count or an amount, at the right end of its row). Children sit indented under their node, joined by branch lines. Top-level labels are medium weight. Display only: nothing opens or closes, and nothing is added up. Give the `Tree` an `aria-label` when nothing on the page names it.

```tsx
import { Tree, TreeItem } from "@coditas-ai/sunset-ui"

export default function TreeDefault() {
  return (
    <Tree aria-label="Delivery non-billable split">
      <TreeItem label="Non-billable (Delivery)" value="42 FTE">
        <TreeItem label="Buffer" value="30 FTE">
          <TreeItem label="Other than trainees" value="18 FTE" />
          <TreeItem label="Trainees" value="12 FTE" />
        </TreeItem>
        <TreeItem label="Bench" value="12 FTE">
          <TreeItem label="Other than trainees" value="9 FTE" />
          <TreeItem label="Trainees" value="3 FTE" />
        </TreeItem>
      </TreeItem>
    </Tree>
  )
}
```

#### Tree

A hierarchy drawn as a tree: each node is a row with a label and an optional value at the right (a count, an amount), and its children sit indented under it, joined by branch lines. Nest `TreeItem`s to build it.

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TreeItem

One node of a `Tree`. Put more `TreeItem`s inside it for its children.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | Child `TreeItem`s, drawn indented under this node with branch lines. |
| `label` | `ReactNode` | — | What the node is ("Buffer", "Trainees"). Top-level nodes show it in medium weight. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# UserBadge

A person as a 24px badge: a picture or initials, with an optional name and online ring.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { UserBadge } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Plain content: avatar and name.
- **Keyboard:** None.

## Default

`src` is the picture; without it, or when it fails to load, the first letters of the first two words of `name` show. `online` draws a green 2px ring inside the circle; the badge stays 24px.

```tsx
import { UserBadge, Stack } from "@coditas-ai/sunset-ui"

export default function UserBadgeDefault() {
  return (
    <Stack direction="row" align="center" gap={4}>
      <UserBadge name="Asha Rao" />
      <UserBadge name="Asha Rao" online />
      <UserBadge name="Jean-Luc Picard" />
    </Stack>
  )
}
```

#### UserBadge

A person as a 24px badge: their picture, or their initials when there is none. `badge-name` adds their name and a line under it beside the badge.

| Prop | Type | Default | Description |
|---|---|---|---|
| `name` | `string` | — | The person's name: the source of the initials, the picture's alt text and (in `badge-name`) the visible name. |
| `online?` | `boolean` | `false` | Draws a green 2px ring inside the circle (the badge stays 24px). |
| `src?` | `string` | `none` | The picture's URL. Without it, or if it fails to load, the initials show. |
| `subtitle?` | `string` | `none` | A muted line under the name. Shown in `badge-name` only. |
| `variant?` | `"badge" \| "badge-name"` | `"badge"` | `badge` is the 24px circle alone; `badge-name` adds the name and `subtitle` beside it, truncated to fit. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## With a name

`variant="badge-name"` adds the name (13px, semibold) and `subtitle` (12px, muted) beside the badge. Both truncate.

```tsx
import { UserBadge, Stack } from "@coditas-ai/sunset-ui"

export default function UserBadgeName() {
  return (
    <Stack gap={4}>
      <UserBadge variant="badge-name" name="Asha Rao" subtitle="Account executive" online />
      <UserBadge variant="badge-name" name="A name that is much too long to fit" subtitle="So is this line under it, and both truncate" />
    </Stack>
  )
}
```


# Alert

A message in the page: information or an error.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Alert, AlertAction, AlertDescription, AlertTitle, AlertProps } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `alert`; a status alert also shows a status icon, not only a colour. With `href` it is a link instead.
- **Keyboard:** The dismiss button: Tab and Enter; a link alert: Tab and Enter.
- **Notes:** Its title says what happened in words.

## Default

A title, a description, an icon and an optional action. Alert renders `role="alert"`: screen readers announce it as soon as it appears, and again when its content changes. That suits an error or a status that arrives while the user is on the page. For a message that is there from the start, pass a `role` prop: it replaces `alert`, for example `role="status"` (announced without interrupting) or `role="note"` (not announced).

```tsx
import { WarningCircleIcon, InfoIcon } from "@phosphor-icons/react/ssr"
import { Alert, AlertAction, AlertDescription, AlertTitle, Button, Stack } from "@coditas-ai/sunset-ui"

export default function AlertDefault() {
  return (
    <Stack gap={3}>
      <Alert>
        <InfoIcon weight="duotone" />
        <AlertTitle>Heads up</AlertTitle>
        <AlertDescription>You can add components with the package&apos;s layout props.</AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <WarningCircleIcon weight="duotone" />
        <AlertTitle>Payment failed</AlertTitle>
        <AlertDescription>Your card was declined.</AlertDescription>
        <AlertAction>
          <Button variant="secondary" size="small">Retry</Button>
        </AlertAction>
      </Alert>
    </Stack>
  )
}
```

#### Alert

| Prop | Type | Default | Description |
|---|---|---|---|
| `dismissible?` | `boolean` | `false` | Show a × button that hides the alert. |
| `href?` | `string` | — | Makes the whole alert a link to this address, with a hover state. It is then a link, not an announcement. |
| `onDismiss?` | `() => void` | — | Called when the × is pressed, after the alert hides itself. |
| `shape?` | `"card" \| "default"` | `"default"` | `card` gives it the Card's corner radius and padding, to sit among Cards. |
| `variant?` | `"default" \| "destructive" \| "info" \| "success" \| "warning"` | `"default"` | `default` for neutral information (card background, bordered); `destructive`, `success`, `warning` and `info` use a tinted background, no border, and colour the text and icon. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AlertAction

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AlertDescription

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AlertTitle

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | A short pill before the title, such as "New" or "Beta". |
| `size?` | `"default" \| "lg"` | `"default"` | `lg` sets the title a size up, in semibold. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AlertProps

```ts
Sealed<DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement>> & { variant?: "default" | "destructive" | "info" | "success" | "warning" | null | undefined; dismissible?: boolean | undefined; onDismiss?: (() => void) | undefined; shape?: "card" | "default" | undefined; href?: string | undefined; }
```

## Status

`success`, `warning` and `info` for a state, next to `destructive`. All but the default have no border and a tinted background.

```tsx
import { CheckCircleIcon, InfoIcon, WarningIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr"
import { Alert, AlertDescription, AlertTitle, Stack } from "@coditas-ai/sunset-ui"

export default function AlertStatus() {
  return (
    <Stack gap={3}>
      <Alert variant="success">
        <CheckCircleIcon weight="duotone" />
        <AlertTitle>Saved</AlertTitle>
        <AlertDescription>Your changes are live.</AlertDescription>
      </Alert>
      <Alert variant="warning">
        <WarningIcon weight="duotone" />
        <AlertTitle>Storage almost full</AlertTitle>
        <AlertDescription>You have used 90% of your plan.</AlertDescription>
      </Alert>
      <Alert variant="info">
        <InfoIcon weight="duotone" />
        <AlertTitle>Scheduled maintenance</AlertTitle>
        <AlertDescription>Sunday, 02:00 to 03:00 UTC.</AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <WarningCircleIcon weight="duotone" />
        <AlertTitle>Payment failed</AlertTitle>
        <AlertDescription>Your card was declined.</AlertDescription>
      </Alert>
    </Stack>
  )
}
```

## Dismiss

`dismissible` adds a × that hides the alert; `onDismiss` is called as it hides. It can sit next to an `AlertAction`.

```tsx
import { InfoIcon } from "@phosphor-icons/react/ssr"
import { Alert, AlertAction, AlertDescription, AlertTitle, Button, Stack } from "@coditas-ai/sunset-ui"

export default function AlertDismiss() {
  return (
    <Stack gap={3}>
      <Alert variant="info" dismissible>
        <InfoIcon />
        <AlertTitle>New version available</AlertTitle>
        <AlertDescription>Reload to get the latest changes.</AlertDescription>
      </Alert>
      <Alert dismissible>
        <InfoIcon />
        <AlertTitle>Import finished</AlertTitle>
        <AlertDescription>42 rows were added.</AlertDescription>
        <AlertAction>
          <Button variant="secondary" size="small">View</Button>
        </AlertAction>
      </Alert>
    </Stack>
  )
}
```

## Card shape, link and label

`shape="card"` gives the alert the Card's radius and padding, to sit among Cards. `href` makes the whole alert a link, with a hover state (it is then a link, not an announcement). On AlertTitle, `size="lg"` sets it a size up and `label` adds a pill such as "New" before it.

```tsx
import { Alert, AlertDescription, AlertTitle, Stack } from "@coditas-ai/sunset-ui"

export default function AlertLink() {
  return (
    <Stack gap={3}>
      <Alert shape="card" variant="info" href="#billing">
        <AlertTitle size="lg" label="New">Invoices have moved</AlertTitle>
        <AlertDescription>They are under Billing now. Open Billing.</AlertDescription>
      </Alert>
      <Alert shape="card">
        <AlertTitle label="Beta">Shared drafts</AlertTitle>
        <AlertDescription>Anyone in the workspace can edit a shared draft.</AlertDescription>
      </Alert>
    </Stack>
  )
}
```


# Banner

A full-width notice across the top of a page or app.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Banner } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `status`; the icon matches the tone, so the tone is not only a colour.
- **Keyboard:** Its action and the dismiss button: Tab and Enter.
- **Notes:** Say what applies and until when in the text; the colour adds nothing a screen reader hears.

## Default

A strip for a notice that applies to everything under it: a trial ending, planned maintenance, a read-only mode. Put it above the TopBar or first in the page. `tone` is `neutral`, `info` (the default), `success`, `warning` or `destructive`; each has its own icon, so the tone never rests on colour alone. `action` puts a control at the end, such as a small Button or a Link; `dismissible` adds a × (`onDismiss` is called after it hides). It renders `role="status"`, so a banner that appears later is announced without interrupting. For a message about one part of the page, use Alert.

```tsx
import { Banner, Button, Link, Stack } from "@coditas-ai/sunset-ui"

export default function BannerDefault() {
  return (
    <Stack gap={3}>
      <Banner action={<Button variant="secondary" size="xsmall">Upgrade</Button>} dismissible>
        Your trial ends in 3 days.
      </Banner>
      <Banner tone="warning">
        Maintenance on Sunday from 02:00 to 04:00 UTC. <Link href="#status">Status page</Link>
      </Banner>
      <Banner tone="neutral">You are viewing this workspace as a guest. Changes are off.</Banner>
    </Stack>
  )
}
```

#### Banner

A full-width strip across the top of a page or app, for a notice that applies to everything under it: a trial ending, maintenance, a read-only mode. Put it above the TopBar or at the top of the page. For a message about one part of the page, use Alert.

| Prop | Type | Default | Description |
|---|---|---|---|
| `action?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | A control at the end of the strip, such as a small Button or a Link. |
| `dismissible?` | `boolean` | `false` | Show a × button that hides the banner. |
| `onDismiss?` | `() => void` | — | Called when the × is pressed, after the banner hides itself. |
| `tone?` | `"destructive" \| "info" \| "neutral" \| "success" \| "warning"` | `"info"` | The colour, with an icon of its own so the tone never rests on colour alone. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# PageState

Fills the page area with a loading message or an error and its retry action.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { PageState } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `status` while loading, so the message is announced politely; `alert` on an error, announced at once.
- **Keyboard:** Tab reaches the actions.

## Loading

`state="loading"` shows a spinner above `title` (default "Loading…") and an optional `description`. It is announced as a status.

```tsx
import { PageState } from "@coditas-ai/sunset-ui"

export default function PageStateLoading() {
  return <PageState state="loading" title="Loading deals" description="This takes a few seconds." />
}
```

#### PageState

Fills the page area, centred, with either a loading message or an error. Use it in place of a page's content while it loads or when loading it failed.

| Prop | Type | Default | Description |
|---|---|---|---|
| `compact?` | `boolean` | `false` | Drops the tall minimum height (384px), for a state inside a card or a panel rather than a whole page. |
| `description?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | A line under the title. |
| `icon?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | Error only: the icon in the chip. Default: a warning circle. |
| `state` | `"error" \| "loading"` | — | `loading` shows a spinner above `title`; `error` shows `icon`, `title`, `description` and the actions. |
| `title?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | The message: "Loading deals…" or what went wrong. Default: `"Loading…"` or `"Something went wrong"`. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Compact

`compact` drops the tall minimum height (384px), for a state inside a card or a panel.

```tsx
import { Button, Card, CardContent, PageState } from "@coditas-ai/sunset-ui"

export default function PageStateCompact() {
  return (
    <Card size="sm">
      <CardContent>
        <PageState state="error" compact title="Couldn't load the activity" description="Check your connection.">
          <Button size="small" variant="secondary">Try again</Button>
        </PageState>
      </CardContent>
    </Card>
  )
}
```

## Error

`state="error"` shows `icon` (a warning circle by default), `title`, `description`, and its children under them: put the retry `Button` there. It is announced as an alert.

```tsx
import { Button, PageState } from "@coditas-ai/sunset-ui"

export default function PageStateError() {
  return (
    <PageState state="error" title="Deals did not load" description="The server did not answer. Check your connection and try again.">
      <Button variant="secondary" size="small">Try again</Button>
    </PageState>
  )
}
```


# Progress

Shows how far a task has got.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Progress } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `progressbar` with `aria-valuenow`.
- **Keyboard:** None.
- **Notes:** Name it (`aria-label`) when no visible label sits next to it.

## Default

A value from 0 to 100; 0 is empty.

```tsx
import { Progress, Stack } from "@coditas-ai/sunset-ui"

export default function ProgressDefault() {
  return (
    <Stack gap={4}>
      <Progress value={25} aria-label="25%" />
      <Progress value={66} aria-label="66%" />
    </Stack>
  )
}
```

#### Progress

| Prop | Type | Default | Description |
|---|---|---|---|
| `target?` | `number` | — | A goal on the bar: a mark at this value (same scale as `value`). Bars only. |
| `tone?` | `"destructive" \| "info" \| "neutral" \| "success" \| "warning"` | — | Colours the bar: `neutral`, or a state: `success`, `warning`, `info` or `destructive`. Default: the primary colour. |
| `variant?` | `"circular" \| "default" \| "ticked"` | — | `ticked` draws the bar as thin vertical stripes, 12px tall; `circular` a 40px ring, with any children in its middle. Default: `"default"` (a solid 4px bar). |
| `getValueLabel?` | `(value: number, max: number) => string` | — | — |
| `max?` | `number` | — | — |
| `value?` | `number` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Tone

`tone` colours the bar: neutral, or a state: success, warning, info or destructive.

```tsx
import { Progress, Stack } from "@coditas-ai/sunset-ui"

export default function ProgressTone() {
  return (
    <Stack gap={4}>
      <Progress value={90} tone="neutral" aria-label="Neutral, 90%" />
      <Progress value={80} tone="success" aria-label="Success, 80%" />
      <Progress value={60} tone="warning" aria-label="Warning, 60%" />
      <Progress value={40} tone="info" aria-label="Info, 40%" />
      <Progress value={20} tone="destructive" aria-label="Destructive, 20%" />
    </Stack>
  )
}
```

## Ticked

`variant="ticked"` draws the bar as thin vertical stripes, 12px tall. The unlit stripes are a faint copy of the lit ones. Tones work too.

```tsx
import { Progress, Stack } from "@coditas-ai/sunset-ui"

export default function ProgressTicked() {
  return (
    <Stack gap={4}>
      <Progress variant="ticked" value={72} aria-label="72%" />
      <Progress variant="ticked" value={60} tone="success" aria-label="Success, 60%" />
      <Progress variant="ticked" value={40} tone="warning" aria-label="Warning, 40%" />
      <Progress variant="ticked" value={25} tone="neutral" aria-label="Neutral, 25%" />
      <Progress variant="ticked" value={0} aria-label="Empty" />
    </Stack>
  )
}
```

## Circular and a target

`variant="circular"` is a 40px ring, with any children (a percentage) in its middle. `target` puts a mark on a bar at a goal, on the same scale as `value`.

```tsx
import { Progress, Stack } from "@coditas-ai/sunset-ui"

export default function ProgressCircular() {
  return (
    <Stack gap={6}>
      <Stack direction="row" align="center" gap={4}>
        <Progress variant="circular" value={25} aria-label="Profile complete">25%</Progress>
        <Progress variant="circular" value={70} tone="success" aria-label="Tasks done">70%</Progress>
        <Progress variant="circular" value={90} tone="warning" aria-label="Storage used" />
      </Stack>
      <Progress value={55} target={80} aria-label="Sales against an 80% target" />
    </Stack>
  )
}
```


# Skeleton

A pulsing placeholder while content loads.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Skeleton } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A placeholder with no text, so nothing is read.
- **Keyboard:** None.
- **Notes:** Mark the region that is loading with `aria-busy`, or say "Loading" in text.

## Default

Shape it with your own wrapper's size.

```tsx
import { Skeleton, Stack } from "@coditas-ai/sunset-ui"

export default function SkeletonDefault() {
  return (
    <Stack direction="row" align="center" gap={4}>
      <div style={{ width: "3rem", height: "3rem", borderRadius: "50%", overflow: "hidden" }}>
        <Skeleton />
      </div>
      <Stack gap={2}>
        <div style={{ width: "13.75rem", height: "1rem" }}><Skeleton /></div>
        <div style={{ width: "10rem", height: "1rem" }}><Skeleton /></div>
      </Stack>
    </Stack>
  )
}
```

#### Skeleton

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Sonner

Toast notifications that appear briefly over the page.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Toaster, ToastOptions, toast } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A live region: each toast is announced. Its actions are buttons.
- **Keyboard:** Alt+T (Option+T) moves focus to the toasts (Sonner's hotkey); Tab moves through their actions.
- **Notes:** Don't put the only copy of an action in a toast: it times out.

## Default

Render `<Toaster />` once; call `toast()` from anywhere.

```tsx
"use client"

import { Button, toast, Stack } from "@coditas-ai/sunset-ui"

// <Toaster /> is rendered once, near the root (this site renders one).
export default function SonnerDefault() {
  return (
    <Stack direction="row" justify="center" wrap gap={2}>
      <Button variant="secondary" onClick={() => toast("Event created", { description: "Friday, March 14 at 10:00" })}>Default</Button>
      <Button variant="secondary" onClick={() => toast.success("Saved", { action: { label: "Undo", onClick: () => {} } })}>Success with action</Button>
      <Button variant="secondary" onClick={() => toast.error("Couldn't save")}>Error</Button>
      <Button
        variant="secondary"
        onClick={() => toast.promise(new Promise((r) => setTimeout(r, 1200)), { loading: "Saving…", success: "Saved", error: "Failed" })}
      >
        Promise
      </Button>
    </Stack>
  )
}
```

#### Toaster

| Prop | Type | Default | Description |
|---|---|---|---|
| `toastOptions?` | `Omit<ToastOptions, "actionButtonStyle" \| "cancelButtonStyle" \| "className" \| "classNames" \| "descriptionClassName" \| "style" \| "unstyled">` | — | Defaults for every toast: sonner's `toastOptions`, without its styling hooks. |
| `width?` | `string \| number` | — | Each toast's width: a number in px or any CSS length. Default: 356px. `position` places the stack (default `"bottom-right"`); a toast with `duration: Infinity` stays until it is closed. |
| `closeButton?` | `boolean` | — | — |
| `containerAriaLabel?` | `string` | — | — |
| `customAriaLabel?` | `string` | — | — |
| `dir?` | `"auto" \| "ltr" \| "rtl"` | — | — |
| `duration?` | `number` | — | — |
| `expand?` | `boolean` | — | — |
| `gap?` | `number` | — | — |
| `hotkey?` | `string[]` | — | — |
| `icons?` | `ToastIcons` | — | — |
| `id?` | `string` | — | — |
| `invert?` | `boolean` | — | — |
| `mobileOffset?` | `Offset` | — | — |
| `offset?` | `Offset` | — | — |
| `position?` | `Position` | — | — |
| `richColors?` | `boolean` | — | — |
| `swipeDirections?` | `SwipeDirection[]` | — | — |
| `theme?` | `"dark" \| "light" \| "system"` | — | — |
| `visibleToasts?` | `number` | — | — |

#### ToastOptions

Options for a single toast: sonner's, without its styling hooks.

```ts
Omit<ExternalToast, "action" | "actionButtonStyle" | "cancel" | "cancelButtonStyle" | "className" | "classNames" | "descriptionClassName" | "style" | "unstyled"> & { action?: ReactNode | SunsetAction; cancel?: ReactNode | SunsetAction; }
```

#### toast

Shows a toast in the nearest `<Toaster>`. Sonner's `toast`, sealed: no per-toast `className`, `style`, `classNames` or `unstyled`, and no `toast.custom`, which renders content with none of the toast's own look. Richer content goes in `description`.

```ts
((message: titleT, data?: ToastOptions | undefined) => string | number) & { success: (message: titleT, data?: ToastOptions | undefined) => string | number; info: (message: titleT, data?: ToastOptions | undefined) => string | number; warning: (message: titleT, data?: ToastOptions | undefined) => string | number; error: (message: titleT, data?: ToastOptions | undefined) => string | number; message: (message: titleT, data?: ToastOptions | undefined) => string | number; loading: (message: titleT, data?: ToastOptions | undefined) => string | number; promise: <T>(promise: PromiseT<T>, data?: PromiseOptions<T> | undefined) => (string & { unwrap: () => Promise<T>; }) | (number & { unwrap: () => Promise<T>; }) | { unwrap: () => Promise<T>; }; dismiss: (id?: string | number | undefined) => string | number; }
```

## Width, position and staying open

`width` on Toaster sets each toast's width (a number in px or any CSS length; default 356px); `position` places the stack (default `"bottom-right"`). A toast with `duration: Infinity` stays until it is closed or dismissed with `toast.dismiss(id)`.

```tsx
"use client"

import { Button, toast, Stack } from "@coditas-ai/sunset-ui"

// The site's <Toaster /> is the default one; `width` and `position` are props on yours.
export default function SonnerOptions() {
  return (
    <Stack direction="row" justify="center" wrap gap={2}>
      <Button
        variant="secondary"
        onClick={() => {
          const id = toast("Export ready", { duration: Infinity, action: { label: "Download", onClick: () => toast.dismiss(id) } })
        }}
      >
        Stays until closed
      </Button>
    </Stack>
  )
}
```


# Spinner

An indeterminate loading indicator.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Spinner } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `status`, named "Loading" (or its `aria-label`); with `label`, the status reads that text.
- **Keyboard:** None.

## Default

For waits of unknown length.

```tsx
import { Button, Spinner, Stack } from "@coditas-ai/sunset-ui"

export default function SpinnerDefault() {
  return (
    <Stack direction="row" align="center" gap={4}>
      <Spinner />
      <Button disabled>
        <Spinner /> Saving
      </Button>
    </Stack>
  )
}
```

#### Spinner

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | Text shown beside the spinner, such as "Saving…". Without it, screen readers hear "Loading". |
| `size?` | `"lg" \| "md" \| "sm"` | `"sm"` | `sm` 16px, `md` 24px, `lg` 32px. |
| … | | | Plus 486 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Sizes and a label

`size` is `sm` (16px), `md` (24px) or `lg` (32px). `label` shows text beside it, such as "Saving…", and is what screen readers hear.

```tsx
import { Spinner, Stack } from "@coditas-ai/sunset-ui"

export default function SpinnerSizes() {
  return (
    <Stack direction="row" align="center" justify="center" gap={6}>
      <Spinner size="sm" />
      <Spinner size="md" />
      <Spinner size="lg" />
      <Spinner label="Saving…" />
    </Stack>
  )
}
```


# Calendar

A month grid for picking a date, several dates or a range.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Calendar, CalendarDayButton } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `grid` of day buttons, named "30 August 2026, Sunday" (plus today, selected, counts and markers).
- **Keyboard:** Arrows move by day and week; PageUp/PageDown by month; Home/End to the week's ends; Enter or Space selects.

## Default

`mode` chooses single, multiple or range selection.

```tsx
"use client"

import * as React from "react"
import { Calendar } from "@coditas-ai/sunset-ui"

export default function CalendarDefault() {
  const [date, setDate] = React.useState<Date | undefined>(new Date(2026, 8, 24))
  return (
    <Calendar mode="single" selected={date} onSelect={setDate} defaultMonth={new Date(2026, 8, 1)} />
  )
}
```

#### Calendar

| Prop | Type | Default | Description |
|---|---|---|---|
| `buttonVariant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "link-destructive" \| "link-muted" \| "outline-destructive" \| "primary-outline" \| "secondary"` | `"ghost"` | Button `variant` for the previous/next month arrows (the day cells are always ghost). |
| `counts?` | `Record<string, number>` | `none` | A small number under the date (how many slots that day has), keyed `YYYY-MM-DD`. SLOTIFY-G015. |
| `fill?` | `boolean` | — | Takes its container's width, the days growing to share it (28px at least), for a calendar in a side panel or a card. Default: `false` (as wide as its days). |
| `markers?` | `Record<string, CalendarMarker>` | `none` | A dot under the date on the days that have something (a booking, a reminder), keyed `YYYY-MM-DD`: `{ "2026-12-04": { tone: "destructive", label: "Room booked" } }`. LNDOV-G023, PMOL-G014. Shows on a calendar that picks dates (`mode` set, as in DatePicker) and on one that only shows them (no `mode`). |
| `animate?` | `boolean` | — | Animate navigating between months. |
| `aria-label?` | `string` | — | The aria-label attribute to add to the container element. |
| `aria-labelledby?` | `string` | — | The aria-labelledby attribute to add to the container element. |
| `autoFocus?` | `boolean` | — | When a selection mode is set, DayPicker will focus the first selected day (if set) or today's date (if not disabled). |
| `broadcastCalendar?` | `boolean` | — | Display the weeks in the month following the broadcast calendar. Setting this prop will ignore {@link weekStartsOn} (always Monday) and {@link showOutsideDays} will default to true. |
| `captionLayout?` | `"dropdown" \| "dropdown-months" \| "dropdown-years" \| "label"` | — | Show dropdowns to navigate between months or years. |
| `dateLib?` | `Partial<DateLib>` | — | Replace the default date library with a custom one. Experimental: not guaranteed to be stable (may not respect semver). |
| `defaultMonth?` | `Date` | — | The initial month to show in the calendar. |
| `dir?` | `string` | — | The text direction of the calendar. Use `ltr` for left-to-right (default) or `rtl` for right-to-left. |
| `disabled?` | `Matcher \| Matcher[]` | — | Apply the `disabled` modifier to the matching days. Disabled days cannot be selected when in a selection mode is set. |
| `disableNavigation?` | `boolean` | — | Disable the navigation between months. This prop won't hide the navigation: to hide the navigation, use {@link hideNavigation}. |
| `endMonth?` | `Date` | — | The latest month to end the month navigation. |
| `firstWeekContainsDate?` | `1 \| 4` | — | The day of January that is always in the first week of the year. |
| `fixedWeeks?` | `boolean` | — | Display always 6 weeks per each month, regardless of the month’s number of weeks. Weeks will be filled with the days from the next month. |
| `footer?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | Add a footer to the calendar, acting as a live region. |
| `formatters?` | `Partial<Formatters>` | — | Formatters used to format dates to strings. Use this prop to override the default functions. |
| `hidden?` | `Matcher \| Matcher[]` | — | Apply the `hidden` modifier to the matching days. Will hide them from the calendar. |
| `hideNavigation?` | `boolean` | — | Hide the navigation buttons. This prop won't disable the navigation: to disable the navigation, use {@link disableNavigation}. |
| `hideWeekdays?` | `boolean` | — | Hide the row displaying the weekday row header. |
| `id?` | `string` | — | A unique id to add to the root element. |
| `ISOWeek?` | `boolean` | — | Use ISO week dates instead of the locale setting. Setting this prop will ignore `weekStartsOn` and `firstWeekContainsDate`. |
| `labels?` | `Partial<Labels>` | — | Labels creators to override the defaults. Use this prop to customize the aria-label attributes in DayPicker. |
| `lang?` | `string` | — | Add the language tag to the container element. |
| `locale?` | `Partial<DayPickerLocale>` | — | The locale object used to localize dates. Pass a locale from `react-day-picker/locale` to localize the calendar. |
| `mode?` | `"multiple" \| "range" \| "single"` | — | Enable the selection of a single day, multiple days, or a range of days. |
| `modifiers?` | `Record<string, Matcher \| Matcher[] \| undefined>` | — | Add modifiers to the matching days. |
| `month?` | `Date` | — | The month displayed in the calendar. |
| `navLayout?` | `"after" \| "around"` | — | Adjust the positioning of the navigation buttons. |
| `nonce?` | `string` | — | A cryptographic nonce ("number used once") which can be used by Content Security Policy for the inline `style` attributes. |
| `noonSafe?` | `boolean` | — | Keep calendar math at noon in the configured {@link timeZone} to avoid historical second-level offsets drifting dates across midnight. |
| `numberOfMonths?` | `number` | — | The number of displayed months. |
| `numerals?` | `Numerals` | — | The numeral system to use when formatting dates. |
| `onDayBlur?` | `DayEventHandler<FocusEvent<Element, Element>>` | — | Event handler when a day is blurred. |
| `onDayClick?` | `DayEventHandler<MouseEvent<Element, MouseEvent>>` | — | Event handler when a day is clicked. |
| `onDayFocus?` | `DayEventHandler<FocusEvent<Element, Element>>` | — | Event handler when a day is focused. |
| `onDayKeyDown?` | `DayEventHandler<KeyboardEvent<Element>>` | — | Event handler when a key is pressed on a day. |
| `onDayMouseEnter?` | `DayEventHandler<MouseEvent<Element, MouseEvent>>` | — | Event handler when the mouse enters a day. |
| `onDayMouseLeave?` | `DayEventHandler<MouseEvent<Element, MouseEvent>>` | — | Event handler when the mouse leaves a day. |
| `onMonthChange?` | `MonthChangeEventHandler` | — | Event fired when the user navigates between months. |
| `onNextClick?` | `MonthChangeEventHandler` | — | Event handler when the next month button is clicked. |
| `onPrevClick?` | `MonthChangeEventHandler` | — | Event handler when the previous month button is clicked. |
| `pagedNavigation?` | `boolean` | — | Paginate the month navigation displaying the `numberOfMonths` at a time. |
| `required?` | `boolean` | — | Whether the selection is required. |
| `reverseMonths?` | `boolean` | — | Render the months in reversed order (when {@link numberOfMonths} is set) to display the most recent month first. |
| `reverseYears?` | `boolean` | — | Reverse the order of years in the dropdown when using `captionLayout="dropdown"` or `captionLayout="dropdown-years"`. |
| `role?` | `"application" \| "dialog"` | — | The role attribute to add to the container element. |
| `showOutsideDays?` | `boolean` | — | Show the outside days (days falling in the next or the previous month). |
| `showWeekNumber?` | `boolean` | — | Show the week numbers column. Weeks are numbered according to the local week index. |
| `startMonth?` | `Date` | — | The earliest month to start the month navigation. |
| `timeZone?` | `string` | — | The time zone (IANA or UTC offset) to use in the calendar (experimental). |
| `title?` | `string` | — | Add a `title` attribute to the container element. |
| `today?` | `Date` | — | The today’s date. Default is the current date. This date will get the `today` modifier to style the day. |
| `useAdditionalDayOfYearTokens?` | `boolean` | — | Enable `YY` and `YYYY` for day of year tokens when formatting or parsing dates. |
| `useAdditionalWeekYearTokens?` | `boolean` | — | Enable `DD` and `DDDD` for week year tokens when formatting or parsing dates. |
| `weekStartsOn?` | `0 \| 1 \| 5 \| 2 \| 4 \| 3 \| 6` | — | The index of the first day of the week (0 - Sunday). Overrides the locale's default. |

#### CalendarDayButton

| Prop | Type | Default | Description |
|---|---|---|---|
| `day` | `CalendarDay` | — | The day to render. |
| `modifiers` | `Modifiers` | — | The modifiers to apply to the day. |
| … | | | Plus 286 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Markers and counts

`markers` puts a dot under the date on the days that have something, keyed `YYYY-MM-DD`, with a `tone` and a `label` read out with the day. `counts` shows a small number under the date, such as free slots. Both show on a calendar that picks dates (`mode` set) and on one that only shows them (no `mode`).

```tsx
import { Calendar } from "@coditas-ai/sunset-ui"

export default function CalendarMarkers() {
  return (
    <Calendar
      mode="single"
      defaultMonth={new Date(2026, 11, 1)}
      markers={{
        "2026-12-04": { tone: "destructive", label: "Room booked" },
        "2026-12-09": { tone: "destructive", label: "Room booked" },
        "2026-12-15": { label: "Reminder" },
      }}
      counts={{ "2026-12-07": 6, "2026-12-08": 3, "2026-12-10": 9 }}
    />
  )
}
```

## Markers on a calendar that only shows dates

Without a `mode` the days can't be picked, and `markers` and `counts` still show: a month of bookings to look at.

```tsx
import { Calendar } from "@coditas-ai/sunset-ui"

export default function CalendarMarkersDisplay() {
  return (
    <Calendar
      defaultMonth={new Date(2026, 11, 1)}
      markers={{
        "2026-12-04": { tone: "destructive", label: "Room booked" },
        "2026-12-11": { tone: "success", label: "Room free" },
        "2026-12-18": { label: "Reminder" },
      }}
      counts={{ "2026-12-07": 6, "2026-12-08": 3 }}
    />
  )
}
```

## Full width

`fill` makes the calendar take its container's width, the days growing to share it (28px at least): for a calendar in a side panel or a card.

```tsx
import { Calendar } from "@coditas-ai/sunset-ui"

export default function CalendarFill() {
  return <Calendar fill defaultMonth={new Date(2026, 11, 1)} />
}
```


# Checkbox

A box that is checked, unchecked or indeterminate.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Checkbox } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `checkbox` (`aria-checked` true, false or mixed).
- **Keyboard:** Tab reaches it; Space toggles.
- **Notes:** Label it with Label or `aria-label`.

## Default

`checked` and `onCheckedChange` control it.

```tsx
import { Checkbox, Label, Stack } from "@coditas-ai/sunset-ui"

export default function CheckboxDefault() {
  return (
    <Stack gap={3}>
      <Stack direction="row" align="center" gap={2}>
        <Checkbox id="c1" />
        <Label htmlFor="c1">Unchecked</Label>
      </Stack>
      <Stack direction="row" align="center" gap={2}>
        <Checkbox id="c2" defaultChecked />
        <Label htmlFor="c2">Checked</Label>
      </Stack>
      <Stack direction="row" align="center" gap={2}>
        <Checkbox id="c3" defaultChecked="indeterminate" />
        <Label htmlFor="c3">Indeterminate</Label>
      </Stack>
      <Stack direction="row" align="center" gap={2}>
        <Checkbox id="c4" disabled />
        <Label htmlFor="c4">Disabled</Label>
      </Stack>
    </Stack>
  )
}
```

#### Checkbox

| Prop | Type | Default | Description |
|---|---|---|---|
| `checked?` | `CheckedState` | — | — |
| `defaultChecked?` | `CheckedState` | — | — |
| `onCheckedChange?` | `(checked: CheckedState) => void` | — | — |
| `required?` | `boolean` | — | — |
| … | | | Plus 287 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# ColorSwatch

A row of round colour swatches to pick one.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { ColorSwatch, ColorSwatchGroup } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `ColorSwatch` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** `radiogroup` of `radio`s, each named by its `label` (also its tooltip).
- **Keyboard:** Tab enters at the chosen colour; arrow keys move and pick.
- **Notes:** Name the group (`aria-label` or a FieldSet legend). The chosen swatch shows a ring and a check, not only its colour.

## Default

ColorSwatchGroup is a radio group: `value` and `onValueChange` (or `defaultValue`), `size` `md` (28px) or `sm` (20px). Each ColorSwatch takes a `value`, a `color` (any CSS colour) and a `label`, its name in the tooltip and for screen readers. The chosen one has a ring and a check mark.

```tsx
import { ColorSwatch, ColorSwatchGroup, Stack } from "@coditas-ai/sunset-ui"

const COLOURS = [
  { value: "blue", color: "#4A93FF", label: "Ocean blue" },
  { value: "green", color: "#2E9E6A", label: "Fern green" },
  { value: "amber", color: "#E8A33D", label: "Amber" },
  { value: "rose", color: "#D9577A", label: "Rose" },
  { value: "slate", color: "#5B6577", label: "Slate" },
  { value: "paper", color: "#FAFAF7", label: "Paper" },
]

export default function ColorSwatchDefault() {
  return (
    <Stack gap={3}>
      <ColorSwatchGroup aria-label="Cover colour" defaultValue="blue">
        {COLOURS.map((c) => <ColorSwatch key={c.value} value={c.value} color={c.color} label={c.label} />)}
      </ColorSwatchGroup>
      <ColorSwatchGroup aria-label="Label colour" defaultValue="rose" size="sm">
        {COLOURS.map((c) => <ColorSwatch key={c.value} value={c.value} color={c.color} label={c.label} />)}
      </ColorSwatchGroup>
    </Stack>
  )
}
```

#### ColorSwatch

One colour in a ColorSwatchGroup: a round swatch, with a check mark when it is chosen and its name in a tooltip.

| Prop | Type | Default | Description |
|---|---|---|---|
| `color` | `string` | — | Any CSS colour: `"#4A93FF"`, `"var(--sunset-chart-2)"`. |
| `label` | `string` | — | The colour's name, for the tooltip and screen readers ("Ocean blue"). |
| `checked?` | `boolean` | — | — |
| `required?` | `boolean` | — | — |
| `value` | `string` | — | — |
| … | | | Plus 284 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ColorSwatchGroup

A row of colour swatches to pick one: a cover colour, a label colour, a theme accent. A radio group: Tab enters at the chosen colour, the arrow keys move between them and pick.

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"md" \| "sm"` | `"md"` | `sm` 20px swatches, `md` 28px. |
| `defaultValue?` | `string` | — | — |
| `dir?` | `Direction` | — | — |
| `disabled?` | `boolean` | — | — |
| `form?` | `string` | — | — |
| `loop?` | `boolean` | — | — |
| `name?` | `string` | — | — |
| `onValueChange?` | `(value: string) => void` | — | — |
| `orientation?` | `"horizontal" \| "vertical"` | — | — |
| `required?` | `boolean` | — | — |
| `value?` | `string` | — | — |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Combobox

A text field that filters a list of options as you type.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Combobox, ComboboxChip, ComboboxChips, ComboboxChipsInput, ComboboxCollection, ComboboxContent, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `ComboboxContent` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** `combobox` input with a `listbox` of `option`; chips have named remove buttons.
- **Keyboard:** Type to filter; ArrowDown opens and moves; Enter selects; Escape closes (a second Escape never clears the value; the × does).
- **Notes:** Label the input (Label or `aria-label`).

## Default

Filters as you type; `value` and `onValueChange` control the selection.

```tsx
"use client"

import * as React from "react"
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList, Stack } from "@coditas-ai/sunset-ui"

const frameworks = ["Next.js", "Remix", "Astro", "Vite", "Nuxt", "SvelteKit"]

export default function ComboboxDefault() {
  const [value, setValue] = React.useState<string | null>(null)
  return (
    <Stack gap={2}>
      <Combobox items={frameworks} value={value} onValueChange={setValue}>
        <ComboboxInput placeholder="Pick a framework…" aria-label="Framework" />
        <ComboboxContent>
          <ComboboxList>
            {(item: string) => (
              <ComboboxItem key={item} value={item}>
                {item}
              </ComboboxItem>
            )}
          </ComboboxList>
          <ComboboxEmpty>No framework found.</ComboboxEmpty>
        </ComboboxContent>
      </Combobox>
      <p style={{ margin: 0, fontSize: "0.8125rem" }}>Selected: {value ?? "none"}</p>
    </Stack>
  )
}
```

#### Combobox

Base UI's Combobox root, with two options for a multiple pick list: `keepOpen` and `keepSearch`. Everything else is Base UI's own (`items`, `multiple`, `value`, `open`, `inputValue`, `filter`, ...).

| Prop | Type | Default | Description |
|---|---|---|---|
| `keepOpen?` | `boolean` | `false` | The list stays open after a pick, so several can be picked in a row (Escape, a click outside or Tab still close it). |
| `keepSearch?` | `boolean` | `false` | The typed search stays in the field after a pick, so the next pick is from the same results. |
| `actionsRef?` | `RefObject<Actions \| null>` | — | A ref to imperative actions. - `unmount`: Manually unmounts the combobox. Call this after any externally controlled closing animation finishes. |
| `autoComplete?` | `string` | — | Provides a hint to the browser for autofill. |
| `autoHighlight?` | `boolean` | — | Whether the first matching item is highlighted automatically while filtering. |
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `defaultInputValue?` | `string \| number \| readonly string[]` | — | The uncontrolled input value when initially rendered. |
| `defaultOpen?` | `boolean` | — | Whether the popup is initially open. |
| `defaultValue?` | `NonNullable<ComboboxValueType<Value, Multiple>>` | — | The uncontrolled selected value of the combobox when it's initially rendered. |
| `disabled?` | `boolean` | — | Whether the component should ignore user interaction. |
| `filter?` | `(item: Item, query: string, itemToString?: ((item: Item) => string) \| undefined) => boolean` | — | Filter function used to match items vs input query. Receives the source item, which is the derived value's item when `items` is a `createItems()` collection, and the item itself otherwise. |
| `filteredItems?` | `readonly Item[] \| readonly Group<Item>[]` | — | Filtered items to display in the list. When provided, the list uses these items instead of filtering the `items` prop internally. When `items` is also provided, this array must preserve its flat or grouped structure. With a `createItems()` collection, pass source items rather than derived values. Nullish entries are not supported, as in `items`. Use when you want to control filtering logic externally with the `useFilter()` hook. |
| `form?` | `string` | — | Identifies the form that owns the internal input. Useful when the combobox is rendered outside the form. |
| `grid?` | `boolean` | — | Whether list items are presented in a grid layout. When enabled, arrow keys navigate across rows and columns inferred from DOM rows. |
| `highlightItemOnHover?` | `boolean` | — | Whether moving the pointer over items should highlight them. Disabling this prop allows CSS `:hover` to be differentiated from the `:focus` (`data-highlighted`) state. |
| `id?` | `string` | — | The id of the component. |
| `inline?` | `boolean` | — | Whether the list is rendered inline without using the component's own popup. |
| `inputRef?` | `((instance: HTMLInputElement \| null) => void \| (() => VoidOrUndefinedOnly)) \| RefObject<HTMLInputElement \| null>` | — | A ref to the hidden input element. |
| `inputValue?` | `string \| number \| readonly string[]` | — | The input value of the combobox. Use when controlled. |
| `isItemEqualToValue?` | `(itemValue: Value, value: Value) => boolean` | — | Custom comparison logic used to determine if a combobox item value matches the current selected value. Useful when item values are objects without matching referentially. With a `createItems()` collection, both arguments are derived values. Defaults to `Object.is` comparison. |
| `items?` | `readonly any[] \| readonly Group<any>[] \| ComboboxItemCollection<Item, Value>` | — | The items to be displayed in the list. Can be a flat array of items, an array of groups with items, or a collection created by the `createItems()` function, which derives each item's selection value and label. Nullish entries are not supported: remove them from the data before passing it. |
| `itemToStringLabel?` | `(itemValue: Value) => string` | — | When the item values are objects (`<Combobox.Item value={object}>`), this function converts the object value to a string representation for display in the input. If the shape of the object is `{ value, label }`, the label will be used automatically without needing to specify this prop. With a `createItems()` collection, this receives the derived value, and the collection's `getLabel` takes precedence for values it can resolve. |
| `itemToStringValue?` | `(itemValue: Value) => string` | — | When the item values are objects (`<Combobox.Item value={object}>`), this function converts the object value to a string representation for form submission. If the shape of the object is `{ value, label }`, the value will be used automatically without needing to specify this prop. With a `createItems()` collection, this receives the derived value. |
| `limit?` | `number` | — | The maximum number of items to display in the list. |
| `locale?` | `string \| Locale \| readonly (string \| Locale)[]` | — | The locale to use for string comparison. Defaults to the user's runtime locale. |
| `loopFocus?` | `boolean` | — | Whether to loop keyboard focus back to the input when the end of the list is reached while using the arrow keys. The first item can then be reached by pressing <kbd>ArrowDown</kbd> again from the input, or the last item can be reached by pressing <kbd>ArrowUp</kbd> from the input. The input is always included in the focus loop per [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/). When disabled, focus does not move when on the last element and the user presses <kbd>ArrowDown</kbd>, or when on the first element and the user presses <kbd>ArrowUp</kbd>. |
| `modal?` | `boolean` | — | Determines if the popup enters a modal state when open. - `true`: user interaction is limited to the popup: document page scroll is locked and pointer interactions on outside elements are disabled. - `false`: user interaction with the rest of the document is allowed. |
| `multiple?` | `NonNullable<Multiple>` | — | Whether multiple items can be selected. |
| `name?` | `string` | — | Identifies the field when a form is submitted. |
| `onInputValueChange?` | `(inputValue: string, eventDetails: ChangeEventDetails) => void` | — | Event handler called when the input value changes. |
| `onItemHighlighted?` | `(highlightedValue: Value \| undefined, eventDetails: HighlightEventDetails) => void` | — | Callback fired when an item is highlighted or unhighlighted. Receives the highlighted item value (or `undefined` if no item is highlighted) and event details with a `reason` property describing why the highlight changed. The `reason` can be: - `'keyboard'`: the highlight changed due to keyboard navigation. - `'pointer'`: the highlight changed due to pointer hovering. - `'none'`: the highlight changed programmatically. |
| `onOpenChange?` | `(open: boolean, eventDetails: ChangeEventDetails) => void` | — | Event handler called when the popup is opened or closed. |
| `onOpenChangeComplete?` | `(open: boolean) => void` | — | Event handler called after any animations complete when the popup is opened or closed. |
| `onValueChange?` | `(value: ComboboxValueType<Value, Multiple> \| (Multiple extends true ? never : null), eventDetails: ChangeEventDetails) => void` | — | Event handler called when the selected value of the combobox changes. |
| `open?` | `boolean` | — | Whether the popup is currently open. Use when controlled. |
| `openOnInputClick?` | `boolean` | — | Whether the popup opens when clicking the input. |
| `readOnly?` | `boolean` | — | Whether the user should be unable to choose a different option from the popup. |
| `required?` | `boolean` | — | Whether the user must choose a value before submitting a form. |
| `value?` | `NonNullable<ComboboxValueType<Value, Multiple>>` | — | The selected value of the combobox. Use when controlled. |
| `virtualized?` | `boolean` | — | Whether the items are being externally virtualized. |

#### ComboboxCollection

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` | `(item: any, index: number) => ReactNode` | — | — |

#### ComboboxContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `Align` | — | How to align the popup relative to the specified side. |
| `alignOffset?` | `number \| OffsetFunction` | — | Additional offset along the alignment axis in pixels. Also accepts a function that returns the offset to read the dimensions of the anchor and positioner elements, along with its side and alignment. |
| `anchor?` | `Element \| VirtualElement \| RefObject<Element \| null> \| (() => Element \| VirtualElement \| null)` | — | An element to position the popup against. By default, the popup will be positioned against the trigger. |
| `finalFocus?` | `boolean \| RefObject<HTMLElement \| null> \| ((closeType: InteractionType) => boolean \| void \| HTMLElement \| null)` | — | Determines the element to focus when the popup is closed. |
| `initialFocus?` | `boolean \| RefObject<HTMLElement \| null> \| ((openType: InteractionType) => boolean \| void \| HTMLElement \| null)` | — | Determines the element to focus when the popup is opened. |
| `side?` | `Side` | — | Which side of the anchor element to align the popup against. May automatically change to avoid collisions. |
| `sideOffset?` | `number \| OffsetFunction` | — | Distance between the anchor and the popup in pixels. Also accepts a function that returns the distance to read the dimensions of the anchor and positioner elements, along with its side and alignment. |
| … | | | Plus 275 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComboboxEmpty

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 275 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComboboxGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| `items?` | `readonly any[]` | — | Items to be rendered within this group. When provided, child `Collection` components will use these items. |
| … | | | Plus 275 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComboboxInput

| Prop | Type | Default | Description |
|---|---|---|---|
| `fullWidth?` | `boolean` | — | Stretch to fill the width of its container. For any other specific width, wrap ComboboxInput in a container of that width (the same pattern as SelectTrigger's fullWidth). |
| `icon?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | Before the text: an icon, or the picked item's small Avatar (SLOTIFY-G029). Decorative: hidden from screen readers, as the text names the value. |
| `showClear?` | `boolean` | `false` | Show an × button that clears the input and selection. It appears only while there's text or a selection, and replaces the chevron while it's shown. |
| `showTrigger?` | `boolean` | `true` | Show the chevron button at the end of the input that opens the list. |
| `disabled?` | `boolean` | — | Whether the component should ignore user interaction. |
| … | | | Plus 303 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComboboxItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `disabled?` | `boolean` | — | Whether the component should ignore user interaction. |
| `index?` | `number` | — | The index of the item in the list. Improves performance when specified by avoiding the need to calculate the index automatically from the DOM. |
| `nativeButton?` | `boolean` | — | Whether the component renders a native `<button>` element when replacing it via the `render` prop. Set to `true` if the rendered element is a native button. |
| `onClick?` | `(event: BaseUIEvent<MouseEvent<HTMLDivElement, MouseEvent>>) => void` | — | An optional click handler for the item when selected. It fires when clicking the item with the pointer, as well as when pressing `Enter` with the keyboard if the item is highlighted when the `Input` or `List` element has focus. |
| `value?` | `any` | — | A unique value that identifies this item. |
| … | | | Plus 272 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComboboxLabel

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 275 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComboboxList

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...> \| ((item: any, index: number) => ReactNode)` | — | — |
| … | | | Plus 274 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComboboxSelectAll

A "Select all" row for a multiple Combobox, at the top of ComboboxContent (SLOTIFY-G005). It shows checked when every item is picked and a dash when some are; you keep the value, so set it in `onSelectAllChange`.

| Prop | Type | Default | Description |
|---|---|---|---|
| `onSelectAllChange` | `(selectAll: boolean) => void` | — | Called with `true` to pick every item, `false` to clear the picks. |
| `selectedCount` | `number` | — | How many items are picked now. |
| `total` | `number` | — | How many items can be picked. |
| … | | | Plus 287 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComboboxSeparator

| Prop | Type | Default | Description |
|---|---|---|---|
| `orientation?` | `Orientation` | — | The orientation of the separator. |
| … | | | Plus 275 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComboboxTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| `disabled?` | `boolean` | — | Whether the component should ignore user interaction. |
| `nativeButton?` | `boolean` | — | Whether the component renders a native `<button>` element when replacing it via the `render` prop. Set to `false` if the rendered element is not a button (for example, `<div>`). |
| … | | | Plus 284 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### useComboboxAnchor

```ts
() => RefObject<HTMLDivElement | null>
```

## Server-side search

For options that come from a server: pass `filter={null}` so Combobox shows the `items` you give it instead of filtering them, run your search in `onInputValueChange` and set `items` from the result. Show progress in a `ComboboxStatus` above the list (it is read out politely to screen readers). Keep the selected option in `items`, or the input loses its label when the results change. The example fakes a server with a timeout.

```tsx
"use client"

import * as React from "react"
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxList, ComboboxStatus, Stack } from "@coditas-ai/sunset-ui"

const ALL = ["Acme Corp", "Apex Labs", "Birch & Co", "Cobalt Systems", "Delta Freight", "Evergreen Foods", "Fathom Analytics", "Granite Works", "Harbor Logistics", "Ironwood Capital"]

// Stands in for a request: waits, then returns the companies that match.
function fakeSearch(query: string): Promise<string[]> {
  return new Promise((resolve) => setTimeout(() => resolve(ALL.filter((c) => c.toLowerCase().includes(query.toLowerCase()))), 600))
}

export default function ComboboxServerSearch() {
  const [value, setValue] = React.useState<string | null>(null)
  const [results, setResults] = React.useState<string[]>([])
  const [loading, setLoading] = React.useState(false)
  const latest = React.useRef(0)

  function search(query: string) {
    const id = ++latest.current
    if (!query) {
      setResults([])
      setLoading(false)
      return
    }
    setLoading(true)
    fakeSearch(query).then((found) => {
      if (id !== latest.current) return // a newer search is running
      setResults(found)
      setLoading(false)
    })
  }

  // The selected company stays in `items` so the input can still show it once the results change.
  const items = value && !results.includes(value) ? [value, ...results] : results

  return (
    <Stack gap={2}>
      <Combobox items={items} filter={null} value={value} onValueChange={setValue} onInputValueChange={search}>
        <ComboboxInput placeholder="Search companies…" aria-label="Company" />
        <ComboboxContent>
          <ComboboxStatus>{loading ? "Searching…" : results.length === 0 ? "Type to search." : null}</ComboboxStatus>
          <ComboboxList>
            {(item: string) => (
              <ComboboxItem key={item} value={item}>
                {item}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <p style={{ margin: 0, fontSize: "0.8125rem" }}>Selected: {value ?? "none"}</p>
    </Stack>
  )
}
```

#### ComboboxStatus

A line of status in the list for options that load from a server, such as "Searching…" (read out politely to screen readers). Keep it rendered and change its children; it takes no space while empty. Put it inside `ComboboxContent`, above the `ComboboxList`.

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 275 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Several values

`multiple` on Combobox picks several. Show the picks as `ComboboxChip`s inside `ComboboxChips`, with `ComboboxChipsInput` to type in, and anchor `ComboboxContent` to the chips field (`anchor`). `value` is then an array.

```tsx
"use client"

import * as React from "react"
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
} from "@coditas-ai/sunset-ui"

const PEOPLE = ["Ada Lovelace", "Grace Hopper", "Alan Turing", "Katherine Johnson", "Linus Torvalds"]

// Several values: `multiple`, the picks as chips in ComboboxChips, and the list anchored to the chips field.
export default function ComboboxMultiple() {
  const [value, setValue] = React.useState<string[]>(["Ada Lovelace"])
  const anchor = React.useRef<HTMLDivElement>(null)
  return (
    <Combobox items={PEOPLE} multiple value={value} onValueChange={setValue}>
      <ComboboxChips ref={anchor}>
        <ComboboxValue>
          {(picked: string[]) => picked.map((name) => <ComboboxChip key={name}>{name}</ComboboxChip>)}
        </ComboboxValue>
        <ComboboxChipsInput placeholder="Add people" aria-label="Reviewers" />
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <ComboboxEmpty>No one found.</ComboboxEmpty>
        <ComboboxList>
          {(name: string) => (
            <ComboboxItem key={name} value={name}>
              {name}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
```

#### ComboboxChips

| Prop | Type | Default | Description |
|---|---|---|---|
| `maxChips?` | `number` | `all` | Show at most this many chips, then a "+N" for the rest, so a long selection doesn't grow the field (SLOTIFY-G007, Codisoc G17). The rest stay selected. |
| `singleLine?` | `boolean` | `false` | Keeps the field one line tall (40px), for a filter in a toolbar: chips that don't fit hide behind a "+N", and the field never grows (LNDOV-G013). |
| … | | | Plus 275 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComboboxChip

| Prop | Type | Default | Description |
|---|---|---|---|
| `showRemove?` | `boolean` | `true` | Show an × on the chip that removes it from the selection. |
| … | | | Plus 275 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComboboxChipsInput

| Prop | Type | Default | Description |
|---|---|---|---|
| `disabled?` | `boolean` | — | Whether the component should ignore user interaction. |
| … | | | Plus 304 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ComboboxValue

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...> \| ((selectedValue: any) => ReactNode)` | — | Accepts a function that returns a `ReactNode` to format the selected value. Treat the value as read-only: in `multiple` mode it may be a shared frozen array when nothing is selected. |
| `placeholder?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | The placeholder value to display when no value is selected. This is overridden by `children` if specified, or by a null item's label in `items`. |

## Width

`fullWidth` matters only in a flex row, where the input otherwise shrinks to its content. In a block, flex-column or grid container it already fills the container, with or without `fullWidth`.

```tsx
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxList, Stack } from "@coditas-ai/sunset-ui"

const items = ["One", "Two", "Three"]

function Picker({ fullWidth, label }: { fullWidth?: boolean; label: string }) {
  return (
    <Combobox items={items}>
      <ComboboxInput placeholder={label} aria-label={label} fullWidth={fullWidth} />
      <ComboboxContent>
        <ComboboxList>{(item: string) => <ComboboxItem key={item} value={item}>{item}</ComboboxItem>}</ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

const box = { width: "26.25rem", padding: "var(--sunset-space-2)", border: "1px dashed var(--sunset-border)", borderRadius: "0.5rem" }

export default function ComboboxWidth() {
  return (
    <Stack gap={3}>
      <div style={{ ...box, display: "flex", gap: "var(--sunset-space-2)" }}>
        <Picker label="Flex row: shrinks to content" />
      </div>
      <div style={{ ...box, display: "flex", gap: "var(--sunset-space-2)" }}>
        <Picker label="Flex row + fullWidth: fills it" fullWidth />
      </div>
      <div style={box}>
        <Picker label="Block container: fills it, fullWidth or not" />
      </div>
    </Stack>
  )
}
```

## Select all, +N and staying open

`ComboboxSelectAll` at the top of the list picks or clears every item (you set the value in `onSelectAllChange`). `maxChips` on ComboboxChips shows that many chips, then "+N". `keepOpen` on Combobox keeps the list open after each pick, and `keepSearch` keeps the typed text, so several can be picked from one search (Escape, Tab or a click outside still close it).

```tsx
"use client"

import * as React from "react"
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxSelectAll,
  ComboboxValue,
} from "@coditas-ai/sunset-ui"

const STACKS = ["React", "Angular", "Vue", "Node", "Java", "Python", "Go"]

// Select all at the top, two chips then "+N", and the list kept open with the search kept after each pick.
export default function ComboboxSelectAllPreview() {
  const [value, setValue] = React.useState<string[]>(["React", "Node", "Java"])
  const anchor = React.useRef<HTMLDivElement>(null)
  return (
    <Combobox
      items={STACKS}
      multiple
      value={value}
      onValueChange={setValue}
      keepOpen
      keepSearch
    >
      <ComboboxChips ref={anchor} maxChips={2}>
        <ComboboxValue>
          {(picked: string[]) => picked.map((name) => <ComboboxChip key={name}>{name}</ComboboxChip>)}
        </ComboboxValue>
        <ComboboxChipsInput placeholder="Add stacks" aria-label="Tech stacks" />
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <ComboboxSelectAll
          selectedCount={value.length}
          total={STACKS.length}
          onSelectAllChange={(all) => setValue(all ? STACKS : [])}
        />
        <ComboboxEmpty>No stack found.</ComboboxEmpty>
        <ComboboxList>
          {(name: string) => (
            <ComboboxItem key={name} value={name}>
              {name}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
```

## In a toolbar

`icon` on ComboboxInput sits before the text, such as the picked person's small Avatar. `singleLine` on ComboboxChips keeps the field one line tall: chips that don't fit hide behind a "+N", for a filter in a toolbar.

```tsx
"use client"

import * as React from "react"
import { Avatar, AvatarFallback, Combobox, ComboboxChip, ComboboxChips, ComboboxChipsInput, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxList, ComboboxValue, Grid, GridItem } from "@coditas-ai/sunset-ui"

const PEOPLE = ["Ada Lovelace", "Grace Hopper", "Alan Turing", "Katherine Johnson", "Edsger Dijkstra"]

export default function ComboboxToolbar() {
  const anchor = React.useRef<HTMLDivElement>(null)
  return (
    <Grid gap={2}>
      <GridItem span={5}>
        <Combobox items={PEOPLE} defaultValue="Ada Lovelace">
          <ComboboxInput
            fullWidth
            aria-label="Owner"
            icon={
              <Avatar size="sm">
                <AvatarFallback>AL</AvatarFallback>
              </Avatar>
            }
          />
          <ComboboxContent>
            <ComboboxList>{(p: string) => <ComboboxItem key={p} value={p}>{p}</ComboboxItem>}</ComboboxList>
          </ComboboxContent>
        </Combobox>
      </GridItem>
      <GridItem span={7}>
        <Combobox items={PEOPLE} multiple defaultValue={PEOPLE.slice(0, 4)}>
          <ComboboxChips ref={anchor} singleLine>
            <ComboboxValue>{(values: string[]) => values.map((v) => <ComboboxChip key={v}>{v}</ComboboxChip>)}</ComboboxValue>
            <ComboboxChipsInput aria-label="Reviewers" />
          </ComboboxChips>
          <ComboboxContent anchor={anchor}>
            <ComboboxList>{(p: string) => <ComboboxItem key={p} value={p}>{p}</ComboboxItem>}</ComboboxList>
          </ComboboxContent>
        </Combobox>
      </GridItem>
    </Grid>
  )
}
```


# DatePicker

A field that opens a calendar to pick a date, a date and time, a date range or a time.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { DatePicker, DateRangePicker, DateTimePicker, TimePicker, DatePickerProps, DateRangePickerProps, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `DatePicker`, `DateRangePicker`, `DateTimePicker`, `TimePicker` render into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** A trigger `button` named by its label and the shown date ("Due date, Sep 24, 2026"), and a Calendar in a dialog.
- **Keyboard:** Enter opens; the calendar's keys apply; Escape closes and returns focus.

## Default

`value` and `onValueChange` control the date (or `defaultValue` to start with one). Values are local `Date` objects in the viewer's time zone, not UTC.

```tsx
"use client"

import * as React from "react"
import { DatePicker } from "@coditas-ai/sunset-ui"

export default function DatePickerDefault() {
  const [date, setDate] = React.useState<Date | undefined>(new Date(2026, 8, 24))
  return (
    <DatePicker value={date} onValueChange={setDate} aria-label="Due date" fullWidth />
  )
}
```

#### DatePicker

| Prop | Type | Default | Description |
|---|---|---|---|
| `clearable?` | `boolean` | `false` | An × in the trigger that clears the picked value (VENDR-G033). |
| `counts?` | `Record<string, number>` | `none` | A small number under the date (how many slots that day has), keyed `YYYY-MM-DD`. SLOTIFY-G015. |
| `defaultMonth?` | `Date` | — | Month the calendar opens on when nothing is picked. Default: the current month. |
| `defaultValue?` | `Date` | `none` | The date a picker starts with when `value` isn't set. |
| `footer?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | Under the calendar, above a divider: such as "Today" and "Clear" buttons. |
| `format?` | `string` | — | How the trigger writes a date, from `d`/`dd` (day), `M`/`MM`/`MMM`/`MMMM` (month) and `yy`/`yyyy` (year), e.g. `"dd/MM/yyyy"` gives 04/12/2026 (MISA-G006, PMS2-G020, VENDR-G032, Codisoc G19). Default: the locale's short date ("Dec 4, 2026"). |
| `fullWidth?` | `boolean` | `false` | Stretch the trigger to fill the width of its container. |
| `locale?` | `string` | `"en-US"` | BCP 47 locale for the text in the trigger, e.g. `"en-GB"`. |
| `markers?` | `Record<string, CalendarMarker>` | `none` | A dot under the date on the days that have something (a booking, a reminder), keyed `YYYY-MM-DD`: `{ "2026-12-04": { tone: "destructive", label: "Room booked" } }`. LNDOV-G023, PMOL-G014. Shows on a calendar that picks dates (`mode` set, as in DatePicker) and on one that only shows them (no `mode`). |
| `maxDate?` | `Date` | `none` | Latest date that can be picked; later days are disabled. |
| `minDate?` | `Date` | `none` | Earliest date that can be picked; earlier days are disabled. |
| `onOpenChange?` | `(open: boolean) => void` | — | Called when the calendar opens or closes. |
| `onValueChange?` | `(date: Date \| undefined) => void` | — | Called with the picked date. |
| `open?` | `boolean` | — | Whether the calendar is open, for a controlled picker. Default: the picker opens and closes itself. |
| `placeholder?` | `string` | — | Text shown while nothing is picked. Default: the component's own ("Pick a date", ...). |
| `value?` | `Date` | — | The picked date, for a controlled picker. A local `Date`; its time is ignored. |
| … | | | Plus 283 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DatePickerProps

```ts
TriggerProps & { placeholder?: string | undefined; locale?: string | undefined; fullWidth?: boolean | undefined; format?: string | undefined; clearable?: boolean | undefined; } & PickerPopover & { value?: Date | undefined; defaultValue?: Date | undefined; onValueChange?: ((date: Date | undefined) => void) | undefined; minDate?: Date | undefined; maxDate?: Date | undefined; defaultMonth?: Date | undefined; } & Pick<SealedUnion<DayPickerProps, "classNames" | "components" | "modifiersClassNames" | "modifiersStyles" | "styles"> & { buttonVariant?: "default" | "destructive" | "ghost" | "link" | "link-destructive" | "link-muted" | "outline-destructive" | "primary-outline" | "secondary" | null | undefined; markers?: Record<string, CalendarMarker> | undefined; counts?: Record<string, number> | undefined; fill?: boolean | undefined; }, "counts" | "markers">
```

#### DateRangePickerProps

```ts
TriggerProps & { placeholder?: string | undefined; locale?: string | undefined; fullWidth?: boolean | undefined; format?: string | undefined; clearable?: boolean | undefined; } & PickerPopover & { value?: DateRange | undefined; defaultValue?: DateRange | undefined; onValueChange?: ((range: DateRange | undefined) => void) | undefined; minDate?: Date | undefined; maxDate?: Date | undefined; defaultMonth?: Date | undefined; } & Pick<SealedUnion<DayPickerProps, "classNames" | "components" | "modifiersClassNames" | "modifiersStyles" | "styles"> & { buttonVariant?: "default" | "destructive" | "ghost" | "link" | "link-destructive" | "link-muted" | "outline-destructive" | "primary-outline" | "secondary" | null | undefined; markers?: Record<string, CalendarMarker> | undefined; counts?: Record<string, number> | undefined; fill?: boolean | undefined; }, "counts" | "markers">
```

#### DateTimePickerProps

```ts
Omit<PickerBase, "clearable" | "format"> & { value?: Date | undefined; defaultValue?: Date | undefined; onValueChange?: ((date: Date | undefined) => void) | undefined; hourCycle?: 12 | 24 | undefined; minuteStep?: number | undefined; minDate?: Date | undefined; maxDate?: Date | undefined; defaultMonth?: Date | undefined; }
```

#### TimePickerProps

```ts
Omit<Sealed<DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement>>, "defaultValue" | "onChange"> & { value?: string | undefined; defaultValue?: string | undefined; onValueChange?: ((time: string) => void) | undefined; hourCycle?: 12 | 24 | undefined; minuteStep?: number | undefined; disabled?: boolean | undefined; }
```

#### DateRange

A range of dates. Unlike {@link DateInterval}, the range ends are included.

```ts
{ from: Date | undefined; to?: Date | undefined; }
```

## Date range

`DateRangePicker` shows two months; `value` is `{ from, to }`. The popover closes once both ends are picked.

```tsx
"use client"

import * as React from "react"
import { DateRangePicker } from "@coditas-ai/sunset-ui"

export default function DatePickerRange() {
  const [range, setRange] = React.useState<React.ComponentProps<typeof DateRangePicker>["value"]>({
    from: new Date(2026, 8, 24),
    to: new Date(2026, 9, 2),
  })
  return <DateRangePicker value={range} onValueChange={setRange} aria-label="Dates" />
}
```

#### DateRangePicker

| Prop | Type | Default | Description |
|---|---|---|---|
| `clearable?` | `boolean` | `false` | An × in the trigger that clears the picked value (VENDR-G033). |
| `counts?` | `Record<string, number>` | `none` | A small number under the date (how many slots that day has), keyed `YYYY-MM-DD`. SLOTIFY-G015. |
| `defaultMonth?` | `Date` | — | First month shown when nothing is picked; the next month sits beside it. Default: the current month. |
| `defaultValue?` | `DateRange` | `none` | The range a picker starts with when `value` isn't set. |
| `footer?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | Under the calendar, above a divider: such as "Today" and "Clear" buttons. |
| `format?` | `string` | — | How the trigger writes a date, from `d`/`dd` (day), `M`/`MM`/`MMM`/`MMMM` (month) and `yy`/`yyyy` (year), e.g. `"dd/MM/yyyy"` gives 04/12/2026 (MISA-G006, PMS2-G020, VENDR-G032, Codisoc G19). Default: the locale's short date ("Dec 4, 2026"). |
| `fullWidth?` | `boolean` | `false` | Stretch the trigger to fill the width of its container. |
| `locale?` | `string` | `"en-US"` | BCP 47 locale for the text in the trigger, e.g. `"en-GB"`. |
| `markers?` | `Record<string, CalendarMarker>` | `none` | A dot under the date on the days that have something (a booking, a reminder), keyed `YYYY-MM-DD`: `{ "2026-12-04": { tone: "destructive", label: "Room booked" } }`. LNDOV-G023, PMOL-G014. Shows on a calendar that picks dates (`mode` set, as in DatePicker) and on one that only shows them (no `mode`). |
| `maxDate?` | `Date` | `none` | Latest date that can be picked. |
| `minDate?` | `Date` | `none` | Earliest date that can be picked. |
| `onOpenChange?` | `(open: boolean) => void` | — | Called when the calendar opens or closes. |
| `onValueChange?` | `(range: DateRange \| undefined) => void` | — | Called as the range changes (once for the start, again for the end). The popover closes when both are picked. |
| `open?` | `boolean` | — | Whether the calendar is open, for a controlled picker. Default: the picker opens and closes itself. |
| `placeholder?` | `string` | — | Text shown while nothing is picked. Default: the component's own ("Pick a date", ...). |
| `value?` | `DateRange` | — | The picked range, for a controlled picker: local `Date`s, `to` unset while only the start is picked. |
| … | | | Plus 283 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Time

`TimePicker` is three selects, so it works with the keyboard. `value` is a 24-hour `"HH:mm"` string; `hourCycle={24}` drops AM/PM.

```tsx
"use client"

import * as React from "react"
import { TimePicker } from "@coditas-ai/sunset-ui"

export default function DatePickerTime() {
  const [time, setTime] = React.useState("14:30")
  return (
    <>
      <TimePicker value={time} onValueChange={setTime} />
      <TimePicker defaultValue="09:00" hourCycle={24} minuteStep={15} />
    </>
  )
}
```

#### TimePicker

| Prop | Type | Default | Description |
|---|---|---|---|
| `defaultValue?` | `string` | `none` | The time a picker starts with when `value` isn't set. |
| `disabled?` | `boolean` | `false` | Disable all the selects. |
| `hourCycle?` | `12 \| 24` | `12` | `12` shows an AM/PM select, `24` doesn't. |
| `minuteStep?` | `number` | `5` | Gap between the minutes offered, in minutes (a value that isn't on the step still shows). |
| `onValueChange?` | `(time: string) => void` | — | Called with the time as `"HH:mm"`. Picking only the hour (or only the minute) first sets the other to 0. |
| `value?` | `string` | — | The time as 24-hour `"HH:mm"`, e.g. `"14:30"`, for a controlled picker. |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Date and time

`DateTimePicker` puts a time under the calendar. Picking a day keeps the time already chosen.

```tsx
"use client"

import * as React from "react"
import { DateTimePicker } from "@coditas-ai/sunset-ui"

export default function DatePickerDateTime() {
  const [date, setDate] = React.useState<Date | undefined>(new Date(2026, 8, 24, 14, 30))
  return <DateTimePicker value={date} onValueChange={setDate} aria-label="Starts at" />
}
```

#### DateTimePicker

| Prop | Type | Default | Description |
|---|---|---|---|
| `defaultMonth?` | `Date` | — | Month the calendar opens on when nothing is picked. Default: the current month. |
| `defaultValue?` | `Date` | `none` | The date and time a picker starts with when `value` isn't set. |
| `fullWidth?` | `boolean` | `false` | Stretch the trigger to fill the width of its container. |
| `hourCycle?` | `12 \| 24` | `12` | `12` shows an AM/PM select, `24` doesn't. |
| `locale?` | `string` | `"en-US"` | BCP 47 locale for the text in the trigger, e.g. `"en-GB"`. |
| `maxDate?` | `Date` | `none` | Latest date that can be picked (the time of day isn't checked). |
| `minDate?` | `Date` | `none` | Earliest date that can be picked (the time of day isn't checked). |
| `minuteStep?` | `number` | `5` | Gap between the minutes offered, in minutes. |
| `onValueChange?` | `(date: Date \| undefined) => void` | — | Called with the new date and time. Picking a day keeps the time already chosen (00:00 for the first pick). |
| `placeholder?` | `string` | — | Text shown while nothing is picked. Default: the component's own ("Pick a date", ...). |
| `value?` | `Date` | — | The picked date and time, for a controlled picker. A local `Date`. |
| … | | | Plus 283 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Format and clear

`format` writes the date in the trigger from `d`/`dd`, `M`/`MM`/`MMM`/`MMMM` and `yy`/`yyyy`, such as `"dd/MM/yyyy"`. `clearable` adds an × that clears the value. `markers` and `counts` pass through to the Calendar.

```tsx
import { DatePicker, DateRangePicker, Stack } from "@coditas-ai/sunset-ui"

export default function DatePickerFormat() {
  return (
    <Stack align="center" gap={3}>
      <DatePicker defaultValue={new Date(2026, 11, 4)} format="dd/MM/yyyy" clearable aria-label="Due date" />
      <DateRangePicker defaultValue={{ from: new Date(2026, 11, 1), to: new Date(2026, 11, 12) }} format="d MMM yyyy" clearable aria-label="Period" />
    </Stack>
  )
}
```

## Footer and controlled open

`footer` sits under the calendar, above a divider: such as Clear and Today buttons. `open` and `onOpenChange` let the app open and close it (DateRangePicker takes them too). The value and prop types are exported: `DateRange`, `DatePickerProps`, `DateRangePickerProps`, `DateTimePickerProps`, `TimePickerProps`.

```tsx
"use client"

import * as React from "react"
import { Button, DatePicker } from "@coditas-ai/sunset-ui"

export default function DatePickerFooter() {
  const [date, setDate] = React.useState<Date | undefined>()
  const [open, setOpen] = React.useState(false)
  return (
    <DatePicker
      aria-label="Due date"
      value={date}
      onValueChange={setDate}
      open={open}
      onOpenChange={setOpen}
      footer={
        <>
          <Button size="small" variant="ghost" onClick={() => setDate(undefined)}>Clear</Button>
          <Button
            size="small"
            variant="secondary"
            onClick={() => {
              setDate(new Date())
              setOpen(false)
            }}
          >
            Today
          </Button>
        </>
      }
    />
  )
}
```


# Dropzone

An area to drop files on, or browse for them, with the list of chosen files.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Dropzone, DropzoneRejection } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A file `input`, named by the zone's `aria-label` or `aria-labelledby`; each stored file has a named remove button.
- **Keyboard:** Tab reaches the input; Enter or Space opens the file picker; Tab reaches each remove button.

## Default

`accept` lists the types, `maxSize` is in bytes; refused files are listed under the area and passed to `onReject`. Dropzone does not upload: read the files from `onFilesChange` and send them yourself.

```tsx
import { Dropzone } from "@coditas-ai/sunset-ui"

export default function DropzoneDefault() {
  return (
    <Dropzone accept={["image/*", ".pdf"]} maxSize={5 * 1024 * 1024} />
  )
}
```

#### Dropzone

| Prop | Type | Default | Description |
|---|---|---|---|
| `accept?` | `string[]` | `any file` | Accepted types: file extensions (`".pdf"`), MIME types (`"image/png"`) or families (`"image/*"`). |
| `action?` | `(browse: () => void) => ReactNode` | — | Your own control in place of the "browse" link, such as a secondary Button: it gets `browse`, which opens the file picker (WPB-11, PMS2-G013). The prompt then reads "Drop files here". Default: the "browse" link. |
| `compact?` | `boolean` | `false` | One short row instead of the tall area: the icon, the prompt and the control on a line (LNDOV-G027). |
| `disabled?` | `boolean` | — | — |
| `files?` | `File[]` | — | The chosen files, to control the list. Leave out and Dropzone keeps its own. |
| `fill?` | `boolean` | `false` | The drop area grows to fill its container's height, with its content centred: for a page whose first step is an upload. |
| `hint?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | The line under the prompt. Default: the accepted extensions and the size limit. |
| `invalid?` | `boolean` | `false` | Marks the drop area as failing validation: a red border, and `aria-invalid` on the file input (PMS2-G012, VENDR-G038). |
| `maxSize?` | `number` | — | Largest file in bytes. Larger files are rejected. |
| `multiple?` | `boolean` | `true` | Allow more than one file. |
| `onFilesChange?` | `(files: File[]) => void` | — | Called with the new list when files are added or removed. |
| `onReject?` | `(rejections: DropzoneRejection[]) => void` | — | Called with the files that were refused and why (`type` or `size`). They are also listed under the area. |
| `onRemoveStored?` | `() => void` | — | Called when the remove button of the stored file is pressed. Without it the stored file has no remove button. |
| `preview?` | `boolean` | `false` | A small thumbnail before each chosen image file. |
| `prompt?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | The text before the browse button. Default: "Drop files here or". |
| `rejectMessage?` | `(rejection: DropzoneRejection) => ReactNode` | — | The text for a refused file. Default: "this type is not accepted" or "larger than 2 MB". |
| `stored?` | `{ name: string; size?: number \| undefined; }` | — | A file that is already saved, such as a logo, listed above the chosen files. |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DropzoneRejection

```ts
{ file: File; reason: "size" | "type"; }
```

## Invalid

`invalid` gives the drop area a red border and the file input `aria-invalid`; put the message in a FieldError under it.

```tsx
import { Dropzone, Field, FieldError, FieldLabel } from "@coditas-ai/sunset-ui"

export default function DropzoneInvalid() {
  return (
    <Field>
      <FieldLabel>Invoice</FieldLabel>
      <Dropzone accept={[".pdf"]} invalid />
      <FieldError>Attach the invoice as a PDF.</FieldError>
    </Field>
  )
}
```

## Your own button, compact and fill

`action` puts your own control in place of the "browse" link: it gets `browse`, which opens the file picker, so any Button works. `compact` makes the area one short row, for a field inside a form. `fill` grows the area to its container's height, for a page whose first step is an upload. `preview` shows a small thumbnail before each chosen image.

```tsx
import { Button, Dropzone, Stack } from "@coditas-ai/sunset-ui"

export default function DropzoneAction() {
  return (
    <Stack gap={4}>
      <Dropzone
        accept={[".pdf", ".docx"]}
        multiple={false}
        aria-label="Whitepaper"
        action={(browse) => (
          <Button variant="secondary" size="small" onClick={browse}>
            Browse
          </Button>
        )}
      />
      <Dropzone
        compact
        accept={["image/*"]}
        aria-label="Background image"
        prompt="Drop an image"
        action={(browse) => (
          <Button variant="secondary" size="small" onClick={browse}>
            Choose image
          </Button>
        )}
      />
    </Stack>
  )
}
```


# Field

Lays out a label, control, description and error as one form field.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Groups a label, control, description and error; FieldSet is a `group` named by its legend.
- **Keyboard:** None of its own.
- **Notes:** The description and error are read with the control (`aria-describedby`); an error sets `aria-invalid`.

## Default

Fields stack in groups and sets; a field label can also wrap a choice as a card.

```tsx
import {
  Checkbox,
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
  Input,
} from "@coditas-ai/sunset-ui"

export default function FieldDefault() {
  return (
    <FieldSet>
      <FieldLegend>Your profile</FieldLegend>
      <FieldDescription>Shown on your public page.</FieldDescription>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">Full name</FieldLabel>
          <Input id="name" placeholder="Ada Lovelace" />
        </Field>
        <Field data-invalid>
          <FieldLabel htmlFor="mail">Email</FieldLabel>
          <Input id="mail" aria-invalid defaultValue="ada@" />
          <FieldError errors={[{ message: "Enter a full email address." }]} />
        </Field>
        <FieldSeparator />
        <FieldLabel>
          <Field orientation="horizontal">
            <Checkbox defaultChecked aria-label="Newsletter" />
            <FieldContent>
              <FieldTitle>Newsletter</FieldTitle>
              <FieldDescription>One email a month.</FieldDescription>
            </FieldContent>
          </Field>
        </FieldLabel>
      </FieldGroup>
    </FieldSet>
  )
}
```

#### Field

| Prop | Type | Default | Description |
|---|---|---|---|
| `orientation?` | `"horizontal" \| "responsive" \| "vertical"` | `"vertical"` | `vertical` stacks the label above the control; `horizontal` puts them on one row (e.g. a checkbox with its label); `responsive` is vertical until the surrounding FieldGroup is at least 448px wide, then horizontal (it only switches inside a FieldGroup). |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### FieldContent

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### FieldDescription

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### FieldError

| Prop | Type | Default | Description |
|---|---|---|---|
| `errors?` | `({ message?: string \| undefined; } \| undefined)[]` | — | Validation errors to show, in the shape react-hook-form and Zod produce. Duplicate messages are removed; one message shows as text, several as a bulleted list. Renders nothing when empty. Ignored if you pass children. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### FieldGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### FieldLabel

| Prop | Type | Default | Description |
|---|---|---|---|
| `required?` | `boolean` | `false` | Adds a red `*` after the label. The star is decorative (hidden from screen readers): mark the control itself `required` so assistive tech hears it. |
| … | | | Plus 280 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### FieldLegend

| Prop | Type | Default | Description |
|---|---|---|---|
| `required?` | `boolean` | `false` | Adds a red `*` after the legend, as FieldLabel's `required` does. The star is decorative (hidden from screen readers): mark the controls themselves `required`. |
| `variant?` | `"label" \| "legend"` | `"legend"` | `legend` is a 16px heading for a fieldset; `label` is 14px, to match a field label. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### FieldSeparator

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### FieldSet

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 281 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### FieldTitle

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Required

`required` on FieldLabel, or on FieldLegend for a group of controls, adds a red `*`. The star is decorative and hidden from screen readers, so also set `required` on the control.

```tsx
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet, Input, Label, RadioGroup, RadioGroupItem } from "@coditas-ai/sunset-ui"

export default function FieldRequired() {
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="req-name" required>Full name</FieldLabel>
        <Input id="req-name" required placeholder="Ada Lovelace" />
      </Field>
      <FieldSet>
        <FieldLegend variant="label" required>Contact by</FieldLegend>
        <RadioGroup defaultValue="email" required>
          <Field orientation="horizontal">
            <RadioGroupItem value="email" id="req-email" />
            <Label htmlFor="req-email">Email</Label>
          </Field>
          <Field orientation="horizontal">
            <RadioGroupItem value="phone" id="req-phone" />
            <Label htmlFor="req-phone">Phone</Label>
          </Field>
        </RadioGroup>
      </FieldSet>
      <Field>
        <FieldLabel htmlFor="req-note">Note</FieldLabel>
        <Input id="req-note" />
        <FieldDescription>Optional.</FieldDescription>
      </Field>
    </FieldGroup>
  )
}
```

## Linked for you, and react-hook-form

Field ties its label, description and error to the control: the label's `for`, the control's `aria-describedby` and, while a FieldError shows, `aria-invalid`. Only what you haven't set yourself is filled in. With react-hook-form, spread `register(...)` on the control and pass `errors={[errors.name]}` to FieldError.

```tsx
"use client"

import * as React from "react"
import { Button, Field, FieldDescription, FieldError, FieldLabel, Input } from "@coditas-ai/sunset-ui"

// With react-hook-form: spread `register("email", rules)` on the Input and pass the field's error to FieldError.
//   const { register, handleSubmit, formState: { errors } } = useForm<{ email: string }>()
//   <Input {...register("email", { required: "Enter your work email." })} />
//   <FieldError errors={[errors.email]} />
// Field ties the label, description and error to the input itself. This preview stands in for the form state.
export default function FieldReactHookForm() {
  const [email, setEmail] = React.useState("")
  const [error, setError] = React.useState<string | undefined>()
  return (
    <form
      style={{ width: "20rem", display: "grid", gap: "var(--sunset-space-4)" }}
      onSubmit={(event) => {
        event.preventDefault()
        setError(email.includes("@") ? undefined : "Enter your work email.")
      }}
    >
      <Field>
        <FieldLabel>Email</FieldLabel>
        <Input value={email} onChange={(event) => setEmail(event.target.value)} />
        <FieldDescription>We send the invite here.</FieldDescription>
        <FieldError errors={[error ? { message: error } : undefined]} />
      </Field>
      <Button type="submit">Send invite</Button>
    </form>
  )
}
```


# Input

A single-line text field.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Input, InputProps } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `textbox` (or the input's own type).
- **Keyboard:** Tab reaches it; type to edit.
- **Notes:** Give it a visible label (Label or Field) or `aria-label`. Field ties the label, description and error to it; an error sets `aria-invalid` and is read with the field.

## Default

Takes every native input attribute: `type`, `placeholder`, `disabled`, `aria-invalid` and so on.

```tsx
import { Input, Label, Stack } from "@coditas-ai/sunset-ui"

export default function InputDefault() {
  return (
    <Stack gap={2}>
      <Label htmlFor="email">Email</Label>
      <Input id="email" type="email" placeholder="you@example.com" />
      <Input placeholder="Disabled" disabled aria-label="Disabled" />
      <Input placeholder="Invalid" aria-invalid aria-label="Invalid" />
    </Stack>
  )
}
```

#### Input

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `"center" \| "start"` | `"start"` | `center` centres the text, for a short code or a quantity. |
| `icon?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | An icon inside the field before the text, such as a search glass. Decorative: hidden from screen readers. |
| `iconEnd?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | An icon inside the field after the text. Decorative: hidden from screen readers. |
| `mono?` | `boolean` | `false` | The code font, for IDs, keys and codes. |
| `success?` | `boolean` | `false` | A green border once the value is checked and accepted (an error uses `aria-invalid`). |
| `variant?` | `"default" \| "quiet"` | `"default"` | "default" has a visible border; "quiet" has no border or fill until hover or focus, e.g. for an editable table cell. |
| … | | | Plus 307 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### InputProps

```ts
Omit<Sealed<DetailedHTMLProps<InputHTMLAttributes<HTMLInputElement>, HTMLInputElement>>, "size"> & { variant?: "default" | "quiet" | undefined; success?: boolean | undefined; align?: "center" | "start" | undefined; mono?: boolean | undefined; icon?: ReactNode; iconEnd?: ReactNode; }
```

## Quiet

`variant="quiet"` has no border or fill until you hover or focus it. For editable table cells, where a bordered field in every cell is too heavy.

```tsx
import { Input, Stack } from "@coditas-ai/sunset-ui"

export default function InputQuiet() {
  return (
    <Stack gap={2}>
      <Input variant="quiet" defaultValue="Ada Lovelace" aria-label="Name" />
      <Input variant="quiet" defaultValue="Engineer" aria-label="Role" />
    </Stack>
  )
}
```

## Success, icons, code and numbers

`success` gives a green border once the value is checked and accepted (an error uses `aria-invalid`). `icon` and `iconEnd` put a decorative icon inside the field. `mono` sets the code font and `align="center"` centres the text, for a code or a quantity. A `type="number"` field has no spin buttons (the arrow keys still step it), and the mouse wheel doesn't change a focused value.

```tsx
import { CheckCircleIcon, MagnifyingGlassIcon } from "@phosphor-icons/react"
import { Field, FieldGroup, FieldLabel, Input } from "@coditas-ai/sunset-ui"

export default function InputStates() {
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="st-search">Search</FieldLabel>
        <Input id="st-search" icon={<MagnifyingGlassIcon />} placeholder="Search deals" />
      </Field>
      <Field>
        <FieldLabel htmlFor="st-email">Email</FieldLabel>
        <Input id="st-email" success defaultValue="ada@example.com" iconEnd={<CheckCircleIcon weight="fill" />} />
      </Field>
      <Field>
        <FieldLabel htmlFor="st-code">Verification code</FieldLabel>
        <Input id="st-code" mono align="center" defaultValue="4F7-K2Q" />
      </Field>
      <Field>
        <FieldLabel htmlFor="st-seats">Seats</FieldLabel>
        <Input id="st-seats" type="number" defaultValue={12} />
      </Field>
    </FieldGroup>
  )
}
```


# InputGroup

An input or textarea with icons, text or buttons attached inside its border.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupText, InputGroupTextarea } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `group` around a `textbox`; addon buttons are separate buttons.
- **Keyboard:** Tab reaches the input, then each addon button.
- **Notes:** Give it a visible label (Label or Field) or `aria-label`. Field ties the label, description and error to it; an error sets `aria-invalid` and is read with the field.

## Default

Addons sit at the start, the end, or above and below the field.

```tsx
import {
  EnvelopeSimpleIcon,
  MagnifyingGlassIcon,
  PaperPlaneRightIcon,
} from "@phosphor-icons/react/ssr"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupText, InputGroupTextarea, Kbd, Stack } from "@coditas-ai/sunset-ui"

export default function InputGroupDefault() {
  return (
    <Stack gap={3}>
      <InputGroup>
        <InputGroupAddon><MagnifyingGlassIcon weight="duotone" /></InputGroupAddon>
        <InputGroupInput placeholder="Search…" aria-label="Search" />
        <InputGroupAddon align="inline-end"><Kbd>⌘K</Kbd></InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupAddon><EnvelopeSimpleIcon weight="duotone" /></InputGroupAddon>
        <InputGroupInput placeholder="you@example.com" aria-label="Email" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon-xs" aria-label="Send"><PaperPlaneRightIcon weight="duotone" /></InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupAddon><InputGroupText>https://</InputGroupText></InputGroupAddon>
        <InputGroupInput placeholder="example.com" aria-label="Website" />
      </InputGroup>
      <InputGroup>
        <InputGroupTextarea placeholder="Write a message…" aria-label="Message" />
        <InputGroupAddon align="block-end">
          <InputGroupButton size="sm">Send</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </Stack>
  )
}
```

#### InputGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| `variant?` | `"default" \| "filled"` | `"default"` | `filled`: a muted fill and no border until focus, when the border turns primary (no ring). For a search or a composer on a card. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### InputGroupAddon

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `"block-end" \| "block-start" \| "inline-end" \| "inline-start"` | `"inline-start"` | Where the addon sits: `inline-start` / `inline-end` before or after the input on the same line; `block-start` / `block-end` as a full-width row above or below it (the group grows to a column). Clicking the addon outside a button focuses the input. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### InputGroupButton

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"icon-sm" \| "icon-xs" \| "sm" \| "xs"` | `"xs"` | Size inside the group: `xs` a 24px-tall text button, `sm` 28px, `icon-xs` a 24px square, `icon-sm` a 32px square. |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "secondary"` | `"ghost"` | Visual style, as for Button's `variant`. |
| … | | | Plus 290 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### InputGroupInput

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `"center" \| "start"` | `"start"` | `center` centres the text, for a short code or a quantity. |
| `icon?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | An icon inside the field before the text, such as a search glass. Decorative: hidden from screen readers. |
| `iconEnd?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | An icon inside the field after the text. Decorative: hidden from screen readers. |
| `mono?` | `boolean` | `false` | The code font, for IDs, keys and codes. |
| `success?` | `boolean` | `false` | A green border once the value is checked and accepted (an error uses `aria-invalid`). |
| `variant?` | `"default" \| "quiet"` | `"default"` | "default" has a visible border; "quiet" has no border or fill until hover or focus, e.g. for an editable table cell. |
| … | | | Plus 307 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### InputGroupText

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### InputGroupTextarea

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 292 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Filled

`variant="filled"` has a muted fill and no border; on focus the border turns primary, with no ring. For a search or a composer on a card.

```tsx
import { MagnifyingGlassIcon } from "@phosphor-icons/react"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@coditas-ai/sunset-ui"

export default function InputGroupFilled() {
  return (
    <InputGroup variant="filled">
      <InputGroupAddon align="inline-start">
        <MagnifyingGlassIcon />
      </InputGroupAddon>
      <InputGroupInput aria-label="Search sections" placeholder="Search sections" />
    </InputGroup>
  )
}
```


# InputOTP

A one-time-code field, one box per character.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** One `textbox` (the slots are drawn for it).
- **Keyboard:** Tab reaches it; type or paste the code; Backspace deletes; arrows move between slots.
- **Notes:** Give it a visible label (Label or Field) or `aria-label`. Field ties the label, description and error to it; an error sets `aria-invalid` and is read with the field.

## Default

Slots are grouped; a separator can sit between groups.

```tsx
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@coditas-ai/sunset-ui"

export default function InputOTPDefault() {
  return (
    <InputOTP maxLength={6} aria-label="One-time code">
      <InputOTPGroup>
        <InputOTPSlot index={0} />
        <InputOTPSlot index={1} />
        <InputOTPSlot index={2} />
      </InputOTPGroup>
      <InputOTPSeparator />
      <InputOTPGroup>
        <InputOTPSlot index={3} />
        <InputOTPSlot index={4} />
        <InputOTPSlot index={5} />
      </InputOTPGroup>
    </InputOTP>
  )
}
```

#### InputOTP

| Prop | Type | Default | Description |
|---|---|---|---|
| `maxLength` | `number` | — | — |
| `nonce?` | `string` | — | — |
| `noScriptCSSFallback?` | `string` | — | — |
| `onChange?` | `(newValue: string) => unknown` | — | — |
| `onComplete?` | `(...args: any[]) => unknown` | — | — |
| `pasteTransformer?` | `(pasted: string) => string` | — | — |
| `pushPasswordManagerStrategy?` | `"increase-width" \| "none"` | — | — |
| `textAlign?` | `"center" \| "left" \| "right"` | — | — |
| `value?` | `string` | — | — |
| … | | | Plus 304 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### InputOTPGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### InputOTPSeparator

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### InputOTPSlot

| Prop | Type | Default | Description |
|---|---|---|---|
| `index` | `number` | — | Which character of the code this slot shows, counting from 0. Must be less than InputOTP's `maxLength`. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Label

A caption for a form control.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Label } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `label`, tied to its control by `htmlFor`.
- **Keyboard:** None; clicking it focuses its control.

## Default

Clicking it focuses its control.

```tsx
import { Checkbox, Label, Stack } from "@coditas-ai/sunset-ui"

export default function LabelDefault() {
  return (
    <Stack direction="row" align="center" gap={2}>
      <Checkbox id="terms" />
      <Label htmlFor="terms">Accept the terms</Label>
    </Stack>
  )
}
```

#### Label

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 280 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# MonthRangePicker

A field that opens a year of months to pick a range of whole months.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { MonthRangePicker, MonthRangePickerProps } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `MonthRangePicker` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** A trigger `button` (named by its label and value) and a dialog with 12 month buttons, each named with its year, and named previous/next year buttons.
- **Keyboard:** Enter opens; Tab moves through the months; Enter picks; Escape closes and returns focus.

## Default

The first click picks the start month, the second the end (a second click before the start swaps them), and the popover closes. `value` is `{ from, to }`, each a local `Date` on the 1st of its month, with `onValueChange` (or `defaultValue`). The arrows page by year; `minDate` and `maxDate` disable the months outside them; `clearable` adds an × that clears it.

```tsx
import { MonthRangePicker } from "@coditas-ai/sunset-ui"

export default function MonthRangePickerDefault() {
  return <MonthRangePicker aria-label="Reporting period" defaultValue={{ from: new Date(2026, 0, 1), to: new Date(2026, 2, 1) }} clearable />
}
```

#### MonthRangePicker

A field that opens a year of months to pick a range of whole months: the first click picks the start, the second the end.

| Prop | Type | Default | Description |
|---|---|---|---|
| `clearable?` | `boolean` | `false` | An × in the trigger that clears the picked range. |
| `defaultValue?` | `DateRange` | `none` | The months a picker starts with when `value` isn't set. |
| `fullWidth?` | `boolean` | `false` | Stretch the trigger to fill the width of its container. |
| `locale?` | `string` | `"en-US"` | BCP 47 locale for the month names, e.g. `"en-GB"`. |
| `maxDate?` | `Date` | `none` | Latest month that can be picked (any day in it). |
| `minDate?` | `Date` | `none` | Earliest month that can be picked (any day in it). |
| `onValueChange?` | `(range: DateRange \| undefined) => void` | — | Called as the range changes (once for the start, again for the end). The popover closes when both are picked. |
| `placeholder?` | `string` | `"Pick months"` | Text shown while nothing is picked. |
| `value?` | `DateRange` | — | The picked months, for a controlled picker: each a local `Date` on the 1st of its month; `to` unset while only the start is picked. |
| … | | | Plus 283 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MonthRangePickerProps

```ts
Omit<Sealed<DetailedHTMLProps<ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>>, "children" | "defaultValue" | "onChange" | "type" | "value"> & { value?: DateRange | undefined; defaultValue?: DateRange | undefined; onValueChange?: ((range: DateRange | undefined) => void) | undefined; minDate?: Date | undefined; maxDate?: Date | undefined; locale?: string | undefined; placeholder?: string | undefined; fullWidth?: boolean | undefined; clearable?: boolean | undefined; }
```


# NativeSelect

The browser's own select, styled to match.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** The browser's own `select`.
- **Keyboard:** Tab reaches it; type to edit.
- **Notes:** Give it a visible label (Label or Field) or `aria-label`. Field ties the label, description and error to it; an error sets `aria-invalid` and is read with the field.

## Default

Uses the platform picker, which suits mobile.

```tsx
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption, Stack } from "@coditas-ai/sunset-ui"

export default function NativeSelectDefault() {
  return (
    <Stack gap={3}>
      <NativeSelect aria-label="Country" defaultValue="">
        <NativeSelectOption value="" disabled>
          Choose a country
        </NativeSelectOption>
        <NativeSelectOptGroup label="Europe">
          <NativeSelectOption value="fr">France</NativeSelectOption>
          <NativeSelectOption value="de">Germany</NativeSelectOption>
        </NativeSelectOptGroup>
        <NativeSelectOptGroup label="Asia">
          <NativeSelectOption value="in">India</NativeSelectOption>
        </NativeSelectOptGroup>
      </NativeSelect>
      <NativeSelect aria-label="Small">
        <NativeSelectOption value="a">Small</NativeSelectOption>
      </NativeSelect>
    </Stack>
  )
}
```

#### NativeSelect

| Prop | Type | Default | Description |
|---|---|---|---|
| `fullWidth?` | `boolean` | `false` | Fill the width of the parent instead of fitting the content. |
| … | | | Plus 285 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### NativeSelectOptGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 280 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### NativeSelectOption

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 282 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Full width

`fullWidth` fills the width of the parent instead of fitting the content.

```tsx
import { NativeSelect, NativeSelectOption, Stack } from "@coditas-ai/sunset-ui"

export default function NativeSelectFullWidth() {
  return (
    <Stack gap={3}>
      <NativeSelect aria-label="Fits its content">
        <NativeSelectOption>Fits its content</NativeSelectOption>
      </NativeSelect>
      <NativeSelect fullWidth aria-label="Full width">
        <NativeSelectOption>fullWidth: fills the container</NativeSelectOption>
      </NativeSelect>
    </Stack>
  )
}
```


# Questionnaire

A step-by-step set of questions with validation and progress.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Questionnaire, QuestionnaireActions, QuestionnaireChoice, QuestionnaireChoiceDescription, QuestionnaireChoices, QuestionnaireDescription, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** One question at a time, with a `progressbar`; options are buttons with keyboard shortcuts (`aria-keyshortcuts`); changes are announced (`aria-live`).
- **Keyboard:** Arrows move between options; an option's shortcut key picks it; Enter continues.

## Default

One question at a time, keyboard shortcuts for choices, and a submit at the end.

```tsx
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  toast,
} from "@coditas-ai/sunset-ui"

export default function QuestionnaireDefault() {
  return (
    <Questionnaire
      items={[{ name: "role", required: true }, { name: "feedback" }]}
      onSubmit={(e) => {
        e.preventDefault()
        toast.success("Thanks for your answers")
      }}
    >
      <QuestionnaireProgress />
      <QuestionnaireItem name="role" required>
        <QuestionnaireTitle>What&apos;s your role?</QuestionnaireTitle>
        <QuestionnaireDescription>Pick the closest match.</QuestionnaireDescription>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="engineer">
            Engineer
            <QuestionnaireChoiceDescription>Builds the product</QuestionnaireChoiceDescription>
          </QuestionnaireChoice>
          <QuestionnaireChoice value="designer">Designer</QuestionnaireChoice>
          <QuestionnaireChoice value="product">Product manager</QuestionnaireChoice>
        </QuestionnaireChoices>
        <QuestionnaireError />
      </QuestionnaireItem>
      <QuestionnaireItem name="feedback">
        <QuestionnaireTitle>Anything else?</QuestionnaireTitle>
        <QuestionnaireInput placeholder="Optional" />
      </QuestionnaireItem>
      <QuestionnaireActions>
        <QuestionnairePrevious />
        <QuestionnaireSkip />
        <QuestionnaireNext />
        <QuestionnaireSubmit />
      </QuestionnaireActions>
    </Questionnaire>
  )
}
```

#### Questionnaire

| Prop | Type | Default | Description |
|---|---|---|---|
| `defaultItem?` | `string` | — | — |
| `item?` | `string` | — | — |
| `items?` | `readonly QuestionnaireItemDefinition[]` | — | — |
| `onItemChange?` | `(item: string) => void` | — | — |
| `shortcuts?` | `QuestionnaireShortcutMode` | — | — |
| … | | | Plus 285 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### QuestionnaireActions

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### QuestionnaireChoice

| Prop | Type | Default | Description |
|---|---|---|---|
| `checked?` | `boolean` | — | — |
| `disabled?` | `boolean` | — | — |
| `onChange?` | `ChangeEventHandler<HTMLInputElement, Element>` | — | — |
| `value` | `string` | — | — |
| … | | | Plus 279 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### QuestionnaireChoiceDescription

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### QuestionnaireChoices

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### QuestionnaireDescription

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### QuestionnaireError

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### QuestionnaireInput

| Prop | Type | Default | Description |
|---|---|---|---|
| `type?` | `QuestionnaireInputType` | — | — |
| … | | | Plus 305 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### QuestionnaireItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `invalid?` | `boolean` | — | — |
| `multiple?` | `boolean` | — | — |
| `name` | `string` | — | — |
| `onStatusChange?` | `(status: QuestionnaireItemStatus) => void` | — | — |
| `required?` | `boolean` | — | — |
| … | | | Plus 280 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### QuestionnaireNext

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"comfortable" \| "compact" \| "large" \| "medium" \| "small" \| "xsmall"` | `"medium"` | Height: `small` 28px, `medium` 40px, `large` 56px, as for Button. |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "link-destructive" \| "link-muted" \| "outline-destructive" \| "primary-outline" \| "secondary"` | `"default"` | Visual style, as for Button's `variant`. |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### QuestionnairePrevious

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"comfortable" \| "compact" \| "large" \| "medium" \| "small" \| "xsmall"` | `"medium"` | Height: `small` 28px, `medium` 40px, `large` 56px, as for Button. |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "link-destructive" \| "link-muted" \| "outline-destructive" \| "primary-outline" \| "secondary"` | `"secondary"` | Visual style, as for Button's `variant`. |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### QuestionnaireProgress

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### QuestionnaireSkip

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"comfortable" \| "compact" \| "large" \| "medium" \| "small" \| "xsmall"` | `"medium"` | Height: `small` 28px, `medium` 40px, `large` 56px, as for Button. |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "link-destructive" \| "link-muted" \| "outline-destructive" \| "primary-outline" \| "secondary"` | `"secondary"` | Visual style, as for Button's `variant`. |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### QuestionnaireSubmit

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"comfortable" \| "compact" \| "large" \| "medium" \| "small" \| "xsmall"` | `"medium"` | Height: `small` 28px, `medium` 40px, `large` 56px, as for Button. |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "link-destructive" \| "link-muted" \| "outline-destructive" \| "primary-outline" \| "secondary"` | `"default"` | Visual style, as for Button's `variant`. |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### QuestionnaireTitle

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# RadioGroup

A set of options where exactly one is chosen.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { RadioGroup, RadioGroupItem } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `radiogroup` of `radio`.
- **Keyboard:** Tab enters at the selected item; arrows move and select.
- **Notes:** Name the group (a FieldSet legend or `aria-label`). With `readOnly` the group has `aria-readonly`: arrows still move focus, but the choice doesn't change.

## Default

Arrow keys move between items.

```tsx
import { Label, RadioGroup, RadioGroupItem, Stack } from "@coditas-ai/sunset-ui"

export default function RadioGroupDefault() {
  return (
    <RadioGroup defaultValue="comfortable" aria-label="Density">
      {["default", "comfortable", "compact"].map((v) => (
        <Stack direction="row" align="center" gap={2} key={v}>
          <RadioGroupItem value={v} id={`r-${v}`} />
          <Label htmlFor={`r-${v}`}>{v[0].toUpperCase() + v.slice(1)}</Label>
        </Stack>
      ))}
    </RadioGroup>
  )
}
```

#### RadioGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| `readOnly?` | `boolean` | `false` | Shows the choice but doesn't let it change: the options stay focusable and readable (unlike `disabled`), and screen readers hear "read only". |
| `defaultValue?` | `string` | — | — |
| `dir?` | `Direction` | — | — |
| `disabled?` | `boolean` | — | — |
| `form?` | `string` | — | — |
| `loop?` | `boolean` | — | — |
| `name?` | `string` | — | — |
| `onValueChange?` | `(value: string) => void` | — | — |
| `orientation?` | `"horizontal" \| "vertical"` | — | — |
| `required?` | `boolean` | — | — |
| `value?` | `string` | — | — |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### RadioGroupItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `checked?` | `boolean` | — | — |
| `required?` | `boolean` | — | — |
| `value` | `string` | — | — |
| … | | | Plus 286 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Read only and cards

`readOnly` shows the choice but doesn't let it change; the options stay focusable and readable, unlike `disabled`, and screen readers hear "read only". For options as cards, wrap each Field (a FieldContent with a FieldTitle and FieldDescription, and the RadioGroupItem) in a FieldLabel: the whole card picks the option.

```tsx
import { Field, FieldContent, FieldDescription, FieldLabel, RadioGroup, RadioGroupItem } from "@coditas-ai/sunset-ui"

export default function RadioGroupReadOnly() {
  return (
    <RadioGroup readOnly defaultValue="monthly" aria-label="Billing">
      <Field orientation="horizontal">
        <RadioGroupItem value="monthly" id="ro-monthly" />
        <FieldContent>
          <FieldLabel htmlFor="ro-monthly">Monthly</FieldLabel>
          <FieldDescription>Billed on the 1st.</FieldDescription>
        </FieldContent>
      </Field>
      <Field orientation="horizontal">
        <RadioGroupItem value="yearly" id="ro-yearly" />
        <FieldContent>
          <FieldLabel htmlFor="ro-yearly">Yearly</FieldLabel>
          <FieldDescription>Two months free.</FieldDescription>
        </FieldContent>
      </Field>
    </RadioGroup>
  )
}
```


# RatingGroup

Five stars where each one is its own toggle, for picking levels in a filter.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { RatingGroup } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `group` of toggle buttons, one per value, each named by its value.
- **Keyboard:** Tab moves through the values; Enter or Space picks one.

## Default

Each star switches on and off by itself, so 4 and 5 can be picked without 1 to 3. `value` is the picked levels as an array of numbers in ascending order, with `onValueChange` (or `defaultValue`). `labels` names each star for screen readers and its tooltip, lowest first. Name the group with `aria-label`. For a score that fills up to a value, this isn't the component.

```tsx
"use client"

import * as React from "react"
import { RatingGroup, Stack } from "@coditas-ai/sunset-ui"

const LEVELS = ["Beginner", "Learner", "Practitioner", "Proficient", "Expert"]

export default function RatingGroupDefault() {
  const [levels, setLevels] = React.useState<number[]>([4, 5])
  return (
    <Stack align="center" gap={2}>
      <RatingGroup aria-label="Python proficiency" labels={LEVELS} value={levels} onValueChange={setLevels} />
      <span style={{ fontSize: "0.8125rem" }}>{levels.length ? levels.map((l) => LEVELS[l - 1]).join(", ") : "Any level"}</span>
    </Stack>
  )
}
```

#### RatingGroup

Five stars where each one is its own toggle, for picking levels in a filter: 4 and 5 together pick those two levels and leave 1 to 3 unlit. Not a rating that fills up to a value.

| Prop | Type | Default | Description |
|---|---|---|---|
| `defaultValue?` | `number[]` | `none` | The levels a group starts with when `value` isn't set. |
| `disabled?` | `boolean` | `false` | Disables every star. |
| `labels?` | `string[]` | — | Each star's name for screen readers and its tooltip, lowest first: five strings. Default: `"1 star"` to `"5 stars"`. |
| `onValueChange?` | `(value: number[]) => void` | — | Called with the picked levels, in ascending order, each time a star is switched. |
| `value?` | `number[]` | — | The picked levels (1 to 5), for a controlled group. |
| … | | | Plus 275 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Select

Picks one option from a list in a popup.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectScrollDownButton, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `SelectContent` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** `combobox` trigger and a `listbox` of `option`.
- **Keyboard:** Tab reaches it; Enter, Space or ArrowDown opens; arrows move; typing jumps; Enter selects; Escape closes and returns focus.
- **Notes:** Label the trigger (Label or `aria-label`).

## Default

Options can be grouped and labelled.

```tsx
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue, Stack } from "@coditas-ai/sunset-ui"

export default function SelectDefault() {
  return (
    <Stack gap={3}>
      <Select>
        <SelectTrigger aria-label="Fruit">
          <SelectValue placeholder="Pick a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Fruit</SelectLabel>
            <SelectItem value="apple">Apple</SelectItem>
            <SelectItem value="banana">Banana</SelectItem>
          </SelectGroup>
          <SelectSeparator />
          <SelectGroup>
            <SelectLabel>Vegetables</SelectLabel>
            <SelectItem value="carrot">Carrot</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
      <Select>
        <SelectTrigger fullWidth aria-label="Size">
          <SelectValue placeholder="Small, full width" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">Option A</SelectItem>
          <SelectItem value="b">Option B</SelectItem>
        </SelectContent>
      </Select>
    </Stack>
  )
}
```

#### Select

| Prop | Type | Default | Description |
|---|---|---|---|
| `autoComplete?` | `string` | — | — |
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `defaultOpen?` | `boolean` | — | — |
| `defaultValue?` | `string` | — | — |
| `dir?` | `Direction` | — | — |
| `disabled?` | `boolean` | — | — |
| `form?` | `string` | — | — |
| `name?` | `string` | — | — |
| `onOpenChange?` | `(open: boolean) => void` | — | — |
| `onValueChange?` | `(value: string) => void` | — | — |
| `open?` | `boolean` | — | — |
| `required?` | `boolean` | — | — |
| `value?` | `string` | — | — |

#### SelectContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `onCloseAutoFocus?` | `(event: Event) => void` | — | Event handler called when auto-focusing on close. Can be prevented. |
| `onEscapeKeyDown?` | `(event: KeyboardEvent) => void` | — | Event handler called when the escape key is down. Can be prevented. |
| `onPointerDownOutside?` | `(event: PointerDownOutsideEvent) => void` | — | Event handler called when the a `pointerdown` event happens outside of the `DismissableLayer`. Can be prevented. |
| `position?` | `"item-aligned" \| "popper"` | — | — |
| `align?` | `"center" \| "end" \| "start"` | — | — |
| `alignOffset?` | `number` | — | — |
| `arrowPadding?` | `number` | — | — |
| `avoidCollisions?` | `boolean` | — | — |
| `collisionBoundary?` | `Element \| Boundary[]` | — | — |
| `collisionPadding?` | `number \| Partial<Record<"bottom" \| "left" \| "right" \| "top", number>>` | — | — |
| `hideWhenDetached?` | `boolean` | — | — |
| `side?` | `"bottom" \| "left" \| "right" \| "top"` | — | — |
| `sideOffset?` | `number` | — | — |
| `sticky?` | `"always" \| "partial"` | — | — |
| `updatePositionStrategy?` | `"always" \| "optimized"` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SelectGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SelectItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `description?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A muted line under the label, such as a plan's price or a person's role. Not shown in the trigger. |
| `icon?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | An icon or a small Avatar before the label. Shown in the trigger too, with the label. |
| `reason?` | `string` | — | Why the item can't be chosen, shown under its label. Meant for a `disabled` item. It is not part of the value shown in the trigger. |
| `disabled?` | `boolean` | — | — |
| `textValue?` | `string` | — | — |
| `value` | `string` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SelectLabel

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SelectScrollDownButton

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SelectScrollUpButton

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SelectSeparator

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SelectTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| `fullWidth?` | `boolean` | — | Stretch to fill the width of its container. For any other specific width, wrap SelectTrigger in a container of that width (the sanctioned pattern — see PACKAGING_PLAN.md). |
| `success?` | `boolean` | `false` | A green border once the choice is checked and accepted (an error uses `aria-invalid`). |
| `wrap?` | `boolean` | `false` | Lets a long value take two lines (the field grows) instead of one cut line. |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SelectValue

| Prop | Type | Default | Description |
|---|---|---|---|
| `placeholder?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Disabled reason

`reason` on a `disabled` SelectItem shows why it can't be chosen, as secondary text under its label.

```tsx
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@coditas-ai/sunset-ui"

export default function SelectDisabledReason() {
  return (
    <Select>
      <SelectTrigger aria-label="Plan">
        <SelectValue placeholder="Pick a plan" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="free">Free</SelectItem>
        <SelectItem value="team">Team</SelectItem>
        <SelectItem value="enterprise" disabled reason="Contact sales to enable">
          Enterprise
        </SelectItem>
      </SelectContent>
    </Select>
  )
}
```

## Rich options and long values

`icon` on SelectItem puts an icon or a small Avatar before the label, in the list and the trigger; `description` adds a muted line under it, in the list only. The list is at most 20rem wide (or the trigger's width), and a long option wraps. `wrap` on SelectTrigger lets a long value take two lines; `success` gives it a green border. An item can't have an empty value (`""` is the cleared state): use a word such as `"none"` for a "No owner" option.

```tsx
import { LightningIcon, RocketLaunchIcon, StarIcon } from "@phosphor-icons/react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@coditas-ai/sunset-ui"

export default function SelectRich() {
  return (
      <Select defaultValue="growth">
        <SelectTrigger wrap success fullWidth aria-label="Plan">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          <SelectItem value="starter" icon={<StarIcon />} description="Free, up to 3 people">
            Starter
          </SelectItem>
          <SelectItem value="growth" icon={<LightningIcon />} description="$20 a person, a month">
            Growth, for teams that publish every week
          </SelectItem>
          <SelectItem value="scale" icon={<RocketLaunchIcon />} description="Talk to us">
            Scale
          </SelectItem>
        </SelectContent>
      </Select>
  )
}
```


# Slider

Picks a value, or a range, by dragging along a track.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Slider } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `slider` per thumb (`aria-valuenow`, `aria-valuemin`, `aria-valuemax`).
- **Keyboard:** Tab reaches each thumb; arrows step; PageUp/PageDown step by 10; Home/End jump to the ends.
- **Notes:** Its `aria-label` names each thumb (", minimum"/", maximum" on a range).

## Default

One thumb per value; the keyboard moves them too.

```tsx
import { Slider, Stack } from "@coditas-ai/sunset-ui"

export default function SliderDefault() {
  return (
    <Stack gap={6}>
      <Slider defaultValue={[40]} max={100} step={1} aria-label="Volume" />
      <Slider defaultValue={[20, 80]} max={100} step={5} aria-label="Price range" />
    </Stack>
  )
}
```

#### Slider

| Prop | Type | Default | Description |
|---|---|---|---|
| `defaultValue?` | `number[]` | — | — |
| `dir?` | `Direction` | — | — |
| `disabled?` | `boolean` | — | — |
| `form?` | `string` | — | — |
| `inverted?` | `boolean` | — | — |
| `max?` | `number` | — | — |
| `min?` | `number` | — | — |
| `minStepsBetweenThumbs?` | `number` | — | — |
| `name?` | `string` | — | — |
| `onValueChange?` | `(value: number[]) => void` | — | — |
| `onValueCommit?` | `(value: number[]) => void` | — | — |
| `orientation?` | `"horizontal" \| "vertical"` | — | — |
| `step?` | `number` | — | — |
| `value?` | `number[]` | — | — |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Switch

An on/off control that takes effect immediately.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Switch } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `switch` (`aria-checked`).
- **Keyboard:** Tab reaches it; Space toggles.
- **Notes:** Label it with Label or `aria-label`.

## Default

Two sizes; `defaultChecked` sets the starting state.

```tsx
import { Label, Switch, Stack } from "@coditas-ai/sunset-ui"

export default function SwitchDefault() {
  return (
    <Stack gap={3}>
      <Stack direction="row" align="center" gap={2}>
        <Switch id="airplane" />
        <Label htmlFor="airplane">Airplane mode</Label>
      </Stack>
      <Stack direction="row" align="center" gap={2}>
        <Switch id="small" size="sm" defaultChecked />
        <Label htmlFor="small">Small, on</Label>
      </Stack>
    </Stack>
  )
}
```

#### Switch

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"default" \| "sm"` | `"default"` | Track size: `default` 32×18px with a 16px thumb, `sm` 24×14px with a 12px thumb. |
| `checked?` | `boolean` | — | — |
| `defaultChecked?` | `boolean` | — | — |
| `onCheckedChange?` | `(checked: boolean) => void` | — | — |
| `required?` | `boolean` | — | — |
| … | | | Plus 287 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Controlled

Pass `checked` together with `onCheckedChange`. Setting the value without its handler freezes the control: clicking it does nothing. The same holds for every controlled prop in Sunset (`value`/`onValueChange`, `open`/`onOpenChange`, …).

```tsx
"use client"

import * as React from "react"
import { Label, Switch, Stack } from "@coditas-ai/sunset-ui"

export default function SwitchControlled() {
  const [on, setOn] = React.useState(false)
  return (
    <Stack gap={3}>
      <Stack direction="row" align="center" gap={2}>
        <Switch id="switch-controlled" checked={on} onCheckedChange={setOn} />
        <Label htmlFor="switch-controlled">Controlled: {on ? "on" : "off"}</Label>
      </Stack>
      <Stack direction="row" align="center" gap={2}>
        {/* checked without onCheckedChange: clicking does nothing */}
        <Switch id="switch-frozen" checked={false} />
        <Label htmlFor="switch-frozen">Frozen: value set, no handler</Label>
      </Stack>
    </Stack>
  )
}
```


# Textarea

A multi-line text field that grows with its content.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Textarea } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `textbox` with `aria-multiline`.
- **Keyboard:** Tab reaches it; type to edit.
- **Notes:** Give it a visible label (Label or Field) or `aria-label`. Field ties the label, description and error to it; an error sets `aria-invalid` and is read with the field.

## Default

Takes every native textarea attribute.

```tsx
import { Label, Textarea, Stack } from "@coditas-ai/sunset-ui"

export default function TextareaDefault() {
  return (
    <Stack gap={2}>
      <Label htmlFor="bio">Bio</Label>
      <Textarea id="bio" placeholder="Tell us about yourself. It grows as you type." />
    </Stack>
  )
}
```

#### Textarea

| Prop | Type | Default | Description |
|---|---|---|---|
| `counter?` | `boolean` | `false` | Shows the character count under the field, against `maxLength` when set ("120 / 280"). |
| `maxHeight?` | `string \| number` | — | The tallest it grows with its text (number = px, or any CSS length); past that it scrolls. Default: none (it keeps growing). |
| … | | | Plus 292 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Counter and height cap

`counter` shows the character count under the field, against `maxLength` when it is set ("120 / 280"), in red once it is full. `maxHeight` (a number in px, or any CSS length) stops the field growing; past it the text scrolls.

```tsx
import { Field, FieldLabel, Textarea } from "@coditas-ai/sunset-ui"

export default function TextareaCounter() {
  return (
    <Field>
      <FieldLabel htmlFor="ta-summary">Summary</FieldLabel>
      <Textarea
        id="ta-summary"
        counter
        maxLength={280}
        maxHeight={120}
        defaultValue="Revenue grew 18% on the quarter, led by the enterprise plan. Churn held at 2%."
      />
    </Field>
  )
}
```


# YearPicker

A field that opens a grid of 12 years to pick one.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { YearPicker } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `YearPicker` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** A trigger `button` (named by its label and value) and a dialog with 12 year buttons and named previous/next buttons.
- **Keyboard:** Enter opens; Tab moves through the years; Enter picks; Escape closes and returns focus.

## Default

`value` is a number such as `2024`, with `onValueChange` (or `defaultValue`). The grid opens on the page with the picked year, or this year, which is outlined; the arrows page back and forward by 12. `minYear` and `maxYear` disable the years outside them, and `clearable` adds an × that clears the value (`onValueChange` gets `undefined`). The field is the same as DatePicker's.

```tsx
import { YearPicker, Stack } from "@coditas-ai/sunset-ui"

export default function YearPickerDefault() {
  return (
    <Stack align="center" gap={3}>
      <YearPicker aria-label="Release year" placeholder="All years" />
      <YearPicker defaultValue={2024} minYear={2000} maxYear={2030} clearable aria-label="Release year, from 2000 to 2030" />
    </Stack>
  )
}
```

#### YearPicker

A field that opens a grid of 12 years to pick one, paged with previous and next buttons.

| Prop | Type | Default | Description |
|---|---|---|---|
| `clearable?` | `boolean` | `false` | An × in the trigger that clears the picked year. |
| `defaultValue?` | `number` | `none` | The year a picker starts with when `value` isn't set. |
| `fullWidth?` | `boolean` | `false` | Stretch the trigger to fill the width of its container. |
| `maxYear?` | `number` | `none` | Latest year that can be picked; later years are disabled. |
| `minYear?` | `number` | `none` | Earliest year that can be picked; earlier years are disabled. |
| `onValueChange?` | `(year: number \| undefined) => void` | — | Called with the picked year, or `undefined` when it is cleared. |
| `placeholder?` | `string` | `"Pick a year"` | Text shown while no year is picked. |
| `value?` | `number` | — | The picked year, such as `2024`, for a controlled picker. |
| … | | | Plus 283 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Accordion

A stack of sections that expand one at a time, or several.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Headings with `button`s (`aria-expanded`) and `region` panels.
- **Keyboard:** Tab moves between headers; Enter or Space toggles; ArrowDown/ArrowUp move between headers; Home/End jump.

## Default

`type="single"` keeps one open; `"multiple"` allows any number.

```tsx
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@coditas-ai/sunset-ui"

export default function AccordionDefault() {
  return (
    <Accordion type="single" collapsible defaultValue="a">
      <AccordionItem value="a">
        <AccordionTrigger>Is it accessible?</AccordionTrigger>
        <AccordionContent>Yes. It follows the WAI-ARIA accordion pattern.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionTrigger>Can I restyle it?</AccordionTrigger>
        <AccordionContent>No. Sunset components look the same in every app.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="c">
        <AccordionTrigger>Can several be open?</AccordionTrigger>
        <AccordionContent>With type=&quot;multiple&quot;, yes.</AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}
```

#### Accordion

| Prop | Type | Default | Description |
|---|---|---|---|
| `defaultValue?` | `string \| string[]` | — | The value of the item whose content is expanded when the accordion is initially rendered. Use `defaultValue` if you do not need to control the state of an accordion. The value of the items whose contents are expanded when the accordion is initially rendered. Use `defaultValue` if you do not need to control the state of an accordion. |
| `dir?` | `Direction` | — | The language read direction. |
| `disabled?` | `boolean` | — | Whether or not an accordion is disabled from user interaction. |
| `onValueChange?` | `((value: string) => void) \| ((value: string[]) => void)` | — | The callback that fires when the state of the accordion changes. |
| `orientation?` | `"horizontal" \| "vertical"` | — | The layout in which the Accordion operates. |
| `type` | `"multiple" \| "single"` | — | — |
| `value?` | `string \| string[]` | — | The controlled stateful value of the accordion item whose content is expanded. The controlled stateful value of the accordion items whose contents are expanded. |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AccordionContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AccordionItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `disabled?` | `boolean` | — | Whether or not an accordion item is disabled from user interaction. |
| `value` | `string` | — | A string value for the accordion item. All items within an accordion should use a unique value. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AccordionTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| `icon?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A 20px muted icon before the label, 8px from it (like CardTitle's), hidden from screen readers. The item's AccordionContent then lines up with the label, not the icon. |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Icons

`icon` on AccordionTrigger puts a 20px muted icon 8px before the label, hidden from screen readers. The item's content then lines up with the label.

```tsx
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@coditas-ai/sunset-ui"
import { BookOpenIcon, ListChecksIcon } from "@phosphor-icons/react/ssr"

export default function AccordionIcon() {
  return (
    <Accordion type="single" collapsible defaultValue="sources">
      <AccordionItem value="sources">
        <AccordionTrigger icon={<BookOpenIcon />}>Sources</AccordionTrigger>
        <AccordionContent>Three papers and two interviews. The text lines up with the label, not the icon.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="checks">
        <AccordionTrigger icon={<ListChecksIcon />}>Checks</AccordionTrigger>
        <AccordionContent>Every figure has a source.</AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}
```


# AspectRatio

Keeps its content at a fixed width-to-height ratio.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { AspectRatio } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Plain content (no interactive role).
- **Keyboard:** None: nothing to operate.

## Default

For images and video.

```tsx
import { AspectRatio } from "@coditas-ai/sunset-ui"

export default function AspectRatioDefault() {
  return (
    <AspectRatio ratio={16 / 9}>
      <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", borderRadius: "0.75rem", background: "var(--sunset-muted)" }}>16 : 9</div>
    </AspectRatio>
  )
}
```

#### AspectRatio

| Prop | Type | Default | Description |
|---|---|---|---|
| `ratio?` | `number` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Card

A container for one topic: header, content and footer.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A region of content; CardTitle is a heading (`h3` by default, `level` to change). With `href`, the title is a link stretched over the card.
- **Keyboard:** None of its own; a card with `href` is one Tab stop, its title link (buttons inside are their own stops).
- **Notes:** Pick CardTitle's `level` to fit the page's outline. A truncated title shows in full on hover; its text stays whole for screen readers. A `floating` card is not a dialog: it doesn't take focus or trap it, and it stays in the Tab order where it is in the page.

## Default

An action can sit in the header's corner.

```tsx
import { Button, Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Stack } from "@coditas-ai/sunset-ui"

export default function CardDefault() {
  return (
    <Stack direction="row" justify="center" wrap gap={4}>
      <div style={{ width: "18.75rem" }}>
        <Card>
          <CardHeader>
            <CardTitle>Team plan</CardTitle>
            <CardDescription>For up to 20 people.</CardDescription>
            <CardAction>
              <Button variant="ghost" size="small">Edit</Button>
            </CardAction>
          </CardHeader>
          <CardContent>Billed monthly. Cancel any time.</CardContent>
          <CardFooter>
            <Button fullWidth>Upgrade</Button>
          </CardFooter>
        </Card>
      </div>
      <div style={{ width: "15rem" }}>
        <Card size="sm">
          <CardHeader>
            <CardTitle>size=&quot;sm&quot;</CardTitle>
            <CardDescription>Tighter spacing.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    </Stack>
  )
}
```

#### Card

| Prop | Type | Default | Description |
|---|---|---|---|
| `as?` | `"div" \| "form" \| "section"` | `"div"` | The element it renders: `section` for a region of a page, `form` for a card that is a form (it then takes `onSubmit`). |
| `attention?` | `boolean` | `false` | Draws a 2px brand ring round the card, to call attention to it (a step to finish, a new result). |
| `floating?` | `"bottom-right"` | `none` | `bottom-right` floats the card over the page, 24px from the screen's bottom-right corner, 340px wide (narrower on a small screen) and at most half the screen tall, scrolling inside when taller. For a panel that stays in view (issues, a chat). |
| `href?` | `string` | `none` | Makes the whole card a link: its CardTitle becomes the link (so the name read out is the title), stretched over the card, with a hover and a focus ring. Buttons and links inside the card still work on their own. |
| `size?` | `"default" \| "sm"` | `"default"` | `sm` tightens the card's spacing (16px instead of 24px) and shrinks the title text (16px instead of 24px). |
| `surface?` | `"deep" \| "default"` | `"default"` | `deep` is a card with its own surface: one step darker than a normal card in dark, one step tinted in light. Text, badges and buttons inside follow it with no extra styling, and cards nested inside keep the normal surface. |
| `target?` | `string` | — | Where the link opens (with `href`), e.g. `"_blank"`. |
| `tone?` | `"destructive" \| "info" \| "success" \| "warning"` | `none` | Tints the card's background and outline for a state: `success`, `warning`, `info` or `destructive`. |
| `variant?` | `"default" \| "outline"` | `"default"` | `outline` is a card with a 1px border and no fill, blur or shadow: for grouping content inside another card (a day in an activity feed, a set of settings). It takes the colours of what it sits on. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CardAction

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CardContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `collapse?` | `boolean` | `true` | `false` never caps the content. |
| `maxHeight?` | `number` | `480` | The height a table or a list of rows stops at, in px (a multiple of 4). Longer content is cut there, with a fade and a Show all button that opens it in place. Content other than a table or list is never capped. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CardDescription

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CardFooter

| Prop | Type | Default | Description |
|---|---|---|---|
| `justify?` | `"between" \| "center" \| "end" \| "start"` | `"start"` | How the footer lines up its children: `between` puts the first at the start and the last at the end (an author and a Delete button). |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CardHeader

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CardTitle

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `chip?` | `boolean` | `false` | With `icon`: puts the icon in a 32px rounded chip on a muted background, for a card headed by text only. |
| `href?` | `string` | `none` | Makes the title a link, in the title's own font and colour (underlined on hover). On a Card with `href`, the card's link is used. |
| `icon?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A 20px muted icon before the title, 8px from the text. Hidden from screen readers. |
| `level?` | `1 \| 5 \| 2 \| 4 \| 3 \| 6` | `3` | The heading level it renders (`h1`–`h6`), to fit the page's outline. The look stays the same. |
| `target?` | `string` | — | Where the link opens (with `href`), e.g. `"_blank"`. |
| `truncate?` | `boolean \| "fade"` | `false` | Keeps the title on one line. `true` ends a long title with "…"; `"fade"` fades out its last 48px. Either way the full title shows on hover (when it is text), and the header keeps 40px between the title and its CardAction. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Tone

`tone` tints the card for a state: success, warning, info or destructive.

```tsx
import { Card, CardDescription, CardHeader, CardTitle, Stack } from "@coditas-ai/sunset-ui"

const tones = ["success", "warning", "info", "destructive"] as const

export default function CardTone() {
  return (
    <Stack direction="row" justify="center" wrap gap={4}>
      {tones.map((tone) => (
        <div key={tone} style={{ width: "12.5rem" }}>
          <Card tone={tone}>
            <CardHeader>
              <CardTitle>{tone}</CardTitle>
              <CardDescription>tone=&quot;{tone}&quot;</CardDescription>
            </CardHeader>
          </Card>
        </div>
      ))}
    </Stack>
  )
}
```

## Surface

`surface="deep"` gives a card its own surface: one step darker than a normal card in dark, one step tinted in light. What sits inside follows it; cards nested inside keep the normal surface.

```tsx
import { BriefcaseIcon, UsersIcon } from "@phosphor-icons/react/ssr"
import { Badge, Button, Card, CardContent, PageHeader, StatCard, Stack } from "@coditas-ai/sunset-ui"

export default function CardSurface() {
  return (
    <Card surface="deep">
      <CardContent>
        <Stack gap={4}>
          <PageHeader
            title="Pipeline"
            description="Open deals by owner, with what moved this week."
            actions={
              <>
                <Badge variant="success">On track</Badge>
                <Button>New deal</Button>
              </>
            }
          />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--sunset-space-4)" }}>
            <StatCard icon={<BriefcaseIcon weight="duotone" />} value="$4.8M" label="Open pipeline" change={{ pct: 5, description: "Up 5% on last month." }} />
            <StatCard icon={<UsersIcon weight="duotone" />} value="38" label="Deals in progress" change={{ pct: -2, description: "Down 2% on last month." }} />
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}
```

## Outline

`variant="outline"` is a card with a 1px border and no fill, blur or shadow, for grouping content inside another card: a day in an activity feed, a set of settings. It shows what it sits on.

```tsx
import { ShoppingBagIcon, BriefcaseIcon } from "@phosphor-icons/react/ssr"
import { Card, CardContent, CardHeader, CardTitle, ItemGroup, ListRow } from "@coditas-ai/sunset-ui"

export default function CardOutline() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <Card variant="outline" size="sm">
          <CardContent>
            <ItemGroup label="Today · 30 Apr">
              <ListRow leadingChip leading={<BriefcaseIcon />} title="Acme Corp payroll" meta="Salary · 09:00" trailing="+$3,100.00" />
              <ListRow leadingChip leading={<ShoppingBagIcon />} title="Greenleaf Market" meta="Groceries · 18:40" trailing="−$86.40" />
            </ItemGroup>
          </CardContent>
        </Card>
      </CardContent>
    </Card>
  )
}
```

## Title icon and plain footer

`icon` on CardTitle adds a 20px muted icon 8px before the title; add `chip` to put it in a 32px rounded chip (for a card headed by text only). A card nested in a `size="sm"` card keeps its own title size. `plain` on CardFooter removes its tint and top border.

```tsx
import { FolderIcon } from "@phosphor-icons/react/ssr"
import { Button, Card, CardContent, CardFooter, CardHeader, CardTitle, Stack } from "@coditas-ai/sunset-ui"

export default function CardDetails() {
  return (
    <Stack direction="row" wrap gap={4}>
      <div style={{ width: "17.5rem" }}><Card>
        <CardHeader><CardTitle icon={<FolderIcon weight="duotone" />}>With an icon</CardTitle></CardHeader>
        <CardContent>The icon is 20px and muted. The footer has no tint or border.</CardContent>
        <CardFooter><Button variant="secondary" size="small">Footer</Button></CardFooter>
      </Card></div>
      <div style={{ width: "17.5rem" }}><Card>
        <CardHeader><CardTitle icon={<FolderIcon />} chip>With an icon chip</CardTitle></CardHeader>
        <CardContent>For a card headed by text alone: the icon sits in a 32px chip.</CardContent>
      </Card></div>
      <div style={{ width: "17.5rem" }}><Card size="sm">
        <CardHeader><CardTitle>Small card</CardTitle></CardHeader>
        <CardContent>
          <Card><CardHeader><CardTitle>Nested card keeps its own title size</CardTitle></CardHeader></Card>
        </CardContent>
      </Card></div>
    </Stack>
  )
}
```

## Cards in a row

In a `GridItem` or a row `Stack`, a Card fills the row's height: the tallest card sets it, the others stretch with their content at the top, and CardFooter sits at the bottom so actions line up. In a row `Stack` each card takes an equal share of the width (at least 240px; add `wrap` to wrap). Gaps between cards are 12px: never set your own.

```tsx
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Stack } from "@coditas-ai/sunset-ui"

export default function CardRow() {
  return (
    <Stack direction="row" wrap>
      <Card>
        <CardHeader>
          <CardTitle>Short</CardTitle>
          <CardDescription>One line.</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button size="small">Open</Button>
        </CardFooter>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Tallest</CardTitle>
          <CardDescription>It sets the row&apos;s height.</CardDescription>
        </CardHeader>
        <CardContent>
          Reviews close on Friday. Scores are final once a manager signs off, and late reviews count as pending until then. Ask
          HR to reopen a signed review.
        </CardContent>
        <CardFooter>
          <Button size="small">Open</Button>
        </CardFooter>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Medium</CardTitle>
          <CardDescription>Two lines of content.</CardDescription>
        </CardHeader>
        <CardContent>Its footer lines up with the others.</CardContent>
        <CardFooter>
          <Button size="small">Open</Button>
        </CardFooter>
      </Card>
    </Stack>
  )
}
```

## Links, one-line titles and attention

`href` on Card makes the whole card a link: its CardTitle becomes the link, so the title is what a screen reader reads, and buttons inside still work on their own. `href` on CardTitle makes only the title a link, in the title's font. `truncate` keeps a title on one line, ending in "…" (or `"fade"` to fade out its last 48px), with the full title on hover and 40px kept before the CardAction. `justify="between"` on CardFooter spreads its children; `attention` rings the card in the brand colour; `as="section"` or `"form"` sets its element. In a stretched card, CardContent grows so the footer sits at the bottom.

```tsx
import { Button, Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Grid, GridItem } from "@coditas-ai/sunset-ui"
import { DotsThreeIcon } from "@phosphor-icons/react/ssr"

export default function CardLink() {
  return (
    <Grid>
      <GridItem span={6}>
        <Card href="#">
          <CardHeader>
            <CardTitle truncate="fade">Quarterly review of supplier risk across every region</CardTitle>
            <CardDescription>The whole card opens the paper.</CardDescription>
          </CardHeader>
          <CardContent>Updated 2 hours ago.</CardContent>
          <CardFooter justify="between">
            <span>Ann Brown</span>
            <span>12 pages</span>
          </CardFooter>
        </Card>
      </GridItem>
      <GridItem span={6}>
        <Card attention>
          <CardHeader>
            <CardTitle href="#" truncate>
              A title that is a link and ends with an ellipsis when it is too long
            </CardTitle>
            <CardAction>
              <Button variant="ghost" size="small" square aria-label="More">
                <DotsThreeIcon />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>`attention` rings the card for a step to finish.</CardContent>
        </Card>
      </GridItem>
    </Grid>
  )
}
```

## Floating

`floating="bottom-right"` floats the card over the page, 24px from the screen's bottom-right corner, 340px wide and at most half the screen tall, scrolling inside: for a panel that stays in view, such as a list of issues.

```tsx
import { Badge, Card, CardContent, CardHeader, CardTitle, Stack, Text } from "@coditas-ai/sunset-ui"

export default function CardFloating() {
  return (
    // The frame's transform makes it, not the screen, what the fixed card is placed in: on a page it sits in the screen's corner.
    <>
      <Text as="p">The page content scrolls under the panel.</Text>
      <Card floating="bottom-right" size="sm">
        <CardHeader>
          <CardTitle>3 issues</CardTitle>
        </CardHeader>
        <CardContent>
          <Stack gap={2}>
            <span>
              <Badge variant="warning">Warning</Badge> A figure has no source.
            </span>
            <span>
              <Badge variant="destructive">Error</Badge> Section 2 is empty.
            </span>
          </Stack>
        </CardContent>
      </Card>
    </>
  )
}
```

## Long tables and lists

A CardContent that holds a `Table` or a list of `ListRow`s or `Item`s stops at 480px, with a fade and a Show all button that opens it in place (Show less closes it). `maxHeight` sets another cap (a multiple of 4); `collapse={false}` turns it off. Other content is never capped.

```tsx
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@coditas-ai/sunset-ui"

const PEOPLE = ["Asha Rao", "Ben Ortiz", "Chen Wei", "Dana Kim", "Eli Novak", "Fara Haddad", "Gus Lind", "Hana Sato", "Ivo Petrov", "Jia Lin", "Kofi Mensah", "Lena Vogt", "Mia Costa", "Nils Berg", "Omar Aziz", "Pia Moreau", "Quinn Shaw", "Rui Alves", "Sara Holm", "Tom Reyes"]

export default function CardTable() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Reviews</CardTitle>
        <CardDescription>20 people. The card stops at 480px; Show all opens the rest.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead align="right">Score</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {PEOPLE.map((name, i) => (
              <TableRow key={name}>
                <TableCell>{name}</TableCell>
                <TableCell align="right">{60 + ((i * 7) % 40)}%</TableCell>
                <TableCell>
                  <Badge variant={i % 5 === 0 ? "warning" : "success"}>{i % 5 === 0 ? "Watch" : "Strong"}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
```


# Collapsible

Shows and hides a section of content.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A `button` with `aria-expanded` and `aria-controls`, and its panel. With `maxHeight`: the content, and a Show all / Show less `button` with `aria-expanded`.
- **Keyboard:** Tab reaches it; Enter or Space activates it.

## Default

A trigger toggles the content open and closed.

```tsx
import { CaretUpDownIcon } from "@phosphor-icons/react/ssr"
import { Button, Collapsible, CollapsibleContent, CollapsibleTrigger, Stack } from "@coditas-ai/sunset-ui"

export default function CollapsibleDefault() {
  return (
    <Collapsible>
      <Stack direction="row" align="center" justify="between" gap={0}>
        <strong>3 starred repositories</strong>
        <CollapsibleTrigger>
          <Button variant="ghost" size="small" square aria-label="Toggle">
            <CaretUpDownIcon />
          </Button>
        </CollapsibleTrigger>
      </Stack>
      <p>sunset-ui</p>
      <CollapsibleContent>
        <p>sunset-docs</p>
        <p>sunset-fixtures</p>
      </CollapsibleContent>
    </Collapsible>
  )
}
```

#### Collapsible

| Prop | Type | Default | Description |
|---|---|---|---|
| `maxHeight?` | `number` | `none` | A show-more for any content: its children are cut at this height in px, with a fade and a Show all button that opens them in place (and Show less to close). Content that fits is shown whole, with no button. `open`, `defaultOpen` and `onOpenChange` work as usual. No CollapsibleTrigger or CollapsibleContent then. |
| `defaultOpen?` | `boolean` | — | — |
| `disabled?` | `boolean` | — | — |
| `onOpenChange?` | `(open: boolean) => void` | — | — |
| `open?` | `boolean` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CollapsibleContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CollapsibleTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| `row?` | `boolean` | `false` | A full-width row: the text at the left and a chevron at the right that turns as it opens, with a hover fill. For plain text children, such as a section heading that hides its content. |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Show more

`maxHeight` makes a show-more for any content, anywhere: content taller than it is cut there with a fade, and Show all opens it in place (Show less closes it). Content that fits is shown whole. The fade takes the fill of the card or page it sits on. No CollapsibleTrigger or CollapsibleContent then.

```tsx
import { Collapsible } from "@coditas-ai/sunset-ui"

export default function CollapsibleMaxHeight() {
  return (
    <Collapsible maxHeight={120}>
      <p style={{ margin: 0 }}>
        Write a two-page brief for the procurement team. Start with the three suppliers whose delivery times slipped
        this quarter, then compare their contract terms with the two alternatives we shortlisted in March. Keep the
        figures in a table, say which of them you would renew, and end with the questions legal still has to answer
        before the renewal date. Use plain words: the readers are not specialists.
      </p>
    </Collapsible>
  )
}
```

## Row trigger

`row` on CollapsibleTrigger makes a full-width row from plain text: the text at the left, a chevron at the right that turns as it opens, and a hover fill.

```tsx
import { Collapsible, CollapsibleContent, CollapsibleTrigger, Text } from "@coditas-ai/sunset-ui"

export default function CollapsibleRow() {
  return (
    <Collapsible defaultOpen>
      <CollapsibleTrigger row>Advanced settings</CollapsibleTrigger>
      <CollapsibleContent>
        <Text as="p" size="sm" tone="muted">Retries, timeouts and the webhook secret.</Text>
      </CollapsibleContent>
    </Collapsible>
  )
}
```


# Empty

The placeholder shown when there's nothing to show yet.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Plain content (no interactive role).
- **Keyboard:** None: nothing to operate.

## Default

An icon, a title, a description and an action.

```tsx
import { TrayIcon } from "@phosphor-icons/react/ssr"
import { Button, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@coditas-ai/sunset-ui"

export default function EmptyDefault() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon"><TrayIcon weight="duotone" /></EmptyMedia>
        <EmptyTitle>No messages yet</EmptyTitle>
        <EmptyDescription>When someone writes to you, it shows up here.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button>Write a message</Button>
      </EmptyContent>
    </Empty>
  )
}
```

#### Empty

| Prop | Type | Default | Description |
|---|---|---|---|
| `variant?` | `"dashed" \| "default"` | — | `dashed`: a 1px dashed border on the muted fill, for a drop area or a slot to fill. Default: `"default"` (no border). |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### EmptyContent

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### EmptyDescription

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### EmptyHeader

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### EmptyMedia

| Prop | Type | Default | Description |
|---|---|---|---|
| `tone?` | `"destructive" \| "muted" \| "primary" \| "success" \| "warning"` | `"muted"` | The `icon` chip's colours: `muted`, `primary`, `success`, `warning` or `destructive`. |
| `variant?` | `"default" \| "icon"` | `"default"` | `default` shows the media as is (e.g. an illustration); `icon` puts it in a 32px muted rounded square. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### EmptyTitle

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"default" \| "lg"` | `"default"` | `default` is 16px; `lg` is one step up the type scale (18px), for an empty state that fills a page or a drop area. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Dashed, large title and tone

`variant="dashed"` draws a 1px dashed border on the muted fill, for a drop area or a slot to fill. `size="lg"` on EmptyTitle is one step up (18px). `tone` on an icon EmptyMedia colours its chip: `muted` (the default), `primary`, `success`, `warning` or `destructive`.

```tsx
import { FileArrowUpIcon } from "@phosphor-icons/react/ssr"
import { Button, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@coditas-ai/sunset-ui"

export default function EmptyDashed() {
  return (
    <Empty variant="dashed">
      <EmptyHeader>
        <EmptyMedia variant="icon" tone="primary"><FileArrowUpIcon weight="duotone" /></EmptyMedia>
        <EmptyTitle size="lg">Add your whitepaper</EmptyTitle>
        <EmptyDescription>A PDF or a Word file, up to 20 MB.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="secondary">Browse</Button>
      </EmptyContent>
    </Empty>
  )
}
```


# Grid

A 12-column grid; each GridItem covers some of the columns.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Grid, GridItem, GridSpan } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Plain content (no interactive role).
- **Keyboard:** None: nothing to operate.

## Default

`span` is the number of columns (1 to 12) a GridItem covers.

```tsx
import { Card, CardContent, Grid, GridItem } from "@coditas-ai/sunset-ui"

export default function GridDefault() {
  return (
    <Grid>
      <GridItem span={12}>
        <Card><CardContent>span 12</CardContent></Card>
      </GridItem>
      <GridItem span={8}>
        <Card><CardContent>span 8</CardContent></Card>
      </GridItem>
      <GridItem span={4}>
        <Card><CardContent>span 4</CardContent></Card>
      </GridItem>
    </Grid>
  )
}
```

#### Grid

| Prop | Type | Default | Description |
|---|---|---|---|
| `columns?` | `1 \| 5 \| 2 \| 4 \| 3 \| 6 \| 12` | `12` | Equal columns: 1 to 6, or 12. `GridItem` spans count these columns. |
| `gap?` | `SunsetSpace` | — | Space between the cells, a step of the spacing scale (`--sunset-space-*`). Default: the grid gap token (`--sunset-grid-gap`). |
| `rail?` | `"end" \| "start"` | `none` | A fixed-width side rail beside a column that takes the rest: `start` makes the first child the rail, `end` the last. `columns` and GridItem spans don't apply then. Below `md` (48rem) the two stack. |
| `railWidth?` | `"lg" \| "md" \| "sm"` | `"md"` | The rail's width: `sm` 240px, `md` 280px, `lg` 320px. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### GridItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `scrollbar?` | `"auto" \| "hidden"` | `"auto"` | `hidden` hides the scrollbar of a sticky item that scrolls; it still scrolls. |
| `span?` | `GridSpan` | `12` | Columns covered, 1 to 12. |
| `spanLg?` | `GridSpan` | — | Columns covered from the `lg` breakpoint (64rem) up. Default: same as `spanMd`, or `span`. |
| `spanMd?` | `GridSpan` | — | Columns covered from the `md` breakpoint (48rem) up. Default: same as `span`. |
| `sticky?` | `boolean` | `false` | Sticks below the TopBar while the page scrolls (an options panel beside a long form), at most the screen's height, scrolling inside when taller. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### GridSpan

How many of the 12 columns a GridItem covers.

```ts
1 | 5 | 2 | 4 | 3 | 6 | 12 | 8 | 7 | 9 | 10 | 11
```

## Responsive

`spanMd` and `spanLg` change the span from 48rem and 64rem of the browser window up.

```tsx
import { Card, CardContent, Grid, GridItem } from "@coditas-ai/sunset-ui"

export default function GridResponsive() {
  return (
    <Grid gap={4}>
      <GridItem span={12} spanMd={6} spanLg={4}>
        <Card><CardContent>12, then 6, then 4</CardContent></Card>
      </GridItem>
      <GridItem span={12} spanMd={6} spanLg={4}>
        <Card><CardContent>12, then 6, then 4</CardContent></Card>
      </GridItem>
      <GridItem span={12} spanMd={12} spanLg={4}>
        <Card><CardContent>12, then 12, then 4</CardContent></Card>
      </GridItem>
    </Grid>
  )
}
```

## Side rail and sticky

`rail="start"` (or `"end"`) makes the first (or last) child a fixed-width rail and gives the other the rest: `railWidth` is `sm` 240px, `md` 280px or `lg` 320px. Below 48rem they stack. `sticky` on a GridItem keeps it below the TopBar while the page scrolls, at most the screen's height, scrolling inside; `scrollbar="hidden"` hides its scrollbar.

```tsx
import { Card, CardContent, CardHeader, CardTitle, Grid, GridItem, Stack } from "@coditas-ai/sunset-ui"

export default function GridRail() {
  return (
    <Stack gap={4}>
      <Grid rail="start" railWidth="sm">
        <Card size="sm">
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent>A 240px rail; the results take the rest.</CardContent>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardTitle>Results</CardTitle>
          </CardHeader>
          <CardContent>Below 48rem the rail stacks above the results.</CardContent>
        </Card>
      </Grid>
      <Grid>
        <GridItem span={8}>
          <Card size="sm">
            <CardContent>A long form. On a real page, the panel at the right stays below the TopBar as the form scrolls.</CardContent>
          </Card>
        </GridItem>
        <GridItem span={4} sticky scrollbar="hidden">
          <Card size="sm">
            <CardHeader>
              <CardTitle>Options</CardTitle>
            </CardHeader>
            <CardContent>`sticky` on GridItem.</CardContent>
          </Card>
        </GridItem>
      </Grid>
    </Stack>
  )
}
```

## Columns

`columns` sets equal columns (1 to 6, or 12): five equal columns here. GridItem `span` counts these columns.

```tsx
import { Grid, GridItem } from "@coditas-ai/sunset-ui"

const cell = { padding: "var(--sunset-space-3)", border: "1px solid var(--sunset-border)", borderRadius: "0.5rem", textAlign: "center", fontSize: "0.875rem" } as const

export default function GridColumns() {
  return (
    <Grid columns={5} gap={3}>
    <GridItem span={1}><div style={cell}>1</div></GridItem>
    <GridItem span={1}><div style={cell}>2</div></GridItem>
    <GridItem span={1}><div style={cell}>3</div></GridItem>
    <GridItem span={1}><div style={cell}>4</div></GridItem>
    <GridItem span={1}><div style={cell}>5</div></GridItem>
  </Grid>
  )
}
```


# Illustration

Six spot illustrations for empty and end states, drawn in the theme's colours.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Illustration } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Hidden from screen readers unless `label` names it; then `img`.
- **Keyboard:** None.
- **Notes:** The empty state's title and description say what happened; the illustration adds nothing a screen reader needs.

## Default

`no-data`, `no-results`, `error`, `offline`, `first-run` and `done`. Each is drawn only in Sunset's colour tokens (the card, the muted surface, the strong border and one accent: the primary, or the status colour the moment calls for), so it follows every theme and both modes. Put one in an `EmptyMedia` above the title, one per screen. Decorative unless you pass `label`.

```tsx
import { Grid, GridItem, Illustration, Stack, Text } from "@coditas-ai/sunset-ui"

const NAMES = ["no-data", "no-results", "error", "offline", "first-run", "done"] as const

export default function IllustrationDefault() {
  return (
    <Grid columns={3}>
      {NAMES.map((name) => (
        <GridItem key={name}>
          <Stack align="center" gap={1}>
            <Illustration name={name} />
            <Text size="xs" tone="muted">{name}</Text>
          </Stack>
        </GridItem>
      ))}
    </Grid>
  )
}
```

#### Illustration

A spot illustration for an empty or end state: `no-data`, `no-results`, `error`, `offline`, `first-run` or `done`. It follows the theme and mode it sits in. Put it in an `EmptyMedia`, above the title; one per screen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | — | Its accessible name, when it says something the text beside it doesn't. Without one it's decorative. |
| `name` | `"done" \| "error" \| "first-run" \| "no-data" \| "no-results" \| "offline"` | — | Which moment it pictures. |
| `size?` | `"md" \| "sm"` | — | `"sm"` (120 × 90) or `"md"` (160 × 120, the default). |

## In an empty state

`size="sm"` (120 × 90) for an empty state inside a card; `md` (160 × 120, the default) for a page.

```tsx
import { Button, Card, CardContent, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, Illustration } from "@coditas-ai/sunset-ui"

export default function IllustrationInEmpty() {
  return (
    <Card>
      <CardContent>
        <Empty>
          <EmptyHeader>
            <EmptyMedia><Illustration name="no-results" size="sm" /></EmptyMedia>
            <EmptyTitle>No invoices match</EmptyTitle>
            <EmptyDescription>Try another date range, or clear the filters.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="secondary">Clear filters</Button>
          </EmptyContent>
        </Empty>
      </CardContent>
    </Card>
  )
}
```


# Item

A row with media, a title, a description and actions.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Item, ItemActions, ItemContent, ItemDescription, ItemFooter, ItemGroup, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Plain content, or a link with `href`.
- **Keyboard:** A link Item: Tab and Enter.

## Default

For lists of settings, files or people; with `href` the whole row is a link.

```tsx
import { CaretRightIcon, FileIcon } from "@phosphor-icons/react/ssr"
import { Button, Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@coditas-ai/sunset-ui"

export default function ItemDefault() {
  return (
    <ItemGroup>
      <Item variant="outline">
        <ItemMedia variant="icon"><FileIcon weight="duotone" /></ItemMedia>
        <ItemContent>
          <ItemTitle>Quarterly report</ItemTitle>
          <ItemDescription>PDF, 2.4 MB</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button variant="secondary" size="small">Open</Button>
        </ItemActions>
      </Item>
      <ItemSeparator />
      <Item href="#settings" size="sm">
        <ItemContent>
          <ItemTitle>A whole row as a link</ItemTitle>
        </ItemContent>
        <ItemActions><CaretRightIcon /></ItemActions>
      </Item>
    </ItemGroup>
  )
}
```

#### Item

| Prop | Type | Default | Description |
|---|---|---|---|
| `hoverFill?` | `boolean` | `true` | A link Item, or one with `onClick`, fills with the accent colour on hover. `false` switches that off. |
| `href?` | `string` | — | Render an `<a>` instead of a `<div>`, e.g. for a clickable Item. |
| `nowrap?` | `boolean` | `false` | Keeps the actions on the text's line however narrow the row: the title and description cut to one line with an ellipsis instead of the actions dropping under them. |
| `selected?` | `boolean` | `false` | Marks the Item as the chosen one in a list: it keeps the accent fill. |
| `size?` | `"default" \| "sm" \| "xs"` | `"default"` | Density: `default` (10px top/bottom and 12px side padding, 10px gap, 40px image media, 16px between items in an ItemGroup); `sm` (8px top/bottom and 12px side padding, 8px gap, 32px media, 10px between items); `xs` (8px top/bottom and 10px side padding, 8px gap, 24px media, 12px text, 8px between items). |
| `target?` | `string` | — | Where to open the link (e.g. `"_blank"`). Only meaningful together with `href`. |
| `variant?` | `"dashed" \| "default" \| "muted" \| "outline"` | `"default"` | `default` has no border; `outline` adds a border; `muted` adds a faint grey background; `dashed` a dashed border on the muted fill (a slot to fill). |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ItemActions

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ItemContent

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ItemDescription

| Prop | Type | Default | Description |
|---|---|---|---|
| `lines?` | `1 \| 2 \| "all"` | `2` | Lines shown before an ellipsis: `1`, `2`, or `"all"` for no cut. In a `nowrap` Item it is always 1. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ItemFooter

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ItemGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| `gap?` | `"none"` | — | `none` removes the space between items. Default: follows the items' size (16px, 10px for `sm`, 8px for `xs`). |
| `label?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A small uppercase heading above the list, such as a day ("Today · 30 Apr") or a group of settings. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ItemHeader

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ItemMedia

| Prop | Type | Default | Description |
|---|---|---|---|
| `tone?` | `"destructive" \| "muted" \| "primary" \| "success" \| "warning"` | — | With `variant="icon"`: puts the icon in a 32px rounded chip in these colours, `muted`, `primary`, `success`, `warning` or `destructive`, as EmptyMedia's tone. Default: none (the icon alone, in the text colour). |
| `variant?` | `"default" \| "icon" \| "image"` | `"default"` | `default` shows the media as is; `icon` sizes a child icon to 16px; `image` crops a child `<img>` into a square that follows the Item's size (40px, 32px `sm`, 24px `xs`). |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ItemSeparator

| Prop | Type | Default | Description |
|---|---|---|---|
| `decorative?` | `boolean` | — | Whether or not the component is purely decorative. When true, accessibility-related attributes are updated so that that the rendered element is removed from the accessibility tree. |
| `orientation?` | `"horizontal" \| "vertical"` | — | Either `vertical` or `horizontal`. Defaults to `horizontal`. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ItemTitle

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Gap and hover fill

`gap="none"` on ItemGroup removes the space between rows. `hoverFill={false}` on an Item switches off the fill a link row gets on hover.

```tsx
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@coditas-ai/sunset-ui"

export default function ItemRuled() {
  return (
    <ItemGroup gap="none">
    <Item href="#a" hoverFill={false}>
      <ItemContent><ItemTitle>No gap, no hover fill</ItemTitle><ItemDescription>gap=&quot;none&quot; on the group; hoverFill={"{false}"} on the Item.</ItemDescription></ItemContent>
    </Item>
    <Item href="#b" hoverFill={false}>
      <ItemContent><ItemTitle>Second row</ItemTitle><ItemDescription>The rows touch.</ItemDescription></ItemContent>
    </Item>
    <Item href="#c">
      <ItemContent><ItemTitle>Hover fill on (default)</ItemTitle><ItemDescription>Hover this row.</ItemDescription></ItemContent>
    </Item>
  </ItemGroup>
  )
}
```

## Group label

`label` on ItemGroup puts a small uppercase heading 16px above the list, such as a day or a group of settings. `ItemSeparator` draws a line between rows.

```tsx
import { ItemGroup, ItemSeparator, ListRow } from "@coditas-ai/sunset-ui"

export default function ItemLabel() {
  return (
    <ItemGroup label="Yesterday · 29 Apr">
      <ListRow title="Greenleaf Market" meta="Groceries · Credit card · 18:40" trailing="−$86.40" />
      <ItemSeparator />
      <ListRow title="Studio Nine, invoice no. 114" meta="Freelance · Checking · 11:05" trailing="+$950.00" />
    </ItemGroup>
  )
}
```

## Selected

An Item with `onClick` fills on hover like a link row, and can be focused and pressed with Enter or Space. `selected` keeps the fill on the chosen one.

```tsx
"use client"

import { useState } from "react"
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@coditas-ai/sunset-ui"

const rows = ["Inbox", "Drafts", "Sent"]

export default function ItemSelected() {
  const [selected, setSelected] = useState("Inbox")
  return (
    <ItemGroup gap="none">
      {rows.map((row) => (
        <Item key={row} size="sm" selected={selected === row} onClick={() => setSelected(row)}>
          <ItemContent>
            <ItemTitle>{row}</ItemTitle>
            <ItemDescription>{selected === row ? "Selected" : "Click to select"}</ItemDescription>
          </ItemContent>
        </Item>
      ))}
    </ItemGroup>
  )
}
```

## One line, dashed and toned icons

`nowrap` keeps the actions on the text's line however narrow the row; the title and description cut to one line instead. `variant="dashed"` draws a dashed border on the muted fill, for a slot to fill. `tone` on an icon ItemMedia puts the icon in a 32px chip in `muted`, `primary`, `success`, `warning` or `destructive` colours. `lines` on ItemDescription is `1`, `2` (the default) or `"all"`.

```tsx
import { ImageIcon, CheckCircleIcon, TrashIcon } from "@phosphor-icons/react/ssr"
import { Button, Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle, Stack } from "@coditas-ai/sunset-ui"

export default function ItemNowrap() {
  return (
    <Stack gap={2}>
      <Item nowrap variant="dashed" size="xs">
        <ItemMedia variant="icon"><ImageIcon /></ItemMedia>
        <ItemContent>
          <ItemTitle>background-hero-final-version-2.png</ItemTitle>
        </ItemContent>
        <ItemActions>
          <Button variant="ghost" size="xsmall" square aria-label="Remove background image"><TrashIcon /></Button>
        </ItemActions>
      </Item>
      <Item nowrap variant="outline" size="sm">
        <ItemMedia variant="icon" tone="success"><CheckCircleIcon weight="duotone" /></ItemMedia>
        <ItemContent>
          <ItemTitle>Sources checked</ItemTitle>
          <ItemDescription>Every figure in the draft has a source, and every source opens.</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button variant="secondary" size="small">View</Button>
        </ItemActions>
      </Item>
    </Stack>
  )
}
```


# Page

The page column and the sections inside it: the blocks of a page, 12px apart.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Page, Section } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Plain content (no interactive role).
- **Keyboard:** None: nothing to operate.

## Default

A Page holds Sections; a Section holds a Grid.

```tsx
import { Card, CardContent, CardHeader, CardTitle, Grid, GridItem, Page, Section } from "@coditas-ai/sunset-ui"

export default function PageDefault() {
  return (
    <Page>
      <Section>
        <Grid>
          <GridItem span={12} spanMd={6}>
            <Card>
              <CardHeader><CardTitle>Overview</CardTitle></CardHeader>
              <CardContent>Cards are surfaces on the page.</CardContent>
            </Card>
          </GridItem>
          <GridItem span={12} spanMd={6}>
            <Card>
              <CardHeader><CardTitle>Activity</CardTitle></CardHeader>
              <CardContent>The page is the canvas.</CardContent>
            </Card>
          </GridItem>
        </Grid>
      </Section>
    </Page>
  )
}
```

#### Page

| Prop | Type | Default | Description |
|---|---|---|---|
| `padded?` | `boolean` | `false` | 24px padding on every side, for a page outside a SidebarInset (which pads its own). |
| `width?` | `"full" \| "narrow" \| "prose" \| "wide"` | `"full"` | The widest it gets, centred: `wide` 80rem, `narrow` 48rem, `prose` about 65 characters (a reading page). |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### Section

| Prop | Type | Default | Description |
|---|---|---|---|
| `action?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A button or link at the right of the title, such as "View all". |
| `title?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A small heading over the block (an `h2`), for a block that isn't one card: a list of cards, a table and its filters. |
| `width?` | `"full" \| "narrow" \| "prose" \| "wide"` | `"full"` | The widest it gets, centred, as for Page: `wide`, `narrow` or `prose`. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Section title

`title` on Section is a small heading (an h2) over a block that isn't one card, such as a list of cards or a table and its filters; `action` sits at its right, such as a View all link. `width` on Page or Section stops it at a width, centred: `wide` (80rem), `narrow` (48rem) or `prose` (about 65 characters, for a reading page); `padded` on Page adds 24px all round, for a page outside a SidebarInset.

```tsx
import { Button, Card, CardContent, Page, Section } from "@coditas-ai/sunset-ui"

export default function PageSection() {
  return (
    <Page>
      <Section title="Recent runs" action={<Button variant="ghost" size="small">View all</Button>}>
        <Card>
          <CardContent>Run 1842 finished in 4m 12s.</CardContent>
        </Card>
      </Section>
    </Page>
  )
}
```


# PageHeader

The header of a page: a title, a description and actions, on a frosted card.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { PageHeader } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** The page's `h1`, with its back link and actions.
- **Keyboard:** Tab moves through the back link and actions.

## Default

`title` is the page's h1. `actions` take the last 3 of 12 columns from `lg` up, at the bottom right (without them the title takes all 12), and drop under the title below `lg`.

```tsx
import { Button, PageHeader } from "@coditas-ai/sunset-ui"

export default function PageHeaderDefault() {
  return (
    <PageHeader
      title="Accounts"
      description="Every company you sell to, with its owner and the last time you spoke."
      actions={
        <>
          <Button variant="secondary">Import</Button>
          <Button>New account</Button>
        </>
      }
    />
  )
}
```

#### PageHeader

The header of a page: its title, a description and the page's actions, on a frosted card. Put it right after the `TopBar` and the two read as one card. `children` is a row under the header, such as KPI tiles.

| Prop | Type | Default | Description |
|---|---|---|---|
| `actions?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | Buttons on the right (the last 3 of 12 columns, from `lg` up). They sit at the bottom right and wrap; below `lg` they drop under the title. |
| `back?` | `{ href?: string \| undefined; onClick?: (() => void) \| undefined; label?: string \| undefined; }` | `none` | A back arrow before the title, for a detail page opened from a list: `{ href }` makes it a link, `{ onClick }` a button. `label` is its accessible name. |
| `badge?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A Badge (or two) beside the title, on its line. |
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | A row under the header, 24px below it, such as KPI tiles. |
| `description?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | One or two lines under the title. |
| `eyebrow?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A small row above the title: a short status, the user's role, a count. |
| `meta?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A muted line under the description: owner, dates, IDs. |
| `title` | `ReactNode` | — | The page's title, rendered as its `h1`. |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## A row under the header

`children` render in a row 24px under the header, such as KPI tiles. Put a PageHeader right after a TopBar and the two read as one card.

```tsx
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Grid, GridItem, PageHeader } from "@coditas-ai/sunset-ui"

export default function PageHeaderRow() {
  return (
    <PageHeader title="Pipeline" description="Open deals by stage.">
      <Grid>
        {[
          ["Open", "$4.82M"],
          ["Committed", "$1.46M"],
          ["Won this month", "$212K"],
        ].map(([label, value]) => (
          <GridItem key={label} span={12} spanMd={4}>
            <Card size="sm">
              <CardHeader>
                <CardDescription>{label}</CardDescription>
                <CardTitle>{value}</CardTitle>
              </CardHeader>
            </Card>
          </GridItem>
        ))}
      </Grid>
    </PageHeader>
  )
}
```

## Back, eyebrow, badge and meta

`back` puts an arrow before the title (`{ href }` a link, `{ onClick }` a button; `label` names it, default "Back"). `eyebrow` is a small row above the title; `badge` sits beside the title; `meta` is a muted line under the description.

```tsx
import { Badge, Button, PageHeader } from "@coditas-ai/sunset-ui"

export default function PageHeaderBack() {
  return (
    <PageHeader
      back={{ href: "#vendors", label: "Back to vendors" }}
      eyebrow="Vendor · Tier 1"
      title="Acme Supplies"
      badge={<Badge variant="success" dot>Active</Badge>}
      description="Office furniture and fit-outs for the Pune and Bengaluru offices."
      meta="Owner: Priya Sharma · Since March 2024 · VND-0142"
      actions={<Button>Edit vendor</Button>}
    />
  )
}
```


# Resizable

Panels the user resizes by dragging the handle between them.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `separator` handles with `aria-valuenow`.
- **Keyboard:** Tab reaches each handle; arrows resize; Home/End go to the limits.

## Default

Horizontal or vertical, nested as needed.

```tsx
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@coditas-ai/sunset-ui"

const pane = { height: "100%", display: "grid", placeItems: "center" }

export default function ResizableDefault() {
  return (
    <ResizablePanelGroup orientation="horizontal">
      <ResizablePanel defaultSize="40%">
        <div style={pane}>One</div>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel>
        <ResizablePanelGroup orientation="vertical">
          <ResizablePanel>
            <div style={pane}>Two</div>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel>
            <div style={pane}>Three</div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}
```

#### ResizableHandle

| Prop | Type | Default | Description |
|---|---|---|---|
| `withHandle?` | `boolean` | `false` | Show a small grip (4×24px) on the divider so it reads as draggable. The whole divider is draggable either way. |
| `disabled?` | `boolean` | — | When disabled, the separator cannot be used to resize its neighboring panels. |
| `disableDoubleClick?` | `boolean` | — | When true, double-clicking this `Separator` will not reset its `Panel` to its default size. |
| `elementRef?` | `((instance: HTMLDivElement \| null) => void \| (() => VoidOrUndefinedOnly)) \| RefObject<HTMLDivElement \| null>` | — | Ref attached to the root `HTMLDivElement`. |
| `preview?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | Overrides the `Group` default preview for this `Separator` when `resizePreviewMode` is "separator". |
| … | | | Plus 274 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ResizablePanel

| Prop | Type | Default | Description |
|---|---|---|---|
| `collapsedSize?` | `string \| number` | — | Panel size when collapsed; defaults to 0%. |
| `collapsedThreshold?` | `string \| number` | — | Distance a collapsible panel must be resized past its `minSize` to collapse, or past its `collapsedSize` to expand. Defaults to half the distance between `collapsedSize` and `minSize`. |
| `collapsible?` | `boolean` | — | This panel can be collapsed. |
| `defaultSize?` | `string \| number` | — | Default size of Panel within its parent group; default is auto-assigned based on the total number of Panels. |
| `disabled?` | `boolean` | — | When disabled, a panel cannot be resized either directly or indirectly (by resizing another panel). |
| `elementRef?` | `RefObject<HTMLDivElement \| null> \| ((instance: HTMLDivElement \| null) => void \| (() => VoidOrUndefinedOnly))` | — | Ref attached to the root `HTMLDivElement`. |
| `groupResizeBehavior?` | `"preserve-pixel-size" \| "preserve-relative-size"` | — | How should this Panel behave if the parent Group is resized? Defaults to `preserve-relative-size`. |
| `maxSize?` | `string \| number` | — | Maximum size of Panel within its parent group; defaults to `"100%"`. |
| `minSize?` | `string \| number` | — | Minimum size of Panel within its parent group; defaults to 0%. |
| `onResize?` | `(panelSize: PanelSize, id: string \| number \| undefined, prevPanelSize: PanelSize \| undefined) => void` | — | Called when panel sizes change. |
| `panelRef?` | `((instance: PanelImperativeHandle \| null) => void \| (() => VoidOrUndefinedOnly)) \| RefObject<PanelImperativeHandle \| null>` | — | Exposes the following imperative API: - `collapse(): void` - `expand(): void` - `getSize(): number` - `isCollapsed(): boolean` - `resize(size: number): void` |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ResizablePanelGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| `defaultLayout?` | `Layout` | — | Default layout for the Group. |
| `disableCursor?` | `boolean` | — | This library sets custom mouse cursor styles to indicate drag state. Use this prop to disable that behavior for Panels and Separators in this group. |
| `disabled?` | `boolean` | — | Disable resize functionality. |
| `elementRef?` | `RefObject<HTMLDivElement \| null> \| ((instance: HTMLDivElement \| null) => void \| (() => VoidOrUndefinedOnly))` | — | Ref attached to the root `HTMLDivElement`. |
| `groupRef?` | `((instance: GroupImperativeHandle \| null) => void \| (() => VoidOrUndefinedOnly)) \| RefObject<GroupImperativeHandle \| null>` | — | Exposes the following imperative API: - `getLayout(): Layout` - `setLayout(layout: Layout): void` |
| `onLayoutChange?` | `(layout: Layout) => void \| undefined` | — | Called when the Group's layout is changing. |
| `onLayoutChanged?` | `(layout: Layout, meta: LayoutChangedMeta) => void` | — | Called after the Group's layout has been changed. |
| `orientation?` | `"horizontal" \| "vertical"` | — | Specifies the resizable orientation ("horizontal" or "vertical"); defaults to "horizontal" |
| `resizePreviewMode?` | `ResizePreviewMode` | — | Controls whether pointer dragging updates `Panel`s sizes immediately, or renders overlay separator previews until the pointer is released. |
| `resizeTargetMinimumSize?` | `{ coarse: number; fine: number; }` | — | Minimum size of the resizable hit target area (either `Separator` or `Panel` edge) This threshold ensures are large enough to avoid mis-clicks. |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# ScrollArea

A scrollable region with a styled scrollbar.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { ScrollArea, ScrollBar } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A scrollable region.
- **Keyboard:** Its viewport takes focus, so arrows, PageUp/PageDown and Space scroll it.

## Default

Scrolls its content inside a fixed height.

```tsx
import { ScrollArea, Separator } from "@coditas-ai/sunset-ui"

const tags = Array.from({ length: 30 }, (_, i) => `v1.2.0-beta.${30 - i}`)

export default function ScrollAreaDefault() {
  return (
    <ScrollArea height={200}>
      <div style={{ padding: "var(--sunset-space-3)" }}>
        {tags.map((t) => (
          <div key={t}>
            <div style={{ fontSize: "0.8125rem" }}>{t}</div>
            <div style={{ margin: "var(--sunset-space-2) 0" }}>
              <Separator />
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  )
}
```

#### ScrollArea

| Prop | Type | Default | Description |
|---|---|---|---|
| `height?` | `string \| number` | — | Fixed height (number = px, or any CSS length string). The viewport is 100% height/width of this element, so without height or maxHeight it has nothing to scroll within. |
| `maxHeight?` | `string \| number` | — | Maximum height, letting the area grow to fit its content up to this. |
| `scrollbar?` | `"auto" \| "hidden"` | `"auto"` | `hidden` draws no scrollbar; the area still scrolls by wheel, touch and keyboard. |
| `dir?` | `Direction` | — | — |
| `scrollHideDelay?` | `number` | — | — |
| `type?` | `"always" \| "auto" \| "hover" \| "scroll"` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ScrollBar

| Prop | Type | Default | Description |
|---|---|---|---|
| `forceMount?` | `true` | — | — |
| `orientation?` | `"horizontal" \| "vertical"` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Height and maxHeight

`scrollbar="hidden"` draws no scrollbar; it still scrolls (SidebarInset takes the same option for the page). `height` fixes how tall it is. `maxHeight` lets short content shrink it and makes long content scroll. Both take a number (px) or any CSS length.

```tsx
import { ScrollArea, Stack } from "@coditas-ai/sunset-ui"

const lines = (n: number) => Array.from({ length: n }, (_, i) => <p key={i} style={{ margin: "0 0 var(--sunset-space-2)" }}>Line {i + 1}</p>)
const box = { border: "1px solid var(--sunset-border)", borderRadius: "0.5rem", padding: "var(--sunset-space-2)" }
const label = { margin: "0 0 0.375rem", fontSize: "0.75rem" }

export default function ScrollAreaHeight() {
  return (
    <Stack direction="row" align="start" gap={4}>
      <div style={{ width: "11.25rem" }}>
        <p style={label}>height=&#123;120&#125;: always 120px</p>
        <div style={box}>
          <ScrollArea height={120}>{lines(12)}</ScrollArea>
        </div>
      </div>
      <div style={{ width: "11.25rem" }}>
        <p style={label}>maxHeight=&#123;120&#125;, short content: shrinks</p>
        <div style={box}>
          <ScrollArea maxHeight={120}>{lines(2)}</ScrollArea>
        </div>
      </div>
      <div style={{ width: "11.25rem" }}>
        <p style={label}>maxHeight=&#123;120&#125;, long content: scrolls</p>
        <div style={box}>
          <ScrollArea maxHeight={120}>{lines(12)}</ScrollArea>
        </div>
      </div>
    </Stack>
  )
}
```


# Separator

A thin line between groups of content.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Separator } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `separator`, or hidden from screen readers when decorative (the default).
- **Keyboard:** None.

## Default

Horizontal or vertical.

```tsx
import { Separator } from "@coditas-ai/sunset-ui"

export default function SeparatorDefault() {
  return (
    <>
      <p style={{ margin: 0 }}>Sunset UI</p>
      <div style={{ margin: "var(--sunset-space-3) 0" }}>
        <Separator />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--sunset-space-3)", height: "1.25rem" }}>
        <span>Docs</span>
        <Separator orientation="vertical" />
        <span>Source</span>
        <Separator orientation="vertical" />
        <span>Blog</span>
      </div>
    </>
  )
}
```

#### Separator

| Prop | Type | Default | Description |
|---|---|---|---|
| `decorative?` | `boolean` | — | Whether or not the component is purely decorative. When true, accessibility-related attributes are updated so that that the rendered element is removed from the accessibility tree. |
| `orientation?` | `"horizontal" \| "vertical"` | — | Either `vertical` or `horizontal`. Defaults to `horizontal`. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Stack

Lines up its children in a row or a column, with a gap from the spacing scale.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Stack, SunsetSpace } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** Plain content (no interactive role).
- **Keyboard:** None: nothing to operate.

## Default

`direction`, `gap`, `align`, `justify` and `wrap`.

```tsx
import { Badge, Button, Stack } from "@coditas-ai/sunset-ui"

export default function StackDefault() {
  return (
    <Stack gap={6}>
      <Stack direction="row" gap={2} align="center">
        <Badge>Draft</Badge>
        <Badge variant="secondary">3 reviewers</Badge>
      </Stack>
      <Stack direction="row" gap={2} justify="between" align="center">
        <span>Quarterly report</span>
        <Button size="small">Open</Button>
      </Stack>
    </Stack>
  )
}
```

#### Stack

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `"center" \| "end" \| "start" \| "stretch"` | `"stretch"` | Alignment across the direction. |
| `direction?` | `"column" \| "row"` | `"column"` | `column` stacks top to bottom, `row` left to right. |
| `gap?` | `SunsetSpace` | — | Space between the children, a step of the spacing scale (`--sunset-space-*`). Default: `4`, or `3` (12px) when the children are Cards. |
| `justify?` | `"between" \| "center" \| "end" \| "start"` | `"start"` | Alignment along the direction. |
| `wrap?` | `boolean` | `false` | Let the children wrap onto more lines when they don't fit. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SunsetSpace

A step of the spacing scale (`--sunset-space-*`), as a number: `4` is `--sunset-space-4`. `0` is no space.

```ts
0 | 1 | 2 | 4 | 3 | 6 | 12 | 8
```


# Breadcrumb

Shows where the current page sits in the site's hierarchy.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Breadcrumb, BreadcrumbEllipsis, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `nav` named "breadcrumb" with an ordered list; the current page has `aria-current="page"`.
- **Keyboard:** Tab moves through the links.

## Default

Long trails can collapse into an ellipsis.

```tsx
import { Breadcrumb, BreadcrumbEllipsis, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@coditas-ai/sunset-ui"

export default function BreadcrumbDefault() {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#home">Home</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbEllipsis />
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="#components">Components</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Breadcrumb</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}
```

#### Breadcrumb

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### BreadcrumbEllipsis

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### BreadcrumbItem

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 279 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### BreadcrumbLink

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 286 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### BreadcrumbList

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 281 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### BreadcrumbPage

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### BreadcrumbSeparator

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 279 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# NavigationMenu

Top-level site navigation with dropdown panels.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { NavigationMenu, NavigationMenuContent, NavigationMenuIndicator, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `nav` with a list of links and disclosure buttons (`aria-expanded`).
- **Keyboard:** Tab moves through the triggers; Enter or Space opens a panel; Escape closes it.

## Default

Links, and triggers that open a panel of links. The current page's link (`active`) has the accent fill and a heavier weight. Below 48rem the list stays on one line and scrolls sideways.

```tsx
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@coditas-ai/sunset-ui"

export default function NavigationMenuDefault() {
  return (
    <NavigationMenu>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Products</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul style={{ display: "grid", gap: "var(--sunset-space-1)", width: "15rem", margin: 0, padding: "var(--sunset-space-2)", listStyle: "none" }}>
              <li><NavigationMenuLink href="#analytics">Analytics</NavigationMenuLink></li>
              <li><NavigationMenuLink href="#billing">Billing</NavigationMenuLink></li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="#docs">Docs</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  )
}
```

#### NavigationMenu

| Prop | Type | Default | Description |
|---|---|---|---|
| `viewport?` | `boolean` | `true` | `true` renders every item's content in one shared panel below the menu, which animates its size as you move between items. `false` gives each item its own dropdown directly under its trigger. |
| `defaultValue?` | `string` | — | — |
| `delayDuration?` | `number` | — | The duration from when the pointer enters the trigger until the tooltip gets opened. |
| `dir?` | `Direction` | — | — |
| `onValueChange?` | `(value: string) => void` | — | — |
| `orientation?` | `Orientation` | — | — |
| `skipDelayDuration?` | `number` | — | How much time a user has to enter another trigger without incurring a delay again. |
| `value?` | `string` | — | — |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### NavigationMenuContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `deferPointerDownOutside?` | `boolean` | — | When `true`, a `'pointerdown'` event outside of the layered element will wait for the interaction's click event before dispatching, allowing third-party code to stop propagation of later events and cancel dismissal. |
| `onEscapeKeyDown?` | `(event: KeyboardEvent) => void` | — | Event handler called when the escape key is down. Can be prevented. |
| `onFocusOutside?` | `(event: FocusOutsideEvent) => void` | — | Event handler called when the focus moves outside of the `DismissableLayer`. Can be prevented. |
| `onInteractOutside?` | `(event: FocusOutsideEvent \| PointerDownOutsideEvent) => void` | — | Event handler called when an interaction happens outside the `DismissableLayer`. Specifically, when a `pointerdown` event happens outside or focus moves outside of it. Can be prevented. |
| `onPointerDownOutside?` | `(event: PointerDownOutsideEvent) => void` | — | Event handler called when the a `pointerdown` event happens outside of the `DismissableLayer`. Can be prevented. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### NavigationMenuIndicator

| Prop | Type | Default | Description |
|---|---|---|---|
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### NavigationMenuItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `value?` | `string` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### NavigationMenuLink

| Prop | Type | Default | Description |
|---|---|---|---|
| `active?` | `boolean` | — | — |
| `onSelect?` | `(event: Event) => void` | — | — |
| … | | | Plus 285 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### NavigationMenuList

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### NavigationMenuTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### NavigationMenuViewport

| Prop | Type | Default | Description |
|---|---|---|---|
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Pagination

Links to the pages of a long list.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `nav` named "pagination"; the current page has `aria-current="page"`.
- **Keyboard:** Tab moves through the page links; Enter follows.

## Default

Previous, next, page numbers and an ellipsis.

```tsx
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@coditas-ai/sunset-ui"

export default function PaginationDefault() {
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem><PaginationPrevious href="#p1" /></PaginationItem>
        <PaginationItem><PaginationLink href="#p1">1</PaginationLink></PaginationItem>
        <PaginationItem><PaginationLink href="#p2" isActive>2</PaginationLink></PaginationItem>
        <PaginationItem><PaginationLink href="#p3">3</PaginationLink></PaginationItem>
        <PaginationItem><PaginationEllipsis /></PaginationItem>
        <PaginationItem><PaginationNext href="#p3" /></PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}
```

#### Pagination

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### PaginationContent

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### PaginationEllipsis

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### PaginationItem

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 279 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### PaginationLink

| Prop | Type | Default | Description |
|---|---|---|---|
| `disabled?` | `boolean` | — | Without `href` the link is a button (put the action in `onClick`). A disabled one can't be pressed and looks dimmed. |
| `isActive?` | `boolean` | — | Mark this as the current page: outlined instead of ghost, and `aria-current="page"` for screen readers. |
| `size?` | `"comfortable" \| "compact" \| "large" \| "medium" \| "small" \| "xsmall"` | `"medium"` | Height, padding and text size: `xsmall` is 24px tall (with `square`, a 24px icon button), `small` 28px, `compact` 32px, `medium` 40px, `comfortable` 48px, `large` 56px (icons scale with it). |
| … | | | Plus 286 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### PaginationNext

| Prop | Type | Default | Description |
|---|---|---|---|
| `disabled?` | `boolean` | — | Without `href` the link is a button (put the action in `onClick`). A disabled one can't be pressed and looks dimmed. |
| `isActive?` | `boolean` | — | Mark this as the current page: outlined instead of ghost, and `aria-current="page"` for screen readers. |
| `size?` | `"comfortable" \| "compact" \| "large" \| "medium" \| "small" \| "xsmall"` | `"medium"` | Height, padding and text size: `xsmall` is 24px tall (with `square`, a 24px icon button), `small` 28px, `compact` 32px, `medium` 40px, `comfortable` 48px, `large` 56px (icons scale with it). |
| `text?` | `string` | — | Visible label beside the chevron, shown from the `sm` breakpoint up (only the chevron below it). Default: `"Next"`. The accessible name stays "Go to next page"; pass `aria-label` too when translating. |
| … | | | Plus 286 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### PaginationPrevious

| Prop | Type | Default | Description |
|---|---|---|---|
| `disabled?` | `boolean` | — | Without `href` the link is a button (put the action in `onClick`). A disabled one can't be pressed and looks dimmed. |
| `isActive?` | `boolean` | — | Mark this as the current page: outlined instead of ghost, and `aria-current="page"` for screen readers. |
| `size?` | `"comfortable" \| "compact" \| "large" \| "medium" \| "small" \| "xsmall"` | `"medium"` | Height, padding and text size: `xsmall` is 24px tall (with `square`, a 24px icon button), `small` 28px, `compact` 32px, `medium` 40px, `comfortable` 48px, `large` 56px (icons scale with it). |
| `text?` | `string` | — | Visible label beside the chevron, shown from the `sm` breakpoint up (only the chevron below it). Default: `"Previous"`. The accessible name stays "Go to previous page"; pass `aria-label` too when translating. |
| … | | | Plus 286 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Buttons

Without `href` a PaginationLink, PaginationPrevious or PaginationNext is a button: put the action in `onClick`, and `disabled` dims it and stops presses.

```tsx
"use client"

import { useState } from "react"
import { Pagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious, PaginationLink } from "@coditas-ai/sunset-ui"

export default function PaginationButtons() {
  const [page, setPage] = useState(1)
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem><PaginationPrevious disabled={page === 1} onClick={() => setPage(page - 1)} /></PaginationItem>
        <PaginationItem><PaginationLink isActive>{page}</PaginationLink></PaginationItem>
        <PaginationItem><PaginationNext disabled={page === 3} onClick={() => setPage(page + 1)} /></PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}
```


# Sidebar

An app's side navigation: collapsible, with groups, menus and a mobile sheet.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Sidebar, SidebarBrand, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupAction, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `Sidebar`, `SidebarMenuButton`, `SidebarMenuSub`, `SidebarSearch`, `SidebarUser` render into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.
- useSidebar must be used within a SidebarProvider.

## Accessibility

- **Roles:** `nav` landmarks for its menus, a skip link, and SidebarInset as `main`.
- **Keyboard:** The first Tab reaches "Skip to content" (Enter jumps to main); Tab moves through the items; the trigger toggles it; Cmd/Ctrl+B toggles it.
- **Notes:** Collapsed to icons, an item's `tooltip` text is its name; give one to every item. The items are links and buttons in a list, so Tab (not the arrow keys) moves between them; an `expandable` parent row is a button with `aria-expanded`, Enter or Space opens it.

## Default

SidebarProvider holds the open state; the sidebar collapses to icons (`collapsible="icon"`) or off the screen. On a phone it opens as a sheet. The collapse toggle always lives in the sidebar (its `SidebarHeader`); never put a `SidebarTrigger` outside it, except on phones (your own trigger opens the sheet) and with `collapsible="offcanvas"` (the top bar's toggle, since the sidebar is gone).

```tsx
import { GearIcon, HouseIcon, PlusIcon, TrayIcon } from "@phosphor-icons/react/ssr"
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  Sidebar,
  SidebarBrand,
  SidebarContent,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarNav,
  SidebarProvider,
  SidebarUser,
} from "@coditas-ai/sunset-ui"

export default function SidebarDefault() {
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarContent>
          <SidebarHeader>
            <SidebarBrand name="Sunset" />
          </SidebarHeader>
          <SidebarNav>
            <SidebarGroup>
              <SidebarGroupLabel>Workspace</SidebarGroupLabel>
              <SidebarGroupAction aria-label="Add project"><PlusIcon /></SidebarGroupAction>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton href="#home" isActive tooltip="Home"><HouseIcon weight="duotone" /><span>Home</span></SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton href="#inbox" tooltip="Inbox"><TrayIcon weight="duotone" /><span>Inbox</span></SidebarMenuButton>
                    <SidebarMenuBadge>4</SidebarMenuBadge>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            <SidebarGroup>
              <SidebarGroupLabel>Administration</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton href="#settings" tooltip="Settings"><GearIcon weight="duotone" /><span>Settings</span></SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarNav>
          <SidebarGroup>
            <SidebarUser name="Asha Rao" subtitle="Administrator">
              <DropdownMenuItem>My settings</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Sign out</DropdownMenuItem>
            </SidebarUser>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <div style={{ padding: "var(--sunset-space-3)" }}>
          <p>Page content. The toggle in the sidebar header collapses it to icons.</p>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
```

#### Sidebar

| Prop | Type | Default | Description |
|---|---|---|---|
| `collapsible?` | `"icon" \| "none" \| "offcanvas"` | `"offcanvas"` | What collapsing does on desktop: `offcanvas` slides it fully off screen; `icon` shrinks it to a 56px icon rail; `none` makes it permanent. With `none` it also never becomes a sheet on mobile: it stays in the page at every width. Below 768px, `offcanvas` and `icon` both become a sheet. |
| `mobileDescription?` | `string` | `"Displays the mobile sidebar."` | The mobile sheet's description, read by screen readers and not shown. |
| `mobileTitle?` | `string` | `"Sidebar"` | The mobile sheet's title, read by screen readers and not shown. |
| `side?` | `"left" \| "right"` | `"left"` | Which edge of the screen the sidebar sits on, on desktop and as a mobile sheet. |
| `variant?` | `"floating" \| "inset" \| "sidebar"` | `"sidebar"` | `sidebar`: flush with the screen edge, with a border. `floating`: inset 8px as a rounded, shadowed panel. `inset`: inset 8px, and the page content (SidebarInset) becomes a rounded, shadowed card beside it. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarContent

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarFooter

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarGroupAction

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarGroupContent

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarGroupLabel

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarHeader

The top of the sidebar: the sidebar's collapse toggle first, then your app name or logo (see `SidebarBrand`). On the icon rail only the toggle shows.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarInput

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `"center" \| "start"` | `"start"` | `center` centres the text, for a short code or a quantity. |
| `icon?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | An icon inside the field before the text, such as a search glass. Decorative: hidden from screen readers. |
| `iconEnd?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | An icon inside the field after the text. Decorative: hidden from screen readers. |
| `mono?` | `boolean` | `false` | The code font, for IDs, keys and codes. |
| `success?` | `boolean` | `false` | A green border once the value is checked and accepted (an error uses `aria-invalid`). |
| `variant?` | `"default" \| "quiet"` | `"default"` | "default" has a visible border; "quiet" has no border or fill until hover or focus, e.g. for an editable table cell. |
| … | | | Plus 307 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarInset

| Prop | Type | Default | Description |
|---|---|---|---|
| `scrollbar?` | `"auto" \| "hidden"` | `"auto"` | `hidden` hides the page's scrollbar; the page still scrolls. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarMenu

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarMenuAction

| Prop | Type | Default | Description |
|---|---|---|---|
| `showOnHover?` | `boolean` | `false` | On desktop, hide the action until its menu item is hovered or focused, or its own menu is open. Always visible on mobile. |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarMenuBadge

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarMenuItem

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 279 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarMenuSkeleton

| Prop | Type | Default | Description |
|---|---|---|---|
| `showIcon?` | `boolean` | `false` | Add a 16px icon placeholder before the text placeholder. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarMenuSub

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarMenuSubButton

| Prop | Type | Default | Description |
|---|---|---|---|
| `isActive?` | `boolean` | `false` | Mark this as the current item: accent background, and `aria-current="page"` for screen readers (as PaginationLink does). |
| `size?` | `"md" \| "sm"` | `"md"` | Text size: `md` 14px, `sm` 12px. Both are 28px tall. |
| … | | | Plus 286 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarMenuSubItem

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 279 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarRail

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarSearch

The sidebar's one search entry: a menu button that opens a Command palette (its children: CommandInput, CommandList, …). Cmd/Ctrl+K opens it too. In the icon rail only the search icon shows. Picking an item closes it (VENDR-G078).

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |

#### SidebarSeparator

| Prop | Type | Default | Description |
|---|---|---|---|
| `decorative?` | `boolean` | — | Whether or not the component is purely decorative. When true, accessibility-related attributes are updated so that that the rendered element is removed from the accessibility tree. |
| `orientation?` | `"horizontal" \| "vertical"` | — | Either `vertical` or `horizontal`. Defaults to `horizontal`. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| `fullWidth?` | `boolean` | — | Stretch to fill the width of its container. |
| `href?` | `string` | — | Render an `<a>` instead of a `<button>`, e.g. for a Button used as a link. |
| `loading?` | `boolean` | `false` | Shows a spinner in place of the label and ignores clicks. The button keeps its width, so nothing around it moves. |
| `noHover?` | `boolean` | — | Suppress hover feedback entirely — for controls that shouldn't visually react on hover. |
| `pressed?` | `boolean` | — | For a button that toggles something on and off (a filter, Bold): `true` shows it pressed (a light primary tint) and sets `aria-pressed`; `false` sets `aria-pressed="false"`. Leave it out for an ordinary button (PMS2-G009). |
| `size?` | `"comfortable" \| "compact" \| "large" \| "medium" \| "small" \| "xsmall"` | `"small"` | Height: `small` 28px, `medium` 40px, `large` 56px, as for Button. |
| `square?` | `boolean` | — | Equal width/height for that size, no horizontal padding — an icon-only button. |
| `target?` | `string` | — | Where to open the link (e.g. `"_blank"`). Only meaningful together with `href`. |
| `trailing?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | At the end of the button, after the label: a count, a shortcut, a chevron. The label then starts at the left and this sits at the right: with `fullWidth`, a menu-like row. |
| `unavailable?` | `boolean` | `false` | Looks unavailable (faded, `aria-disabled`) but still takes clicks and focus: for an action that explains on click why it can't run yet ("Add a source first"). Use `disabled` when it should do nothing. |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "link-destructive" \| "link-muted" \| "outline-destructive" \| "primary-outline" \| "secondary"` | `"ghost"` | Visual style, as for Button's `variant`. |
| `wrap?` | `boolean` | `false` | Lets a long label take more lines (the button grows) instead of staying on one. |
| … | | | Plus 287 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### useIsMobile

```ts
() => boolean
```

#### useCanvasScrollReset

Scrolls the page canvas (`SidebarInset`) back to the top when `key` changes, for example the pathname: the canvas scrolls inside itself, so the router's own scroll-to-top doesn't reach it. A page address with a #section is left where it is.

```ts
(key: unknown) => void
```

#### useSidebar

```ts
() => SidebarContextProps
```

## Menu button variants

`variant="highlighted"` is always filled, for one prominent action such as New chat; `outline` adds a 1px outline; `size` sets the height.

```tsx
import { PlusIcon } from "@phosphor-icons/react/ssr"
import { Sidebar, SidebarContent, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider } from "@coditas-ai/sunset-ui"

export default function SidebarVariants() {
  return (
    <SidebarProvider>
      <Sidebar collapsible="none">
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton variant="highlighted"><PlusIcon /> New chat</SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton>Default</SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton variant="outline">Outline</SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg">Large, room for two lines</SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  )
}
```

#### SidebarMenuButton

| Prop | Type | Default | Description |
|---|---|---|---|
| `expandable?` | `boolean` | `false` | A parent row whose child pages open under it: a chevron at the end turns as it opens. Put the button in a CollapsibleTrigger, and its SidebarMenuSub in the CollapsibleContent (LNDOV-G018). |
| `href?` | `string` | — | Make this a link to `href` instead of a button. It goes through the SunsetProvider `navigate` adapter like every other Sunset link, and on mobile the sheet closes when it's clicked. |
| `isActive?` | `boolean` | `false` | Mark this as the current item: accent background, medium weight, and `aria-current="page"` for screen readers (as PaginationLink does). |
| `size?` | `"default" \| "lg" \| "sm"` | `"default"` | Height: `sm` 28px with 12px text, `default` 32px, `lg` 48px (room for two lines). |
| `tooltip?` | `string \| (Sealed<TooltipContentProps & RefAttributes<HTMLDivElement>> & { size?: "default" \| "lg" \| undefined; variant?: "light" \| ... 1 more ... \| undefined; })` | — | Tooltip shown to the right of the button, as text or TooltipContent props. It only appears while the desktop sidebar is collapsed (so the label is hidden), never when expanded or on mobile. |
| `variant?` | `"default" \| "highlighted" \| "outline"` | `"default"` | `default` is plain until hovered; `outline` adds a 1px outline; `highlighted` is always filled with the sidebar's primary colour (e.g. a "New chat" button). |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Width

`width`, `widthIcon` and `widthMobile` on SidebarProvider set the expanded, collapsed and mobile widths, as any CSS length.

```tsx
import { HouseIcon } from "@phosphor-icons/react/ssr"
import { Sidebar, SidebarContent, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider } from "@coditas-ai/sunset-ui"

export default function SidebarWidth() {
  return (
    <SidebarProvider width="12rem" widthIcon="4rem" widthMobile="18rem">
      <Sidebar collapsible="icon">
        <SidebarHeader />
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Home"><HouseIcon weight="duotone" /> A 12rem sidebar</SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <div style={{ padding: "var(--sunset-space-3)" }}>
          <p>Collapsed, it&apos;s 4rem wide; on a phone, the sheet is 18rem.</p>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
```

#### SidebarProvider

| Prop | Type | Default | Description |
|---|---|---|---|
| `assistant?` | `false \| AssistantOptions` | — | Turns on the AI assistant: an "Assistant" button in the `TopBar` and a chat card docked beside the page (after `SidebarInset`) that the page makes room for. Give it `onAsk`, which returns the answer; it takes the other `AssistantPanel` props too (`suggestions`, `placeholder`, `title`, `renderCitation`, `onRate`, …). Without `onAsk`, or with `false`, there is no button and no panel. Not shown below 768px. With a `collapsible="icon"` sidebar, opening the card at 1440px or narrower folds the sidebar to its rail (the fold is never saved), and expanding the sidebar closes the card. |
| `defaultOpen?` | `boolean` | `true` | Whether the desktop sidebar starts expanded, when `open` isn't controlled. |
| `enableKeyboardShortcut?` | `boolean` | `false` | Register the Cmd/Ctrl+B shortcut to toggle the sidebar. |
| `onOpenChange?` | `(open: boolean) => void` | — | Called with the new expanded state whenever the desktop sidebar is toggled. Not called for the mobile sheet. |
| `open?` | `boolean` | — | Controls whether the desktop sidebar is expanded. Pair with `onOpenChange`: set without it, the sidebar can't be toggled. The mobile sidebar (a sheet) keeps its own state and ignores this. |
| `persist?` | `string \| boolean` | `false` | Persist open/collapsed state to a cookie across reloads. A string is the cookie's name, for two apps on one domain that shouldn't share it. |
| `width?` | `string` | `"15rem" (240px)` | Expanded desktop width, any CSS length. |
| `widthIcon?` | `string` | — | Collapsed ("icon") width, any CSS length. Default: "3.5rem" (56px). |
| `widthMobile?` | `string` | `"18rem"` | Width of the mobile sheet, any CSS length. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## App shell

The full sidebar (brand, search button, sections and `SidebarUser` as the account menu), a top bar with a breadcrumb, and a page of cards on the page canvas. SidebarSearch opens its children as a command palette, and ⌘K opens it too.

```tsx
import { FolderIcon, GearIcon, HouseIcon } from "@phosphor-icons/react/ssr"
import {
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  DropdownMenuItem,
  DropdownMenuSeparator,
  Grid,
  GridItem,
  Page,
  PageHeader,
  Section,
  Sidebar,
  SidebarBrand,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarNav,
  SidebarProvider,
  SidebarSearch,
  SidebarUser,
  TopBar,
} from "@coditas-ai/sunset-ui"

export default function SidebarAppShell() {
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarContent>
          <SidebarHeader>
            <SidebarBrand name="Sunset" />
          </SidebarHeader>
          <SidebarNav>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarSearch>
                  <CommandInput placeholder="Search pages…" />
                  <CommandList>
                    <CommandGroup heading="Pages">
                      <CommandItem>Overview</CommandItem>
                      <CommandItem>Projects</CommandItem>
                      <CommandItem>Settings</CommandItem>
                    </CommandGroup>
                  </CommandList>
                </SidebarSearch>
              </SidebarGroupContent>
            </SidebarGroup>
            <SidebarGroup>
              <SidebarGroupLabel>Workspace</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton href="#overview" isActive tooltip="Overview"><HouseIcon weight="duotone" /><span>Overview</span></SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton href="#projects" tooltip="Projects"><FolderIcon weight="duotone" /><span>Projects</span></SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton href="#settings" tooltip="Settings"><GearIcon weight="duotone" /><span>Settings</span></SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarNav>
          <SidebarGroup>
            <SidebarUser name="Asha Rao" subtitle="asha@example.com">
              <DropdownMenuItem>Profile</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Sign out</DropdownMenuItem>
            </SidebarUser>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <TopBar
          breadcrumb={
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem><BreadcrumbLink href="#workspace">Workspace</BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>Overview</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          }
        />
        <PageHeader title="Overview" description="Your projects and what changed today." actions={<Button>New project</Button>} />
        <Page>
          <Section>
            <Grid>
              {["Atlas", "Beacon"].map((name) => (
                <GridItem key={name} span={12} spanMd={6}>
                  <Card>
                    <CardHeader>
                      <CardTitle>{name}</CardTitle>
                      <CardDescription>Updated today</CardDescription>
                    </CardHeader>
                    <CardContent><Badge variant="secondary">Active</Badge></CardContent>
                  </Card>
                </GridItem>
              ))}
            </Grid>
          </Section>
        </Page>
      </SidebarInset>
    </SidebarProvider>
  )
}
```

## Keyboard shortcut and persistence

Both off by default. `enableKeyboardShortcut` toggles the sidebar with ⌘B / Ctrl+B; `persist` remembers open or collapsed in a cookie across reloads (pass a string to name the cookie). SidebarSearch closes once a result is picked.

```tsx
import { HouseIcon } from "@phosphor-icons/react/ssr"
import { Kbd, Sidebar, SidebarContent, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider } from "@coditas-ai/sunset-ui"

export default function SidebarBehaviour() {
  return (
    <SidebarProvider persist enableKeyboardShortcut>
      <Sidebar collapsible="icon">
        <SidebarHeader />
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Home"><HouseIcon weight="duotone" /> Home</SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <div style={{ padding: "var(--sunset-space-3)" }}>
          <p>
            Press <Kbd>⌘B</Kbd> (<Kbd>Ctrl B</Kbd>) to toggle it. Reload the page: it remembers.
          </p>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
```

## Rail header

SidebarHeader starts with the sidebar's collapse toggle; put `SidebarBrand` (the app name, with the theme toggle at the right) in it. On the icon rail the header stays and shows only the toggle, centred.

```tsx
import { HouseIcon } from "@phosphor-icons/react/ssr"
import { Sidebar, SidebarBrand, SidebarContent, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider } from "@coditas-ai/sunset-ui"

export default function SidebarRailHeader() {
  return (
    <SidebarProvider defaultOpen={false}>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarBrand name="Sunset" />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton href="#overview" isActive tooltip="Overview"><HouseIcon weight="duotone" /><span>Overview</span></SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <div style={{ padding: "var(--sunset-space-4)", fontSize: "0.875rem" }}>The header stays on the rail and shows only its toggle.</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
```

## Navigation pattern

The full sidebar: `SidebarBrand` in the header, the groups inside `SidebarNav` (a `<nav>` landmark), duotone icons, count pills, and `SidebarUser` as the last item of the list. Collapse it: each section becomes a grey capsule, the current page a solid circle, and one circle glides under the pointer.

```tsx
import { BuildingsIcon, CheckSquareIcon, GearIcon, SquaresFourIcon, UsersIcon } from "@phosphor-icons/react/ssr"
import { DropdownMenuItem, DropdownMenuSeparator, Sidebar, SidebarBrand, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarNav, SidebarProvider, SidebarUser } from "@coditas-ai/sunset-ui"

type Item = { name: string; Icon: typeof SquaresFourIcon; active?: boolean; count?: number }
const sections: { label: string; items: Item[] }[] = [
  { label: "Work", items: [{ name: "Dashboard", Icon: SquaresFourIcon, active: true }, { name: "My tasks", Icon: CheckSquareIcon, count: 4 }] },
  { label: "Relationships", items: [{ name: "Contacts", Icon: UsersIcon }, { name: "Accounts", Icon: BuildingsIcon }] },
  { label: "Administration", items: [{ name: "Settings", Icon: GearIcon }] },
]

export default function SidebarNavPreview() {
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarContent>
          <SidebarHeader>
            <SidebarBrand name="Sunset" />
          </SidebarHeader>
          <SidebarNav>
            {sections.map((section) => (
              <SidebarGroup key={section.label}>
                <SidebarGroupLabel>{section.label}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {section.items.map(({ name, Icon, active, count }) => (
                      <SidebarMenuItem key={name}>
                        <SidebarMenuButton href={`#${name}`} isActive={active} tooltip={name}>
                          <Icon weight="duotone" />
                          <span>{name}</span>
                        </SidebarMenuButton>
                        {count !== undefined && <SidebarMenuBadge>{count}</SidebarMenuBadge>}
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}
          </SidebarNav>
          <SidebarGroup>
            <SidebarUser name="Asha Rao" subtitle="Administrator">
              <DropdownMenuItem>My settings</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Sign out</DropdownMenuItem>
            </SidebarUser>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <div style={{ padding: "var(--sunset-space-4)", fontSize: "0.875rem" }}>Collapse the sidebar with the toggle in its header.</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
```

#### SidebarBrand

The app name for the `SidebarHeader`, with the theme toggle at the right. The name (and its `description` line) hides on the icon rail.

| Prop | Type | Default | Description |
|---|---|---|---|
| `collapsedLogo?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `logo` | What the collapsed icon rail shows instead of the name: a small mark. |
| `description?` | `string` | `none` | A muted second line under the name, such as the product area ("studio"). Hides with the name on the icon rail. |
| `href?` | `string` | `none` | Makes the logo and name a link, usually to the app's home page. |
| `logo?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | The app's logo (an `<img>`, an `<svg>` or an icon) before the name, 24px tall. |
| `name` | `string` | — | The app's name. |
| `themeToggle?` | `boolean` | `true` | Show the light/dark toggle. Turn it off for an app that is light only. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SidebarNav

Wraps the navigation groups in a `<nav>` landmark. Put the account card outside it.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label?` | `string` | `"Sections"` | The landmark's name, read by screen readers. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Parent pages

A row with child pages under it: put the SidebarMenuItem in a Collapsible, the SidebarMenuButton (with `expandable`, for a chevron that turns as it opens) in a CollapsibleTrigger, and a SidebarMenuSub in the CollapsibleContent. Collapsed to icons, the child pages open in a flyout. `persist` takes a cookie name too, for two apps on one domain.

```tsx
import { FolderIcon, HouseIcon } from "@phosphor-icons/react/ssr"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Sidebar,
  SidebarBrand,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarNav,
  SidebarProvider,
} from "@coditas-ai/sunset-ui"

export default function SidebarPages() {
  return (
    <SidebarProvider persist="docs_preview_sidebar">
      <Sidebar collapsible="icon">
        <SidebarContent>
          <SidebarHeader>
            <SidebarBrand name="Sunset" />
          </SidebarHeader>
          <SidebarNav>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton href="#home" tooltip="Home"><HouseIcon weight="duotone" /><span>Home</span></SidebarMenuButton>
                  </SidebarMenuItem>
                  <Collapsible defaultOpen>
                    <SidebarMenuItem>
                      <CollapsibleTrigger>
                        <SidebarMenuButton expandable tooltip="Projects"><FolderIcon weight="duotone" /><span>Projects</span></SidebarMenuButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub>
                          <SidebarMenuSubItem><SidebarMenuSubButton href="#atlas" isActive>Atlas</SidebarMenuSubButton></SidebarMenuSubItem>
                          <SidebarMenuSubItem><SidebarMenuSubButton href="#beacon">Beacon</SidebarMenuSubButton></SidebarMenuSubItem>
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </SidebarMenuItem>
                  </Collapsible>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarNav>
        </SidebarContent>
      </Sidebar>
      <SidebarInset />
    </SidebarProvider>
  )
}
```

## Account card

`SidebarUser` in a SidebarFooter: the person's badge, name and a line under it. Its children are the DropdownMenu items; a click anywhere on the card opens them upward. On the icon rail only the badge shows and the name is its tooltip.

```tsx
import { HouseIcon } from "@phosphor-icons/react/ssr"
import { DropdownMenuItem, DropdownMenuSeparator, Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarUser, Stack } from "@coditas-ai/sunset-ui"

function Shell({ open, note }: { open: boolean; note: string }) {
  return (
    <div style={{ width: "25rem", height: "100svh", border: "1px solid var(--sunset-border)", borderRadius: "0.75rem", overflow: "hidden", display: "flex", transform: "translateZ(0)" }}>
      <SidebarProvider defaultOpen={open}>
        <Sidebar collapsible="icon">
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton href="#overview" isActive tooltip="Overview"><HouseIcon weight="duotone" /><span>Overview</span></SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <SidebarUser name="Asha Rao" subtitle="Account executive" online>
              <DropdownMenuItem>Profile</DropdownMenuItem>
              <DropdownMenuItem>Settings</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Sign out</DropdownMenuItem>
            </SidebarUser>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset>
          <div style={{ padding: "var(--sunset-space-4)", fontSize: "0.875rem" }}>{note}</div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  )
}

export default function SidebarUserPreview() {
  return (
    <Stack direction="row" wrap gap={4}>
      <Shell open note="Click the card: the menu opens upward." />
      <Shell open={false} note="On the rail only the badge shows; the name is its tooltip." />
    </Stack>
  )
}
```

#### SidebarUser

The signed-in person's account card for the `SidebarFooter`: their badge, name and a line under it, and a menu that opens upward. On the icon rail only the badge shows, and the name becomes its tooltip.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` | `ReactNode` | — | The menu's items: `DropdownMenuItem`s, groups and separators. |
| `name` | `string` | — | The person's name. The card's accessible name is `Account: <name>`. |
| `online?` | `boolean` | `true` | Shows the green ring on the badge. |
| `src?` | `string` | — | The picture's URL. Without it, the initials show. |
| `subtitle?` | `string` | — | A muted line under the name, such as their role or email. |
| … | | | Plus 286 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Logo and home link

`logo` on SidebarBrand puts the app's logo (24px tall) before the name; `collapsedLogo` is the mark the icon rail keeps (it defaults to none, so the rail shows only its toggle); `href` makes logo and name a link home; `themeToggle={false}` hides the light/dark toggle for a light-only app.

```tsx
import { HouseIcon } from "@phosphor-icons/react/ssr"
import { Sidebar, SidebarBrand, SidebarContent, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider } from "@coditas-ai/sunset-ui"

function Logo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#4A93FF" />
      <path d="M7 12h10M12 7v10" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

export default function SidebarBrandLogo() {
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarBrand name="Vendr" logo={<Logo />} collapsedLogo={<Logo />} href="#dashboard" themeToggle={false} />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton href="#overview" isActive tooltip="Overview"><HouseIcon weight="duotone" /><span>Overview</span></SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <div style={{ padding: "var(--sunset-space-4)", fontSize: "0.875rem" }}>Collapse the sidebar: the rail keeps the mark.</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
```

## A second line under the name

`description` on SidebarBrand adds a muted line under the name, such as the product area ("studio"). On the icon rail it hides with the name and the rail keeps `collapsedLogo`.

```tsx
import { HouseIcon } from "@phosphor-icons/react/ssr"
import { Sidebar, SidebarBrand, SidebarContent, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider } from "@coditas-ai/sunset-ui"

function Logo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#4A93FF" />
      <path d="M7 12h10M12 7v10" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

export default function SidebarBrandDescription() {
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarBrand name="Acme" description="studio" logo={<Logo />} collapsedLogo={<Logo />} href="#home" themeToggle={false} />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton href="#overview" isActive tooltip="Overview"><HouseIcon weight="duotone" /><span>Overview</span></SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <div style={{ padding: "var(--sunset-space-4)", fontSize: "0.875rem" }}>The second line is muted; collapse the sidebar and both lines hide, the rail keeps the mark.</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
```


# Stepper

Shows where the user is in a sequence of steps.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Step, Stepper } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** An ordered list; the current step has `aria-current="step"`; a completed one is read as "complete".
- **Keyboard:** A clickable step is a button: Tab and Enter.

## Default

Each `Step` is `complete`, `current` or `upcoming`; the current one gets `aria-current="step"`. Add a `caption` for a line of detail.

```tsx
import { Step, Stepper } from "@coditas-ai/sunset-ui"

export default function StepperDefault() {
  return (
    <Stepper>
    <Step status="complete" label="Account" caption="Done" />
    <Step status="current" label="Profile" caption="In progress" />
    <Step label="Review" caption="Not started" />
  </Stepper>
  )
}
```

#### Step

| Prop | Type | Default | Description |
|---|---|---|---|
| `caption?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | A line of detail under the label. |
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | Sub-steps: `Step`s nested under this one. |
| `label` | `ReactNode` | — | The step's name. |
| `onClick?` | `MouseEventHandler<HTMLButtonElement>` | `not clickable` | Makes the marker and label a button that calls this. |
| `status?` | `"complete" \| "current" \| "upcoming"` | `"upcoming"` | `complete` shows a check, `current` is the step the user is on (`aria-current="step"`), `upcoming` is not reached yet. |
| `tone?` | `"destructive" \| "info" \| "success" \| "warning"` | `none` | Colours the marker for a state: `success`, `warning`, `info` or `destructive`. |
| `viewing?` | `boolean` | `false` | The step on screen, when it isn't the one in progress (the user went back to look at an earlier step): its label is underlined, in the primary colour. `status` still says how far the work is. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### Stepper

| Prop | Type | Default | Description |
|---|---|---|---|
| `compact?` | `boolean` | `false` | Horizontal only: steps take only the width of their label instead of at least 160px each, so more fit in a row. |
| `numbered?` | `boolean` | `false` | Numbers the markers of steps not yet complete (1, 2, 3…) instead of a dot or an empty circle. Top-level steps only. |
| `orientation?` | `"horizontal" \| "vertical"` | `"horizontal"` | `horizontal` lays the steps in a row (it scrolls sideways when they don't fit); `vertical` stacks them with the caption and sub-steps under the label. |
| … | | | Plus 281 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Compact

`compact` lets each step take only the width of its label instead of at least 160px, so more steps fit in a row.

```tsx
import { Step, Stepper } from "@coditas-ai/sunset-ui"

export default function StepperCompact() {
  return (
    <Stepper compact>
      <Step status="complete" label="Account" />
      <Step status="current" label="Profile" />
      <Step label="Review" />
      <Step label="Done" />
    </Stepper>
  )
}
```

## Vertical, with sub-steps

`orientation="vertical"` stacks the steps; nest `Step`s inside a step for sub-steps.

```tsx
import { Step, Stepper } from "@coditas-ai/sunset-ui"

export default function StepperVertical() {
  return (
    <Stepper orientation="vertical">
    <Step status="complete" label="Account" />
    <Step status="current" label="Profile" caption="Add your details">
      <Step status="complete" label="Name" />
      <Step status="current" label="Photo" />
    </Step>
    <Step label="Review" />
  </Stepper>
  )
}
```

## Numbers and the step on screen

`numbered` shows 1, 2, 3… in the markers of steps not yet complete. `viewing` marks the step on screen when it isn't the one in progress, such as when the user goes back to check an earlier step: its label underlined, in the primary colour.

```tsx
import { Step, Stepper } from "@coditas-ai/sunset-ui"

export default function StepperNumbered() {
  return (
    <Stepper numbered>
      <Step status="complete" viewing label="Details" caption="On screen" onClick={() => {}} />
      <Step status="complete" label="Team" onClick={() => {}} />
      <Step status="current" label="Payment" caption="In progress" onClick={() => {}} />
      <Step label="Review" />
    </Stepper>
  )
}
```


# Tabs

Switches between panels of content in the same place.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Tabs, TabsContent, TabsLabel, TabsList, TabsTrigger } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `tablist` of `tab` (`aria-selected`), each controlling a `tabpanel`.
- **Keyboard:** Tab enters the list at the selected tab; arrows move and select; Home/End jump; Tab moves on to the panel.
- **Notes:** A list with no panels (navigation tabs) drops `aria-controls`. The focus ring shows for the keyboard only.

## Default

Two list styles: filled and underlined.

```tsx
import { Tabs, TabsContent, TabsList, TabsTrigger, Stack } from "@coditas-ai/sunset-ui"

export default function TabsDefault() {
  return (
    <Stack gap={6}>
      <Tabs defaultValue="account">
        <TabsList>
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="password">Password</TabsTrigger>
        </TabsList>
        <TabsContent value="account">Account settings.</TabsContent>
        <TabsContent value="password">Change your password.</TabsContent>
      </Tabs>
      <Tabs defaultValue="overview">
        <TabsList variant="line">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">The underlined style.</TabsContent>
        <TabsContent value="activity">Recent activity.</TabsContent>
      </Tabs>
    </Stack>
  )
}
```

#### Tabs

| Prop | Type | Default | Description |
|---|---|---|---|
| `bare?` | `boolean` | `false` | No box of its own (`display: contents`), so the TabsList and the TabsContents can sit apart anywhere inside it: the list in a TopBar or PageHeader, the panels in the page. |
| `fill?` | `boolean` | `false` | Fills the rest of its flex parent's height; the selected panel scrolls inside it. |
| `activationMode?` | `"automatic" \| "manual"` | — | Whether a tab is activated automatically or manually. |
| `defaultValue?` | `string` | — | The value of the tab to select by default, if uncontrolled |
| `dir?` | `Direction` | — | The direction of navigation between toolbar items. |
| `onValueChange?` | `(value: string) => void` | — | A function called when a new tab is selected |
| `orientation?` | `"horizontal" \| "vertical"` | — | The orientation the tabs are layed out. Mainly so arrow navigation is done accordingly (left & right vs. up & down) |
| `value?` | `string` | — | The value for the selected tab, if controlled |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TabsContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `keepMounted?` | `boolean` | `false` | Keeps the panel rendered (hidden) while another tab is selected, so its state (a scroll position, a form's values, a chart) survives switching away and back. |
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `value` | `string` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TabsList

| Prop | Type | Default | Description |
|---|---|---|---|
| `dividers?` | `boolean` | `false` | A thin line between neighbouring tabs (hidden next to the selected one in the pill). |
| `end?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | Content at the end of the tab row, outside the tab list: a button, a search field, a count. |
| `size?` | `"comfortable" \| "default"` | `"default"` | `variant="default"` only: `default` is a 32px pill; `comfortable` is a 42px pill with 4px padding and 6×14px tabs, for a prominent switch. |
| `sticky?` | `boolean` | `false` | Sticks to the top of the scrolling container while its panel scrolls, on the page background. |
| `tone?` | `"accent" \| "default"` | `"default"` | `variant="default"` only: `accent` draws the pill in the light brand blue (the look before 0.17). |
| `variant?` | `"default" \| "line" \| "nav"` | `"default"` | `default`: tabs sit in a pill of the page grey and the selected one is white. `line`: no background; the selected tab is underlined. `nav`: a section menu for a vertical Tabs: full-width rows, a muted fill on hover, and the selected row filled with a primary bar at its start. Group rows under a `TabsLabel`. |
| `loop?` | `boolean` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TabsTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| `count?` | `string \| number` | `none` | A small count after the label, e.g. `12`. |
| `locked?` | `string \| boolean` | `false` | Marks the tab as locked: a lock icon after the label. It can still be selected. A string is the reason, shown as the tab's tooltip. |
| `square?` | `boolean` | `false` | An icon-only tab: equal padding on every side. Give it an `aria-label` (and a `title` for a tooltip). |
| `value` | `string` | — | — |
| … | | | Plus 287 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## As a filter

A TabsList with no TabsContent: control `value` and use it to filter or switch your own content. Keyboard and selection work the same.

```tsx
"use client"

import * as React from "react"
import { Badge, Tabs, TabsList, TabsTrigger, Stack } from "@coditas-ai/sunset-ui"

const PEOPLE = [
  { name: "Ada Lovelace", status: "active" },
  { name: "Grace Hopper", status: "invited" },
  { name: "Alan Turing", status: "active" },
]

// Tabs as a filter: a TabsList with no TabsContent. The selected value drives your own content.
export default function TabsListOnly() {
  const [status, setStatus] = React.useState("all")
  const shown = PEOPLE.filter((p) => status === "all" || p.status === status)
  return (
    <Stack gap={3}>
      <Tabs value={status} onValueChange={setStatus}>
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="invited">Invited</TabsTrigger>
        </TabsList>
      </Tabs>
      <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: "var(--sunset-space-2)" }}>
        {shown.map((p) => (
          <li key={p.name} style={{ display: "flex", justifyContent: "space-between" }}>
            {p.name} <Badge variant={p.status === "active" ? "success" : "secondary"}>{p.status}</Badge>
          </li>
        ))}
      </ul>
    </Stack>
  )
}
```

## Sizes, tone and icon tabs

The default pill is the page grey with the selected tab in white. `size="comfortable"` makes a 42px pill for a prominent switch, `tone="accent"` draws it in the light brand blue, and `square` on a TabsTrigger makes an icon-only tab: give it an `aria-label`.

```tsx
import { Tabs, TabsList, TabsTrigger, Stack } from "@coditas-ai/sunset-ui"
import { ListBulletsIcon, SquaresFourIcon } from "@phosphor-icons/react/ssr"

export default function TabsSizes() {
  return (
    <Stack gap={4}>
      <Tabs defaultValue="table">
        <TabsList size="comfortable">
          <TabsTrigger value="table">Table</TabsTrigger>
          <TabsTrigger value="cards">Cards</TabsTrigger>
        </TabsList>
      </Tabs>
      <Tabs defaultValue="week">
        <TabsList tone="accent">
          <TabsTrigger value="day">Day</TabsTrigger>
          <TabsTrigger value="week">Week</TabsTrigger>
          <TabsTrigger value="month">Month</TabsTrigger>
        </TabsList>
      </Tabs>
      <Tabs defaultValue="list">
        <TabsList>
          <TabsTrigger value="list" square aria-label="List view" title="List view">
            <ListBulletsIcon />
          </TabsTrigger>
          <TabsTrigger value="grid" square aria-label="Grid view" title="Grid view">
            <SquaresFourIcon />
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </Stack>
  )
}
```

## End content, dividers and fill

`end` puts a button or field at the end of the tab row (outside the tablist), `dividers` draws a line between tabs, and `sticky` keeps the row at the top while the panel scrolls. `fill` on Tabs fills the rest of the height and scrolls the panel; `keepMounted` on a TabsContent keeps its state while another tab is selected. `bare` on Tabs gives it no box, so the list and the panels can sit apart (the list in a TopBar, the panels in the page).

```tsx
import { Button, Stack, Tabs, TabsContent, TabsList, TabsTrigger, Text } from "@coditas-ai/sunset-ui"
import { PlusIcon } from "@phosphor-icons/react/ssr"

export default function TabsBar() {
  return (
    <Tabs defaultValue="open" fill>
        <TabsList
          variant="line"
          dividers
          sticky
          end={
            <Button size="small" variant="secondary">
              <PlusIcon data-icon="inline-start" />
              New request
            </Button>
          }
        >
          <TabsTrigger value="open" count={4}>Open</TabsTrigger>
          <TabsTrigger value="review">In review</TabsTrigger>
          <TabsTrigger value="closed">Closed</TabsTrigger>
        </TabsList>
        <TabsContent value="open" keepMounted>
          <Stack gap={2}>
            {Array.from({ length: 12 }, (_, i) => (
              <Text as="p" key={i}>Request {i + 1}: the panel scrolls in the rest of the height; the tab row stays put.</Text>
            ))}
          </Stack>
        </TabsContent>
        <TabsContent value="review">Nothing in review.</TabsContent>
        <TabsContent value="closed">Nothing closed this week.</TabsContent>
      </Tabs>
  )
}
```

## Count, locked and overflow

`count` adds a number after the label. `locked` adds a lock icon (a string is the reason, shown as the tab's tooltip); a locked tab can still be selected. The list scrolls sideways when its tabs don't fit.

```tsx
import { Tabs, TabsContent, TabsList, TabsTrigger, Stack } from "@coditas-ai/sunset-ui"

export default function TabsExtras() {
  return (
    <Stack gap={4}>
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all" count={12}>All</TabsTrigger>
          <TabsTrigger value="open" count={3}>Open</TabsTrigger>
          <TabsTrigger value="reports" locked="Upgrade to see reports">Reports</TabsTrigger>
        </TabsList>
        <TabsContent value="all">A count after the label; a locked tab shows a lock and can still be selected.</TabsContent>
        <TabsContent value="open">Open items.</TabsContent>
        <TabsContent value="reports">Locked, but selectable: show what unlocking gives.</TabsContent>
      </Tabs>
      <Tabs defaultValue="t1">
        <TabsList variant="line">
          {Array.from({ length: 9 }, (_, i) => (
            <TabsTrigger key={i} value={`t${i + 1}`}>Section {i + 1}</TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="t1">The list scrolls sideways when the tabs don&apos;t fit.</TabsContent>
      </Tabs>
    </Stack>
  )
}
```

## Section menu

`variant="nav"` on the TabsList of a vertical Tabs makes a section menu: full-width rows, a muted fill on hover, and the selected row filled with a primary bar at its start. `TabsLabel` adds a small uppercase heading above a group of rows. Use it to move between sections of a long page, with `value` following the scroll.

```tsx
import { Tabs, TabsLabel, TabsList, TabsTrigger } from "@coditas-ai/sunset-ui"

export default function TabsNav() {
  return (
    <Tabs defaultValue="basic" orientation="vertical">
      <TabsList variant="nav" aria-label="Settings sections">
        <TabsTrigger value="basic">Basic settings</TabsTrigger>
        <TabsLabel>Authentication</TabsLabel>
        <TabsTrigger value="email">Email</TabsTrigger>
        <TabsTrigger value="two-factor">Two-factor auth</TabsTrigger>
        <TabsLabel>Advanced settings</TabsLabel>
        <TabsTrigger value="preferences">Preferences</TabsTrigger>
        <TabsTrigger value="notifications">Notifications</TabsTrigger>
      </TabsList>
    </Tabs>
  )
}
```

#### TabsLabel

A small uppercase heading inside a `nav` TabsList, above the tabs it groups ("Authentication", "Advanced settings").

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# TopBar

The frosted bar at the top of the page canvas: breadcrumb and actions.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { TopBar } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- useSidebar must be used within a SidebarProvider.

## Accessibility

- **Roles:** `header` (banner) with its own controls.
- **Keyboard:** Tab moves through its controls in order.

## Default

Put it first inside SidebarInset. `breadcrumb` sits on the left, `actions` on the right; `hideOnScroll` slides it away while the page scrolls down and back on scrolling up.

```tsx
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator, Button, SidebarInset, SidebarProvider, TopBar } from "@coditas-ai/sunset-ui"

export default function TopBarDefault() {
  return (
    <SidebarProvider>
      <SidebarInset>
        <TopBar
          breadcrumb={
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem><BreadcrumbLink href="#docs">Docs</BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>Overview</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          }
          actions={<Button variant="secondary" size="small">Share</Button>}
        />
      </SidebarInset>
    </SidebarProvider>
  )
}
```

#### TopBar

The bar at the top of the page canvas (put it first inside `SidebarInset`): a breadcrumb on the left and actions on the right. The sidebar's own header has the collapse toggle; the bar shows one only when the sidebar is collapsed off screen (`collapsible="offcanvas"`). It's a frosted card over the page and sticks to the top as the page scrolls (`sticky={false}` lets it scroll away). When the `SidebarProvider` has the `assistant` prop on, an "Assistant" button after the actions opens and closes the assistant card. It also works without a SidebarProvider, for an app with a top bar and no sidebar: it then sticks to the top of the window.

| Prop | Type | Default | Description |
|---|---|---|---|
| `actions?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | Shown on the right. |
| `breadcrumb?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | Shown on the left. Usually a `Breadcrumb`. |
| `date?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A muted date or time beside the title ("Monday, 7 December"). |
| `hideOnScroll?` | `boolean` | `false` | Slide the bar away while the page scrolls down, and bring it back on scrolling up. |
| `status?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A status before the actions: a Badge, a sync state, an environment name. |
| `sticky?` | `boolean` | `true` | Stick to the top as the page scrolls. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Without a sidebar

TopBar works without a SidebarProvider, for an app with a top bar and no sidebar; it then sticks to the window. `title` names the app or page in the heading font, `date` adds a muted date beside it, and `status` sits before the actions. A PageHeader right after the TopBar, or first in the Page after it, joins it in one card.

```tsx
import { Badge, Button, Card, CardContent, Page, PageHeader, Stack, TopBar } from "@coditas-ai/sunset-ui"

export default function TopBarShell() {
  return (
    <Stack gap={3}>
      <TopBar
        sticky={false}
        title="Therix"
        date="Monday, 7 December"
        status={<Badge variant="success">Synced</Badge>}
        actions={<Button size="small">New report</Button>}
      />
      <Page>
        <PageHeader title="Reports" description="A top bar with no sidebar: no SidebarProvider needed. The header right after it joins it in one card." />
        <Card size="sm">
          <CardContent>Page content.</CardContent>
        </Card>
      </Page>
    </Stack>
  )
}
```

## Sticky

`sticky={false}` lets the bar scroll away with the page instead of sticking to the top. The bar has no sidebar toggle of its own: the sidebar's header has it (only a sidebar collapsed off screen with `collapsible="offcanvas"` gets one here).

```tsx
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, Button, SidebarInset, SidebarProvider, TopBar, Stack } from "@coditas-ai/sunset-ui"

const crumb = (
  <Breadcrumb>
    <BreadcrumbList>
      <BreadcrumbItem><BreadcrumbPage>Overview</BreadcrumbPage></BreadcrumbItem>
    </BreadcrumbList>
  </Breadcrumb>
)

const frame = { width: "40rem", height: "10rem", border: "1px solid var(--sunset-border)", borderRadius: "0.75rem", overflow: "hidden", display: "flex", transform: "translateZ(0)" } as const

export default function TopBarOptions() {
  return (
    <Stack gap={3}>
      <div style={frame}>
        <SidebarProvider>
          <SidebarInset>
            <TopBar sticky={false} breadcrumb={crumb} actions={<Button variant="secondary" size="small">Share</Button>} />
            <div style={{ padding: "var(--sunset-space-4)", fontSize: "0.875rem", height: "25rem" }}>sticky=false: the bar scrolls away with the page instead of sticking to the top. Scroll this page.</div>
          </SidebarInset>
        </SidebarProvider>
      </div>
    </Stack>
  )
}
```


# AlertDialog

A dialog that asks the user to confirm or cancel before continuing.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `AlertDialogContent` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** `alertdialog` with `aria-modal`, named by its title and described by its description.
- **Keyboard:** Focus moves inside on open and stays there (Tab and Shift+Tab cycle); Escape closes; focus returns to the trigger.
- **Notes:** Focus starts on the least destructive action; it doesn't close on an outside click.

## Default

It doesn't close on an outside click: the user has to choose.

```tsx
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
} from "@coditas-ai/sunset-ui"

export default function AlertDialogDefault() {
  return (
    <AlertDialog>
      <AlertDialogTrigger>
        <Button variant="destructive">Delete project</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this project?</AlertDialogTitle>
          <AlertDialogDescription>This can&apos;t be undone. Its files and history go with it.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive">Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
```

#### AlertDialog

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `defaultOpen?` | `boolean` | — | — |
| `onOpenChange?` | `(open: boolean) => void` | — | — |
| `open?` | `boolean` | — | — |

#### AlertDialogAction

| Prop | Type | Default | Description |
|---|---|---|---|
| `closeOnClick?` | `boolean` | `true` | Close the dialog on click. Set false to keep it open while the action runs (show `loading`), and close it yourself through `open`/`onOpenChange` when it succeeds, or keep it open to show an error. |
| `loading?` | `boolean` | `false` | Shows a spinner in place of the label and ignores clicks, as Button's `loading` does: the confirmed action is running. |
| `size?` | `"comfortable" \| "compact" \| "large" \| "medium" \| "small" \| "xsmall"` | `"medium"` | Height, padding and text size: `xsmall` is 24px tall (with `square`, a 24px icon button), `small` 28px, `compact` 32px, `medium` 40px, `comfortable` 48px, `large` 56px (icons scale with it). |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "link-destructive" \| "link-muted" \| "outline-destructive" \| "primary-outline" \| "secondary"` | `"default"` | Visual style. `default` is the filled primary button; `secondary` is lower-emphasis (white, with an outline); `primary-outline` is a primary-blue outline with no fill; `ghost` has no background until hovered; `destructive` is tinted for dangerous actions and `outline-destructive` is a red outline with no fill; `link` looks like an underlined text link, `link-muted` the same in the muted text colour and `link-destructive` in red. |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AlertDialogCancel

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"comfortable" \| "compact" \| "large" \| "medium" \| "small" \| "xsmall"` | `"medium"` | Height: `small` 28px, `medium` 40px, `large` 56px, as for Button. |
| `variant?` | `"default" \| "destructive" \| "ghost" \| "link" \| "link-destructive" \| "link-muted" \| "outline-destructive" \| "primary-outline" \| "secondary"` | `"secondary"` | Visual style, as for Button's `variant`. |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AlertDialogContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"default" \| "md" \| "sm"` | `"default"` | `default` is 320px wide, growing to 384px from the `sm` breakpoint, where its header turns left-aligned. `sm` stays 320px and centred, with the footer's buttons side by side in two equal columns. `md` is laid out like `default` but 512px wide from the `sm` breakpoint, for a long title or a description of several lines (LNDOV-G010). |
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `onCloseAutoFocus?` | `(event: Event) => void` | — | Event handler called when auto-focusing on close. Can be prevented. |
| `onOpenAutoFocus?` | `(event: Event) => void` | — | Event handler called when auto-focusing on open. Can be prevented. |
| `deferPointerDownOutside?` | `boolean` | — | When `true`, a `'pointerdown'` event outside of the layered element will wait for the interaction's click event before dispatching, allowing third-party code to stop propagation of later events and cancel dismissal. |
| `onEscapeKeyDown?` | `(event: KeyboardEvent) => void` | — | Event handler called when the escape key is down. Can be prevented. |
| `onFocusOutside?` | `(event: FocusOutsideEvent) => void` | — | Event handler called when the focus moves outside of the `DismissableLayer`. Can be prevented. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AlertDialogDescription

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AlertDialogFooter

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AlertDialogHeader

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AlertDialogMedia

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AlertDialogTitle

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AlertDialogTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Confirm, then wait

For an action that takes a moment (a delete request), keep the dialog open: `closeOnClick={false}` on AlertDialogAction, `loading` while it runs, then close it yourself through `open`. If it fails, keep it open and say why. `loading` also stops a second click.

```tsx
"use client"

import * as React from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
} from "@coditas-ai/sunset-ui"

export default function AlertDialogLoading() {
  const [open, setOpen] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)
  const remove = () => {
    setDeleting(true)
    // Your request here. Close on success; on failure, keep the dialog open and say what went wrong.
    setTimeout(() => {
      setDeleting(false)
      setOpen(false)
    }, 1500)
  }
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger>
        <Button variant="destructive">Delete project</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this project?</AlertDialogTitle>
          <AlertDialogDescription>This can&apos;t be undone. Its files and history go with it.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" closeOnClick={false} loading={deleting} onClick={remove}>
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
```

## Wider

`size="md"` on AlertDialogContent is 512px wide from 640px screens up, for a long title or a description of several lines. `sm` is 320px with the buttons side by side.

```tsx
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, Button } from "@coditas-ai/sunset-ui"

export default function AlertDialogSize() {
  return (
    <AlertDialog>
      <AlertDialogTrigger>
        <Button variant="secondary">Remove from batch</Button>
      </AlertDialogTrigger>
      <AlertDialogContent size="md">
        <AlertDialogHeader>
          <AlertDialogTitle>Remove 12 employees from the March onboarding batch?</AlertDialogTitle>
          <AlertDialogDescription>
            They lose access to the batch's sessions and their progress so far is kept. You can add them to another batch later.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive">Remove</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
```


# Command

A searchable list of commands, inline or as a dialog.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `CommandDialog` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** A `combobox` input controlling a `listbox` of `option` in `group`s.
- **Keyboard:** Type to filter; ArrowDown/ArrowUp move the selection while focus stays in the input; Enter runs the selected item.

## Default

Filters as you type; `CommandDialog` opens it over the page.

```tsx
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut } from "@coditas-ai/sunset-ui"

export default function CommandDefault() {
  return (
    <Command>
      <CommandInput placeholder="Type a command…" />
      <CommandList>
        <CommandEmpty>No results.</CommandEmpty>
        <CommandGroup heading="Suggestions">
          <CommandItem>Calendar</CommandItem>
          <CommandItem>Search emoji</CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Settings">
          <CommandItem>
            Profile <CommandShortcut>⌘P</CommandShortcut>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  )
}
```

#### Command

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `disablePointerSelection?` | `boolean` | — | Optionally set to `true` to disable selection via pointer events. |
| `filter?` | `CommandFilter` | — | Custom filter function for whether each command menu item should matches the given search query. It should return a number between 0 and 1, with 1 being the best match and 0 being hidden entirely. By default, uses the `command-score` library. |
| `label?` | `string` | — | Accessible label for this command menu. Not shown visibly. |
| `loop?` | `boolean` | — | Optionally set to `true` to turn on looping around when using the arrow keys. |
| `onValueChange?` | `(value: string) => void` | — | Event handler called when the selected item of the menu changes. |
| `shouldFilter?` | `boolean` | — | Optionally set to `false` to turn off the automatic filtering and sorting. If `false`, you must conditionally render valid items based on the search query yourself. |
| `value?` | `string` | — | Optional controlled state of the selected command menu item. |
| `vimBindings?` | `boolean` | — | Set to `false` to disable ctrl+n/j/p/k shortcuts. Defaults to `true`. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CommandDialog

| Prop | Type | Default | Description |
|---|---|---|---|
| `closeOnSelect?` | `boolean` | `false` | Close the dialog once an item is picked (by click or Enter), after its `onSelect` runs. |
| `confirmDiscard?` | `boolean` | `false` | Ask "Discard changes?" before the dialog closes (× button, Escape, a click outside, or a `DialogClose`) after the user has changed anything inside it: typed in a field, or picked in a Select, Combobox, Checkbox, Switch, RadioGroup, Slider, DatePicker or Dropzone. Closing with `setOpen(false)` on a controlled `open` (for example after saving) skips the check, and every reopen starts clean. |
| `description?` | `string` | `"Search for a command to run..."` | The dialog's accessible description, announced by screen readers but not shown on screen. |
| `showCloseButton?` | `boolean` | `false` | Show an × button in the top-right corner that closes the dialog. |
| `title?` | `string` | `"Command Palette"` | The dialog's accessible title, announced by screen readers but not shown on screen. |
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `defaultOpen?` | `boolean` | — | — |
| `modal?` | `boolean` | — | — |
| `onOpenChange?` | `(open: boolean) => void` | — | — |
| `open?` | `boolean` | — | — |
| `disablePointerSelection?` | `boolean` | — | Optionally set to `true` to disable selection via pointer events. |
| `filter?` | `CommandFilter` | — | Custom filter function for whether each command menu item should matches the given search query. It should return a number between 0 and 1, with 1 being the best match and 0 being hidden entirely. By default, uses the `command-score` library. |
| `label?` | `string` | — | Accessible label for this command menu. Not shown visibly. |
| `loop?` | `boolean` | — | Optionally set to `true` to turn on looping around when using the arrow keys. |
| `onValueChange?` | `(value: string) => void` | — | Event handler called when the selected item of the menu changes. |
| `shouldFilter?` | `boolean` | — | Optionally set to `false` to turn off the automatic filtering and sorting. If `false`, you must conditionally render valid items based on the search query yourself. |
| `value?` | `string` | — | Optional controlled state of the selected command menu item. |
| `vimBindings?` | `boolean` | — | Set to `false` to disable ctrl+n/j/p/k shortcuts. Defaults to `true`. |

#### CommandEmpty

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CommandGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `forceMount?` | `boolean` | — | Whether this group is forcibly rendered regardless of filtering. |
| `heading?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | Optional heading to render for this group. |
| `value?` | `string` | — | If no heading is provided, you must provide a value that is unique for this group. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CommandInput

| Prop | Type | Default | Description |
|---|---|---|---|
| `onValueChange?` | `(search: string) => void` | — | Event handler called when the search value changes. |
| `value?` | `string` | — | Optional controlled state for the value of the search input. |
| … | | | Plus 305 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CommandItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `disabled?` | `boolean` | — | Whether this item is currently disabled. |
| `forceMount?` | `boolean` | — | Whether this item is forcibly rendered regardless of filtering. |
| `keywords?` | `string[]` | — | Optional keywords to match against when filtering. |
| `onSelect?` | `(value: string) => void` | — | Event handler for when this item is selected, either via click or keyboard selection. |
| `value?` | `string` | — | A unique value for this item. If no value is provided, it will be inferred from `children` or the rendered `textContent`. If your `textContent` changes between renders, you _must_ provide a stable, unique `value`. |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CommandList

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `label?` | `string` | — | Accessible label for this List of suggestions. Not shown visibly. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CommandSeparator

| Prop | Type | Default | Description |
|---|---|---|---|
| `alwaysRender?` | `boolean` | — | Whether this separator should always be rendered. Useful if you disable automatic filtering. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CommandShortcut

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# ContextMenu

A menu that opens on right-click.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { ContextMenu, ContextMenuCheckboxItem, ContextMenuContent, ContextMenuGroup, ContextMenuItem, ContextMenuLabel, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `ContextMenuContent` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** `menu` with `menuitem`, `menuitemcheckbox` and `menuitemradio`; submenus open from a `menuitem` with `aria-haspopup`.
- **Keyboard:** ArrowDown/ArrowUp move (wrapping); Home/End jump; Enter or Space activates; ArrowRight opens a submenu and ArrowLeft closes it; typing a letter jumps to an item; Escape closes and returns focus to the trigger.
- **Notes:** It opens on right-click or the context-menu key over a focusable trigger. Keep every action reachable another way too.

## Default

Same parts as DropdownMenu, opened from an area instead of a button.

```tsx
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuShortcut, ContextMenuTrigger } from "@coditas-ai/sunset-ui"

export default function ContextMenuDefault() {
  return (
    <ContextMenu>
      <ContextMenuTrigger>
        <div style={{ display: "grid", placeItems: "center", width: "17.5rem", height: "8.75rem", border: "1px dashed var(--sunset-border)", borderRadius: "0.75rem" }}>
          Right-click here
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>
          Back <ContextMenuShortcut>⌘[</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem>Reload</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="destructive">Delete</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
```

#### ContextMenu

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `dir?` | `Direction` | — | — |
| `modal?` | `boolean` | — | — |
| `onOpenChange?` | `(open: boolean) => void` | — | — |
| `open?` | `boolean` | — | — |

#### ContextMenuCheckboxItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | — | Indent the item to line up with items that have a leading icon. |
| `checked?` | `CheckedState` | — | — |
| `disabled?` | `boolean` | — | — |
| `onCheckedChange?` | `(checked: boolean) => void` | — | — |
| `onSelect?` | `(event: Event) => void` | — | — |
| `textValue?` | `string` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ContextMenuContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `loop?` | `boolean` | — | Whether keyboard navigation should loop around |
| `onCloseAutoFocus?` | `(event: Event) => void` | — | Event handler called when auto-focusing on close. Can be prevented. |
| `onEscapeKeyDown?` | `(event: KeyboardEvent) => void` | — | — |
| `onFocusOutside?` | `(event: FocusOutsideEvent) => void` | — | — |
| `onInteractOutside?` | `(event: FocusOutsideEvent \| PointerDownOutsideEvent) => void` | — | — |
| `onPointerDownOutside?` | `(event: PointerDownOutsideEvent) => void` | — | — |
| `alignOffset?` | `number` | — | — |
| `arrowPadding?` | `number` | — | — |
| `avoidCollisions?` | `boolean` | — | — |
| `collisionBoundary?` | `Element \| Boundary[]` | — | — |
| `collisionPadding?` | `number \| Partial<Record<"bottom" \| "left" \| "right" \| "top", number>>` | — | — |
| `hideWhenDetached?` | `boolean` | — | — |
| `sticky?` | `"always" \| "partial"` | — | — |
| `updatePositionStrategy?` | `"always" \| "optimized"` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ContextMenuGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ContextMenuItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | — | Indent the item to line up with items that have a leading icon. |
| `variant?` | `"default" \| "destructive"` | `"default"` | `destructive` colours the item for dangerous actions (e.g. Delete). |
| `disabled?` | `boolean` | — | — |
| `onSelect?` | `(event: Event) => void` | — | — |
| `textValue?` | `string` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ContextMenuLabel

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | — | Indent the label to line up with items that have a leading icon. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ContextMenuRadioGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| `onValueChange?` | `(value: string) => void` | — | — |
| `value?` | `string` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ContextMenuRadioItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | — | Indent the item to line up with items that have a leading icon. |
| `disabled?` | `boolean` | — | — |
| `onSelect?` | `(event: Event) => void` | — | — |
| `textValue?` | `string` | — | — |
| `value` | `string` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ContextMenuSeparator

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ContextMenuShortcut

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ContextMenuSub

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `defaultOpen?` | `boolean` | — | — |
| `onOpenChange?` | `(open: boolean) => void` | — | — |
| `open?` | `boolean` | — | — |

#### ContextMenuSubContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `AlignSubContent` | `start` | Controls the direction the subcontent appears from its anchor menu item |
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `loop?` | `boolean` | — | Whether keyboard navigation should loop around |
| `onEscapeKeyDown?` | `(event: KeyboardEvent) => void` | — | — |
| `onFocusOutside?` | `(event: FocusOutsideEvent) => void` | — | — |
| `onInteractOutside?` | `(event: FocusOutsideEvent \| PointerDownOutsideEvent) => void` | — | — |
| `onPointerDownOutside?` | `(event: PointerDownOutsideEvent) => void` | — | — |
| `alignOffset?` | `number` | — | — |
| `arrowPadding?` | `number` | — | — |
| `avoidCollisions?` | `boolean` | — | — |
| `collisionBoundary?` | `Element \| Boundary[]` | — | — |
| `collisionPadding?` | `number \| Partial<Record<"bottom" \| "left" \| "right" \| "top", number>>` | — | — |
| `hideWhenDetached?` | `boolean` | — | — |
| `sideOffset?` | `number` | — | — |
| `sticky?` | `"always" \| "partial"` | — | — |
| `updatePositionStrategy?` | `"always" \| "optimized"` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ContextMenuSubTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | — | Indent the item to line up with items that have a leading icon. |
| `disabled?` | `boolean` | — | — |
| `textValue?` | `string` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### ContextMenuTrigger

Documented exception to decision 4 — see HoverCardTrigger for the full reasoning (hover-card.tsx). ContextMenuTrigger is the same case: a passive trigger (right-click) over a region of existing content, not a clickable control being constructed, so decision 4's risk doesn't apply. Keeps `className`/`style`/`asChild` structurally on purpose — this is also why it forwards a `className` of its own below, unlike a sealed component. See CONTRIBUTING.md.

| Prop | Type | Default | Description |
|---|---|---|---|
| `disabled?` | `boolean` | — | — |
| … | | | Plus 280 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Dialog

A window over the page for a focused task.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `DialogContent` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** `dialog` with `aria-modal`, named by its title and described by its description.
- **Keyboard:** Focus moves inside on open and stays there (Tab and Shift+Tab cycle); Escape closes; focus returns to the trigger.
- **Notes:** Always give it a title (visually hidden if it must be); the rest of the page is hidden from screen readers while it is open.

## Default

Opens from its trigger; focus stays inside until it closes. The × sits in the title row. Use a Dialog to confirm, delete or discard; for a create or edit form in one step, of any length (`size` for a wide one); for a decision that must block the page; or to preview one item with no list around it. A row's detail beside its list, filters and settings go in a drawer (Sheet): see [Dialog or drawer](/docs/dialog-or-drawer). Never open a dialog on a dialog.

```tsx
import { Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Input, Label, Stack } from "@coditas-ai/sunset-ui"

export default function DialogDefault() {
  return (
    <Dialog>
      <DialogTrigger>
        <Button variant="secondary">Edit profile</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>Changes are saved when you press Save.</DialogDescription>
        </DialogHeader>
        <Stack gap={2}>
          <Label htmlFor="dlg-name">Name</Label>
          <Input id="dlg-name" defaultValue="Ada Lovelace" />
        </Stack>
        <DialogFooter>
          <DialogClose>
            <Button variant="secondary">Cancel</Button>
          </DialogClose>
          <Button>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

#### Dialog

| Prop | Type | Default | Description |
|---|---|---|---|
| `confirmDiscard?` | `boolean` | `false` | Ask "Discard changes?" before the dialog closes (× button, Escape, a click outside, or a `DialogClose`) after the user has changed anything inside it: typed in a field, or picked in a Select, Combobox, Checkbox, Switch, RadioGroup, Slider, DatePicker or Dropzone. Closing with `setOpen(false)` on a controlled `open` (for example after saving) skips the check, and every reopen starts clean. |
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `defaultOpen?` | `boolean` | — | — |
| `modal?` | `boolean` | — | — |
| `onOpenChange?` | `(open: boolean) => void` | — | — |
| `open?` | `boolean` | — | — |

#### DialogClose

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DialogContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `closeDisabled?` | `boolean` | `false` | The dialog can't be closed for now: the × is disabled, and Escape and a click outside do nothing. Set it while a form inside is submitting, so it isn't closed halfway (PMS2-G100). |
| `height?` | `string \| number` | — | A fixed height (number = px, or any CSS length), so the dialog doesn't grow or shrink with its content; it never exceeds the screen less 16px a side, and scrolls inside. Default: as tall as its content. |
| `showCloseButton?` | `boolean` | `true` | Show an × button in the top-right corner that closes the dialog. |
| `size?` | `"default" \| "full" \| "lg" \| "md" \| "xl"` | `"default"` | Width from 640px screens up: `default` 384px, `md` 512px (a two-column form), `lg` 768px (a wide form or two months of calendar), `xl` 1024px (a two-pane picker, a sectioned editor), `full` the screen less 16px a side, and as tall too. Below 640px every size fills the screen less 16px a side. |
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `onCloseAutoFocus?` | `(event: Event) => void` | — | Event handler called when auto-focusing on close. Can be prevented. |
| `onOpenAutoFocus?` | `(event: Event) => void` | — | Event handler called when auto-focusing on open. Can be prevented. |
| `deferPointerDownOutside?` | `boolean` | — | When `true`, a `'pointerdown'` event outside of the layered element will wait for the interaction's click event before dispatching, allowing third-party code to stop propagation of later events and cancel dismissal. |
| `onEscapeKeyDown?` | `(event: KeyboardEvent) => void` | — | Event handler called when the escape key is down. Can be prevented. |
| `onFocusOutside?` | `(event: FocusOutsideEvent) => void` | — | Event handler called when the focus moves outside of the `DismissableLayer`. Can be prevented. |
| `onInteractOutside?` | `(event: FocusOutsideEvent \| PointerDownOutsideEvent) => void` | — | Event handler called when an interaction happens outside the `DismissableLayer`. Specifically, when a `pointerdown` event happens outside or focus moves outside of it. Can be prevented. |
| `onPointerDownOutside?` | `(event: PointerDownOutsideEvent) => void` | — | Event handler called when the a `pointerdown` event happens outside of the `DismissableLayer`. Can be prevented. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DialogDescription

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DialogFooter

| Prop | Type | Default | Description |
|---|---|---|---|
| `showCloseButton?` | `boolean` | `false` | Add an outline "Close" button after the footer's other content that closes the dialog. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DialogHeader

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DialogTitle

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DialogTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Confirm discard

`confirmDiscard` on Dialog (or Sheet) asks "Discard changes?" (an AlertDialog) when the user closes it after changing anything inside: typing in a field, or a pick in a Select, Combobox, Checkbox, Switch, RadioGroup, Slider, DatePicker or Dropzone. Closing with `setOpen(false)` on a controlled `open`, for example after saving, skips the check, and every reopen starts clean.

```tsx
import { Button, Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Input, Label, Stack } from "@coditas-ai/sunset-ui"

export default function DialogDiscard() {
  return (
    <Dialog confirmDiscard>
      <DialogTrigger>
        <Button variant="secondary">Edit name</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit name</DialogTitle>
        </DialogHeader>
        <Stack gap={2}>
          <Label htmlFor="dlg-discard-name">Name</Label>
          <Input id="dlg-discard-name" defaultValue="Ada Lovelace" />
        </Stack>
        <DialogFooter>
          <DialogClose>
            <Button variant="secondary">Cancel</Button>
          </DialogClose>
          <Button>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

## Sizes

`size` on DialogContent sets its width from 640px screens up: `default` 384px, `md` 512px for a two-column form, `lg` 768px for a wide form or two months of calendar, `xl` 1024px for a two-pane picker or a sectioned editor, `full` the whole screen less 16px a side. `height` fixes its height (the footer stays at the bottom). A dialog is never taller than the screen: a tall one scrolls inside, and its header and footer stay in view.

```tsx
import { Button, Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Input, Label, Stack } from "@coditas-ai/sunset-ui"

export default function DialogSizes() {
  return (
    <Dialog>
      <DialogTrigger>
        <Button variant="secondary">Add project</Button>
      </DialogTrigger>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>Add project</DialogTitle>
        </DialogHeader>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--sunset-space-4)" }}>
          <Stack gap={2}>
            <Label htmlFor="dlg-size-name">Name</Label>
            <Input id="dlg-size-name" defaultValue="Atlas" />
          </Stack>
          <Stack gap={2}>
            <Label htmlFor="dlg-size-code">Code</Label>
            <Input id="dlg-size-code" defaultValue="ATL" />
          </Stack>
        </div>
        <DialogFooter>
          <DialogClose>
            <Button variant="secondary">Cancel</Button>
          </DialogClose>
          <Button>Add</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

## While it submits

`closeDisabled` on DialogContent keeps the dialog open while a form inside is sending: the × is disabled, and Escape and a click outside do nothing. Set it with the submit button's `loading`.

```tsx
"use client"

import * as React from "react"
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Textarea } from "@coditas-ai/sunset-ui"

export default function DialogBusy() {
  const [open, setOpen] = React.useState(false)
  const [sending, setSending] = React.useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger>
        <Button variant="secondary">Contact support</Button>
      </DialogTrigger>
      <DialogContent closeDisabled={sending}>
        <DialogHeader>
          <DialogTitle>Contact support</DialogTitle>
          <DialogDescription>While it sends, the dialog can't be closed.</DialogDescription>
        </DialogHeader>
        <Textarea aria-label="Message" defaultValue="The export stops at 80%." />
        <DialogFooter>
          <Button
            loading={sending}
            onClick={() => {
              setSending(true)
              setTimeout(() => {
                setSending(false)
                setOpen(false)
              }, 1500)
            }}
          >
            Send
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```


# Drawer

A panel that slides up from the bottom and can be dragged closed.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `Drawer` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** `dialog` with `aria-modal`, named by its title and described by its description.
- **Keyboard:** Focus moves inside on open and stays there (Tab and Shift+Tab cycle); Escape closes; focus returns to the trigger.
- **Notes:** Always give it a title (visually hidden if it must be); the rest of the page is hidden from screen readers while it is open.

## Default

Suits mobile: it can be dragged closed. On phones, both a Dialog and a side Sheet open as a bottom Drawer instead. Never open a drawer on a drawer: see [Dialog or drawer](/docs/dialog-or-drawer).

```tsx
import { Button, Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from "@coditas-ai/sunset-ui"

export default function DrawerDefault() {
  return (
    <Drawer>
      <DrawerTrigger>
        <Button variant="secondary">Open drawer</Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Move goal</DrawerTitle>
          <DrawerDescription>Drag down, or press Escape, to close.</DrawerDescription>
        </DrawerHeader>
        <DrawerFooter>
          <Button>Submit</Button>
          <DrawerClose>
            <Button variant="secondary">Cancel</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
```

#### Drawer

| Prop | Type | Default | Description |
|---|---|---|---|
| `activeSnapPoint?` | `string \| number` | — | — |
| `autoFocus?` | `boolean` | — | — |
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `closeThreshold?` | `number` | — | Number between 0 and 1 that determines when the drawer should be closed. Example: threshold of 0.5 would close the drawer if the user swiped for 50% of the height of the drawer or more. |
| `container?` | `HTMLElement` | — | — |
| `defaultOpen?` | `boolean` | — | Opened by default, skips initial enter animation. Still reacts to `open` state changes |
| `direction?` | `"bottom" \| "left" \| "right" \| "top"` | — | Direction of the drawer. Can be `top` or `bottom`, `left`, `right`. |
| `disablePreventScroll?` | `boolean` | — | When set to `true` prevents scrolling on the document body on mount, and restores it on unmount. |
| `dismissible?` | `boolean` | — | When `false` dragging, clicking outside, pressing esc, etc. will not close the drawer. Use this in comination with the `open` prop, otherwise you won't be able to open/close the drawer. |
| `fadeFromIndex?` | `number` | — | Index of a `snapPoint` from which the overlay fade should be applied. Defaults to the last snap point. |
| `fixed?` | `boolean` | — | When `true`, don't move the drawer upwards if there's space, but rather only change it's height so it's fully scrollable when the keyboard is open |
| `handleOnly?` | `boolean` | — | When `true` only allows the drawer to be dragged by the `<Drawer.Handle />` component. |
| `modal?` | `boolean` | — | When `false` it allows to interact with elements outside of the drawer without closing it. |
| `nested?` | `boolean` | — | — |
| `noBodyStyles?` | `boolean` | — | When `true` the `body` doesn't get any styles assigned from Vaul |
| `onAnimationEnd?` | `(open: boolean) => void` | — | Gets triggered after the open or close animation ends, it receives an `open` argument with the `open` state of the drawer by the time the function was triggered. Useful to revert any state changes for example. |
| `onClose?` | `() => void` | — | — |
| `onDrag?` | `(event: PointerEvent<HTMLDivElement>, percentageDragged: number) => void` | — | — |
| `onOpenChange?` | `(open: boolean) => void` | — | — |
| `onRelease?` | `(event: PointerEvent<HTMLDivElement>, open: boolean) => void` | — | — |
| `open?` | `boolean` | — | — |
| `preventScrollRestoration?` | `boolean` | — | — |
| `repositionInputs?` | `boolean` | — | When `true` Vaul will reposition inputs rather than scroll then into view if the keyboard is in the way. Setting it to `false` will fall back to the default browser behavior. |
| `scrollLockTimeout?` | `number` | — | Duration for which the drawer is not draggable after scrolling content inside of the drawer. |
| `setActiveSnapPoint?` | `(snapPoint: string \| number \| null) => void` | — | — |
| `setBackgroundColorOnScale?` | `boolean` | — | When `false` we don't change body's background color when the drawer is open. |
| `shouldScaleBackground?` | `boolean` | — | — |
| `snapPoints?` | `(string \| number)[]` | — | Array of numbers from 0 to 100 that corresponds to % of the screen a given snap point should take up. Should go from least visible. Example `[0.2, 0.5, 0.8]`. You can also use px values, which doesn't take screen height into account. |
| `snapToSequentialPoint?` | `boolean` | — | Disabled velocity based swiping for snap points. This means that a snap point won't be skipped even if the velocity is high enough. Useful if each snap point in a drawer is equally important. |

#### DrawerClose

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DrawerContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"default" \| "full" \| "lg" \| "sm" \| "xl"` | `"default"` | Width when the drawer opens from the left/right (top/bottom ignore this — they're drag-sized). |
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `onCloseAutoFocus?` | `(event: Event) => void` | — | Event handler called when auto-focusing on close. Can be prevented. |
| `onOpenAutoFocus?` | `(event: Event) => void` | — | Event handler called when auto-focusing on open. Can be prevented. |
| `deferPointerDownOutside?` | `boolean` | — | When `true`, a `'pointerdown'` event outside of the layered element will wait for the interaction's click event before dispatching, allowing third-party code to stop propagation of later events and cancel dismissal. |
| `onEscapeKeyDown?` | `(event: KeyboardEvent) => void` | — | Event handler called when the escape key is down. Can be prevented. |
| `onFocusOutside?` | `(event: FocusOutsideEvent) => void` | — | Event handler called when the focus moves outside of the `DismissableLayer`. Can be prevented. |
| `onInteractOutside?` | `(event: FocusOutsideEvent \| PointerDownOutsideEvent) => void` | — | Event handler called when an interaction happens outside the `DismissableLayer`. Specifically, when a `pointerdown` event happens outside or focus moves outside of it. Can be prevented. |
| `onPointerDownOutside?` | `(event: PointerDownOutsideEvent) => void` | — | Event handler called when the a `pointerdown` event happens outside of the `DismissableLayer`. Can be prevented. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DrawerDescription

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DrawerFooter

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DrawerHeader

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DrawerTitle

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DrawerTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Size

With `direction="left"` or `"right"`, `size` sets its width. Top and bottom drawers size to their content.

```tsx
import { Button, Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger, Stack } from "@coditas-ai/sunset-ui"

export default function DrawerSize() {
  return (
    <Stack direction="row" justify="center" wrap gap={2}>
      {(["sm", "default", "lg", "xl", "full"] as const).map((size) => (
        <Drawer key={size} direction="right">
          <DrawerTrigger>
            <Button variant="secondary">{size}</Button>
          </DrawerTrigger>
          <DrawerContent size={size}>
            <DrawerHeader>
              <DrawerTitle>size=&quot;{size}&quot;</DrawerTitle>
              <DrawerDescription>`size` sets the width of a left or right drawer. Top and bottom drawers size to their content.</DrawerDescription>
            </DrawerHeader>
          </DrawerContent>
        </Drawer>
      ))}
    </Stack>
  )
}
```


# DropdownMenu

A menu of actions that opens from a button.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `DropdownMenuContent` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** `menu` with `menuitem`, `menuitemcheckbox` and `menuitemradio`; submenus open from a `menuitem` with `aria-haspopup`.
- **Keyboard:** ArrowDown/ArrowUp move (wrapping); Home/End jump; Enter or Space activates; ArrowRight opens a submenu and ArrowLeft closes it; typing a letter jumps to an item; Escape closes and returns focus to the trigger.

## Default

Items, checkbox and radio items, groups, submenus and shortcuts.

```tsx
import {
  Button,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@coditas-ai/sunset-ui"

export default function DropdownMenuDefault() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <Button variant="secondary">Open menu</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>My account</DropdownMenuLabel>
        <DropdownMenuGroup>
          <DropdownMenuItem>
            Profile <DropdownMenuShortcut>⇧⌘P</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem>Settings</DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem checked>Show status bar</DropdownMenuCheckboxItem>
        <DropdownMenuRadioGroup value="top">
          <DropdownMenuRadioItem value="top">Panel at top</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="bottom">Panel at bottom</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Invite users</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem>Email</DropdownMenuItem>
            <DropdownMenuItem>Message</DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem variant="destructive">Log out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
```

#### DropdownMenu

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `defaultOpen?` | `boolean` | — | — |
| `dir?` | `Direction` | — | — |
| `modal?` | `boolean` | — | — |
| `onOpenChange?` | `(open: boolean) => void` | — | — |
| `open?` | `boolean` | — | — |

#### DropdownMenuCheckboxItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | — | Indent the item to line up with items that have a leading icon. |
| `keepOpen?` | `boolean` | `false` | The menu stays open after the item is ticked, to tick several in a row. |
| `checked?` | `CheckedState` | — | — |
| `disabled?` | `boolean` | — | — |
| `onCheckedChange?` | `(checked: boolean) => void` | — | — |
| `onSelect?` | `(event: Event) => void` | — | — |
| `textValue?` | `string` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DropdownMenuContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `maxHeight?` | `string \| number` | — | The tallest the menu gets (number = px, or any CSS length); a longer list scrolls inside. Default: the room on screen. |
| `width?` | `"auto" \| "default" \| "lg" \| "sm" \| "trigger"` | — | Content width: matches the trigger by default, or a fixed sm/default/lg, or auto (content-sized). |
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `loop?` | `boolean` | — | Whether keyboard navigation should loop around |
| `onCloseAutoFocus?` | `(event: Event) => void` | — | Event handler called when auto-focusing on close. Can be prevented. |
| `onEscapeKeyDown?` | `(event: KeyboardEvent) => void` | — | — |
| `onFocusOutside?` | `(event: FocusOutsideEvent) => void` | — | — |
| `onInteractOutside?` | `(event: FocusOutsideEvent \| PointerDownOutsideEvent) => void` | — | — |
| `onPointerDownOutside?` | `(event: PointerDownOutsideEvent) => void` | — | — |
| `align?` | `"center" \| "end" \| "start"` | — | — |
| `alignOffset?` | `number` | — | — |
| `arrowPadding?` | `number` | — | — |
| `avoidCollisions?` | `boolean` | — | — |
| `collisionBoundary?` | `Element \| Boundary[]` | — | — |
| `collisionPadding?` | `number \| Partial<Record<"bottom" \| "left" \| "right" \| "top", number>>` | — | — |
| `hideWhenDetached?` | `boolean` | — | — |
| `side?` | `"bottom" \| "left" \| "right" \| "top"` | — | — |
| `sideOffset?` | `number` | — | — |
| `sticky?` | `"always" \| "partial"` | — | — |
| `updatePositionStrategy?` | `"always" \| "optimized"` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DropdownMenuGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DropdownMenuItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | — | Indent the item to line up with items that have a leading icon. |
| `variant?` | `"default" \| "destructive"` | `"default"` | `destructive` colours the item for dangerous actions (e.g. Delete). |
| `disabled?` | `boolean` | — | — |
| `onSelect?` | `(event: Event) => void` | — | — |
| `textValue?` | `string` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DropdownMenuLabel

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | — | Indent the label to line up with items that have a leading icon. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DropdownMenuRadioGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| `onValueChange?` | `(value: string) => void` | — | — |
| `value?` | `string` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DropdownMenuRadioItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | — | Indent the item to line up with items that have a leading icon. |
| `disabled?` | `boolean` | — | — |
| `onSelect?` | `(event: Event) => void` | — | — |
| `textValue?` | `string` | — | — |
| `value` | `string` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DropdownMenuSearch

A search field at the top of a menu, to filter a long list (such as checkbox items). It keeps the letters you type (the menu's jump-to-item typing is off while it has focus); ArrowDown moves into the list. Filter the items yourself from `value`.

| Prop | Type | Default | Description |
|---|---|---|---|
| `onValueChange` | `(value: string) => void` | — | Called with the new text as it is typed. |
| `placeholder?` | `string` | `"Search"` | — |
| `value` | `string` | — | The search text. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DropdownMenuSeparator

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DropdownMenuShortcut

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DropdownMenuSub

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `defaultOpen?` | `boolean` | — | — |
| `onOpenChange?` | `(open: boolean) => void` | — | — |
| `open?` | `boolean` | — | — |

#### DropdownMenuSubContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `AlignSubContent` | `start` | Controls the direction the subcontent appears from its anchor menu item |
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `loop?` | `boolean` | — | Whether keyboard navigation should loop around |
| `onEscapeKeyDown?` | `(event: KeyboardEvent) => void` | — | — |
| `onFocusOutside?` | `(event: FocusOutsideEvent) => void` | — | — |
| `onInteractOutside?` | `(event: FocusOutsideEvent \| PointerDownOutsideEvent) => void` | — | — |
| `onPointerDownOutside?` | `(event: PointerDownOutsideEvent) => void` | — | — |
| `alignOffset?` | `number` | — | — |
| `arrowPadding?` | `number` | — | — |
| `avoidCollisions?` | `boolean` | — | — |
| `collisionBoundary?` | `Element \| Boundary[]` | — | — |
| `collisionPadding?` | `number \| Partial<Record<"bottom" \| "left" \| "right" \| "top", number>>` | — | — |
| `hideWhenDetached?` | `boolean` | — | — |
| `sideOffset?` | `number` | — | — |
| `sticky?` | `"always" \| "partial"` | — | — |
| `updatePositionStrategy?` | `"always" \| "optimized"` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DropdownMenuSubTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | — | Indent the item to line up with items that have a leading icon. |
| `disabled?` | `boolean` | — | — |
| `textValue?` | `string` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### DropdownMenuTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Width

`width` on DropdownMenuContent: `auto` fits the items, `trigger` matches the trigger (neither goes under 128px), and `sm`, `default` and `lg` are fixed widths.

```tsx
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Stack } from "@coditas-ai/sunset-ui"

export default function DropdownMenuWidth() {
  return (
    <Stack direction="row" justify="center" wrap gap={2}>
      {(["auto", "trigger", "sm", "default", "lg"] as const).map((width) => (
        <DropdownMenu key={width}>
          <DropdownMenuTrigger>
            <Button variant="secondary">width=&quot;{width}&quot;</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent width={width}>
            <DropdownMenuItem>An item</DropdownMenuItem>
            <DropdownMenuItem>A somewhat longer item</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ))}
    </Stack>
  )
}
```

## Long lists and search

`maxHeight` on DropdownMenuContent caps the menu (a number in px or any CSS length); a longer list scrolls. DropdownMenuSearch is a search field at the top: it keeps the letters you type and ArrowDown moves into the list; filter the items yourself from its `value`. `keepOpen` on a DropdownMenuCheckboxItem keeps the menu open, to tick several.

```tsx
"use client"

import * as React from "react"
import { Button, DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuSearch, DropdownMenuTrigger } from "@coditas-ai/sunset-ui"

const PEOPLE = ["Ada Lovelace", "Alan Turing", "Barbara Liskov", "Donald Knuth", "Edsger Dijkstra", "Grace Hopper", "Katherine Johnson", "Margaret Hamilton", "Tim Berners-Lee"]

export default function DropdownMenuSearchPreview() {
  const [query, setQuery] = React.useState("")
  const [picked, setPicked] = React.useState<string[]>(["Grace Hopper"])
  const shown = PEOPLE.filter((p) => p.toLowerCase().includes(query.toLowerCase()))
  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <Button variant="secondary">Reviewers ({picked.length})</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent width="default" maxHeight={240}>
        <DropdownMenuSearch value={query} onValueChange={setQuery} placeholder="Search people" />
        {shown.map((p) => (
          <DropdownMenuCheckboxItem
            key={p}
            keepOpen
            checked={picked.includes(p)}
            onCheckedChange={(on) => setPicked(on ? [...picked, p] : picked.filter((x) => x !== p))}
          >
            {p}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
```


# HoverCard

A preview card shown while hovering a link or name.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `HoverCardContent` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** Supplementary content on hover or focus.
- **Keyboard:** Focus on the trigger opens it; Escape closes.
- **Notes:** Never put the only copy of information or a control in it.

## Default

For sighted pointer users; don't put essential content in it.

```tsx
import { Avatar, AvatarFallback, HoverCard, HoverCardContent, HoverCardTrigger, Stack } from "@coditas-ai/sunset-ui"

export default function HoverCardDefault() {
  return (
    <HoverCard>
      <HoverCardTrigger href="#ada">@ada</HoverCardTrigger>
      <HoverCardContent>
        <Stack direction="row" gap={3}>
          <Avatar>
            <AvatarFallback>AL</AvatarFallback>
          </Avatar>
          <div>
            <strong>Ada Lovelace</strong>
            <p style={{ margin: "var(--sunset-space-1) 0 0" }}>Wrote the first published algorithm.</p>
          </div>
        </Stack>
      </HoverCardContent>
    </HoverCard>
  )
}
```

#### HoverCard

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `closeDelay?` | `number` | — | — |
| `defaultOpen?` | `boolean` | — | — |
| `onOpenChange?` | `(open: boolean) => void` | — | — |
| `open?` | `boolean` | — | — |
| `openDelay?` | `number` | — | — |

#### HoverCardContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `onEscapeKeyDown?` | `(event: KeyboardEvent) => void` | — | Event handler called when the escape key is down. Can be prevented. |
| `onFocusOutside?` | `(event: FocusOutsideEvent) => void` | — | Event handler called when the focus moves outside of the `HoverCard`. Can be prevented. |
| `onInteractOutside?` | `(event: FocusOutsideEvent \| PointerDownOutsideEvent) => void` | — | Event handler called when an interaction happens outside the `HoverCard`. Specifically, when a `pointerdown` event happens outside or focus moves outside of it. Can be prevented. |
| `onPointerDownOutside?` | `(event: PointerDownOutsideEvent) => void` | — | Event handler called when the a `pointerdown` event happens outside of the `HoverCard`. Can be prevented. |
| `align?` | `"center" \| "end" \| "start"` | — | — |
| `alignOffset?` | `number` | — | — |
| `arrowPadding?` | `number` | — | — |
| `avoidCollisions?` | `boolean` | — | — |
| `collisionBoundary?` | `Element \| Boundary[]` | — | — |
| `collisionPadding?` | `number \| Partial<Record<"bottom" \| "left" \| "right" \| "top", number>>` | — | — |
| `hideWhenDetached?` | `boolean` | — | — |
| `side?` | `"bottom" \| "left" \| "right" \| "top"` | — | — |
| `sideOffset?` | `number` | — | — |
| `sticky?` | `"always" \| "partial"` | — | — |
| `updatePositionStrategy?` | `"always" \| "optimized"` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### HoverCardTrigger

Documented exception to decision 4 ("triggers accept children only") — do not seal this the way Dialog/Popover/Sheet/Tooltip/DropdownMenu/ AlertDialog/Drawer triggers were sealed. Those are all *clickable controls* — the risk decision 4 guards against is a consumer using `asChild` to make an arbitrary, unstyled element clickable-as-trigger, bypassing the "no styling API" boundary. HoverCardTrigger is a *passive* trigger (hover, not click) over existing content — a username, an avatar, a piece of text a consumer already renders for its own reasons — not a control being constructed. There is nothing to construct here for `asChild` to bypass. Keeps `className`/`style`/`asChild` structurally (via `React.ComponentProps`, not `Sealed<...>`) on purpose. See ContextMenuTrigger for the same reasoning, and CONTRIBUTING.md.

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Menubar

A row of menus, like an application's menu bar.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Menubar, MenubarCheckboxItem, MenubarContent, MenubarGroup, MenubarItem, MenubarLabel, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `MenubarContent` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** `menubar` of `menuitem` triggers, each opening a `menu`.
- **Keyboard:** ArrowLeft/ArrowRight move between menus; ArrowDown or Enter opens one; then as a menu; Escape returns to its trigger.

## Default

Arrow keys move between menus.

```tsx
import { Menubar, MenubarContent, MenubarItem, MenubarMenu, MenubarSeparator, MenubarShortcut, MenubarTrigger } from "@coditas-ai/sunset-ui"

export default function MenubarDefault() {
  return (
    <Menubar>
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>
            New tab <MenubarShortcut>⌘T</MenubarShortcut>
          </MenubarItem>
          <MenubarItem>New window</MenubarItem>
          <MenubarSeparator />
          <MenubarItem>Print</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>Edit</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>Undo</MenubarItem>
          <MenubarItem>Redo</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  )
}
```

#### Menubar

| Prop | Type | Default | Description |
|---|---|---|---|
| `defaultValue?` | `string` | — | — |
| `dir?` | `Direction` | — | — |
| `loop?` | `boolean` | — | — |
| `onValueChange?` | `(value: string) => void` | — | — |
| `value?` | `string` | — | — |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MenubarCheckboxItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | — | Indent the item to line up with items that have a leading icon. |
| `checked?` | `CheckedState` | — | — |
| `disabled?` | `boolean` | — | — |
| `onCheckedChange?` | `(checked: boolean) => void` | — | — |
| `onSelect?` | `(event: Event) => void` | — | — |
| `textValue?` | `string` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MenubarContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `loop?` | `boolean` | — | Whether keyboard navigation should loop around |
| `onCloseAutoFocus?` | `(event: Event) => void` | — | Event handler called when auto-focusing on close. Can be prevented. |
| `onEscapeKeyDown?` | `(event: KeyboardEvent) => void` | — | — |
| `onFocusOutside?` | `(event: FocusOutsideEvent) => void` | — | — |
| `onInteractOutside?` | `(event: FocusOutsideEvent \| PointerDownOutsideEvent) => void` | — | — |
| `onPointerDownOutside?` | `(event: PointerDownOutsideEvent) => void` | — | — |
| `align?` | `"center" \| "end" \| "start"` | — | — |
| `alignOffset?` | `number` | — | — |
| `arrowPadding?` | `number` | — | — |
| `avoidCollisions?` | `boolean` | — | — |
| `collisionBoundary?` | `Element \| Boundary[]` | — | — |
| `collisionPadding?` | `number \| Partial<Record<"bottom" \| "left" \| "right" \| "top", number>>` | — | — |
| `hideWhenDetached?` | `boolean` | — | — |
| `side?` | `"bottom" \| "left" \| "right" \| "top"` | — | — |
| `sideOffset?` | `number` | — | — |
| `sticky?` | `"always" \| "partial"` | — | — |
| `updatePositionStrategy?` | `"always" \| "optimized"` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MenubarGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MenubarItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | — | Indent the item to line up with items that have a leading icon. |
| `variant?` | `"default" \| "destructive"` | `"default"` | `destructive` colours the item for dangerous actions (e.g. Delete). |
| `disabled?` | `boolean` | — | — |
| `onSelect?` | `(event: Event) => void` | — | — |
| `textValue?` | `string` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MenubarLabel

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | — | Indent the label to line up with items that have a leading icon. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MenubarMenu

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `value?` | `string` | — | — |

#### MenubarRadioGroup

| Prop | Type | Default | Description |
|---|---|---|---|
| `onValueChange?` | `(value: string) => void` | — | — |
| `value?` | `string` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MenubarRadioItem

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | — | Indent the item to line up with items that have a leading icon. |
| `disabled?` | `boolean` | — | — |
| `onSelect?` | `(event: Event) => void` | — | — |
| `textValue?` | `string` | — | — |
| `value` | `string` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MenubarSeparator

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MenubarShortcut

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MenubarSub

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `defaultOpen?` | `boolean` | — | — |
| `onOpenChange?` | `(open: boolean) => void` | — | — |
| `open?` | `boolean` | — | — |

#### MenubarSubContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `align?` | `AlignSubContent` | `start` | Controls the direction the subcontent appears from its anchor menu item |
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `loop?` | `boolean` | — | Whether keyboard navigation should loop around |
| `onEscapeKeyDown?` | `(event: KeyboardEvent) => void` | — | — |
| `onFocusOutside?` | `(event: FocusOutsideEvent) => void` | — | — |
| `onInteractOutside?` | `(event: FocusOutsideEvent \| PointerDownOutsideEvent) => void` | — | — |
| `onPointerDownOutside?` | `(event: PointerDownOutsideEvent) => void` | — | — |
| `alignOffset?` | `number` | — | — |
| `arrowPadding?` | `number` | — | — |
| `avoidCollisions?` | `boolean` | — | — |
| `collisionBoundary?` | `Element \| Boundary[]` | — | — |
| `collisionPadding?` | `number \| Partial<Record<"bottom" \| "left" \| "right" \| "top", number>>` | — | — |
| `hideWhenDetached?` | `boolean` | — | — |
| `sideOffset?` | `number` | — | — |
| `sticky?` | `"always" \| "partial"` | — | — |
| `updatePositionStrategy?` | `"always" \| "optimized"` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MenubarSubTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| `inset?` | `boolean` | — | Indent the item to line up with items that have a leading icon. |
| `disabled?` | `boolean` | — | — |
| `textValue?` | `string` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### MenubarTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |


# Popover

Rich content in a floating panel next to its trigger.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Popover, PopoverAnchor, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `PopoverContent` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** `dialog` (non-modal), tied to its trigger with `aria-expanded` and `aria-controls`.
- **Keyboard:** Enter or Space on the trigger opens; Tab moves inside; Escape closes and returns focus.

## Default

Opens on click and closes on an outside click or Escape.

```tsx
import { Button, Input, Label, Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from "@coditas-ai/sunset-ui"

export default function PopoverDefault() {
  return (
    <Popover>
      <PopoverTrigger>
        <Button variant="secondary">Dimensions</Button>
      </PopoverTrigger>
      <PopoverContent>
        <PopoverHeader>
          <PopoverTitle>Dimensions</PopoverTitle>
          <PopoverDescription>Set the layer&apos;s size.</PopoverDescription>
        </PopoverHeader>
        <div style={{ display: "grid", gridTemplateColumns: "5rem 1fr", alignItems: "center", gap: "var(--sunset-space-2)" }}>
          <Label htmlFor="pw">Width</Label>
          <Input id="pw" defaultValue="100%" />
        </div>
      </PopoverContent>
    </Popover>
  )
}
```

#### Popover

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `defaultOpen?` | `boolean` | — | — |
| `modal?` | `boolean` | — | — |
| `onOpenChange?` | `(open: boolean) => void` | — | — |
| `open?` | `boolean` | — | — |

#### PopoverAnchor

| Prop | Type | Default | Description |
|---|---|---|---|
| `virtualRef?` | `RefObject<Measurable \| null>` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### PopoverContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `flush?` | `boolean` | `false` | No inner padding or gap, so a header, a scrolling list and a footer sit edge to edge (a notification panel), and no taller than the room between the trigger and the screen's edge: give the list `min-height: 0` and `overflow-y: auto` (or a ScrollArea) so it scrolls. |
| `size?` | `"default" \| "lg" \| "md"` | `"default"` | Width: `default` 288px, `md` 360px, `lg` 420px (a notification panel); never wider than the screen less 16px a side. |
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `onCloseAutoFocus?` | `(event: Event) => void` | — | Event handler called when auto-focusing on close. Can be prevented. |
| `onOpenAutoFocus?` | `(event: Event) => void` | — | Event handler called when auto-focusing on open. Can be prevented. |
| `deferPointerDownOutside?` | `boolean` | — | When `true`, a `'pointerdown'` event outside of the layered element will wait for the interaction's click event before dispatching, allowing third-party code to stop propagation of later events and cancel dismissal. |
| `onEscapeKeyDown?` | `(event: KeyboardEvent) => void` | — | Event handler called when the escape key is down. Can be prevented. |
| `onFocusOutside?` | `(event: FocusOutsideEvent) => void` | — | Event handler called when the focus moves outside of the `DismissableLayer`. Can be prevented. |
| `onInteractOutside?` | `(event: FocusOutsideEvent \| PointerDownOutsideEvent) => void` | — | Event handler called when an interaction happens outside the `DismissableLayer`. Specifically, when a `pointerdown` event happens outside or focus moves outside of it. Can be prevented. |
| `onPointerDownOutside?` | `(event: PointerDownOutsideEvent) => void` | — | Event handler called when the a `pointerdown` event happens outside of the `DismissableLayer`. Can be prevented. |
| `align?` | `"center" \| "end" \| "start"` | — | — |
| `alignOffset?` | `number` | — | — |
| `arrowPadding?` | `number` | — | — |
| `avoidCollisions?` | `boolean` | — | — |
| `collisionBoundary?` | `Element \| Boundary[]` | — | — |
| `collisionPadding?` | `number \| Partial<Record<"bottom" \| "left" \| "right" \| "top", number>>` | — | — |
| `hideWhenDetached?` | `boolean` | — | — |
| `side?` | `"bottom" \| "left" \| "right" \| "top"` | — | — |
| `sideOffset?` | `number` | — | — |
| `sticky?` | `"always" \| "partial"` | — | — |
| `updatePositionStrategy?` | `"always" \| "optimized"` | — | — |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### PopoverDescription

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### PopoverHeader

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### PopoverTitle

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### PopoverTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Size

`size` on PopoverContent: `default` 288px, `md` 360px, `lg` 420px (a notification panel). It is never wider than the screen less 16px a side.

```tsx
import { Button, Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from "@coditas-ai/sunset-ui"

export default function PopoverSize() {
  return (
    <Popover>
      <PopoverTrigger>
        <Button variant="secondary">Notifications</Button>
      </PopoverTrigger>
      <PopoverContent size="lg" align="end">
        <PopoverHeader>
          <PopoverTitle>Notifications</PopoverTitle>
          <PopoverDescription>Three new since yesterday: an approval, a comment and a mention.</PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  )
}
```

## Flush

`flush` on PopoverContent drops the inner padding and gap, so a header, a scrolling list and a footer sit edge to edge, and caps its height to the room between the trigger and the screen's edge. Give the list `min-height: 0` and `overflow-y: auto` so it scrolls inside.

```tsx
import { Button, Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@coditas-ai/sunset-ui"

const NOTIFICATIONS = [
  "Asha approved your leave request",
  "Dev commented on the Q4 plan",
  "Meera mentioned you in Hiring sync",
  "Your expense report was paid",
  "Ravi added you to Project Atlas",
  "The design review moved to 3 pm",
  "Priya shared the onboarding checklist",
  "Two new candidates applied for Frontend",
]

export default function PopoverFlush() {
  return (
    <Popover>
      <PopoverTrigger>
        <Button variant="secondary">Notifications</Button>
      </PopoverTrigger>
      <PopoverContent flush size="lg" align="end">
        <div style={{ padding: "var(--sunset-space-3) var(--sunset-space-4)", borderBottom: "1px solid var(--sunset-border)" }}>
          <PopoverTitle>Notifications</PopoverTitle>
        </div>
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
          {NOTIFICATIONS.map((text) => (
            <div key={text} style={{ padding: "var(--sunset-space-3) var(--sunset-space-4)", borderBottom: "1px solid var(--sunset-border)" }}>
              {text}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", padding: "var(--sunset-space-2) var(--sunset-space-3)" }}>
          <Button variant="ghost" size="small">Mark all as read</Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
```


# Sheet

A panel that slides in from an edge of the screen.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Sheet, SheetBody, SheetClose, SheetContent, SheetDescription, SheetFooter, … } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `SheetContent` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** `dialog` with `aria-modal`, named by its title and described by its description.
- **Keyboard:** Focus moves inside on open and stays there (Tab and Shift+Tab cycle); Escape closes; focus returns to the trigger.
- **Notes:** Always give it a title (visually hidden if it must be); the rest of the page is hidden from screen readers while it is open.

## Default

`side` picks the edge it slides in from. Use a side Sheet (a drawer) for the detail of a list row while the list stays in view; a long or multi-section form; filters and settings; or a side task while the user reads the page. Otherwise use a Dialog: see [Dialog or drawer](/docs/dialog-or-drawer). Never open a drawer on a drawer; a dialog on a drawer ("Discard changes?") is allowed.

```tsx
import { Button, Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger, Stack } from "@coditas-ai/sunset-ui"

export default function SheetDefault() {
  return (
    <Stack direction="row" gap={2}>
      {(["left", "right", "top", "bottom"] as const).map((side) => (
        <Sheet key={side}>
          <SheetTrigger>
            <Button variant="secondary">{side}</Button>
          </SheetTrigger>
          <SheetContent side={side}>
            <SheetHeader>
              <SheetTitle>From the {side}</SheetTitle>
              <SheetDescription>A sheet slides in from any edge.</SheetDescription>
            </SheetHeader>
            <SheetFooter>
              <SheetClose>
                <Button variant="secondary">Close</Button>
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      ))}
    </Stack>
  )
}
```

#### Sheet

| Prop | Type | Default | Description |
|---|---|---|---|
| `confirmDiscard?` | `boolean` | `false` | Ask "Discard changes?" before the sheet closes after the user has changed anything inside it, as Dialog's `confirmDiscard` does (VENDR-G044). |
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `defaultOpen?` | `boolean` | — | — |
| `modal?` | `boolean` | — | — |
| `onOpenChange?` | `(open: boolean) => void` | — | — |
| `open?` | `boolean` | — | — |

#### SheetBody

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SheetClose

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SheetContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `showCloseButton?` | `boolean` | `true` | Show an × button in the top-right corner that closes the sheet. |
| `side?` | `"bottom" \| "left" \| "right" \| "top"` | `"right"` | Which edge the sheet slides in from. `left`/`right` sheets are full height; `top`/`bottom` are full width. |
| `size?` | `"2xl" \| "3xl" \| "default" \| "full" \| "lg" \| "sm" \| "xl"` | `"default"` | Max width of a left/right sheet (top/bottom are always full-width): sm 360px, default 384px, lg 512px, xl 576px, 2xl 768px, 3xl 960px, or full. |
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `onCloseAutoFocus?` | `(event: Event) => void` | — | Event handler called when auto-focusing on close. Can be prevented. |
| `onOpenAutoFocus?` | `(event: Event) => void` | — | Event handler called when auto-focusing on open. Can be prevented. |
| `deferPointerDownOutside?` | `boolean` | — | When `true`, a `'pointerdown'` event outside of the layered element will wait for the interaction's click event before dispatching, allowing third-party code to stop propagation of later events and cancel dismissal. |
| `onEscapeKeyDown?` | `(event: KeyboardEvent) => void` | — | Event handler called when the escape key is down. Can be prevented. |
| `onFocusOutside?` | `(event: FocusOutsideEvent) => void` | — | Event handler called when the focus moves outside of the `DismissableLayer`. Can be prevented. |
| `onInteractOutside?` | `(event: FocusOutsideEvent \| PointerDownOutsideEvent) => void` | — | Event handler called when an interaction happens outside the `DismissableLayer`. Specifically, when a `pointerdown` event happens outside or focus moves outside of it. Can be prevented. |
| `onPointerDownOutside?` | `(event: PointerDownOutsideEvent) => void` | — | Event handler called when the a `pointerdown` event happens outside of the `DismissableLayer`. Can be prevented. |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SheetDescription

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SheetFooter

| Prop | Type | Default | Description |
|---|---|---|---|
| `layout?` | `"column" \| "row"` | `"column"` | `column` stacks the buttons full width; `row` puts them side by side at the end (Cancel, then Save). |
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SheetHeader

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SheetTitle

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 278 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### SheetTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Size

`size` sets the width of a left or right sheet: `sm` (360px), `default` (384px), `lg` (512px), `xl` (576px), `2xl` (768px), `3xl` (960px) or `full`.

```tsx
import { Button, Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger, Stack } from "@coditas-ai/sunset-ui"

export default function SheetSize() {
  return (
    <Stack direction="row" justify="center" wrap gap={2}>
      {(["sm", "default", "lg", "xl", "2xl", "3xl", "full"] as const).map((size) => (
        <Sheet key={size}>
          <SheetTrigger>
            <Button variant="secondary">{size}</Button>
          </SheetTrigger>
          <SheetContent side="right" size={size}>
            <SheetHeader>
              <SheetTitle>size=&quot;{size}&quot;</SheetTitle>
              <SheetDescription>The width of a left or right sheet.</SheetDescription>
            </SheetHeader>
          </SheetContent>
        </Sheet>
      ))}
    </Stack>
  )
}
```

## Footer buttons in a row

`layout="row"` on SheetFooter puts its buttons side by side at the end (Cancel, then the action) instead of stacked full width.

```tsx
import { Button, Sheet, SheetBody, SheetClose, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@coditas-ai/sunset-ui"

export default function SheetFooterRow() {
  return (
    <Sheet>
      <SheetTrigger>
        <Button variant="secondary">Filters</Button>
      </SheetTrigger>
      <SheetContent size="sm">
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
        </SheetHeader>
        <SheetBody>Status, owner and dates.</SheetBody>
        <SheetFooter layout="row">
          <SheetClose>
            <Button variant="secondary">Cancel</Button>
          </SheetClose>
          <Button>Apply</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
```

## Scrolling body

SheetBody takes the space between the header and footer and scrolls when its content is long.

```tsx
import { Button, Sheet, SheetBody, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@coditas-ai/sunset-ui"

export default function SheetBodyPreview() {
  return (
    <Sheet>
      <SheetTrigger>
        <Button variant="secondary">Open</Button>
      </SheetTrigger>
      <SheetContent size="2xl">
        <SheetHeader>
          <SheetTitle>Long content</SheetTitle>
          <SheetDescription>Header and footer stay put; the body scrolls.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          {Array.from({ length: 30 }, (_, i) => (
            <p key={i} style={{ margin: "0 0 var(--sunset-space-3)" }}>Paragraph {i + 1}</p>
          ))}
        </SheetBody>
        <SheetFooter>
          <SheetClose>
            <Button variant="secondary">Close</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
```


# Tooltip

A short label that appears on hover or focus.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).
- `TooltipContent` renders into a portal: SunsetProvider's own container, so its theme and styles apply. Outside SunsetProvider, this throws in development.

## Accessibility

- **Roles:** `tooltip`, referenced by the trigger's `aria-describedby`.
- **Keyboard:** Shows on focus and hover; Escape hides it.
- **Notes:** A disabled trigger is wrapped so the tooltip still opens from the keyboard.

## Default

SunsetProvider already provides the TooltipProvider it needs. Outside one (an app's own unit tests), Tooltip brings its own.

```tsx
import { PlusIcon } from "@phosphor-icons/react/ssr"
import { Button, Kbd, Tooltip, TooltipContent, TooltipTrigger } from "@coditas-ai/sunset-ui"

export default function TooltipDefault() {
  return (
    <Tooltip>
      <TooltipTrigger>
        <Button variant="secondary" square aria-label="Add to library">
          <PlusIcon />
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        Add to library <Kbd>A</Kbd>
      </TooltipContent>
    </Tooltip>
  )
}
```

#### Tooltip

| Prop | Type | Default | Description |
|---|---|---|---|
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | — |
| `defaultOpen?` | `boolean` | — | — |
| `delayDuration?` | `number` | — | The duration from when the pointer enters the trigger until the tooltip gets opened. This will override the prop with the same name passed to Provider. |
| `disableHoverableContent?` | `boolean` | — | When `true`, trying to hover the content will result in the tooltip closing as the pointer leaves the trigger. |
| `onOpenChange?` | `(open: boolean) => void` | — | — |
| `open?` | `boolean` | — | — |

#### TooltipContent

| Prop | Type | Default | Description |
|---|---|---|---|
| `size?` | `"default" \| "lg"` | `"default"` | `default` is up to 320px wide; `lg` is up to 480px and at most 320px tall, scrolling inside, for a long comment or a list. Either way long words and addresses wrap and line breaks in the text are kept. |
| `variant?` | `"default" \| "light"` | `"default"` | `default` is a dark bubble (the page's text colour). `light` is a tinted bubble with the page's text colour, a soft shadow and a thin outline, for longer or quieter notes; it keeps its contrast in dark mode. |
| `aria-label?` | `string` | — | A more descriptive label for accessibility purpose |
| `forceMount?` | `true` | — | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `onEscapeKeyDown?` | `(event: KeyboardEvent) => void` | — | Event handler called when the escape key is down. Can be prevented. |
| `onPointerDownOutside?` | `(event: PointerDownOutsideEvent) => void` | — | Event handler called when the a `pointerdown` event happens outside of the `Tooltip`. Can be prevented. |
| `align?` | `"center" \| "end" \| "start"` | — | — |
| `alignOffset?` | `number` | — | — |
| `arrowPadding?` | `number` | — | — |
| `avoidCollisions?` | `boolean` | — | — |
| `collisionBoundary?` | `Element \| Boundary[]` | — | — |
| `collisionPadding?` | `number \| Partial<Record<"bottom" \| "left" \| "right" \| "top", number>>` | — | — |
| `hideWhenDetached?` | `boolean` | — | — |
| `side?` | `"bottom" \| "left" \| "right" \| "top"` | — | — |
| `sideOffset?` | `number` | — | — |
| `sticky?` | `"always" \| "partial"` | — | — |
| `updatePositionStrategy?` | `"always" \| "optimized"` | — | — |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TooltipProvider

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` | `ReactNode` | — | — |
| `delayDuration?` | `number` | — | The duration from when the pointer enters the trigger until the tooltip gets opened. |
| `disableHoverableContent?` | `boolean` | — | When `true`, trying to hover the content will result in the tooltip closing as the pointer leaves the trigger. |
| `skipDelayDuration?` | `number` | — | How much time a user has to enter another trigger without incurring a delay again. |

#### TooltipTrigger

| Prop | Type | Default | Description |
|---|---|---|---|
| `merge?` | `boolean` | `false` | Put the tooltip on the one child itself, whatever it is (an icon, text, a table cell's content, your own button), instead of wrapping a child that isn't a Sunset control in a button of its own. No extra element, role or tab stop. The child must take a ref and its props, and for keyboard users it should be focusable. |
| … | | | Plus 288 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## On any element

`merge` on TooltipTrigger puts the tooltip on its one child, whatever it is: truncated text in a table cell, an icon, your own button. No button is added around it, so the cell keeps its role and gains no tab stop of its own. Make the child focusable (`tabIndex={0}`) if keyboard users need the tooltip.

```tsx
import { Tooltip, TooltipContent, TooltipTrigger } from "@coditas-ai/sunset-ui"

export default function TooltipMerge() {
  return (
    <Tooltip>
      <TooltipTrigger merge>
        <span tabIndex={0} style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          Quarterly revenue by region and channel
        </span>
      </TooltipTrigger>
      <TooltipContent>Quarterly revenue by region and channel</TooltipContent>
    </Tooltip>
  )
}
```

## On a disabled button

A disabled Button can't be hovered or focused, so TooltipTrigger wraps it in a focusable element of its own: the tooltip that says why it's disabled still opens.

```tsx
import { Button, Tooltip, TooltipContent, TooltipTrigger } from "@coditas-ai/sunset-ui"

export default function TooltipDisabled() {
  return (
    <Tooltip>
      <TooltipTrigger>
        <Button disabled>Publish</Button>
      </TooltipTrigger>
      <TooltipContent>Add a title first</TooltipContent>
    </Tooltip>
  )
}
```

## Long content

`size="lg"` on TooltipContent is up to 480px wide and 320px tall, scrolling inside, for a long comment or a list. Every tooltip wraps long words and addresses and keeps line breaks in its text.

```tsx
import { Button, Tooltip, TooltipContent, TooltipTrigger } from "@coditas-ai/sunset-ui"

export default function TooltipSize() {
  return (
    <Tooltip>
      <TooltipTrigger>
        <Button variant="secondary">Reviewer comment</Button>
      </TooltipTrigger>
      <TooltipContent size="lg">
        {"Strong quarter: shipped the billing rewrite on time.\nAsk: pair more with the new joiners.\nEmail: priya.sharma.engineering-lead@northwind.example"}
      </TooltipContent>
    </Tooltip>
  )
}
```

## Light

`variant="light"` on TooltipContent is a tinted bubble with the page's text colour, a soft shadow and a thin outline, for quieter or longer notes. It keeps its contrast in dark mode. Works with either `size`.

```tsx
import { Button, Tooltip, TooltipContent, TooltipTrigger } from "@coditas-ai/sunset-ui"

export default function TooltipLight() {
  return (
    <Tooltip>
      <TooltipTrigger>
        <Button variant="secondary">Finding details</Button>
      </TooltipTrigger>
      <TooltipContent variant="light" size="lg">
        {"The vendor's tax certificate expired on 30 November.\nUpload a renewed one before the next invoice run."}
      </TooltipContent>
    </Tooltip>
  )
}
```


# CalendarCard

A calendar in a card: a month grid with event dots and the selected day's events, or today's agenda.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { CalendarCard, CalendarAction, CalendarEvent } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A card with a heading and a list of events.
- **Keyboard:** Tab moves through its links and buttons.

## Full

A month grid with up to three dots on each day that has events, and the selected day's events under it, in time order. Today is outlined; picking a day calls `onChange` with `"YYYY-MM-DD"`; clicking an event calls `onAction`. `today` sets the day that counts as today: pass one in docs and tests so the card never changes. Events are `{ id, title, date, time?, location? }`; one without a `time` is all day.

```tsx
"use client"

import { CalendarCard, createMockSource } from "@coditas-ai/sunset-ui"

const source = createMockSource(
  [
    { id: "1", title: "Pipeline review", date: "2026-11-18", time: "10:00", location: "Room 2" },
    { id: "2", title: "Call with Asha", date: "2026-11-18", time: "15:30" },
    { id: "3", title: "Contract renewal due", date: "2026-11-18" },
    { id: "4", title: "Quarterly demo", date: "2026-11-20", time: "11:00" },
    { id: "5", title: "Team lunch", date: "2026-11-25", time: "13:00" },
  ],
  { delay: 0 }
)

export default function CalendarCardDefault() {
  return (
    <CalendarCard source={source} today="2026-11-18" />
  )
}
```

#### CalendarCard

A calendar in a card. `full` is a month grid with a dot on each day that has events and the selected day's events under it; `compact` is today's agenda. It loads its own events from `source`.

| Prop | Type | Default | Description |
|---|---|---|---|
| `onAction?` | `(action: CalendarAction) => void` | — | Called when an event is clicked: `{ type: "open", event }`. |
| `onChange?` | `(date: string) => void` | — | Called with the day (`"YYYY-MM-DD"`) when a day is picked in the month grid. |
| `range?` | `{ from: string; to: string; }` | `none` | Days to tint in the month grid, such as a trip or a sprint: `{ from: "2026-12-07", to: "2026-12-11" }`, both included. |
| `refreshable?` | `boolean` | `false` | A refresh button in the header that loads the events from `source` again. |
| `size?` | `"compact" \| "full"` | `"full"` | `full` is the month grid and the selected day's events. `compact` is today's agenda only, with no grid and no month arrows. |
| `source` | `WidgetSource<CalendarEvent[]>` | — | Where the events come from. Use `createMockSource` for docs and tests. |
| `title?` | `string` | `"Calendar"` | The card's heading. |
| `today?` | `string` | — | The day that counts as today, as `"YYYY-MM-DD"`. Pass one in docs and tests so the card never changes. Default: the browser's date. |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### CalendarAction

What CalendarCard reports through `onAction`.

```ts
{ type: "open"; event: CalendarEvent; }
```

#### CalendarEvent

One event on a day.

```ts
{ id: string; title: string; date: string; time?: string | undefined; location?: string | undefined; }
```

## Compact

`compact` is today's agenda only: no grid, no month arrows.

```tsx
"use client"

import { CalendarCard, createMockSource } from "@coditas-ai/sunset-ui"

const source = createMockSource(
  [
    { id: "1", title: "Pipeline review", date: "2026-11-18", time: "10:00", location: "Room 2" },
    { id: "2", title: "Call with Asha", date: "2026-11-18", time: "15:30" },
    { id: "4", title: "Quarterly demo", date: "2026-11-20", time: "11:00" },
  ],
  { delay: 0 }
)

export default function CalendarCardCompact() {
  return (
    <CalendarCard size="compact" source={source} today="2026-11-18" />
  )
}
```

## States

Loading while `load()` is pending, empty when there are no events, and an error with Try again when `load()` rejects.

```tsx
"use client"

import { CalendarCard, createMockSource } from "@coditas-ai/sunset-ui"

const loading = createMockSource([], { delay: Infinity })
const empty = createMockSource([], { delay: 0 })
const failing = createMockSource([], { delay: 0, fail: true })

export default function CalendarCardStates() {
  return (
    <>
      <CalendarCard size="compact" title="Loading" source={loading} today="2026-11-18" />
      <CalendarCard size="compact" title="Empty" source={empty} today="2026-11-18" />
      <CalendarCard size="compact" title="Error" source={failing} today="2026-11-18" />
    </>
  )
}
```

## Refresh and a range

`refreshable` adds a refresh button to the header that loads the events from `source` again. `range` tints a run of days in the month grid, such as a sprint or a trip: `{ from, to }`, both included.

```tsx
"use client"

import { CalendarCard, createMockSource } from "@coditas-ai/sunset-ui"

const source = createMockSource(
  [
    { id: "1", title: "Sprint planning", date: "2026-11-16", time: "10:00" },
    { id: "2", title: "Demo", date: "2026-11-20", time: "16:00" },
  ],
  { delay: 0 }
)

export default function CalendarCardRefresh() {
  return <CalendarCard source={source} today="2026-11-18" refreshable range={{ from: "2026-11-16", to: "2026-11-20" }} />
}
```


# ListRow

One row of a widget's list: a leading slot, a title and a meta line, and a trailing slot.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { ListRow } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A row, a button or link when clickable.
- **Keyboard:** Tab and Enter when clickable.

## Default

`leading` is a checkbox, an icon, an avatar or a time; `trailing` is a badge or an icon button. A row with `onClick` fills on hover and can be focused; `selected` keeps the fill. Put rows in an `ItemGroup`.

```tsx
"use client"

import { FileTextIcon } from "@phosphor-icons/react/ssr"
import { Badge, ItemGroup, ListRow } from "@coditas-ai/sunset-ui"

export default function ListRowDefault() {
  return (
    <ItemGroup gap="none">
      <ListRow leading={<FileTextIcon />} title="Q4 proposal.pdf" meta="Edited today" trailing={<Badge variant="success">Sent</Badge>} />
      <ListRow leading={<FileTextIcon />} title="Onboarding checklist.docx" meta="Edited yesterday" selected onClick={() => {}} />
      <ListRow leading={<FileTextIcon />} title="Pricing notes.md" meta="Edited 3 days ago" onClick={() => {}} />
    </ItemGroup>
  )
}
```

#### ListRow

One row of a list: a leading slot, a title with a line of meta under it, and a trailing slot. Todo, the calendar agenda and other widgets share it.

| Prop | Type | Default | Description |
|---|---|---|---|
| `hoverFill?` | `boolean` | `true` | A row with `onClick` fills with the accent colour on hover. `false` switches that off. |
| `href?` | `string` | `none` | Makes the row a link (an `<a>`), with the accent fill on hover (VENDR-G066). |
| `leading?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | Before the title: a checkbox, an icon, an avatar or a time. |
| `leadingChip?` | `boolean` | `false` | Puts `leading` (an icon) in a round muted chip, as in an activity feed. |
| `meta?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A smaller line under the title. |
| `selected?` | `boolean` | `false` | Marks the row as the chosen one: it keeps the accent fill. |
| `target?` | `string` | — | Where to open the link, such as `"_blank"`. Only with `href`. |
| `title` | `ReactNode` | — | The row's main text. |
| `trailing?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | After the title, at the end of the row: a badge or an icon button. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Icon chip

`leadingChip` puts the leading icon in a round 32px muted chip, as in an activity feed.

```tsx
import { BriefcaseIcon, CoffeeIcon } from "@phosphor-icons/react/ssr"
import { ItemGroup, ListRow } from "@coditas-ai/sunset-ui"

export default function ListRowChip() {
  return (
    <ItemGroup>
      <ListRow leadingChip leading={<BriefcaseIcon />} title="Acme Corp payroll" meta="Salary · Checking · 09:00" trailing="+$3,100.00" />
      <ListRow leadingChip leading={<CoffeeIcon />} title="Bean & Bloom" meta="Dining out · Credit card · 08:12" trailing="−$6.80" />
    </ItemGroup>
  )
}
```

## As a link

`href` makes the whole row a link, with the accent fill on hover; `target` opens it elsewhere.

```tsx
import { FileTextIcon } from "@phosphor-icons/react/ssr"
import { Badge, ItemGroup, ListRow } from "@coditas-ai/sunset-ui"

export default function ListRowLink() {
  return (
    <ItemGroup gap="none">
      <ListRow href="#invoice-1042" leading={<FileTextIcon />} leadingChip title="Invoice 1042" meta="Acme Corp · due 12 Dec" trailing={<Badge variant="warning">Due soon</Badge>} />
      <ListRow href="#invoice-1041" leading={<FileTextIcon />} leadingChip title="Invoice 1041" meta="Globex · paid 2 Dec" trailing={<Badge variant="success">Paid</Badge>} />
    </ItemGroup>
  )
}
```


# Todo

A to-do list in a card: add a task, check it off, delete it.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { Todo, TodoAction, TodoSource, TodoTask } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A card with a heading and a list of `checkbox`es, each named by its task.
- **Keyboard:** Tab moves between tasks; Space toggles.

## Full

`full` has the add field and a delete button on each task, and counts the tasks done. A change shows at once; if the source's mutator rejects, it is undone and a message appears. `createMockTodoSource` is a source for docs and tests.

```tsx
"use client"

import { Todo, createMockTodoSource } from "@coditas-ai/sunset-ui"

const source = createMockTodoSource(
  [
    { id: "1", title: "Send the quote to Asha", done: false },
    { id: "2", title: "Book the review room", done: true },
    { id: "3", title: "Update the pipeline", done: false },
  ],
  { delay: 0 }
)

export default function TodoDefault() {
  return (
    <Todo source={source} />
  )
}
```

#### Todo

A small to-do list in a card: add a task, check it off, delete it. It loads its own tasks from `source`.

| Prop | Type | Default | Description |
|---|---|---|---|
| `onAction?` | `(action: TodoAction) => void` | — | Called after a task is added, checked or unchecked, or deleted. |
| `onChange?` | `(tasks: TodoTask[]) => void` | — | Called with all the tasks after each change. |
| `size?` | `"compact" \| "full"` | `"full"` | `full` has the add field and a delete button on each task. `compact` shows the first five tasks, with check boxes only. |
| `source` | `TodoSource` | — | Where the tasks come from and where changes are saved. See `TodoSource`; `createMockTodoSource` is one for docs and tests. |
| `title?` | `string` | `"Tasks"` | The card's heading. |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### TodoAction

What Todo reports through `onAction`.

```ts
{ type: "add" | "remove" | "toggle"; task: TodoTask; }
```

#### TodoSource

Where Todo's tasks come from. Each mutator is optional: without one, that change is kept in the widget only. A mutator that rejects undoes the change.

```ts
WidgetSource<TodoTask[]> & { add?: ((title: string) => Promise<TodoTask>) | undefined; toggle?: ((id: string, done: boolean) => Promise<void>) | undefined; remove?: ((id: string) => Promise<void>) | undefined; }
```

#### TodoTask

One task.

```ts
{ id: string; title: string; done: boolean; }
```

#### createMockTodoSource

A Todo source that keeps its tasks in memory, for docs and tests.

```ts
(tasks: TodoTask[], options?: MockSourceOptions | undefined) => TodoSource
```

## Compact

`compact` shows the first five tasks with check boxes only: no add field and no delete.

```tsx
"use client"

import { Todo, createMockTodoSource } from "@coditas-ai/sunset-ui"

const source = createMockTodoSource(
  [
    { id: "1", title: "Send the quote to Asha", done: false },
    { id: "2", title: "Book the review room", done: true },
    { id: "3", title: "Update the pipeline", done: false },
  ],
  { delay: 0 }
)

export default function TodoCompact() {
  return (
    <Todo size="compact" source={source} />
  )
}
```

## States

Loading while `load()` is pending, empty when there are no tasks, and an error with Try again when `load()` rejects.

```tsx
"use client"

import { Todo, createMockTodoSource } from "@coditas-ai/sunset-ui"

const loading = createMockTodoSource([], { delay: Infinity })
const empty = createMockTodoSource([], { delay: 0 })
const failing = createMockTodoSource([], { delay: 0, fail: true })

export default function TodoStates() {
  return (
    <>
      <Todo size="compact" title="Loading" source={loading} />
      <Todo size="compact" title="Empty" source={empty} />
      <Todo size="compact" title="Error" source={failing} />
    </>
  )
}
```


# Widget source

How a widget gets its data: a `source` with an async `load()`, and a mock one for docs and tests.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { MockSourceOptions, WidgetSource } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** A widget's loading state (a Spinner and "Loading"), or its error or empty state with a Retry button.
- **Keyboard:** Tab reaches Retry; Enter runs it.

## Default

Every widget takes a `source`: an object whose `load()` returns the widget's data. It loads once, and again when the user picks Try again in the error state. A widget that changes data (Todo) adds its own optional mutators to its source. `createMockSource` answers from memory: `delay` sets how long it takes (`Infinity` keeps a widget loading) and `fail` makes `load` reject, so the error state shows. Every widget has the same four states (loading, empty, error, ready), a `size` of `full` or `compact`, and `onChange` and `onAction` events.

```tsx
"use client"

import { CalendarCard, createMockSource } from "@coditas-ai/sunset-ui"

const source = createMockSource(
  [
    { id: "1", title: "Pipeline review", date: "2026-11-18", time: "10:00", location: "Room 2" },
    { id: "2", title: "Call with Asha", date: "2026-11-18", time: "15:30" },
  ],
  { delay: 0 }
)

export default function WidgetSourceDefault() {
  return (
    <CalendarCard size="compact" source={source} today="2026-11-18" />
  )
}
```

#### MockSourceOptions

Options for a mock source.

```ts
{ delay?: number | undefined; fail?: boolean | undefined; }
```

#### WidgetSource

What a widget needs from your data: `load()` returns the widget's data. A widget may add mutators of its own (see its props).

```ts
{ load: () => Promise<T>; }
```

#### createMockSource

A source that answers from memory, for docs and tests.

```ts
<T>(data: T, { delay, fail }?: MockSourceOptions | undefined) => WidgetSource<T>
```


# AssistantPanel

A chat card docked beside the page: ask in plain text, get an answer with its steps and the records it came from.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { AssistantPanel, AssistantAnswer, AssistantCitation, AssistantOptions, AssistantPanelProps } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `complementary` (`aside`) named by its title; the conversation is a `log`, so a new answer is announced; Suggestions is a `menu`.
- **Keyboard:** Tab moves through the panel; in Suggestions ArrowDown/ArrowUp move (wrapping); Escape closes the panel, or only the topmost layer when a dialog or menu is open, and focus returns to what opened it.

## Default

Put it after your page content inside a flex row: opening it grows a 320px card beside the page, which narrows to make room. You hold `open` and give `onAsk` a function that returns an `AssistantAnswer` (`answer`, and optionally `steps`, `citations` and an `id`). It keeps the conversation and the draft while closed. This example answers after about two seconds, and its last suggestion fails to show the error line.

```tsx
"use client"

import * as React from "react"
import { AssistantPanel, Button, type AssistantAnswer } from "@coditas-ai/sunset-ui"

// Sample questions, answers and copy (from ORIO): replace them with your own.
const SUGGESTIONS = [
  "What is moving in the pipeline?",
  "Which deals are at risk this quarter?",
  "Which risks need me today?",
  "What did we promise customers this week?",
  "Generate a report from last 7 day's data",
]

// A sample stand-in for your API: it takes about two seconds, and the last suggestion fails, to show the error line.
const onAsk = (question: string, { signal }: { signal: AbortSignal }) =>
  new Promise<AssistantAnswer>((resolve, reject) => {
    const timer = setTimeout(() => {
      if (question === SUGGESTIONS[4]) return reject(new Error("The mock API failed on purpose"))
      resolve({
        id: question,
        answer: "Three deals are at risk this quarter.\nThe largest is Acme's renewal: no activity in 21 days.",
        steps: ["Read the 9 open deals in the pipeline.", "Kept the ones with no activity in 14 days.", "Sorted them by value."],
        citations: [
          { id: "1", type: "opp", label: "Acme renewal", snippet: "Closing in May, no activity in 21 days" },
          { id: "2", type: "contact", label: "Dana Lee", snippet: "Last contacted 3 weeks ago" },
        ],
      })
    }, 2000)
    signal.addEventListener("abort", () => {
      clearTimeout(timer)
      reject(new DOMException("Aborted", "AbortError"))
    })
  })

// The panel is a flex item beside the page, so the page narrows when it opens. The frame is a size container,
// so the panel takes the frame's height (on a real page it takes the window's).
export default function AssistantPanelDefault() {
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <div style={{ flex: 1, minWidth: 0, margin: "var(--sunset-space-2)", padding: "var(--sunset-space-6)", borderRadius: "0.75rem", background: "var(--sunset-background)" }}>
        <Button variant="secondary" size="small" aria-pressed={open} onClick={() => setOpen((o) => !o)}>
          Assistant
        </Button>
        <p>The page narrows to make room. Ask something, or pick a suggestion.</p>
      </div>
      <AssistantPanel
        open={open}
        onOpenChange={setOpen}
        onAsk={onAsk}
        suggestions={SUGGESTIONS}
        emptyTitle="Ask about anything in ORIO"
        emptyDescription="Read-only, and limited to what your role can see. Every answer links the records it came from."
        placeholder="Ask about any record…"
      />
    </>
  )
}
```

#### AssistantPanel

A chat card docked at the right of the page, beside the content. Opening it adds the card and the page shrinks to make room, instead of being covered. It keeps the whole conversation, and the unsent draft, while closed.

| Prop | Type | Default | Description |
|---|---|---|---|
| `defaultOpen?` | `boolean` | `false` | Whether it starts open, when `open` isn't controlled. |
| `emptyDescription?` | `string` | `none` | A line of help under the title when the conversation is empty. |
| `emptyTitle?` | `string` | `"Ask anything"` | The title under the orb when the conversation is empty. |
| `errorText?` | `string` | `"That did not come back. Ask again, or narrow the question."` | The assistant's turn when `onAsk` fails. |
| `onAsk` | `(question: string, context: { signal: AbortSignal; }) => Promise<AssistantAnswer>` | — | Gets the answer to a question. `signal` is aborted when the panel unmounts. A rejection, or an `answer` that is not a string, shows `errorText`. |
| `onOpenChange?` | `(open: boolean) => void` | — | Called with the new state when the panel's close button or Escape closes it. |
| `onRate?` | `(answerId: string \| undefined, rating: "down" \| "up" \| null) => void` | — | Called with the answer's `id` and `"up"`, `"down"` or `null` (cleared). Without it the rating is only shown on screen. |
| `open?` | `boolean` | — | Whether the panel is open. Pair with `onOpenChange`. |
| `placeholder?` | `string` | `"Ask anything…"` | The input's placeholder, also its accessible name. |
| `renderCitation?` | `(citation: AssistantCitation) => ReactNode` | — | How to draw a citation, for example with your router's link. Default: an `<a>` with the snippet as its title. |
| `suggestions?` | `string[]` | `none` | Questions offered as pills until the first one is picked, then as a "Suggestions" tab on the input. |
| `thinkingLines?` | `string[]` | — | The lines the thinking line steps through while an answer is on its way. Default: ThinkingLine's four lines. |
| … | | | Plus 277 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

#### AssistantAnswer

What `onAsk` returns.

| Prop | Type | Default | Description |
|---|---|---|---|
| `answer` | `string` | — | Plain text. `"\n"` starts a new paragraph. |
| `citations?` | `AssistantCitation[]` | — | The records the answer was read from, listed under it. |
| `steps?` | `string[]` | — | What was done to get the answer, in order. Empty or missing hides the steps card. |
| `id?` | `string` | — | Passed back to `onRate`. |

#### AssistantCitation

A record an answer was read from, shown as a link under the answer.

| Prop | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | — | — |
| `type` | `string` | — | What kind of record it is. Apps use it to pick the route for the link. |
| `label` | `string` | — | — |
| `snippet?` | `string` | — | Shown as the link's tooltip. |

#### AssistantOptions

What an `AssistantPanel` needs besides `open`. `SidebarProvider`'s `assistant` prop takes the same.

| Prop | Type | Default | Description |
|---|---|---|---|
| `onAsk` | `(question: string, context: { signal: AbortSignal; }) => Promise<AssistantAnswer>` | — | Gets the answer to a question. `signal` is aborted when the panel unmounts. A rejection, or an `answer` that is not a string, shows `errorText`. |
| `suggestions?` | `string[]` | `none` | Questions offered as pills until the first one is picked, then as a "Suggestions" tab on the input. |
| `emptyTitle?` | `string` | `"Ask anything"` | The title under the orb when the conversation is empty. |
| `emptyDescription?` | `string` | `none` | A line of help under the title when the conversation is empty. |
| `placeholder?` | `string` | `"Ask anything…"` | The input's placeholder, also its accessible name. |
| `title?` | `string` | `"Assistant"` | The heading, and the card's accessible name. |
| `thinkingLines?` | `string[]` | — | The lines the thinking line steps through while an answer is on its way. Default: ThinkingLine's four lines. |
| `errorText?` | `string` | `"That did not come back. Ask again, or narrow the question."` | The assistant's turn when `onAsk` fails. |
| `renderCitation?` | `(citation: AssistantCitation) => ReactNode` | — | How to draw a citation, for example with your router's link. Default: an `<a>` with the snippet as its title. |
| `onRate?` | `(answerId: string \| undefined, rating: "down" \| "up" \| null) => void` | — | Called with the answer's `id` and `"up"`, `"down"` or `null` (cleared). Without it the rating is only shown on screen. |

#### AssistantPanelProps

```ts
Sealed<Omit<DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "children">> & AssistantOptions & { open?: boolean | undefined; defaultOpen?: boolean | undefined; onOpenChange?: ((open: boolean) => void) | undefined; }
```

## In the app shell

The usual way: `assistant={{ onAsk, … }}` on `SidebarProvider` adds an "Assistant" button to the `TopBar` and docks the card after `SidebarInset`, with no other setup. Without `onAsk`, or with `assistant={false}`, there is no button and no card, and nothing else changes. It is not shown below 768px. With a `collapsible="icon"` sidebar and the window at 1440px or narrower, opening the card folds the sidebar to its rail (the fold is never saved) and closing it unfolds it; expanding the sidebar closes the card. Above 1440px neither affects the other. The window decides, not this frame: try it at 1440px and at 1920px.

```tsx
"use client"

import { FolderIcon, GearIcon, HouseIcon } from "@phosphor-icons/react/ssr"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Sidebar,
  SidebarBrand,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  TopBar,
  type AssistantAnswer,
} from "@coditas-ai/sunset-ui"

// Sample questions, answers and copy (from ORIO): replace them with your own.
const SUGGESTIONS = [
  "What is moving in the pipeline?",
  "Which deals are at risk this quarter?",
  "Which risks need me today?",
  "What did we promise customers this week?",
  "Generate a report from last 7 day's data",
]

// A sample stand-in for your API: about two seconds, and the last suggestion fails, to show the error line.
const onAsk = (question: string, { signal }: { signal: AbortSignal }) =>
  new Promise<AssistantAnswer>((resolve, reject) => {
    const timer = setTimeout(() => {
      if (question === SUGGESTIONS[4]) return reject(new Error("The mock API failed on purpose"))
      resolve({
        id: question,
        answer: "Three deals are at risk this quarter.\nThe largest is Acme's renewal: no activity in 21 days.",
        steps: ["Read the 9 open deals in the pipeline.", "Kept the ones with no activity in 14 days.", "Sorted them by value."],
        citations: [
          { id: "1", type: "opp", label: "Acme renewal", snippet: "Closing in May, no activity in 21 days" },
          { id: "2", type: "contact", label: "Dana Lee", snippet: "Last contacted 3 weeks ago" },
        ],
      })
    }, 2000)
    signal.addEventListener("abort", () => {
      clearTimeout(timer)
      reject(new DOMException("Aborted", "AbortError"))
    })
  })

// `assistant` on SidebarProvider adds the "Assistant" button to the TopBar and docks the card after SidebarInset.
// With the window at 1440px or narrower, opening it folds the sidebar to its rail and closing unfolds it.
// The frame is a size container, so the card takes the frame's height (on a real page, the window's).
export default function AssistantPanelShell() {
  return (
    <SidebarProvider
      assistant={{
        onAsk,
        suggestions: SUGGESTIONS,
        emptyTitle: "Ask about anything in ORIO",
        emptyDescription: "Read-only, and limited to what your role can see. Every answer links the records it came from.",
        placeholder: "Ask about any record…",
      }}
    >
      <Sidebar variant="inset" collapsible="icon">
        <SidebarHeader>
          <SidebarBrand name="ORIO" />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton href="#overview" isActive tooltip="Overview"><HouseIcon weight="duotone" /><span>Overview</span></SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton href="#deals" tooltip="Deals"><FolderIcon weight="duotone" /><span>Deals</span></SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton href="#settings" tooltip="Settings"><GearIcon weight="duotone" /><span>Settings</span></SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <TopBar
          breadcrumb={
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem><BreadcrumbPage>Overview</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          }
        />
        <div style={{ padding: "var(--sunset-space-6)" }}>
          <Card>
            <CardHeader>
              <CardTitle>Pipeline</CardTitle>
              <CardDescription>Open the assistant: the page narrows to make room.</CardDescription>
            </CardHeader>
            <CardContent>Nine open deals.</CardContent>
          </Card>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
```


# AuthSplit

A full-screen sign-in page: an animated brand wall beside a sign-in card.

> Sunset components can't be restyled: never pass `className`, `style`, `asChild` or `render` (types reject them; they're dropped at runtime).
> For layout, use the layout props or wrap the component in your own element.

```ts
import { AuthSplit } from "@coditas-ai/sunset-ui"
```

## Requirements

- Render inside `SunsetProvider` (once, around your app).

## Accessibility

- **Roles:** `main` with the card title as the page's `h1`; the brand wall is decorative.
- **Keyboard:** Tab moves through the form.

## Default

A wordmark, a headline and a line under it on the wall; a title, a description and the sign-in buttons in the card. Below 768px the wall is hidden and the card fills the screen (judged by the window, not this frame). The wall takes its colour from `--sunset-primary` and does not follow the theme: it always uses the light-theme values. The panel and the card follow the theme.

```tsx
import { ArrowRightIcon } from "@phosphor-icons/react/ssr"
import { AuthSplit, Button } from "@coditas-ai/sunset-ui"

// A real page is full-screen: the preview shows it at half size.
export default function AuthSplitDefault() {
  return (
    <div style={{ width: "80rem", height: "100vh", minHeight: "37.5rem", transform: "scale(0.5)", transformOrigin: "0 0" }}>
      <AuthSplit
        brand={<>Acme<b>Cloud</b><sup>™</sup></>}
        headline="Every deal, from first signal to final payment."
        subline="Accounts, deals and collections in one record, so sales and delivery work from the same numbers."
        title="Welcome back"
        description="Sign in with your company account."
      >
        <Button size="large">Continue with your account <ArrowRightIcon /></Button>
      </AuthSplit>
    </div>
  )
}
```

#### AuthSplit

A full-screen sign-in page in two halves: a brand wall at the left (an animated mesh behind your wordmark, a headline and a line under it) and a sign-in card at the right. Put the sign-in buttons in `children`; a spinner there makes the "signing you in" screen. Below 768px the brand wall is hidden and the card fills the screen. The wall takes its colour from `--sunset-auth-wall` (the theme's primary in lime, violet and outfit; near-black in the default) and its mesh from `--sunset-gradient-auth-mesh`.

| Prop | Type | Default | Description |
|---|---|---|---|
| `brand?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | The wordmark at the top left of the wall. `<b>` inside it is bolder; `<sup>` is a small ™ mark. A logo (`<img>` or `<svg>`, alone or before the name) shows 32px tall, in white if it uses `currentColor` (SLOTIFY-G024). |
| `children?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | — | The actions: buttons, or a spinner. |
| `description?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | A line under the title. It can hold inline markup: `<strong>` for an email or a role (MISA-G002). |
| `error?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `null` | A message shown as a destructive alert under the buttons. It can hold a link ("contact support"). |
| `errorTitle?` | `string` | `none` | A heading for the error alert ("Sign-in failed"). |
| `footer?` | `string \| number \| bigint \| boolean \| ReactElement<unknown, string \| JSXElementConstructor<any>> \| Iterable<ReactNode> \| ReactPortal \| Promise<...>` | `none` | Small text at the bottom of the card: copyright, the app version, help or terms (MISA-G001, SLOTIFY-G025, VENDR-G085). |
| `headline?` | `string` | `none` | The big line at the bottom left of the wall. |
| `subline?` | `string` | `none` | A line under the headline. |
| `title` | `string` | — | The card's title. |
| … | | | Plus 276 standard HTML and React attributes (`id`, `aria-*`, `data-*`, event handlers). |

## Error

`error` shows a destructive alert under the buttons. Without `brand`, `headline`, `subline` or `description`, the parts that are left close up with no empty gaps.

```tsx
import { AuthSplit, Button } from "@coditas-ai/sunset-ui"

// Only `title` and `error` are given: the wall is empty and the card has no description.
export default function AuthSplitError() {
  return (
    <div style={{ width: "80rem", height: "100vh", minHeight: "37.5rem", transform: "scale(0.5)", transformOrigin: "0 0" }}>
      <AuthSplit title="Sign in" error="This account has no invitation. Ask an administrator to invite you.">
        <Button size="large">Continue with your account</Button>
      </AuthSplit>
    </div>
  )
}
```

## Logo, footer and a richer error

A logo (`<img>` or `<svg>`) in `brand` shows 32px tall beside the name. `description` and `error` take inline markup: bold words, a link. `errorTitle` heads the error. `footer` is small text at the bottom of the card: copyright, version, help. With no `children` and no `error` (an access-denied card) the card ends at its description.

```tsx
import { AuthSplit, Button, Link } from "@coditas-ai/sunset-ui"

// A logo in the wordmark, a description with bold words, an error with a title and a link, and a footer.
export default function AuthSplitFooter() {
  return (
    <div style={{ width: "80rem", height: "100vh", minHeight: "37.5rem", transform: "scale(0.5)", transformOrigin: "0 0" }}>
      <AuthSplit
        brand={
          <>
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="currentColor" />
            </svg>
            Slotify
          </>
        }
        headline="Book interviews in minutes"
        title="Join Slotify"
        description={
          <>
            You were invited as <strong>panel@coditas.com</strong>.
          </>
        }
        errorTitle="Sign-in failed"
        error={
          <>
            This account isn&apos;t registered. <Link href="mailto:support@example.com">Contact support</Link>
          </>
        }
        footer="© Coditas 2026 · v4.2.0"
      >
        <Button size="large">Continue with your account</Button>
      </AuthSplit>
    </div>
  )
}
```

## Signing you in

The same frame for the screen after the redirect: a Spinner in `children` instead of buttons. It is an example, not a separate component.

```tsx
import { AuthSplit, Spinner } from "@coditas-ai/sunset-ui"

export default function AuthSplitCallback() {
  return (
    <div style={{ width: "80rem", height: "100vh", minHeight: "37.5rem", transform: "scale(0.5)", transformOrigin: "0 0" }}>
      <AuthSplit
        brand={<>Acme<b>Cloud</b><sup>™</sup></>}
        headline="Every deal, from first signal to final payment."
        title="Signing you in"
        description="This takes a moment."
      >
        <Spinner />
      </AuthSplit>
    </div>
  )
}
```

## Email and password

A sign-in form in `children`: a `<form>` with Fields for email and password and a full-width submit. Set `error` when the sign-in fails; it shows under the form. The title is the page's `h1` and the page is its `main` landmark.

```tsx
"use client"

import * as React from "react"
import { AuthSplit, Button, Field, FieldGroup, FieldLabel, Input } from "@coditas-ai/sunset-ui"

// An email and password form in the card: a plain <form> in `children`. A real page is full-screen:
// the preview shows it at half size.
export default function AuthSplitPassword() {
  const [error, setError] = React.useState<string | null>(null)
  return (
    <div style={{ width: "80rem", height: "100vh", minHeight: "37.5rem", transform: "scale(0.5)", transformOrigin: "0 0" }}>
      <AuthSplit
        brand={<>Acme<b>Cloud</b></>}
        headline="Every deal, from first signal to final payment."
        title="Sign in"
        description="Use your work email."
        error={error}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault()
            setError("That email and password don't match.")
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="auth-email">Email</FieldLabel>
              <Input id="auth-email" type="email" autoComplete="username" required />
            </Field>
            <Field>
              <FieldLabel htmlFor="auth-password">Password</FieldLabel>
              <Input id="auth-password" type="password" autoComplete="current-password" required />
            </Field>
            <Button type="submit" fullWidth>Sign in</Button>
          </FieldGroup>
        </form>
      </AuthSplit>
    </div>
  )
}
```
