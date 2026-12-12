# TA-laskin

Offline-verkkosovellus iPhoneen. Sivut: Asema, Kortti, Kolmio, TJ, PP, Kartta ja Viestintä. Profiili avautuu oikean yläkulman painikkeesta.

Osoite: https://pla1980.github.io/ShHm/

## Asennus iPhoneen

1. Avaa osoite Safarissa.
2. Paina Jaa-painiketta ja valitse "Lisää Koti-valikkoon".
3. Avaa sovellus kerran Koti-valikosta verkon ollessa päällä. Sen jälkeen se toimii myös lentotilassa.

Tarkemmat ohjeet: [LUEMINUT.txt](LUEMINUT.txt).

## Päivitys

Sovellus latautuu puhelimeen välimuistista, joten muutettu tiedosto tulee käyttöön vasta, kun versio vaihtuu.
Kun muutat sovellusta, nosta versio kahdessa paikassa:

- `index.html`: rivi `const VERSION=…`
- `sw.js`: kohta `C=P+"…"` rivillä `const P=…`

Kun sovellus sen jälkeen avataan verkossa, alareunaan tulee ilmoitus "Uusi versio ladattu – päivitä napauttamalla".

Tiedot tallentuvat vain puhelimeen. Tämä sivu sisältää vain ohjelman, ei käyttäjän tietoja.
