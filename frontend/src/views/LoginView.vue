<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { defaultStyle } from '../config/defaultStyle'
import { safeRedirect } from '../lib/redirect'
import { useAuth } from '../stores/auth'
import { useStyle } from '../stores/style'
import Icon from '../components/Icon.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuth()

const loginCode = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)

const showPassword = ref(false)

const NOTICES = { expired: 'Je sessie is verlopen. Log opnieuw in.', logout: 'Je bent uitgelogd.' }
const notice = computed(() => NOTICES[route.query.reason] ?? '')

onMounted(() => useStyle().applyDefault())

async function submit() {
  error.value = ''
  busy.value = true
  try {
    await auth.loginOrganisation(loginCode.value, password.value)
    router.replace(safeRedirect(route.query.redirect, { admin: false }) ?? '/course-library')
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}

function togglePassword() {
  showPassword.value = !showPassword.value
}
</script>

<template>
  <div class="auth-page">
    <form class="auth-card" @submit.prevent="submit">
      <img :src="defaultStyle.fullLogoUrl" alt="Nationale Raad Zwemveiligheid" class="auth-logo" data-test="auth-logo" />
      <h1>Inloggen</h1>
      <p v-if="notice" class="notice" role="status">{{ notice }}</p>

      <div class="field">
        <label for="login-code">Organisatiecode</label>
        <input id="login-code" v-model="loginCode" class="input" autocomplete="username" autocapitalize="characters" required autofocus />
      </div>
      <div class="field">
        <label for="login-password">Wachtwoord</label>
        <div class="password-field">
          <input id="login-password" v-model="password" :type="showPassword ? 'text' : 'password'" class="input" autocomplete="current-password" required />
          <button
            type="button"
            class="icon-btn password-toggle"
            data-test="password-toggle"
            :aria-label="showPassword ? 'Wachtwoord verbergen' : 'Wachtwoord tonen'"
            :aria-pressed="showPassword"
            @click="togglePassword"
          >
            <Icon :name="showPassword ? 'eyeoff' : 'eye'" :size="18" />
          </button>
        </div>
      </div>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="btn btn-primary" :disabled="busy">Inloggen</button>
      <p class="muted small">Wachtwoord vergeten? Neem contact op met de beheerder.</p>
      <RouterLink to="/admin/login" class="btn" data-test="admin-login-link"><Icon name="admin" :size="18" />Beheerder? Log hier in</RouterLink>
    </form>
  </div>
</template>
