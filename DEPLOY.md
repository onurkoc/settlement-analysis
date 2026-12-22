# Deployment auf Cloudflare Pages

Die App ist statisch: Der Ordner `app/` wird so ausgeliefert, wie er im
Repo liegt. Es gibt keinen Build-Schritt und keinen Server.

| | |
| --- | --- |
| Hosting | Cloudflare Pages, eigenes Projekt nur für diese App |
| Projektname | `settlement-analysis` |
| Repo | `github.com/onurkoc/settlement-analysis` |
| Produktions-Branch | `main` |
| Vorschau-Branch | `dev` |
| Build-Befehl | keiner |
| Ausgabeordner | `app` |
| Adresse | `https://settlement.onurkoc.net/` |
| pages.dev-Adresse | `https://settlement-analysis-6w8.pages.dev/` (Stand von `main`) |
| Vorschau-Adresse | `https://dev.settlement-analysis-6w8.pages.dev/` (Stand von `dev`) |

Cloudflare hat dem Projektnamen `-6w8` angehängt; `<projekt>` steht
unten für `settlement-analysis-6w8`.

Die App liegt im Stamm der Subdomain, nicht in einem Unterpfad. Alle
Pfade in `app/` sind relativ, die App läuft deshalb auch unter jeder
Vorschau-Adresse.

`apps.onurkoc.net` ist eine separate Startseite in einem eigenen Repo
(`onurkoc/apps-landing`) und gehört nicht zu diesem Projekt.

## Stand (22.12.2026)

- Die App ist unter `https://settlement.onurkoc.net/` veröffentlicht,
  verlinkt von `apps.onurkoc.net`.
- `main` ist Produktion und Standard-Branch auf GitHub, gearbeitet wird
  auf `dev`.
- Die einmaligen Schritte (Abschnitte 1 bis 4) sind erledigt. Sie bleiben
  als Nachschlagewerk stehen, falls das Projekt neu angelegt werden muss.

## Neue Version veröffentlichen

1. Auf `dev` ändern, lokal ansehen (`python serve.py`).
2. `npm test` und `node tests/browser/check.mjs` müssen grün sein.
3. Committen und `dev` pushen. Cloudflare aktualisiert die
   Vorschau-Adresse.
4. Nach Freigabe durch Onur `dev` nach `main` zusammenführen (Merge
   Commit) und `main` pushen. Cloudflare veröffentlicht selbst, meist in
   weniger als einer Minute.
5. Auf `https://settlement.onurkoc.net/` die Prüfliste unten durchgehen,
   mindestens die Punkte 1, 4 und 11. Direkt nach dem Deployment kann eine
   einzelne Datei noch einige Sekunden die alte sein; dann nochmals neu
   laden.

Zurück auf einen alten Stand: im Dashboard beim gewünschten Deployment
«Rollback».

**Fehlende Dateien:** Die App hat keine eigene `404.html`. Cloudflare
antwortet auf eine unbekannte Adresse deshalb mit der Startseite und
Status 200, nicht mit 404.

## 1 Projekt anlegen (Cloudflare-Dashboard, erledigt)

1. **Workers & Pages** öffnen, neues **Pages**-Projekt anlegen, Variante
   «mit Git verbinden» (Connect to Git).
2. GitHub-Konto verbinden und der Cloudflare-App den Zugriff auf das
   Repo `onurkoc/settlement-analysis` geben (nur dieses Repo genügt).
3. Einstellungen des Projekts:

   | Feld | Wert |
   | --- | --- |
   | Projektname | `settlement-analysis` |
   | Produktions-Branch | `main` |
   | Framework-Vorgabe | keine (None) |
   | Build-Befehl | leer lassen |
   | Build-Ausgabeordner | `app` |
   | Stammverzeichnis | leer lassen (Stamm des Repos) |
   | Umgebungsvariablen | keine |

4. Speichern und deployen.

## 2 Produktions- und Vorschau-Branch (erledigt)

