# 07 — Design System, Accessibility, and Internationalization

## 1. Design goals

The AgriSmart mobile interface must feel trustworthy, clear, and usable by
farmers and buyers in outdoor, low-connectivity, and mixed-literacy contexts.
The design system must support English, Urdu, RTL, large text, dark mode,
screen readers, and phones through tablets.

Primary principles:

- Plain language before technical language.
- One obvious primary action per screen.
- Icons paired with visible labels for core navigation.
- High contrast suitable for sunlight.
- Large reachable controls.
- Explicit offline and sync status.
- No meaning conveyed only by color.
- Consistent patterns across farmer, buyer, and admin experiences.

## 2. Token architecture

Recommended files:

```text
src/theme/
├── colors.ts
├── spacing.ts
├── typography.ts
├── radii.ts
├── shadows.ts
├── motion.ts
├── breakpoints.ts
├── theme.ts
└── use-theme.ts
```

Tokens MUST be semantic. Feature code should use `surface`, `textPrimary`,
`danger`, or `cropHealthGood`, not hardcoded hex values.

## 3. Color tokens

Suggested light theme:

| Token | Value | Use |
| --- | --- | --- |
| `brandPrimary` | `#1F6B3A` | Primary actions, active state |
| `brandPrimaryPressed` | `#174F2C` | Pressed state |
| `brandSecondary` | `#C98A2E` | Agricultural accent |
| `background` | `#F7F8F3` | App background |
| `surface` | `#FFFFFF` | Cards, sheets |
| `surfaceMuted` | `#EEF1E8` | Secondary cards |
| `textPrimary` | `#172019` | Main text |
| `textSecondary` | `#566158` | Supporting text |
| `border` | `#D8DED5` | Dividers and controls |
| `success` | `#237A43` | Confirmed success |
| `warning` | `#A86400` | Warning/stale |
| `danger` | `#B3261E` | Destructive/error |
| `info` | `#245C9B` | Informational |
| `focus` | `#005FCC` | Focus indicator |

Suggested dark theme:

| Token | Value |
| --- | --- |
| `background` | `#101511` |
| `surface` | `#182019` |
| `surfaceMuted` | `#202A22` |
| `textPrimary` | `#F2F5EF` |
| `textSecondary` | `#BAC4BB` |
| `border` | `#354038` |
| `brandPrimary` | `#68C487` |
| `danger` | `#FFB4AB` |
| `warning` | `#F2BD64` |
| `info` | `#9CCBFF` |

All combinations MUST pass contrast testing. Disabled content must remain
readable and should not use opacity alone when it causes contrast failure.

## 4. Domain status colors

Every status combines color, text, and icon.

| Status | Semantic token | Icon/label |
| --- | --- | --- |
| Crop good | success | check + “Good” |
| Crop moderate | warning | alert + “Moderate” |
| Crop poor | danger | warning + “Poor” |
| Order pending | warning | clock + “Pending” |
| Confirmed | info | check-circle + “Confirmed” |
| Shipped | info | truck + “Shipped” |
| Delivered | success | package-check + “Delivered” |
| Cancelled | danger | x-circle + “Cancelled” |
| Offline cached | warning | cloud-off + timestamp |
| Queued sync | info | upload/clock + “Queued” |
| Sync conflict | danger | split/alert + “Review” |

## 5. Spacing, sizing, and layout

Use a 4-point base grid.

```ts
export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
};
```

Minimum interactive target:

- iOS: at least 44 × 44 points.
- Android: at least 48 × 48 density-independent pixels where practical.

Layout:

- Phone horizontal padding: 16–20.
- Tablet content maximum width: approximately 720–960 depending on screen.
- Forms SHOULD use one column on phones.
- Tablet list/detail MAY use two panes.
- Avoid fixed heights for text-containing controls.
- Respect safe areas and keyboard insets.

## 6. Typography

Use platform-appropriate sans-serif text for dense UI and body readability.
Urdu must use a font with complete glyph coverage and acceptable legibility at
small sizes.

Recommended hierarchy:

