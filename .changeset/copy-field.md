---
'@whereq/react': minor
---

Add `CopyField` — a value with a copy button (an address, a key, an install command), migrated from the address bars of the whereq family's dApps and made generic. The label sits inline or stacked above the field; a long value is truncated with an ellipsis (or wraps / scrolls) instead of pushing a horizontal scrollbar, and still copies in full. Copied state, a live-region announcement, a `document.execCommand` fallback (`copyText`) and `--wq-copy-*` theming are included.
