'use client'

import { forwardRef, useEffect, useId, useInsertionEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  COPY_BOX_CLASS,
  COPY_BUTTON_CLASS,
  COPY_FIELD_CLASS,
  COPY_LABEL_CLASS,
  COPY_VALUE_CLASS,
  copyFieldCssVars,
  copyText,
  ensureCopyFieldStyles,
} from './styles'
import type { CopyFieldProps } from './types'

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

/** Two overlapping sheets — "copy". */
function CopyIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="9" width="12" height="12" rx="1" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </svg>
  )
}

/** A check mark — "copied". */
function CheckIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}

/**
 * A value with a copy button — an address, a key, an install command.
 *
 * The field shows the value (or a shorter `displayValue`) and the button
 * beside it copies the full `value`. A label can sit in a cell before the
 * value (`labelPlacement="inline"`, the default) or above the field
 * (`"stacked"`). A value too long for the field is cut with an ellipsis by
 * default — it never pushes a horizontal scrollbar onto the page — and its
 * full text is the tooltip.
 *
 * After a copy the button turns into a check for `copiedDuration` ms and a
 * polite live region says so to assistive tech. Where the async Clipboard
 * API is missing the copy falls back to `document.execCommand('copy')`.
 *
 * Theming runs through the `--wq-copy-*` CSS custom properties, like
 * `SearchBox`: the base stylesheet is injected once and the `theme` prop sets
 * the tokens inline.
 *
 * @example
 * ```tsx
 * <CopyField label="Contract" value={address} displayValue={short(address)} />
 * <CopyField label="Install" labelPlacement="stacked" value="pnpm add @whereq/react" />
 * ```
 */
export const CopyField = forwardRef<HTMLDivElement, CopyFieldProps>(function CopyField(
  {
    value,
    displayValue,
    label,
    labelPlacement = 'inline',
    overflow = 'truncate',
    monospace = true,
    editable = false,
    onValueChange,
    placeholder,
    disabled = false,
    copyLabel = 'Copy to clipboard',
    copiedLabel = 'Copied',
    copiedDuration = 1500,
    onCopy,
    onCopyError,
    theme,
    fieldClassName,
    inputRef,
    className,
    style,
    ...rest
  },
  ref,
) {
  useInsertionEffect(() => {
    ensureCopyFieldStyles()
  }, [])

  const labelId = useId()
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Drop a pending "copied" reset when the field goes away.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const isEmpty = value === ''
  const copyDisabled = disabled || isEmpty

  const handleCopy = async () => {
    if (copyDisabled) return
    try {
      await copyText(value)
      setCopied(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), copiedDuration)
      onCopy?.(value)
    } catch (error) {
      onCopyError?.(error)
    }
  }

  const labelNode =
    label === undefined || label === null ? null : (
      <span id={labelId} className={COPY_LABEL_CLASS}>
        {label}
      </span>
    )

  const shown = displayValue ?? (isEmpty ? (placeholder ?? '') : value)

  return (
    <div
      ref={ref}
      className={cx(COPY_FIELD_CLASS, className)}
      data-overflow={overflow}
      data-mono={monospace ? 'true' : 'false'}
      data-placement={labelPlacement}
      style={{ ...(copyFieldCssVars(theme) as CSSProperties), ...style }}
      {...rest}
    >
      {labelPlacement === 'stacked' && labelNode}
      <div className={cx(COPY_BOX_CLASS, fieldClassName)}>
        {labelPlacement === 'inline' && labelNode}
        {editable ? (
          <input
            ref={inputRef}
            type="text"
            className={COPY_VALUE_CLASS}
            value={value}
            placeholder={placeholder}
            disabled={disabled}
            spellCheck={false}
            aria-labelledby={labelNode ? labelId : undefined}
            onChange={(event) => onValueChange?.(event.target.value)}
          />
        ) : (
          <span
            className={COPY_VALUE_CLASS}
            data-empty={isEmpty && displayValue === undefined ? 'true' : undefined}
            title={isEmpty ? undefined : value}
            aria-labelledby={labelNode ? labelId : undefined}
          >
            {shown}
          </span>
        )}
        <button
          type="button"
          className={COPY_BUTTON_CLASS}
          onClick={handleCopy}
          disabled={copyDisabled}
          data-copied={copied ? 'true' : undefined}
          aria-label={copied ? copiedLabel : copyLabel}
          title={copied ? copiedLabel : copyLabel}
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
        </button>
      </div>
      <span className="wq-copy__sr" role="status" aria-live="polite">
        {copied ? copiedLabel : ''}
      </span>
    </div>
  )
})