| Style | Size | Weight | Line height |
| --- | ---: | ---: | ---: |
| Display | 32 | 700 | 40 |
| H1 | 28 | 700 | 36 |
| H2 | 24 | 700 | 32 |
| H3 | 20 | 600 | 28 |
| Body large | 18 | 400 | 28 |
| Body | 16 | 400 | 24 |
| Body small | 14 | 400 | 20 |
| Label | 14 | 600 | 20 |
| Caption | 12 | 400 | 16 |

Requirements:

- Support system font scaling.
- Avoid clipping at 200% text size.
- Avoid `numberOfLines` on essential content.
- Use tabular numeric styling where available for prices and analytics.
- Noto Nastaliq Urdu MAY be used for branded/display content, but dense controls
  and tables should use the most readable tested Urdu-capable font.
- Do not mix left-to-right punctuation incorrectly inside Urdu sentences.

## 7. Core components

### 7.1 Base components

Required reusable components:

- `AppText`
- `Screen`
- `AppButton`
- `IconButton`
- `TextField`
- `PasswordField`
- `OtpInput`
- `SelectField`
- `DateField`
- `SearchField`
- `CheckboxField`
- `RadioGroup`
- `SwitchRow`
- `Card`
- `Badge`
- `Divider`
- `Avatar`
- `ListRow`
- `EmptyState`
- `ErrorState`
- `LoadingSkeleton`
- `OfflineBanner`
- `SyncBadge`
- `Toast/InlineNotice`
- `ConfirmationSheet`
- `FilterSheet`

### 7.2 Domain components

- Farm card.
- Crop card.
- Crop-health badge.
- Weather card.
- Forecast row.
- Market-price row.
- Price-change indicator.
- Listing card.
- Quantity control.
- Order card.
- Order timeline.
- Notification row.
- AI message bubble.
- Scan result section.
- Admin metric card.
- Pagination/load-more footer.

Every component must define:

- Default.
- Pressed/focused.
- Disabled.
- Loading.
- Error.
- RTL behavior.
- Large-text behavior.
- Accessibility role/name/state.

## 8. Forms

Form requirements:

- Visible labels remain above fields; placeholders are not labels.
- Required fields are announced and visibly marked.
- Field errors appear next to the field and are summarized after submit when
  multiple errors exist.
- Focus moves to the first invalid field when practical.
- Keyboard type, return key, and autofill hints match the field.
- Numeric inputs accept localized decimal separators but normalize before API
  submission.
- Password managers and OTP autofill are supported.
- Save actions remain reachable when the keyboard is open.
- Destructive actions are separated from normal save actions.

## 9. Navigation accessibility

- Tabs have visible text labels.
- Center Scan tab remains a normal accessible tab, not an unlabeled floating
  icon.
- Header back buttons expose localized labels.
- Route changes announce the new screen title where platform behavior requires.
- Drawer/More sections have headings and logical focus order.
- Modals trap focus semantically and restore focus on close.
- Android hardware Back and iOS gestures do not discard forms silently.

## 10. Screen-reader requirements

For VoiceOver and TalkBack:

- Every interactive control has an accessible name.
- Icons that are decorative are hidden from accessibility.
- Composite cards use a concise grouped label or logical child focus, not both
  redundantly.
- Status changes use live-region announcements sparingly.
- Loading indicators announce purpose.
- Errors include recovery action.
- Swipe actions have visible alternatives.
- Charts include a text summary and data table.
- Image previews include user-purpose labels such as “Selected crop photo.”
- Confidence is announced as a percentage, not an unexplained decimal.
- Currency, units, and dates are spoken meaningfully.

## 11. Motor and cognitive accessibility

- Do not rely on precision gestures.
- Provide visible alternatives for swipe, long press, or drag.
- Avoid time-limited interactions except security/OTP needs; allow resend and
  clear explanation.
- Keep instructions short and action-oriented.
- Preserve entered form data after recoverable errors.
- Use consistent button locations and terminology.
- Confirm consequential actions with plain consequences.
- Avoid flashing, excessive animation, and surprise navigation.

## 12. Reduced motion and haptics

Motion tokens:

```ts
export const motion = {
  instant: 0,
  fast: 120,
  normal: 200,
  slow: 320,
};
```

Rules:

- Respect the OS reduced-motion setting.
- Replace large transitions with fades or instant state changes.
- Never animate essential information indefinitely.
- Haptics supplement visual/audio feedback; they do not replace it.
- Do not use success haptics before server confirmation.

