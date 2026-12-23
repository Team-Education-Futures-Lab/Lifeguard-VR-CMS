<script setup>
import { onMounted, ref } from 'vue'

// How to show the view of the Quest on the school screen (specs/017 FR-040, contracts/ui.md):
// with the cast function of the Quest itself; the website needs no settings for it. Open when the
// address ends in #casten (link from "Klassikale les"), and then also in view: the router does not
// scroll to a # address (specs/025 research R3).
const open = window.location.hash === '#casten'
const block = ref(null)
onMounted(() => {
  if (open) block.value.scrollIntoView?.()
})
</script>

<template>
  <details id="casten" ref="block" class="card casting-help" :open="open">
    <summary>Beeld van de Quest op het schoolscherm</summary>
    <p>
      Wil de klas zien wat de speler in de bril ziet? Gebruik dan de castfunctie van de Quest. Daar hoef je op
      deze website niets voor in te stellen.
    </p>

    <h3>Naar een tv of Chromecast</h3>
    <ol>
      <li>Zorg dat de Quest en de tv of Chromecast op hetzelfde wifi-netwerk zitten.</li>
      <li>Druk op de Quest op de Meta-knop van de rechtercontroller om het menu te openen.</li>
      <li>Kies <strong>Casten</strong> (Cast) en kies de tv of Chromecast.</li>
    </ol>

    <h3>Naar de laptop aan het digibord</h3>
    <ol>
      <li>
        Open op de laptop in Chrome of Edge de
        <a href="https://www.oculus.com/casting" target="_blank" rel="noopener noreferrer">castpagina van Meta</a>
        en log in met hetzelfde Meta-account als de Quest.
      </li>
      <li>Kies op de Quest <strong>Casten</strong> en daarna <strong>Computer</strong>.</li>
      <li>Zet het venster op de laptop schermvullend.</li>
    </ol>

    <h3>Lukt het niet?</h3>
    <ul>
      <li>
        Schoolwifi blokkeert casten vaak. Zet dan de hotspot van een telefoon aan en verbind de Quest en de laptop
        allebei met die hotspot.
      </li>
      <li>Of sluit de Quest met een USB-kabel aan op de laptop en cast via de kabel.</li>
      <li>Voor de klassikale les zelf hebben de Quest, de laptop en de telefoons wel internet nodig.</li>
    </ul>
  </details>
</template>

<style scoped>
.casting-help summary { cursor: pointer; font-weight: 600; font-size: 1.1rem; }
.casting-help h3 { margin: 16px 0 6px; font-size: 1rem; }
.casting-help ol, .casting-help ul { margin: 0; padding-left: 1.4em; }
.casting-help li + li { margin-top: 4px; }
</style>
