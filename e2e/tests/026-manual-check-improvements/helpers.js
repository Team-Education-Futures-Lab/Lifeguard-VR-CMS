// Hulpfuncties voor de tests van spec 026.

/** Plek en maat op de pagina van het eerste element van elke selector, zodat een test kan zien of er iets verspringt. */
export const boxes = (page, selectors) =>
  page.evaluate(
    async (list) => {
      await document.fonts.ready; // een later geladen lettertype verandert de breedte van de knoppen
      return Object.fromEntries(
        list.map((selector) => {
          const r = document.querySelector(selector).getBoundingClientRect();
          return [selector, [r.x + scrollX, r.y + scrollY, r.width, r.height].map((n) => Math.round(n * 100) / 100)];
        }),
      );
    },
    selectors,
  );

/** Zegt of de inhoud van het element binnen het element past. */
export const fitsIn = (locator) => locator.evaluate((el) => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth);

/** De achtergrondkleur en het icoon van een beschikbaarheid. */
export const badgeLook = (locator) =>
  locator.evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el.querySelector('.availability-icon')).maskImage]);
