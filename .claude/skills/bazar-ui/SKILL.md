---
name: bazar-ui
description: Design system and frontend conventions for bazar-web-app (Bazar Frost tokens, surface-* classes, shadcn/ui customizations, React Query hook patterns, Russian UI copy). Use for ANY task in this repo that touches UI, components, pages, layouts, styling, Tailwind classes, themes/dark mode, skeletons, sidebars/drawers/dialogs, or new features with data fetching.
---

# Bazar UI: design system & practices

The spec is `ai/DESIGN.md` (the **Bazar Frost** system) and `ai/AGENTS.md`. The visual reference is the claude.ai design system «Bazar Frost» and the canvas «Bazar — все экраны» (desktop and phone screens). This skill describes how Frost is **actually implemented in code**.

Migration status: the desktop shell (space list, sheet, sheet header + space menu, module rail), the chat, Files (table, drop zone, media viewer) and desktop space settings (Общее, Участники, Заявки, Роли, Модули), «Мой аккаунт» (`pages/ProfilePage`, route `/profile`) and «Создать спейс» (`spaces/CreateSpaceDialog`, opened via `useCreateSpaceDialog` from `store/createSpaceDialogStore`) are on Frost. So are the invite page (`pages/JoinSpacePage`), the desktop home / first launch (`pages/HomePage`) and the Keycloak login theme (`devSandbox/keycloak-themes/bazar-space`: Frost values copied as hex into its CSS, light + dark via `prefers-color-scheme`, copy in `messages_ru.properties`). Phone screens are on Frost too (`src/components/phone/*`: `PhoneHome`, `PhoneSpaceHeader`, `PhoneTray`, `PhoneSpaceSheet`, `PhoneScreen`, `PhoneMembers`, `PhoneRequests`, `PhoneSettings`; the account page and create-space sheet switch layout by `useMediaQuery(BREAKPOINTS.md)`). Only the landing page still uses the old markup and gets Frost colours through compatibility aliases.

`pointer-coarse:` is a custom variant (plugin in `tailwind.config.js`), not a `raw` screen: any raw screen switches off Tailwind's `max-*` variants. Phone offsets are CSS variables: `--phone-top` (under the floating header) and `--tray-h` (measured tray height, via `useHeightVar`).

## 1. Where the design system lives

| What | File |
|---|---|
| CSS variables (light `:root` + `.dark`), HSL triplets, legacy aliases | `src/styles/tokens.css` |
| Surface classes, body, scrollbars, icon stroke, spice filters | `src/styles/global.css` |
| Tailwind colors, radii, shadows, type scale, sizes, `pointer-coarse:` variant | `tailwind.config.js` |
| Spice palette (`spiceFor`, class maps, `getInitials`) | `src/lib/spice.ts` |
| Times: `formatMessageTime`, `formatListTime`, `formatDayLabel` | `src/lib/chat-dates.ts` |
| Desktop shell pieces | `src/components/shell/*` |
| shadcn components (restyled to Frost) | `src/components/ui/*` |

### Tokens → Tailwind
- Grounds: `bg-background` (wall), `bg-surface`, `bg-shelf`, `bg-bubble`, `bg-well`, `bg-frost`, `bg-frost-strong`, `border-frost-line`, `border-hairline`/`bg-hairline`, `bg-active`, `bg-hover`.
- Text: `text-foreground`, `text-muted-foreground`, `text-faint-foreground` (not on frost).
- Петроль: `bg-primary text-primary-foreground`, `hover:bg-primary-hover`, `text-primary-text`, `bg-primary-soft`; own bubbles `bg-self-block text-self-block-foreground`, `text-self-block-muted`.
- Апельсин: `bg-signal text-signal-foreground`, `text-signal-text`, `bg-signal-soft`. Only unread counts, requests, «Новые».
- Status: `text-success`, `bg-destructive`, `bg-destructive-soft`.
- Spices: `bg-spice-*`, `text-spice-*`, `text-spice-saffron-text`, `text-spice-ink`. Use the maps in `lib/spice.ts`, keyed by `spiceFor(id)`.
- **Translucent tokens already carry alpha** (`well`, `frost*`, `hairline`, `hover`, `primary-soft`, `signal-soft`, `destructive-soft`, `overlay`): never add `/50`-style modifiers to them. Opaque ones (`primary`, `spice-*`, `faint-foreground`…) accept modifiers.
- Radius: `rounded-sheet` 24, `rounded-float` 18 (= `rounded-lg`), `rounded-tile` 14, `rounded-row` 10, `rounded-bubble` + `rounded-bl-tail`/`rounded-br-tail`, `rounded-capsule`, `rounded-space` (space avatars).
- Shadows: `shadow-sheet`, `shadow-float`, `shadow-overlay`, `shadow-button`, `shadow-tile`. Nothing else.
- Type: `text-large-title`, `text-title`, `text-heading`, `text-row-title`, `text-body`, `text-ui`, `text-meta`, `text-eyebrow`, `text-mono`, `text-label`; `font-mono` for times, sizes and counts.
- Sizes: `w-space-list` (296), `w-module-rail` (84), `h-sheet-header` (66), `h-control` (36), `h-control-touch` (44).
- Motion: `duration-fast` / `duration-base` / `duration-slow`.
- Touch: `pointer-coarse:` variant (e.g. `pointer-coarse:h-control-touch`).
- Legacy names (`card`, `muted`, `accent`, `border`, `secondary`, `--panel-*`, `--shell-*`, `--chat-link`) are aliases. Don't use them in new code.

