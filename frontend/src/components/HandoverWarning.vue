<script setup>
// Nothing is sent to an organisation: the administrator passes the login details on (specs/025
// FR-025, FR-026). Always there, so it is plain text and not an alert for screen readers.
import Icon from './Icon.vue'
</script>

<template>
  <div class="handover" data-test="handover-warning">
    <Icon name="alert" :size="20" />
    <span>Geef de organisatiecode en het wachtwoord zelf door aan de organisatie.</span>
  </div>
</template>

<style scoped>
.handover {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 2px solid var(--err);
  border-radius: var(--r);
  background: var(--err-soft);
  color: var(--fg);
  font-weight: 500;
}
.handover svg { color: var(--err); }
</style>
