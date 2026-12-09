<script setup>
// Typing the 6-digit code of the school screen (specs/017 contracts/ui.md).
import { ref } from 'vue'

const props = defineProps({ error: { type: String, default: '' }, initial: { type: String, default: '' } })
const emit = defineEmits(['submit'])
const code = ref(props.initial)

function submit() {
  const clean = code.value.replace(/\s/g, '')
  if (clean) emit('submit', clean)
}
</script>

<template>
  <form class="code-entry" data-test="code-entry" @submit.prevent="submit">
    <label for="code" class="big">Typ de code van het scherm</label>
    <input
      id="code"
      v-model="code"
      class="code-input"
      inputmode="numeric"
      autocomplete="off"
      maxlength="7"
      placeholder="000 000"
    />
    <p v-if="error" class="error" role="alert" data-test="code-error">{{ error }}</p>
    <button class="primary" type="submit">Meedoen</button>
  </form>
</template>
