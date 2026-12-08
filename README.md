# Van Dokkumburg Spellen

Spellen-webapp voor de kinderen, live op https://games.vandokkumburg.com (GitHub Pages).

- `index.html` bevat het startscherm en alle spellen. Een nieuw spel voeg je toe aan de lijst `GAMES`.
- `sw.js` zorgt dat de app offline werkt. Eerst internet, anders de bewaarde versie (ook voor `../sessie.js`, `../speeltijd.js`, `../updates.js`). Verhoog `VERSIE` na elke wijziging. Bij openen kijkt `../updates.js` of er een nieuwere versie is.
- `manifest.webmanifest` en de iconen maken de app installeerbaar ("Toevoegen aan startscherm").

- `turbosprint/` bevat het 3D-renspel Turbosprint (three.js staat lokaal in die map, zodat het offline werkt). Nieuwe bestanden daar ook in `BESTANDEN` van `sw.js` zetten.

## Let op: geschiedenis herschreven (2 december 2026)

De geschiedenis van `main` is herschreven om een foto zonder rechten te verwijderen. De nieuwe geschiedenis begint vanaf commit `6fc6836` (versie 57). Heb je een oudere lokale kopie of een eigen branch van vóór die datum? Doe dan eerst `git fetch origin && git reset --hard origin/main`, of zet je eigen commits opnieuw bovenop met `git rebase --onto origin/main <oude-basis>`. Doe geen merge met de oude geschiedenis, anders komt de foto terug.

Voor elke release: test alle spellen met `test-alle-spellen.mjs` (in de projectmap) op iPhone staand en liggend, iPad en computer.

## Ontsnap! (escape-kamers)

- Ook voor kinderen die nog niet lezen: elke melding wordt voorgelezen (`spreek()`, Nederlandse stem van het toestel; de 🔊-knop leest altijd voor, ook als het geluid uit staat). De grote gele 💡-knop geeft hulp: de zin wordt voorgelezen en een hand 👆 wijst eerst het voorwerp in de tas aan en daarna de plek in de kamer (`aim` per kamer, één regel per hint). Hulp kost 15 seconden, één keer per stap. Na 40 s zonder voortgang gaat de lamp kloppen.
- Een gevonden voorwerp staat meteen gekozen in je hand.
- Eerst vier makkelijke kamers (⭐): slaapkamer, tuin, boerderij, kasteel. Daarna de zes moeilijkere (⭐⭐). Nieuwe kamer: object in `ROOMS` met `n`, `ic`, `hints`, `aim`, `draw`, `tap`, `step`.
- Welke kamers klaar zijn staat per toestel in `esc_klaar` (namen); de oude teller `esc_done` wordt daarbij overgenomen.
- Sven Sprint en Sven Springt zijn op 8 december 2026 weggehaald (versie 92).
