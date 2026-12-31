import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { FormField } from './form-field'
import { Input } from './input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select'

describe('FormField', () => {
  it('names a plain control and announces its error', () => {
    render(
      <FormField label="Title" error="Enter a title.">
        <Input />
      </FormField>,
    )
    const input = screen.getByRole('textbox', { name: 'Title' })
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Enter a title.')
  })

  it('names the trigger of a select, whose root renders nothing', () => {
    render(
      <FormField label="Type" hint="How the discount is counted">
        <Select value="percent">
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="percent">Percent</SelectItem>
          </SelectContent>
        </Select>
      </FormField>,
    )
    const trigger = screen.getByRole('combobox', { name: 'Type' })
    expect(trigger).toHaveAccessibleDescription('How the discount is counted')
  })
})