## 2. Surface decision guide

| Element | Class | Notes |
|---|---|---|
| The window behind everything; lists on it | `surface-wall` / `bg-background` | No container; selected row = `bg-active border-frost-line shadow-tile` |
| Desktop content | `surface-sheet rounded-sheet` | 12px from top/bottom (`my-3`) |
| Fixed strips: module rail, drawers | `surface-shelf` | Square, `border-l border-hairline` |
| Things content scrolls under: sheet header, composer, jump button | `surface-frost` | Floating ones add `rounded-capsule shadow-float` |
| Overlays: menus, popovers, tooltips, dialogs, sheets | `surface-frost-strong` | Brings its own `shadow-overlay` |
| Modal backdrop | `surface-overlay` | |

Rules: no gradients, no coloured shadows, no `backdrop-blur-*` (blur only via the frost classes). Text on frost is `foreground` or `muted-foreground` only. Compatibility: `surface-shell` = shelf, `surface-panel` = solid surface, `surface-panel-muted` = frost, `surface-panel-strong` = strong frost.

## 3. Component inventory

`src/components/ui`: avatar, badge, button, card, checkbox, context-menu, dialog, dropdown-menu, input, label, popover, radio-group, scroll-area, separator, sheet, skeleton, switch (+ `SwitchIndicator` for rows that are the control), tabs, textarea, toast, toaster, tooltip.

Frost customizations to keep consistent:
- `button`: `rounded-row`, 36px (`h-control`, 44px on touch), 13.5/650. `default` = flat primary + `shadow-button`, `secondary`/`outline` = surface + hairline, `ghost` = muted → `hover:bg-hover`.
- `input`/`textarea`: surface fill, `border-input`, `rounded-row`; focus = `primary-text` stroke + 3px `primary-soft` ring. The search capsule overrides to `rounded-capsule border-transparent bg-well`.
- `dropdown-menu`/`context-menu`: `surface-frost-strong rounded-float p-1.5`, items `rounded-row min-h-control text-ui`, highlighted `bg-active`, icons muted. Danger item: `text-destructive focus:bg-destructive-soft [&_svg]:text-destructive`.
- `tabs`: segmented control on a `bg-well` track; active tab = `bg-surface shadow-tile`.
- `skeleton`: `bg-well`, `variant="fade" | "shimmer" | "pulse"`.
- `dialog`/`sheet`/`popover`/`tooltip`: `surface-frost-strong`.

`src/components/shell` (desktop): `DesktopSpaceList` (brand, create, capsule search, rows, you + settings menu), `SpaceRow` (last message preview via `useLastChatMessage`), `SheetHeader`, `SpaceMenu` (title button + menu: Пригласить, Участники, Заявки, Роли, Настройки спейса, Покинуть), `ModuleRail`.

Files: `storage/StorageTab` (responsive table, infinite scroll, drag-and-drop upload via `useStorageUpload`), `storage/FileTag` (mono type tag on a spice tint, kinds from `lib/files.ts`), `storage/MediaViewer` (always-dark viewer, Radix dialog, ←/→/Esc). `SheetHeader frosted={false}` for modules that don't scroll under it.

Settings: `settings/SpaceSettingsView` renders inside the sheet on desktop when `usePanel().active === "space-settings"` (section = `settingsTab`; the header becomes «Настройки спейса» + close, the rail shows no module open). Sections: `SettingsGeneral` (compact `AvatarEditor`, name, invite link, danger zone), `SettingsMembers` (with `AddMemberField`: add by username), `SettingsRequests` (copy invite link + `JoinRequestList`; `RequestsContent` is shared with the phone screen), `SettingsRoles` (list + permission editor with a save bar), `SettingsModules`. Phones still use `SpaceSettingsDrawer`.

Other shared pieces: `BazarLogo` (the bracket mark), `PersonAvatar` (picture or spice-tinted initials), `SpaceAvatar` (`rounded-space`, spice fill; pass `seed={space.id}`).

Icons: `lucide-react`, stroke 1.8 is set globally in `global.css`. 16px in lists and toolbars, 21px in the rail. Icon-only buttons get a Russian `aria-label` and a `title` or `Tooltip`.

## 3a. Avatars