1. Im Projekt: **Settings**, Abschnitt **Builds**, **Branch control**.
2. Production branch: `main`, automatische Deployments ein.
3. Preview branch: «Custom», Include `dev`.

So entsteht bei jedem Push auf `dev` ein Vorschau-Deployment, bei
jedem Push oder Merge auf `main` ein Produktions-Deployment.

Adressen eines Vorschau-Deployments:

- `https://<hash>.<projekt>.pages.dev/` – genau dieser Stand, bleibt.
- `https://dev.<projekt>.pages.dev/` – immer der neuste Stand von `dev`.

Vorschau-Adressen sendet Cloudflare mit `X-Robots-Tag: noindex`; sie
erscheinen nicht in Suchmaschinen.

## 3 Eigene Domain (erledigt)

Voraussetzung: `onurkoc.net` liegt als Zone im selben Cloudflare-Konto.

1. Im Projekt: **Custom domains**, Domain einrichten.
2. `settlement.onurkoc.net` eintragen und bestätigen.
3. Cloudflare legt den DNS-Eintrag (CNAME auf `<projekt>.pages.dev`)
   selbst an und stellt das Zertifikat aus. Warten, bis der Status
   «aktiv» ist.
4. `https://settlement.onurkoc.net/` öffnen und die Prüfliste noch
   einmal durchgehen.

Den CNAME nicht von Hand im DNS anlegen, ohne die Domain im
Pages-Projekt einzutragen: Die Adresse antwortet dann mit einem Fehler.

## 4 Cache-Regel der Zone (erledigt)

Der Hostname `settlement.onurkoc.net` gehört in die
Cache-Regel «Pages-Apps: Header der Quelle» der Zone `onurkoc.net`.
Nach einer Änderung daran Punkt 2 der Prüfliste auf der eigenen Domain
wiederholen.

## Cache-Regeln der App (`app/_headers`)

Cloudflare Pages liest die Datei `_headers` im Ausgabeordner.

| Dateien | Cache-Control | Wirkung |
| --- | --- | --- |
| `/`, `index.html`, `*.js`, `*.css`, `core/*.js`, `ui/*.js`, `plots/*.js` | `no-cache` | Der Browser fragt bei jedem Aufruf nach, ob die Datei neu ist. Eine neue Version erscheint beim normalen Neuladen. |
| `vendor/*` | `public, max-age=31536000, immutable` | BokehJS und KaTeX (mit den `.woff2`-Fonts) bleiben ein Jahr im Browser. |

Zwei Regeln, die beim Ändern zu beachten sind:

- **Die Regeln dürfen sich nicht überlappen.** Trifft mehr als eine
  Regel mit demselben Kopf auf eine Datei zu, hängt Cloudflare die Werte
  aneinander. Darum steht dort `/:file.js` (ein Name ohne `/`) und nicht
  `/*.js`, das auch `vendor/` treffen würde. Ein neuer Unterordner in
  `app/` braucht eine eigene Regel. `tests/headers.test.js` prüft, dass
  jede Datei von genau einer Regel getroffen wird.
- **Eine neue Version einer Bibliothek braucht einen neuen Datei- oder
  Ordnernamen** (mit der Versionsnummer, z. B. `bokeh-3.10.1.min.js`,
  `katex-0.19.0/`), sonst behalten Browser die alte Datei bis zu einem
  Jahr. Die Namen stehen in `app/index.html` und `app/info.js`.

`_headers` gilt nur auf Cloudflare Pages. Lokal sendet `serve.py` für
alle Dateien `Cache-Control: no-store`.

## Prüfliste nach dem Deployment

Zuerst auf der Vorschau, dann auf der eigenen Domain.
Vorher lokal: `npm test` und `node tests/browser/check.mjs` grün.

1. **Seite lädt.** Startseite mit den drei Diagrammen und dem
   Ergebnisfeld, keine Meldung «The app could not be started».