## 13. English and Urdu architecture

Recommended:

```text
src/i18n/
├── index.ts
├── resources.ts
├── en.json
├── ur.json
├── formats.ts
└── test/
```

Translation keys are semantic:

```json
{
  "orders": {
    "status": {
      "pending": "Pending",
      "confirmed": "Confirmed"
    },
    "actions": {
      "cancel": "Cancel order"
    }
  }
}
```

Avoid concatenated fragments such as `"Order " + status`. Use complete
localized sentences with interpolation.

## 14. RTL behavior

When Urdu is active:

- Set the application direction to RTL using the supported React Native/I18n
  approach.
- Restart only when technically required and explain it.
- Reverse row alignment and directional navigation affordances appropriately.
- Keep numbers, email addresses, URLs, OTP codes, and certain technical tokens
  in correct LTR isolation.
- Do not manually reverse arrays solely for visual direction unless the
  component requires it.
- Mirror back/forward arrows; do not mirror universal symbols such as play,
  camera, check, or warning.
- Test mixed English crop names and PKR values inside Urdu sentences.

## 15. Formatting

Use locale-aware functions for:

- Dates.
- Relative times.
- Numbers.
- Percentages.
- PKR currency.
- Area and weight units.
- Temperature.

Server dates are parsed as ISO-8601 and stored in UTC. Display in device time
unless the domain requires market-local time.

Do not hardcode English month names or concatenate unit strings.

## 16. Translation workflow

- English source strings are finalized before translation freeze.
- Urdu translation must be human-reviewed for agricultural terminology.
- Maintain a glossary for crops, diseases, irrigation, market units, order
  states, and security terms.
- Pseudo-localization SHOULD run in CI or development.
- Missing keys fail tests or visibly fall back in non-production builds.
- Screenshots are reviewed in both languages.
- Legal versions are translated and versioned independently.

## 17. Responsive/adaptive behavior

Breakpoints are layout hints, not assumptions about device names.

Suggested widths:

- Compact: `< 600`
- Medium: `600–839`
- Expanded: `>= 840`

Examples:

- Farms/crops: one-column list on compact; two-column grid on medium; optional
  list/detail on expanded.
- Marketplace: one column compact, two medium, three expanded.
- Admin tables: cards on compact; table-like rows on medium/expanded.
- Charts: full-width on compact; side-by-side with summaries on expanded.
- Forms: single column compact; grouped two-column sections only when reading
  order remains clear.

Landscape must not hide primary actions or cause clipped modals.

## 18. Empty, error, and offline patterns

Each state includes:

- Clear title.
- One-sentence explanation.
- Primary recovery action when possible.
- Optional secondary action.
- Accessible icon or illustration.

Examples:

- Empty farms: explain the value of creating a farm.
- Offline no cache: state that the feature needs one successful sync.
- Provider unavailable: preserve cached data and provide retry.
- Authorization denied: distinguish from unavailable functionality.
- Sync conflict: show local and server summaries with a deliberate decision.

## 19. Images and charts

Images:

- Use aspect-ratio containers to avoid layout shift.
- Provide loading and failure placeholders.
- Avoid text embedded in images as the only information.
- User-selected images require meaningful labels but not fabricated visual
  descriptions.

Charts:

- Do not rely only on red/green.
- Show axis labels and units.
- Support large text without clipping.
- Provide data table and concise trend summary.
- Make touch exploration optional; all values must be available another way.

## 20. Accessibility test matrix

Every release-critical screen is tested with:

- VoiceOver on current supported iOS.
- TalkBack on current supported Android.
- 200% text scaling.
- Bold text where available.
- Reduced motion.
- Light and dark themes.
- High-contrast system settings where applicable.
- English LTR.
- Urdu RTL.
- External keyboard on tablet for admin flows.
- Color-blind simulation for domain statuses.

## 21. Design-system definition of done

- Tokens are centralized and semantic.
- No production screen hardcodes unapproved colors or spacing.
- All base controls expose accessibility semantics.
- English and Urdu strings are complete.
- RTL layouts are visually and functionally correct.
- Text scaling does not hide actions or essential content.
- Contrast passes.
- Reduced motion is respected.
- Charts have nonvisual equivalents.
- Phone and tablet layouts pass the documented device matrix.