- **Spaces:** `SpaceAvatar`, always `rounded-space` (28%), spice fill by `seed` (space id). Sizes: list rows 40px, sheet header and space menu 34px, editor = half the panel width.
- **People:** `PersonAvatar` with `seed={userId}`: picture, or spice tint + spice initials (`spice-person` brightens it in dark). Message gutter 32px, you in the space list 32px.
- **Glow:** only on the large editor avatar (`glow` prop on `SpaceAvatar`). The single allowed `blur-*` exception.
- **Editing:** reuse `AvatarEditor` (pencil → file pick → inline `AvatarCropper` → `cropAvatarImage` ≤512×512 WebP → `upload(file)`). No dialogs for cropping.
- **Upload flow (hooks):** POST metadata → PUT to the pre-signed `uploadUrl` with `fetch` → poll until ready. Throw `AvatarUploadError` with a Russian message for non-HTTP failures; toasts via `notify.error.generic`, skipped for axios errors.

## 4. Code structure & patterns

```
src/
  components/<feature>/   chat, members, role, spaces, storage, shell (PascalCase .tsx)
  components/ui/          shadcn (kebab-case)
  pages/                  XxxPage.tsx (+ XxxPageSkeleton.tsx), export default
  layouts/                RootLayout (auth gate) → GuestLayout / AppLayout
  hooks/                  useXxx.ts: API fetchers + React Query hooks
  lib/                    axios.ts, react-query.ts, notifications.ts, permissions.ts, spice.ts, chat-dates.ts, utils.ts …
  store/                  Zustand: themeStore (persisted; `preference` light|dark|system), userStore, createSpaceDialogStore
  types/                  api.ts, chat.ts, space.ts, storage.ts, push.ts
  styles/                 tokens.css, global.css
```

- **Layout:** `AppLayout` on desktop = `DesktopSpaceList` on the wall + the page. Non-space pages are wrapped in a `surface-sheet`; `SpaceDashboardPage` renders its own sheet (frosted `SheetHeader` + `SpaceMenu`, chat/storage content) and the `ModuleRail`. Phones: no space list or sheet; each page is full-bleed with its own floating controls (see `components/phone`).
- **Imports:** `@/` alias; relative only for siblings.
- **Data fetching:** private fetchers in `hooks/useXxx.ts` with a shared instance from `@/lib/axios`, exported as `useGetX` / `useCreateX`…. **Never create new axios clients.** Background requests that may legitimately fail (403/404) pass `skipErrorToast: true` (see `useGetChatBySpace(id, { silent: true })`, `useLastChatMessage`).
- **Cache keys:** `['spaces']`, `['space-users', spaceId]`, `['roles', spaceId]`, `['chat', 'space', spaceId]`, `['chat', chatId, 'messages']`, `['chat', chatId, 'last-message']`, `['join-requests', spaceId]`, `['nodes', spaceId, parentId]` (infinite: use `removeNodesFromPages`), `['node-url', spaceId, nodeId]` (viewer source). Prefer `setQueryData`; the WebSocket handler keeps `messages` and `last-message` in sync.
- **Types:** API shapes in `src/types/*.ts` (`Dto` / `Request` / `Response`). Client-only fields are optional and commented (e.g. `MessageResponse.isEdited`).
- **Notifications:** `notify` from `@/lib/notifications` or `toast` from `@/hooks/use-toast`. HTTP error toasts already fire in the axios interceptors.
- **Loading:** each loadable view has a sibling `XxxSkeleton.tsx` that mirrors the real layout.
- **Forms:** controlled state inside a `useXxxForm` hook (see `useProfileForm.ts`).
- **Panels / drawers:** `usePanel()` keeps panels in history state; `open("space-settings", { settingsTab: "members" })` opens on a tab. Drawers use `RightDrawer` (`surface-shelf`).
- **Motion:** `framer-motion`, short (≈0.15–0.25s, easeOut).
- **Class merging:** always `cn()`.
- **Copy:** Russian, «вы», no exclamation marks, verb + object on buttons.

## 5. Known drift: don't copy these
- Screens listed under "Migration status" still use legacy names (`surface-shell`, `bg-accent`, `bg-muted`, `rounded-lg`/`rounded-full` pills). Port them; don't add more.
- `shadow-sm` in `ProfileAvatar.tsx`.
- Arbitrary font sizes `text-[10px]` / `text-[11px]` in old screens. Prefer the type scale.
- `any` types in `useRoles.ts`, `useChat.ts`, `useChatMessages.ts`, `useChatWebSocket.ts`; the English-only `formatDate` in `lib/utils.ts`.
- `npm run lint` fails for the whole repo: there is no ESLint config file. Until one is added, lint changed files with a temporary flat config (typescript-eslint recommended + react-hooks) and say so.
- Mutations that only `invalidateQueries` where `setQueryData` would work.

## 6. Done checklist for UI work
- [ ] Matches the canvas screen; colors, radii, spacing, shadows and blur come only from Frost tokens/surface classes; no hex, raw palette, gradient or inline style
- [ ] Correct surface class per section 2
- [ ] Reused `components/ui` and `components/shell`; new shadcn pieces restyled
- [ ] Russian copy, including `aria-label`
- [ ] Skeleton for loading states
- [ ] Data the API can't provide is left out (or a «Скоро» stub) — ask before inventing it
- [ ] Looks right in light **and** dark
- [ ] `npm run lint` (0 warnings) and `npm run build` pass
