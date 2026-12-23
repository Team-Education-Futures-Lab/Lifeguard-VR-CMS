<script setup>
// The login block of an organisation and of the administrator (specs/026 research R8). The hint and the
// message are below the block, outside its size: the block is the same on both pages, without empty
// room in it, and nothing moves when a message comes or goes.
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { defaultStyle } from '../config/defaultStyle'
import { useStyle } from '../stores/style'
import Icon from './Icon.vue'

const props = defineProps({
  title: { type: String, required: true },
  passwordId: { type: String, required: true },
  // Below the block, above the message.
  hint: { type: String, default: '' },
  // (password) => Promise; its error is shown in the block.
  login: { type: Function, required: true },
})

const route = useRoute()
const password = ref('')
const showPassword = ref(false)
const error = ref('')
const busy = ref(false)
const notice = computed(() => (route.query.reason === 'expired' ? 'Je sessie is verlopen. Log opnieuw in.' : ''))

onMounted(() => useStyle().applyDefault())

async function submit() {
  error.value = ''
  busy.value = true
  try {
    await props.login(password.value)
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <div class="auth-block">
      <form class="auth-card" @submit.prevent="submit">
        <img :src="defaultStyle.fullLogoUrl" alt="Nationale Raad Zwemveiligheid" class="auth-logo" data-test="auth-logo" />
        <h1>{{ title }}</h1>

        <!-- The field for who logs in. -->
        <slot />
        <div class="field">
          <label :for="passwordId">Wachtwoord</label>
          <div class="password-field">
            <input :id="passwordId" v-model="password" :type="showPassword ? 'text' : 'password'" class="input" autocomplete="current-password" required />
            <button
              type="button"
              class="icon-btn password-toggle"
              data-test="password-toggle"
              :aria-label="showPassword ? 'Wachtwoord verbergen' : 'Wachtwoord tonen'"
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
            >
              <Icon :name="showPassword ? 'eyeoff' : 'eye'" :size="18" />
            </button>
          </div>
        </div>

        <button class="btn btn-primary" :disabled="busy">Inloggen</button>
        <!-- The button to the other login page. -->
        <slot name="other" />
      </form>
      <div class="auth-below">
        <p v-if="hint" class="muted small" data-test="auth-hint">{{ hint }}</p>
        <div data-test="auth-message">
          <p v-if="error" class="error" role="alert">{{ error }}</p>
          <p v-else-if="notice" class="notice" role="status">{{ notice }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
