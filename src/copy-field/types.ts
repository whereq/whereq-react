import type { HTMLAttributes, ReactNode, Ref } from 'react'

/** Where the label sits relative to the value. */
export type CopyFieldLabelPlacement = 'inline' | 'stacked'

/**
 * What a value too long for the field does.
 *
 * - `truncate` (default) — one line, cut with an ellipsis; the full value is
 *   the field's tooltip and is still what gets copied.
 * - `wrap` — the value breaks onto as many lines as it needs.
 * - `scroll` — one line that scrolls sideways.
 */
export type CopyFieldOverflow = 'truncate' | 'wrap' | 'scroll'

/**
 * Colour and shape tokens for {@link CopyField}. Each one is carried by a
 * `--wq-copy-*` CSS custom property; only the tokens you set are emitted.
 */
export interface CopyFieldTheme {
  /** Field background. */
  bg?: string
  /** Field border, and the rule between the label, the value and the button. */
  border?: string
  /** Value text colour. */
  text?: string
  /** Placeholder colour (empty value, or an editable field's placeholder). */
  placeholder?: string
  /** Label text colour. */
  labelText?: string
  /** Label cell background (inline placement). */
  labelBg?: string
  /** Copy button background. */
  buttonBg?: string
  /** Copy button background on hover. */
  buttonHoverBg?: string
  /** Copy button icon colour. */
  buttonText?: string
  /** Copy button background once the value is copied. */
  copiedBg?: string
  /** Copy button icon colour once the value is copied. */
  copiedText?: string
  /** Corner radius of the field. */
  radius?: string
  /** Font family of the value. */
  font?: string
  /** Font size of the value. */
  fontSize?: string
}

/** Props for {@link CopyField}. */
export interface CopyFieldProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'onCopy' | 'onChange' | 'children'
> {
  /** The value — what is copied, and what is shown unless `displayValue` is set. */
  value: string
  /** What the field shows instead of `value` (e.g. a shortened address). The copy is always `value`. */
  displayValue?: ReactNode
  /** A label for the value — "Contract address", "Install". */
  label?: ReactNode
  /** `inline` puts the label in a cell before the value; `stacked` puts it above the field. Default `inline`. */
  labelPlacement?: CopyFieldLabelPlacement
  /** What a value too long for the field does. Default `truncate`. */
  overflow?: CopyFieldOverflow
  /** Render the value in a monospace font. Default `true`. */
  monospace?: boolean
  /** Render an `<input>` the user can edit, instead of read-only text. */
  editable?: boolean
  /** Called with the new text when an editable field changes. */
  onValueChange?: (value: string) => void
  /** Shown when the value is empty. */
  placeholder?: string
  /** Disable the copy button (and the input, when editable). */
  disabled?: boolean
  /** Accessible name and tooltip of the copy button. Default `"Copy to clipboard"`. */
  copyLabel?: string
  /** What the button says (to assistive tech and as its tooltip) once copied. Default `"Copied"`. */
  copiedLabel?: string
  /** How long the button shows its "copied" state, in ms. Default `1500`. */
  copiedDuration?: number
  /** Called with the copied value after a successful copy. */
  onCopy?: (value: string) => void
  /** Called when the browser refuses the copy. */
  onCopyError?: (error: unknown) => void
  /** Colour and shape tokens. */
  theme?: CopyFieldTheme
  /** Class added to the bordered field. */
  fieldClassName?: string
  /** Ref to the editable `<input>`. */
  inputRef?: Ref<HTMLInputElement>
}
