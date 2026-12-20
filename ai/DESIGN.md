# Bazar Frost — design system

Source of truth for every colour, radius, shadow, blur and type size in the app. Mirrors the
**Bazar Frost** design system (claude.ai artifact) and the screens canvas «Bazar — все экраны».
Values live in `src/styles/tokens.css` (HSL triplets, light on `:root`, dark on `.dark`) and are
mapped into `tailwind.config.js`.

Frost is a calm flat wall, solid sheets for content, and frosted glass only where something
moves underneath. Петроль (deep teal) is for action, апельсин (orange) for the things that need you.

## Principles

- **Shape follows behaviour.**
  - *On the wall*: lists you scan (the space list) have no container. Only the selected row becomes a bright tile (`active` + `frost-line` + `shadow-tile`).
  - *Solid*: content and fixed strips. The desktop sheet (`surface-sheet`, `rounded-sheet`) and the module rail (`surface-shelf`, square, flush to the window edge).
  - *Floating*: controls over content are capsules (`rounded-capsule`) with `shadow-float`: the composer, phone header pieces, search, create.
- **Frost only where things move.** Blur goes on surfaces content scrolls under (sheet header, composer, phone header and tray) and on overlays (menus, space menu, sheets, dialogs). Never on the wall, lists, the rail, bubbles or cards.
- **Modules, not tabs.** A space has the modules Чат and Файлы. Desktop lists them in the module rail on the right; phones in the tray at the bottom. Members, roles, requests and settings live in the space menu.
- **Flat colour, no glow.** One flat wall colour. No gradients, textures or coloured shadows (the landing page's `--landing-*` tokens are the only exception).
- **Апельсин means "look here".** `signal` is only for unread counts, pending requests and the «Новые» line. It never decorates.
- **Spices for identity.** Spaces and people get one of six colours (`spice-indigo`, `-saffron`, `-paprika`, `-cardamom`, `-sumac`, `-clay`) by hashing their id (`spiceFor` in `src/lib/spice.ts`). Identity only, never UI colour.

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `background` | #E4EBEA | #0B1212 | The wall |
| `surface` | #F7FAF9 | #121A1A | The content sheet |
| `shelf` | #EEF3F2 | #0F1717 | Module rail, fixed strips |
| `bubble` | #FFFFFF | #1D2626 | Others' messages |
| `well` | #13201F 4% | #E6EFEE 6% | Search capsule, tracks, day separator |
| `frost` / `frost-strong` | surface 88% / 92% | surface 88% / 92% | Frosted controls / overlays |
| `frost-line` | #FFFFFF 70% | #E6EFEE 8% | 1px edge of anything frosted |
| `hairline` | #13201F 11% | #E6EFEE 10% | Dividers, sheet and rail edges |
| `input` | #728280 | #5E6E6C | Field strokes |
| `active` / `hover` | #FFFFFF / 55% | #E6EFEE 9% / 5% | Selected row / hover |
| `foreground` | #13201F | #E6EFEE | Body text |
| `muted-foreground` | #4B5C5A | #A3B3B1 | Previews, labels (allowed on frost) |
| `faint-foreground` | #5B6A68 | #829290 | Times, counts, placeholders (not on frost) |
| `primary` / `-foreground` | #0F766E / #FFFFFF | #2BB3A3 / #04201D | Buttons, send, open module |
| `primary-hover` | primary 88% + foreground | same | Solid button hover |
| `primary-text` | #0D6A63 | #5ED3C4 | Teal as text, links, focus ring |
| `primary-soft` | #0F766E 10% | #2BB3A3 14% | Quotes, own reactions, reply strip |
| `self-block` / `-foreground` / `-muted` | #0F766E / #FFFFFF / #FFFFFF 90% | #13756D / #FFFFFF / #FFFFFF 90% | Own bubbles |
| `signal` / `-foreground` / `-text` / `-soft` | #F08A3C / #1F0D00 / #A84A06 / 15% | #F29A52 / #1F0D00 / #F6AE70 / 15% | Unread, requests, «Новые» |
| `success`, `destructive`, `destructive-soft` | #12703F, #B9283C | #4CC983, #F07A6B | Status |
| `spice-*`, `spice-ink`, `spice-saffron-text` | | | Identity |
| `overlay`, `scrim-media` | | | Scrims |

Text pairs pass 4.5:1 in both themes. Don't lower opacity to make text secondary: use `muted-foreground` / `faint-foreground`.

## Typography

Onest (`@fontsource-variable/onest`) for the interface, JetBrains Mono (`@fontsource/jetbrains-mono`) for times, sizes and counts. Both are self-hosted.

Tailwind sizes: `text-large-title` 30/800 · `text-title` 22/800 · `text-heading` 16/750 · `text-row-title` 15/650 · `text-body` 14.5/400 (messages) · `text-ui` 13.5/550 (buttons, menus) · `text-meta` 12.5/500 · `text-eyebrow` 10.5/650 uppercase («Новые» only) · `text-mono` 11/500 · `text-label` 10.5/600 (rail and tray labels).

## Surfaces (`src/styles/global.css`)

| Class | Tokens | Where |
|---|---|---|
| `surface-wall` | `background` | Behind everything; the space list sits on it |
| `surface-sheet` | `surface`, `hairline`, `shadow-sheet` (+ `rounded-sheet`) | Desktop content |
| `surface-shelf` | `shelf` | Module rail, drawers |
| `surface-frost` | `frost`, `frost-line`, `frost-blur` (+ `shadow-float` when floating) | Sheet header, composer, jump button |
| `surface-frost-strong` | `frost-strong`, `frost-line`, `frost-blur`, `shadow-overlay` | Menus, popovers, tooltips, dialogs, sheets |
| `surface-overlay` | `overlay` | Modal backdrop |

Compatibility names for screens not yet redesigned: `surface-shell` → shelf, `surface-panel` → solid surface, `surface-panel-muted` → frost, `surface-panel-strong` → strong frost. Legacy colour names (`card`, `muted`, `accent`, `border`, `--panel-*`) are aliases of Frost tokens in `tokens.css`.

## Shape

`rounded-sheet` 24 · `rounded-float` 18 (menus, dialogs, attachments; also `rounded-lg`) · `rounded-tile` 14 (selected rows, rail items) · `rounded-row` 10 (buttons, inputs, menu items) · `rounded-bubble` 18 with a `rounded-*-tail` 6 corner · `rounded-capsule` for everything that floats · `rounded-space` 28% for space avatars at every size. Edges that touch the window are square.

## Elevation and blur

Shadows are neutral tokens only: `shadow-sheet`, `shadow-float`, `shadow-overlay`, `shadow-button`, `shadow-tile`. Blur is only `--frost-blur` (lighter on coarse pointers) through the frost classes. No ad-hoc `shadow-*` or `backdrop-blur-*`.

## Layout

**Desktop**: three columns on the wall: space list (`w-space-list`: `clamp(296px, 16vw, 360px)`) · sheet (12px from top and bottom, frosted `h-sheet-header` header with the space name that opens the space menu; the chat is a centred column of `--thread-width` 936px (880px of content), and bubbles, the jump button and the floating composer share its edges) · module rail (`w-module-rail`, 84px, flush right, 12px gap). Space settings: nav (232px) + section in a centred block up to 1680px; on wide sheets lists flow into columns (members and requests ≥ 480px, permission groups ≥ 360px).

**Phone** (below `md`, `src/components/phone/*`): home is the space list on the wall with a floating top bar (you, search, create). A space is a full-bleed surface with a floating header (back + space pill → the space sheet) and the frosted tray at the bottom (composer in the chat + module tabs; the tabs hide while you type, i.e. the composer has focus and the on-screen keyboard is up); its height is `--tray-h`. Участники, Заявки, Настройки and Роли are full-screen pages (`PhoneScreen`). Create space is a bottom sheet. In the viewer, swipe steps through media.

## Motion

`duration-fast` 120ms (hover, press) · `duration-base` 180ms (selection, rail capsule) · `duration-slow` 240ms (sheets, menus). Exits are faster than entrances; reduced motion makes everything instant.

## Copy and states

All interface copy is Russian, «вы», sentence case, no exclamation marks, no emoji in UI copy. Buttons are verb + object. Focus: 2px `primary-text` outline (fields: stroke + 3px `primary-soft` halo). Disabled: 50%. Icons: `lucide-react`, stroke 1.8 (set globally), 16px in lists and toolbars, 21px in the rail.

## Permissions

Hide what isn't yours to manage (menus just get shorter). Explain what's missing from a screen's main job in place (the composer becomes «Вы можете только читать этот чат»). A module you can't see isn't in the rail at all. A missing right is never orange and never an error.

## Notifications

One card per device state in «Мой аккаунт» (on and off: «На этом устройстве» with a switch; turning it on is what lets the browser ask · blocked · iPhone outside the Home Screen: «Как добавить» → install sheet). Per-space notifications (for all your devices) are a toggle in the space menu and the phone space sheet; a muted space shows a bell-off mark after its name. Phones get «Не пропускайте новое» above the space list while push is off (snoozed 14 days by «Не сейчас»). After a sign-in on desktop, a dialog «Включить уведомления?» asks once while push is off (same snooze); phones rely on the home card. Permission is asked only from a click. Switch: `components/ui/switch` (40×24, `input` → `primary`, `switch-thumb`).

## Gaps waiting for the API

Not rendered until the backend provides them: unread counts and «2 файла» news in space rows; file attachments and photo/video grids in messages; the edited flag (only edits seen live over the WebSocket show «изм.»); the «Новые» divider; the composer's attach button. In Files: the «Все · Документы · Изображения · Мои» filters (the nodes API has no type or author filter), the viewer's «В чат» / «Ссылка» actions, and viewing pictures without the download right (the viewer uses the download URL, so media is locked for those roles). In settings: adding and removing modules («Модули» is a read-only list), permission hints under each right (names only), the creator as a role card, deleting roles, choosing modules when creating a space (the create dialog has no modules block), changing the username (only the display name is editable), and resetting the invite link («Сделать новую ссылку» is hidden: the API can only read the link). «Добавить» in the module rail shows a «Скоро» toast.
