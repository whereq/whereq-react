import type { CopyFieldTheme } from './types'

/** The class the {@link CopyField} component applies to its root. */
export const COPY_FIELD_CLASS = 'wq-copy'
/** The class of the label. */
export const COPY_LABEL_CLASS = 'wq-copy__label'
/** The class of the bordered field (label cell + value + button). */
export const COPY_BOX_CLASS = 'wq-copy__field'
/** The class of the value (read-only text or the input). */
export const COPY_VALUE_CLASS = 'wq-copy__value'
/** The class of the copy button. */
export const COPY_BUTTON_CLASS = 'wq-copy__button'

/**
 * The library's defaults — a dark field with an amber label and a cyan copy
 * button, the look of the address bars in the whereq family's dApps.
 *
 * Every value is also the fallback inside {@link copyFieldCss}, so a consumer
 * can override the `--wq-copy-*` properties from a stylesheet instead of the
 * `theme` prop.
 */
export const DEFAULT_COPY_THEME: Required<CopyFieldTheme> = {
  bg: '#161b27',
  border: '#2a3142',
  text: '#f0e6c8',
  placeholder: '#6b7280',
  labelText: '#f5a623',
  labelBg: '#1f2433',
  buttonBg: '#0891b2',
  buttonHoverBg: '#06b6d4',
  buttonText: '#ffffff',
  copiedBg: '#16a34a',
  copiedText: '#ffffff',
  radius: '2px',
  font: "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace",
  fontSize: '13px',
}

/** Maps a theme key to the CSS custom property that carries it. */
const THEME_TO_VAR: Record<keyof CopyFieldTheme, string> = {
  bg: '--wq-copy-bg',
  border: '--wq-copy-border',
  text: '--wq-copy-text',
  placeholder: '--wq-copy-placeholder',
  labelText: '--wq-copy-label-text',
  labelBg: '--wq-copy-label-bg',
  buttonBg: '--wq-copy-button-bg',
  buttonHoverBg: '--wq-copy-button-hover-bg',
  buttonText: '--wq-copy-button-text',
  copiedBg: '--wq-copy-copied-bg',
  copiedText: '--wq-copy-copied-text',
  radius: '--wq-copy-radius',
  font: '--wq-copy-font',
  fontSize: '--wq-copy-font-size',
}

/**
 * The CSS custom properties for a theme, as a React style object. Only the
 * tokens the caller set are emitted.
 */
export function copyFieldCssVars(theme: CopyFieldTheme = {}): Record<string, string> {
  const vars: Record<string, string> = {}
  for (const key of Object.keys(THEME_TO_VAR) as Array<keyof CopyFieldTheme>) {
    const value = theme[key]
    if (value !== undefined) vars[THEME_TO_VAR[key]] = value
  }
  return vars
}

const T = DEFAULT_COPY_THEME

/**
 * The base stylesheet for {@link CopyField}. Injected once; every colour and
 * shape reads a `--wq-copy-*` custom property.
 */
export const copyFieldCss = `
.${COPY_FIELD_CLASS} {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.${COPY_FIELD_CLASS} > .${COPY_LABEL_CLASS} {
  font-size: 10px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--wq-copy-label-text, ${T.labelText});
}

.${COPY_BOX_CLASS} {
  display: flex;
  align-items: stretch;
  min-width: 0;
  background: var(--wq-copy-bg, ${T.bg});
  border: 1px solid var(--wq-copy-border, ${T.border});
  border-radius: var(--wq-copy-radius, ${T.radius});
  overflow: hidden;
}

.${COPY_BOX_CLASS} > .${COPY_LABEL_CLASS} {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  padding: 8px 12px;
  background: var(--wq-copy-label-bg, ${T.labelBg});
  border-right: 1px solid var(--wq-copy-border, ${T.border});
  color: var(--wq-copy-label-text, ${T.labelText});
  font-size: var(--wq-copy-font-size, ${T.fontSize});
  font-weight: 600;
  white-space: nowrap;
}

.${COPY_VALUE_CLASS} {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  margin: 0;
  padding: 8px 12px;
  border: 0;
  background: transparent;
  color: var(--wq-copy-text, ${T.text});
  font-size: var(--wq-copy-font-size, ${T.fontSize});
  line-height: 1.5;
  text-align: left;
  /* A copied value is literal text. Coding fonts (Fira Code, …) draw
     ligatures — "0x" as "0×", "??" as "⁇" — that change what the reader
     sees, so they are off. */
  font-variant-ligatures: none;
  font-feature-settings: 'liga' 0, 'calt' 0;
}

.${COPY_FIELD_CLASS}[data-mono='true'] .${COPY_VALUE_CLASS} {
  font-family: var(--wq-copy-font, ${T.font});
}

.${COPY_VALUE_CLASS}[data-empty='true'],
.${COPY_VALUE_CLASS}::placeholder {
  color: var(--wq-copy-placeholder, ${T.placeholder});
}

input.${COPY_VALUE_CLASS}:focus {
  outline: none;
}

.${COPY_BOX_CLASS}:focus-within {
  border-color: var(--wq-copy-label-text, ${T.labelText});
}

.${COPY_FIELD_CLASS}[data-overflow='truncate'] span.${COPY_VALUE_CLASS} {
  display: block;
  align-self: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.${COPY_FIELD_CLASS}[data-overflow='wrap'] span.${COPY_VALUE_CLASS} {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.${COPY_FIELD_CLASS}[data-overflow='scroll'] span.${COPY_VALUE_CLASS} {
  white-space: pre;
  overflow-x: auto;
}

.${COPY_BUTTON_CLASS} {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  padding: 0 10px;
  border: 0;
  border-left: 1px solid var(--wq-copy-border, ${T.border});
  background: var(--wq-copy-button-bg, ${T.buttonBg});
  color: var(--wq-copy-button-text, ${T.buttonText});
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.${COPY_BUTTON_CLASS}:hover:not(:disabled) {
  background: var(--wq-copy-button-hover-bg, ${T.buttonHoverBg});
}

.${COPY_BUTTON_CLASS}:focus-visible {
  outline: 2px solid var(--wq-copy-label-text, ${T.labelText});
  outline-offset: -2px;
}

.${COPY_BUTTON_CLASS}:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.${COPY_BUTTON_CLASS}[data-copied='true'] {
  background: var(--wq-copy-copied-bg, ${T.copiedBg});
  color: var(--wq-copy-copied-text, ${T.copiedText});
}

.wq-copy__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
`

const STYLE_ID = 'wq-copy-field-styles'

/**
 * Inject the base stylesheet once. It goes in at the top of `<head>`, so a
 * consumer's own stylesheet — already in the document — wins on equal
 * specificity. SSR-safe.
 */
export function ensureCopyFieldStyles(): void {
  if (typeof document === 'undefined') return
  if (document.getElementById(STYLE_ID)) return
  const el = document.createElement('style')
  el.id = STYLE_ID
  el.textContent = copyFieldCss
  document.head.insertBefore(el, document.head.firstChild)
}

/**
 * Copy text to the clipboard.
 *
 * Uses the async Clipboard API, and falls back to a hidden `<textarea>` +
 * `document.execCommand('copy')` where that API is missing (an insecure
 * origin, an old browser). Rejects when both fail.
 */
export async function copyText(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch (error) {
      if (typeof document === 'undefined') throw error
    }
  }
  if (typeof document === 'undefined') throw new Error('Clipboard unavailable')
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.top = '-1000px'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  try {
    const ok = document.execCommand('copy')
    if (!ok) throw new Error('Copy command was refused')
  } finally {
    document.body.removeChild(area)
  }
}
