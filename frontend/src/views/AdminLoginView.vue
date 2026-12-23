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
const username = ref('')

async function login(password) {
  await auth.loginAdmin(username.value, password)
  router.replace(safeRedirect(route.query.redirect, { admin: true }) ?? '/admin')
}
</script>

<template>
  <AuthCard title="Inloggen als beheerder" password-id="admin-password" :login="login">
    <div class="field">
      <label for="admin-username">Gebruikersnaam</label>
      <input id="admin-username" v-model="username" class="input" autocomplete="username" required autofocus />
    </div>
    <template #other>
      <RouterLink to="/login" class="btn" data-test="organisation-login-link"><Icon name="building" :size="18" />Organisatie? Log hier in</RouterLink>
    </template>
  </AuthCard>
</template>
