# Regels voor Claude in deze repo

De vaste regels van het project staan in [`.specify/memory/constitution.md`](.specify/memory/constitution.md).
Hieronder staat alleen hoe Claude hier werkt.

## Specs die alleen over UI gaan: eerst laten zien, dan pas alle tests

Dit geldt voor een spec die alleen gaat over hoe schermen eruitzien, wat erop staat en hoe je ze bedient, zoals spec 025.

1. Bouw de spec. Draai onderweg alleen de tests van het onderdeel waaraan je werkt, niet de hele testsuite.
2. Laat daarna het resultaat zien (schermafbeeldingen en hoe je het zelf kunt openen) en vraag om feedback. Start de hele
   testsuite nog niet.
3. Verwerk de feedback en laat het opnieuw zien, tot de gebruiker zegt dat er geen feedback meer is.
4. Draai pas dan de hele testsuite: frontend, backend, e2e en lint.

Zeg bij het laten zien duidelijk dat de hele testsuite nog niet gedraaid is. Vink de taak "alle tests draaien" pas af na
stap 4.
