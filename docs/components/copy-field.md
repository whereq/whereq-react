# CopyField

A value with a copy button — a contract address, an API key, an install
command. The field shows the value (or a shorter `displayValue`), and the
button beside it copies the **full** `value`.

> 🧪 Try every prop live in the [Storybook](/storybook/).

## Usage

```tsx
import { CopyField } from '@whereq/react'

// A label cell before the value — the address-bar look.
<CopyField label="Contract" value={address} displayValue="0x1EC…94CAb" />

// The label above the field — an install command.
<CopyField label="Install" labelPlacement="stacked" value="pnpm add @whereq/react" />

// An editable field with a copy button.
<CopyField label="Address" editable value={value} onValueChange={setValue} placeholder="0x??" />
```

## Behaviour

- **Long values never push a scrollbar onto the page.** By default
  (`overflow="truncate"`) the value stays on one line and is cut with an
  ellipsis; its full text is the tooltip, and a copy still copies all of it.
  `overflow="wrap"` breaks it onto more lines; `overflow="scroll"` keeps one
  line that scrolls sideways.
- **Feedback.** After a copy the button shows a check mark for
  `copiedDuration` ms (1500 by default), its accessible name becomes
  `copiedLabel`, and a polite live region announces it. `onCopy(value)` fires
  on success, `onCopyError(error)` when the browser refuses.
- **Fallback.** Where the async Clipboard API is missing (an insecure origin,
  an old browser) the copy falls back to `document.execCommand('copy')`. The
  same helper is exported as `copyText(text)`.
- An empty `value` (or `disabled`) disables the button.

## Props

| Prop             | Type                               | Default               | Description                                             |
| ---------------- | ---------------------------------- | --------------------- | ------------------------------------------------------- |
| `value`          | `string`                           | —                     | What is copied, and shown unless `displayValue` is set. |
| `displayValue`   | `ReactNode`                        | —                     | What the field shows instead of `value`.                |
| `label`          | `ReactNode`                        | —                     | A label for the value.                                  |
| `labelPlacement` | `'inline' \| 'stacked'`            | `'inline'`            | A cell before the value, or above the field.            |
| `overflow`       | `'truncate' \| 'wrap' \| 'scroll'` | `'truncate'`          | What a value too long for the field does.               |
| `monospace`      | `boolean`                          | `true`                | Render the value in a monospace font.                   |
| `editable`       | `boolean`                          | `false`               | Render an `<input>`; pair with `onValueChange`.         |
| `onValueChange`  | `(value: string) => void`          | —                     | Called when an editable field changes.                  |
| `placeholder`    | `string`                           | —                     | Shown when the value is empty.                          |
| `disabled`       | `boolean`                          | `false`               | Disable the button (and the input).                     |
| `copyLabel`      | `string`                           | `'Copy to clipboard'` | Accessible name and tooltip of the button.              |
| `copiedLabel`    | `string`                           | `'Copied'`            | The same, once copied.                                  |
| `copiedDuration` | `number`                           | `1500`                | How long the copied state lasts, in ms.                 |
| `onCopy`         | `(value: string) => void`          | —                     | After a successful copy.                                |
| `onCopyError`    | `(error: unknown) => void`         | —                     | When the copy is refused.                               |
| `theme`          | `CopyFieldTheme`                   | —                     | Colour + shape tokens.                                  |
| `fieldClassName` | `string`                           | —                     | Class on the bordered field.                            |
| `inputRef`       | `Ref<HTMLInputElement>`            | —                     | Ref to the editable input.                              |

The root `<div>` also takes every other `HTMLAttributes<HTMLDivElement>` prop
and forwards its `ref`.

## Theming

Like `SearchBox`, the field is themed through CSS custom properties: the base
stylesheet is injected once, at the front of `<head>`, and the `theme` prop sets
only the tokens you pass.

| Token           | CSS property                |
| --------------- | --------------------------- |
| `bg`            | `--wq-copy-bg`              |
| `border`        | `--wq-copy-border`          |
| `text`          | `--wq-copy-text`            |
| `placeholder`   | `--wq-copy-placeholder`     |
| `labelText`     | `--wq-copy-label-text`      |
| `labelBg`       | `--wq-copy-label-bg`        |
| `buttonBg`      | `--wq-copy-button-bg`       |
| `buttonHoverBg` | `--wq-copy-button-hover-bg` |
| `buttonText`    | `--wq-copy-button-text`     |
| `copiedBg`      | `--wq-copy-copied-bg`       |
| `copiedText`    | `--wq-copy-copied-text`     |
| `radius`        | `--wq-copy-radius`          |
| `font`          | `--wq-copy-font`            |
| `fontSize`      | `--wq-copy-font-size`       |

```tsx
<CopyField value={key} theme={{ buttonBg: 'transparent', buttonText: '#f5a623' }} />
```

```css
.wq-copy {
  --wq-copy-button-bg: transparent;
  --wq-copy-button-text: #f5a623;
}
```
