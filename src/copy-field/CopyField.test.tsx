import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { CopyField } from './CopyField'
import { copyFieldCssVars, copyText } from './styles'

const writeText = vi.fn<(text: string) => Promise<void>>()

beforeEach(() => {
  writeText.mockReset()
  writeText.mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })
})

afterEach(() => {
  vi.useRealTimers()
})

const copyButton = () => screen.getByRole('button')

describe('CopyField', () => {
  it('shows the value and names it with its label', () => {
    render(<CopyField label="Contract" value="0x1EC0000000000000000094CAb" />)
    const value = screen.getByText('0x1EC0000000000000000094CAb')
    expect(value.getAttribute('aria-labelledby')).toBe(screen.getByText('Contract').id)
    expect(value.getAttribute('title')).toBe('0x1EC0000000000000000094CAb')
  })

  it('shows displayValue but copies the full value', async () => {
    const onCopy = vi.fn()
    render(
      <CopyField value="0x1EC0000000000000000094CAb" displayValue="0x1EC…94CAb" onCopy={onCopy} />,
    )
    expect(screen.getByText('0x1EC…94CAb')).toBeTruthy()
    await act(async () => {
      fireEvent.click(copyButton())
    })
    expect(writeText).toHaveBeenCalledWith('0x1EC0000000000000000094CAb')
    expect(onCopy).toHaveBeenCalledWith('0x1EC0000000000000000094CAb')
  })

  it('puts an inline label inside the field and a stacked one above it', () => {
    const { container, rerender } = render(<CopyField label="Install" value="pnpm add x" />)
    expect(container.querySelector('.wq-copy__field > .wq-copy__label')).toBeTruthy()
    rerender(<CopyField label="Install" labelPlacement="stacked" value="pnpm add x" />)
    expect(container.querySelector('.wq-copy > .wq-copy__label')).toBeTruthy()
    expect(container.querySelector('.wq-copy__field > .wq-copy__label')).toBeNull()
  })

  it('turns the button into "copied", announces it, and resets', async () => {
    vi.useFakeTimers()
    render(<CopyField value="abc" copiedDuration={1000} />)
    expect(copyButton().getAttribute('aria-label')).toBe('Copy to clipboard')
    await act(async () => {
      fireEvent.click(copyButton())
    })
    expect(copyButton().getAttribute('aria-label')).toBe('Copied')
    expect(copyButton().getAttribute('data-copied')).toBe('true')
    expect(screen.getByRole('status').textContent).toBe('Copied')
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(copyButton().getAttribute('aria-label')).toBe('Copy to clipboard')
  })

  it('reports a refused copy', async () => {
    const error = new Error('denied')
    writeText.mockRejectedValue(error)
    const exec = vi.fn(() => false)
    Object.defineProperty(document, 'execCommand', { configurable: true, value: exec })
    const onCopyError = vi.fn()
    render(<CopyField value="abc" onCopyError={onCopyError} />)
    await act(async () => {
      fireEvent.click(copyButton())
    })
    expect(exec).toHaveBeenCalledWith('copy')
    expect(onCopyError).toHaveBeenCalled()
    expect(copyButton().getAttribute('data-copied')).toBeNull()
  })

  it('disables the button when the value is empty or the field is disabled', () => {
    const { rerender } = render(<CopyField value="" placeholder="0x??" />)
    expect((copyButton() as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText('0x??').getAttribute('data-empty')).toBe('true')
    rerender(<CopyField value="abc" disabled />)
    expect((copyButton() as HTMLButtonElement).disabled).toBe(true)
  })

  it('edits the value when editable', async () => {
    function Editable() {
      const [value, setValue] = useState('a')
      return <CopyField label="Address" editable value={value} onValueChange={setValue} />
    }
    render(<Editable />)
    const input = screen.getByRole('textbox') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'abc' } })
    expect(input.value).toBe('abc')
    await act(async () => {
      fireEvent.click(copyButton())
    })
    expect(writeText).toHaveBeenCalledWith('abc')
  })

  it('sets only the theme tokens that were passed, and the overflow mode', () => {
    const { container } = render(
      <CopyField value="abc" overflow="wrap" theme={{ buttonBg: '#f5a623' }} />,
    )
    const root = container.firstChild as HTMLElement
    expect(root.getAttribute('data-overflow')).toBe('wrap')
    expect(root.style.getPropertyValue('--wq-copy-button-bg')).toBe('#f5a623')
    expect(root.style.getPropertyValue('--wq-copy-bg')).toBe('')
  })

  it('forwards the ref and extra DOM props', () => {
    const ref = { current: null as HTMLDivElement | null }
    render(<CopyField ref={ref} value="abc" data-testid="field" />)
    expect(ref.current).toBe(screen.getByTestId('field'))
  })
})

describe('copyFieldCssVars', () => {
  it('maps theme keys to --wq-copy-* properties', () => {
    expect(copyFieldCssVars({ labelText: 'red', radius: '0' })).toEqual({
      '--wq-copy-label-text': 'red',
      '--wq-copy-radius': '0',
    })
  })
})

describe('copyText', () => {
  it('uses the Clipboard API when it is there', async () => {
    await copyText('hi')
    expect(writeText).toHaveBeenCalledWith('hi')
  })
})
