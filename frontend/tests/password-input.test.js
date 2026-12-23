import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import PasswordInput from '../src/components/PasswordInput.vue'

// The password field with a show/hide button (specs/025 FR-021 – FR-024, contracts/ui.md § 5).

function mountInput(props = {}) {
  const value = ref('')
  const onSubmit = vi.fn((e) => e.preventDefault())
  const Harness = defineComponent({
    setup: () => () =>
      h('form', { onSubmit }, [h(PasswordInput, { id: 'pw', modelValue: value.value, 'onUpdate:modelValue': (v) => (value.value = v), ...props })]),
  })
  const wrapper = mount(Harness, { attachTo: document.body })
  return { wrapper, value, onSubmit, input: wrapper.get('input'), toggle: wrapper.get('[data-test="password-toggle"]') }
}

describe('PasswordInput', () => {
  it('starts hidden and passes its attributes to the field', () => {
    const { input, toggle } = mountInput({ invalid: true, required: true })
    expect(input.attributes()).toMatchObject({ id: 'pw', type: 'password', autocomplete: 'new-password' })
    expect(input.attributes('required')).toBeDefined()
    expect(input.classes()).toContain('invalid')
    expect(toggle.attributes()).toMatchObject({ type: 'button', 'aria-label': 'Wachtwoord tonen', 'aria-pressed': 'false' })
    expect(toggle.findComponent({ name: 'Icon' }).props('name')).toBe('eye')
  })

  it('shows and hides what was typed, without changing it or sending the form', async () => {
    const { input, toggle, value, onSubmit } = mountInput()
    await input.setValue('geheim-123')
    await toggle.trigger('click')
    expect(input.attributes('type')).toBe('text')
    expect(toggle.attributes()).toMatchObject({ 'aria-label': 'Wachtwoord verbergen', 'aria-pressed': 'true' })
    expect(toggle.findComponent({ name: 'Icon' }).props('name')).toBe('eyeoff')
    await toggle.trigger('click')
    expect(input.attributes('type')).toBe('password')
    expect(input.element.value).toBe('geheim-123')
    expect(value.value).toBe('geheim-123')
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
