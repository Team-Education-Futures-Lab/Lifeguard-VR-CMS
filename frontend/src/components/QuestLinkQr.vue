<script setup>
// The quest link code as a QR code for the Quest camera (specs/013 FR-002..FR-006, research R1-R6).
import QrCode from './QrCode.vue'

defineProps({ code: { type: String, required: true } })

// Fixed format agreed with the Quest app (contracts/qr-content.md).
const QR_PREFIX = 'LIFEGUARDVR:'
</script>

<template>
  <!-- Alphanumeric mode keeps 20 characters in a version 1 code (21x21, specs/013 research R3). -->
  <QrCode
    class="quest-link-qr"
    :text="QR_PREFIX + code"
    mode="Alphanumeric"
    :module-px="12"
    label="QR-code van de koppelcode"
    error-text="De QR-code kan niet getoond worden. Typ de code in op de Quest."
  />
</template>
