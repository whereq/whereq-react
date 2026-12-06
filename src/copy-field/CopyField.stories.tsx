import type { Meta, StoryObj } from '@storybook/react'
import { useState } from 'react'
import type { ComponentProps } from 'react'
import { CopyField } from './CopyField'

const ADDRESS = '0x1EC9b4dE7f2A6c3B5d8E0F1a2B3c4D5e6F794CAb'

const meta: Meta<typeof CopyField> = {
  title: 'Components/CopyField',
  component: CopyField,
  tags: ['autodocs'],
  args: {
    label: 'Contract address',
    value: ADDRESS,
    labelPlacement: 'inline',
    overflow: 'truncate',
  },
  argTypes: {
    labelPlacement: { control: 'inline-radio', options: ['inline', 'stacked'] },
    overflow: { control: 'inline-radio', options: ['truncate', 'wrap', 'scroll'] },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 520 }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'A value with a copy button — an address, a key, an install command. The label sits inline (a cell before the value) or stacked (above the field). Long values are cut with an ellipsis by default and still copy in full.',
      },
    },
  },
}
export default meta

type Story = StoryObj<typeof CopyField>

export const Inline: Story = {}

export const ShortenedDisplay: Story = {
  args: { displayValue: '0x1EC…94CAb' },
}

export const Stacked: Story = {
  args: {
    label: 'Install',
    labelPlacement: 'stacked',
    value: 'pnpm add @whereq/react',
  },
}

export const Wrap: Story = {
  args: {
    label: 'Install',
    labelPlacement: 'stacked',
    overflow: 'wrap',
    value: 'yarn add @luca-game/engine @luca-game/platform react-i18next i18next',
  },
}

function EditableField(args: ComponentProps<typeof CopyField>) {
  const [value, setValue] = useState('')
  return <CopyField {...args} editable value={value} onValueChange={setValue} placeholder="0x??" />
}

export const Editable: Story = {
  render: (args) => <EditableField {...args} />,
}

export const Themed: Story = {
  args: {
    theme: {
      buttonBg: 'rgba(245, 166, 35, 0.12)',
      buttonHoverBg: 'rgba(245, 166, 35, 0.24)',
      buttonText: '#f5a623',
      border: 'rgba(245, 166, 35, 0.16)',
    },
  },
}
