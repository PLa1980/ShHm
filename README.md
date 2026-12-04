# TA-laskin

Kolme offline-verkkosovellusta, jotka lisätään iPhonen Koti-valikkoon. Jokainen on omassa kansiossaan ja omassa
osoitteessaan, asennetaan erikseen ja pitää omat tietonsa.

| Sovellus | Kansio | Osoite | Sivut |
|---|---|---|---|
| TA-laskin (pääsovellus, web 2.7) | `ta-laskin/` | https://pla1980.github.io/PST/ta-laskin/ | Asema, Kortti, Kolmio, TJ, PP, Kartta, Profiili |
| TA-laskin V1 (1.0) | `v1/` | https://pla1980.github.io/PST/v1/ | Kartta, PP, TJ, Kolmio, Asetukset ja muistiinpanot |
| TA-laskin V2 (1.0) | `v2/` | https://pla1980.github.io/PST/v2/ | Kartta, PP, TJ, Asetukset ja muistiinpanot |

Etusivu, jolta kaikkiin pääsee: https://pla1980.github.io/PST/

## Käyttöönotto (tehdään kerran)

Osoitteet alkavat toimia, kun GitHub Pages on päällä:
Settings → Pages → Source: "Deploy from a branch" → Branch: `main`, kansio `/ (root)` → Save. Odota noin minuutti.

## Asennus iPhoneen

1. Avaa haluamasi version osoite Safarissa.
2. Paina Jaa-painiketta ja valitse "Lisää Koti-valikkoon".
3. Avaa sovellus kerran Koti-valikosta verkon ollessa päällä. Sen jälkeen se toimii myös lentotilassa.

Tarkemmat ohjeet ovat kunkin kansion tiedostossa `LUEMINUT.txt`.

## Päivitys

Sovellus latautuu puhelimeen välimuistista, joten muutettu tiedosto tulee käyttöön vasta, kun versio vaihtuu.
Kun muutat sovellusta, nosta versio kahdessa paikassa samassa kansiossa:

- `index.html`: rivi `const VERSION=…`
- `sw.js`: välimuistin nimi rivillä `const P=…,C=P+"…"`

Kun sovellus sen jälkeen avataan verkossa, alareunaan tulee ilmoitus "Uusi versio ladattu – päivitä napauttamalla".

## Miten V1 ja V2 on tehty

V1 ja V2 tehdään pääsovelluksesta koneellisesti: `koonti/build.js` poistaa pois jätetyt sivut ja lisää muistiinpanot
(`koonti/osat/`). Laskentaosa on sama muuttamaton lohko kuin pääsovelluksessa, ja koonti tarkistaa sen.
Kun pääsovellus muuttuu, uudet versiot saa ajamalla repositorion juuressa:

```bash
node koonti/build.js ta-laskin koonti/ikonit .
```

Versioiden nimet, versionumerot ja sivut ovat tiedoston `koonti/build.js` alussa. Kuvakkeet (`koonti/ikonit/`) on tehty
komennolla `node koonti/icons.js ta-laskin koonti/ikonit`; se tarvitsee Playwrightin, koonti ei.
