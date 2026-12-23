<script setup>
// A field for a new password with a show/hide button, as on the login pages (specs/025 FR-021 –
// FR-024). It only ever shows what was just typed: the server never returns a password. Other
// attributes, such as id and required, go to the field.
import Icon from './Icon.vue'

defineOptions({ inheritAttrs: false })
defineProps({ invalid: Boolean })
const password = defineModel({ type: String, default: '' })
const visible = defineModel('visible', { type: Boolean, default: false })
</script>

<template>
  <div class="password-field">
    <input v-bind="$attrs" v-model="password" :type="visible ? 'text' : 'password'" class="input" :class="{ invalid }" autocomplete="new-password" />
    <button
      type="button"
      class="icon-btn password-toggle"
      data-test="password-toggle"
      :aria-label="visible ? 'Wachtwoord verbergen' : 'Wachtwoord tonen'"
      :aria-pressed="visible"
      @click="visible = !visible"
    >
      <Icon :name="visible ? 'eyeoff' : 'eye'" :size="18" />
    </button>
  </div>
</template>
