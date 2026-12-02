# Van Dokkumburg Spellen

Spellen-webapp voor de kinderen, live op https://games.vandokkumburg.com (GitHub Pages).

- `index.html` bevat het startscherm en alle spellen. Een nieuw spel voeg je toe aan de lijst `GAMES`.
- `sw.js` zorgt dat de app offline werkt. Verhoog `VERSIE` na elke wijziging.
- `manifest.webmanifest` en de iconen maken de app installeerbaar ("Toevoegen aan startscherm").

- `turbosprint/` bevat het 3D-renspel Turbosprint (three.js staat lokaal in die map, zodat het offline werkt). Nieuwe bestanden daar ook in `BESTANDEN` van `sw.js` zetten.