2. **Köpfe.** In den Entwicklerwerkzeugen (F12, Netzwerk) oder mit
   `curl -I`:
   - die Seite selbst, `…/app.js`, `…/style.css`, `…/core/trough.js`,
     `…/ui/inputs.js`, `…/plots/trough.js`: `Cache-Control: no-cache`,
     genau ein Wert.
   - `…/vendor/bokeh-3.10.1.min.js`, `…/vendor/katex-0.19.0/katex.mjs`,
     eine `.woff2`-Datei aus `…/vendor/katex-0.19.0/fonts/`:
     `Cache-Control: public, max-age=31536000, immutable`, genau ein
     Wert.
   - `.js` und `.mjs` kommen mit einem JavaScript-Typ
     (`Content-Type: text/javascript` oder `application/javascript`).
3. **Cache ohne Ctrl+F5.** Eine sichtbare Kleinigkeit ändern (z. B. den
   Text des Hinweises im Tab «Information» in `app/index.html`),
   committen, pushen, das neue Deployment abwarten. Die Seite **normal**
   neu laden (F5, nicht Ctrl+F5): Die neue Version erscheint. Danach die
   Änderung zurücknehmen.
4. **Desktop.** Eingaben links in den Gruppen Building, Tunnels,
   Assessment (auf- und zuklappbar, beim Laden offen), Diagramme rechts,
   höchstens 950 px breit. Default 1 Röhre: S_max 29.84 mm, Kategorie
   «2 – Slight», Screening «Second stage required». Umschalten auf 2
   Röhren: Röhren bei ±6.75 m, Kategorie «2 – Slight», ε_p = 1.051·10⁻³.
   - Das Gebäude steht als Fassade mit Beschriftung auf der x-Achse; seine
     Kanten liegen im oberen und im mittleren Diagramm genau übereinander.
   - Die Nullpunkte beider y-Achsen im Muldendiagramm liegen auf gleicher
     Höhe. Achsenbereiche: x −50…50 m, Setzung −149…30 mm, Tiefe −40…8 m;
     Setzungs- und Tiefenachse wachsen nur, wenn Tunnel oder Kurven sonst
     aus dem Bild laufen (H = 50 m: Tunnel sichtbar).
   - Die Diagramme lassen sich nicht verschieben oder zoomen (Ziehen,
     Mausrad, Klick auf die Legende ohne Wirkung), nur Ablesen per Hover.
5. **Phone.** Auf einem echten Handy öffnen: Eingaben eingeklappt über
   den Diagrammen, aufklappbar, kein seitliches Scrollen, Zahlentastatur
   in den Eingabefeldern, Legenden unter den Diagrammen.
6. **Farbschema.** Umschalter oben rechts: «System» folgt dem
   Betriebssystem, «Light» und «Dark» erzwingen das Schema, auch gegen
   die Systemeinstellung. Seite und Diagramme wechseln sofort, das
   Kategorie-Etikett bleibt gut lesbar. Nach dem Neuladen bleibt die
   Wahl erhalten (im Browser gespeichert, nicht im Link).
7. **PNG.** In jedem Diagramm das Speichern-Symbol oben rechts:
   Es wird eine PNG-Datei geladen, im hellen Thema, auch im Dunkelmodus.
8. **CSV.** «Export CSV»: Datei mit den Abschnitten Inputs, Results,
   Trough, Fields; Semikolon als Trennzeichen, Punkt als Dezimalzeichen;
   lässt sich in Excel öffnen.
9. **Copy link.** «Copy link», Link in einem neuen Fenster öffnen:
   dieselben Eingaben und Ergebnisse.
10. **Information.** Tab «Information»: Formeln gesetzt (KaTeX), Tabellen
    der K-Werte und der Schadenskategorien, Quellen.
11. **Konsole** (F12): keine Fehler, keine Anfrage an fremde Adressen
    (alles kommt von der eigenen Adresse, kein CDN).
