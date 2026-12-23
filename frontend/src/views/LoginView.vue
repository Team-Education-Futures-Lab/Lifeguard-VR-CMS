<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { safeRedirect } from '../lib/redirect'
import { useAuth } from '../stores/auth'
import AuthCard from '../components/AuthCard.vue'
import Icon from '../components/Icon.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuth()
const loginCode = ref('')

async function login(password) {
  await auth.loginOrganisation(loginCode.value, password)
  router.replace(safeRedirect(route.query.redirect, { admin: false }) ?? '/course-library')
}
</script>

<template>
  <AuthCard title="Inloggen" password-id="login-password" hint="Wachtwoord vergeten? Neem contact op met de beheerder." :login="login">
    <div class="field">
      <label for="login-code">Organisatiecode</label>
      <input id="login-code" v-model="loginCode" class="input" autocomplete="username" autocapitalize="characters" required autofocus />
    </div>
    <template #other>
      <RouterLink to="/admin/login" class="btn" data-test="admin-login-link"><Icon name="admin" :size="18" />Beheerder? Log hier in</RouterLink>
    </template>
  </AuthCard>
</template>
