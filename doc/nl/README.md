# ha-git-repo-monitor
> <a href="https://elwinmage.github.io/elwintech/nl/"><img src="https://raw.githubusercontent.com/Elwinmage/elwintech/main/assets/icones/ha-house-view-component.webp" height="24" align="absmiddle" alt="ElwinTech" /></a> Onderdeel van [**ElwinTech**](https://elwinmage.github.io/elwintech/nl/) — het hele huis in Home Assistant, met zijn geanimeerde 3D-weergave: gebouw, water, aquarium, onderhoud en infrastructuur.

[![GH-release](https://img.shields.io/github/v/release/Elwinmage/ha-git-repo-monitor.svg?style=flat-square)](https://github.com/Elwinmage/ha-git-repo-monitor/releases)
[![GH-last-commit](https://img.shields.io/github/last-commit/Elwinmage/ha-git-repo-monitor.svg?style=flat-square)](https://github.com/Elwinmage/ha-git-repo-monitor/commits/main)
[![tests](https://img.shields.io/github/actions/workflow/status/Elwinmage/ha-git-repo-monitor/tests.yml?branch=main&style=flat-square&label=tests)](https://github.com/Elwinmage/ha-git-repo-monitor/actions/workflows/tests.yml)
[![HACS](https://img.shields.io/github/actions/workflow/status/Elwinmage/ha-git-repo-monitor/validate.yml?branch=main&style=flat-square&label=HACS)](https://github.com/Elwinmage/ha-git-repo-monitor/actions/workflows/validate.yml)
[![Marketplace Badge](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg?style=flat-square)](https://github.com/Elwinmage/ha-git-repo-monitor)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)

**Beschikbare talen:**
[<img src="https://flagcdn.com/48x36/fr.png" width="24" height="18" alt="Français" />](../fr/README.md)
[<img src="https://flagcdn.com/48x36/gb.png" width="24" height="18" alt="English" />](../../README.md)
[<img src="https://flagcdn.com/48x36/es.png" width="24" height="18" alt="Español" />](../es/README.md)
[<img src="https://flagcdn.com/48x36/de.png" width="24" height="18" alt="Deutsch" />](../de/README.md)
[<img src="https://flagcdn.com/48x36/pl.png" width="24" height="18" alt="Polski" />](../pl/README.md)
[<img src="https://flagcdn.com/48x36/pt.png" width="24" height="18" alt="Português" />](../pt/README.md)
[<img src="https://flagcdn.com/48x36/it.png" width="24" height="18" alt="Italiano" />](../it/README.md)
[<img src="https://flagcdn.com/48x36/nl.png" width="24" height="18" alt="Nederlands" />](README.md)

Een overzicht van al je git-repository's in Home Assistant: lokale toestand, GitHub Actions, releases, sterren en actieve installaties. Het wordt **alleen ververst wanneer er iets verandert**: een commit, een push of het einde van een workflow.

![Kaart](../img/card.png)

Het project bestaat uit twee delen in één repository:

- **een daemon** (Python) die draait op de machine met je werkkopieën. Hij publiceert alles via MQTT met de automatische detectie van Home Assistant;
- **een Lovelace-kaart** (`custom:git-repo-monitor-card`), geïnstalleerd via HACS.

> De interface van de kaart is nog niet in het Nederlands vertaald: ze verschijnt in het Engels.

## Hoe het werkt

| Aanleiding | Wat er ververst wordt |
|---|---|
| Wijziging in `.git` (inotify): commit, checkout, merge, fetch… | lokale toestand van die repository, ongeveer 2 s later |
| Elke `status_interval` (90 s) | niet-gecommitte wijzigingen, coveragerapport |
| GitHub-webhook (optioneel) | GitHub-toestand van de repository, daarna de "hot"-modus |
| Je GitHub-activiteitenfeed, elke 60 s (gratis voorwaardelijke verzoeken) | repository's waarnaar je hebt gepusht of waarvan je een release hebt gemaakt |
| "Hot"-modus, elke 20 s | na een push: fetch + workflows, tot elke run klaar is |
| Elke 20 min | volledige verversing (vangnet) |
| Eén keer per dag | actieve installaties (analytics.home-assistant.io), dagelijkse referentie voor de sterren |

Lokale gegevens: branch, upstream, commits om te pushen/pullen, niet-gecommitte wijzigingen, laatste tag, laatste commit, versie uit `manifest.json` of `package.json`, coverage gelezen uit `reports/coverage.xml` (Cobertura-formaat: de daemon voert de tests nooit uit).

GitHub-gegevens: laatste run van elke workflow, laatste release en de commits sindsdien, open pull requests, opgesplitst in die van mensen en de automatische (Dependabot, GitHub Actions en elke andere bot), issues, sterren en forks.

Actieve installaties: afkomstig uit het openbare bestand van Home Assistant analytics, voor repository's die een integratie bevatten (`custom_components/<domain>/manifest.json`). Alleen gebruikers die de gebruiksstatistieken hebben ingeschakeld worden geteld; kaarten en blueprints hebben geen cijfer.

Omdat maar een deel van de gebruikers zijn statistieken deelt, toont de kaart een schatting: de getelde installaties maal `analytics.factor` (standaard 4, in te stellen in `config.yaml`); met de muis op het getal zie je de getelde waarde. Een klein getal erboven geeft de verandering sinds gisteren (`+8`, `-4`), door de kaart gelezen uit de statistieken van de geschatte sensor; zonder verandering en tijdens de eerste dag wordt niets getoond. Beide sensoren bewaren langetermijnstatistieken, dus het verloop is te tonen met een standaardkaart:

```yaml
type: statistics-graph
chart_type: line
period: day
days_to_show: 90
stat_types: [mean]
entities:
  - sensor.git_ha_reefbeat_component_estimated_installs
  - sensor.git_ha_reeftank_component_estimated_installs
```

## Installatie

Deze handleiding gaat van een lege machine naar een werkende kaart. Reken op ongeveer twintig minuten.

Voor je begint heb je nodig: de machine met je werkkopieën, met **Docker** of **Python ≥ 3.12**; een **MQTT-broker** die al aan Home Assistant gekoppeld is (de Mosquitto-add-on is perfect) en de ingestelde **MQTT**-integratie; een geïnstalleerde **HACS**. Een GitHub-token is optioneel — zonder token toont de kaart nog altijd de lokale toestand.

### Stap 1 — MQTT-inloggegevens regelen

De daemon meldt zich bij de broker aan zoals elke andere client. Met de Mosquitto-add-on is een aparte Home Assistant-gebruiker het eenvoudigst: *Instellingen → Personen → Persoon toevoegen*, zet *Persoon mag inloggen* aan en noem hem `git_monitor`. Noteer het adres van de broker (de Home Assistant-machine, standaard poort 1883) en die gebruikersnaam met wachtwoord.

### Stap 2 — Een GitHub-token aanmaken (aanbevolen)

Op GitHub: *Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token*.

- *Repository access*: **All repositories**, of alleen de repository's die je bewaakt;
- *Permissions*: **Metadata** (lezen), **Contents** (lezen), **Actions** (lezen **en schrijven** — schrijven is alleen nodig voor *Re-run failed*), **Pull requests** (lezen).

Kopieer de waarde `github_pat_…` meteen, GitHub toont ze nooit opnieuw. Datzelfde token wordt gebruikt voor `git fetch`: SSH-remotes (`git@github.com:…`) worden voor dat commando herschreven naar HTTPS, zodat de container geen SSH-sleutel nodig heeft. Zonder token logt de daemon `No GitHub token: only the local state is monitored` en publiceert hij alleen de lokale toestand.

### Stap 3 — De configuratie schrijven

Op de machine met de repository's:

```bash
git clone https://github.com/Elwinmage/ha-git-repo-monitor
cd ha-git-repo-monitor/deploy
cp ../config.example.yaml config.yaml
```

Drie sleutels om aan te passen in `config.yaml`, de rest mag blijven zoals het is:

```yaml
host_id: alare                       # naam van deze machine in HA (standaard: de hostnaam)
mqtt:
  host: 192.168.0.109                # je broker (stap 1)
  username: git_monitor              # het wachtwoord komt uit de omgeving, stap 4
repos:
  base_dirs:
    - /srv/appdata/homeassistant/git  # map met je werkkopieën
```

Elke git-werkkopie direct onder `base_dirs` wordt bewaakt (`depth: 1`; verhoog die waarde als je repository's in submappen staan). Geheimen blijven buiten het bestand: ze worden uit de omgeving gelezen, en [`config.example.yaml`](../../config.example.yaml) documenteert alle andere sleutels.

### Stap 4 — De daemon starten

**Met Docker** (aanbevolen). Nog altijd in `deploy/`: zet de geheimen in een `.env`-bestand naast `docker-compose.yml` en zoek de uid/gid op die eigenaar is van de repository's:

```bash
cat > .env <<'EOF'
GITHUB_TOKEN=github_pat_xxx
GRM_MQTT_PASSWORD=xxx
EOF
chmod 600 .env
stat -c '%u %g' /srv/appdata/homeassistant/git/*/ | sort -u
```

Bewerk daarna [`deploy/docker-compose.yml`](../../deploy/docker-compose.yml): die uid/gid in `user:`, en je `base_dirs` gemount **op hetzelfde pad binnen en buiten** de container (de kaart toont dan het echte pad op de host). Met een andere uid draaien is de klassieke fout: `git fetch` zou bestanden achterlaten die je eigen account niet kan wijzigen.

```bash
docker compose up -d
docker compose logs -f
```

**Zonder Docker** (Python ≥ 3.12), met de systemd-gebruikersunit [`deploy/git-repo-monitor.service`](../../deploy/git-repo-monitor.service):

```bash
pipx install git+https://github.com/Elwinmage/ha-git-repo-monitor
mkdir -p ~/.config/git-repo-monitor ~/.config/systemd/user
cp config.yaml ~/.config/git-repo-monitor/config.yaml
printf 'GITHUB_TOKEN=github_pat_xxx\nGRM_MQTT_PASSWORD=xxx\n' > ~/.config/git-repo-monitor/env
chmod 600 ~/.config/git-repo-monitor/env
cp git-repo-monitor.service ~/.config/systemd/user/
systemctl --user daemon-reload && systemctl --user enable --now git-repo-monitor
loginctl enable-linger "$USER"   # blijft draaien zonder open sessie
journalctl --user -u git-repo-monitor -f
```

In beide gevallen moeten de logs één regel `Repository <name> found at <path>` per repository tonen, en daarna `Watching N git directories`. Een regel `Configuration error: …` betekent dat `config.yaml` is geweigerd; de tabel aan het einde van dit hoofdstuk geeft de gebruikelijke oorzaken.

### Stap 5 — Controleren in Home Assistant

*Instellingen → Apparaten en diensten → MQTT → apparaten*: één apparaat per repository, plus één voor de daemon zelf. Open er een — `sensor.git_<repo>_status` moet al `ok`, `needs_sync`, `ci_failed`… bevatten. Verschijnt er niets terwijl de logs in orde zijn, dan leest Home Assistant niet de broker waarnaar de daemon schrijft.

### Stap 6 — De kaart installeren

*HACS → drie puntjes (rechtsboven) → Custom repositories*: URL `https://github.com/Elwinmage/ha-git-repo-monitor`, type **Dashboard**, *Add*. Open daarna *Git Repo Monitor card* en kies *Download*. Herlaad de pagina (`Ctrl-Shift-R`) zodat de browser het nieuwe bestand oppikt.

### Stap 7 — De kaart aan een dashboard toevoegen

*Dashboard bewerken → Kaart toevoegen*, en zoek dan naar *Git Repo Monitor*. De kaart vindt de repository's vanzelf; al het andere is optioneel en in te stellen in de visuele editor, zie [Kaartopties](#kaartopties).

De installatie is klaar. De volgende stap is optioneel: hij laat de GitHub-kant van de kaart in seconden reageren in plaats van in minuten.

### Stap 8 (optioneel) — Realtime webhooks

Zonder webhooks wordt een push vanaf een andere machine of het einde van een geplande run in het slechtste geval binnen 20 minuten gezien. Met webhooks binnen enkele seconden.

1. Zet in `config.yaml` `webhook.enabled: true`, voeg het geheim toe aan `GRM_WEBHOOK_SECRET` (in `.env` of in het `env`-bestand) en herstart de daemon: de log toont `Webhook listening on 0.0.0.0:8099/webhook`.
2. Maak die poort bereikbaar via je reverse proxy, over HTTPS. Op een Synology: *Configuratiescherm → Aanmeldingsportaal → Geavanceerd → Reverse proxy*, bron `https://your.domain:443` met een eigen hostnaam of poort, bestemming `http://<machine>:8099`. Alleen `POST /webhook` en `GET /health` antwoorden, en elk verzoek wordt gecontroleerd op zijn HMAC-handtekening — `curl https://your.domain/health` moet `ok` antwoorden.
3. Maak de webhooks aan met de GitHub CLI (`gh auth login`, met de scope `admin:repo_hook`):

```bash
GRM_WEBHOOK_SECRET=xxx scripts/setup_webhooks.sh https://your.domain/webhook            # al je repository's
GRM_WEBHOOK_SECRET=xxx scripts/setup_webhooks.sh https://your.domain/webhook owner/repo # enkele ervan
```

Het script kan opnieuw worden uitgevoerd: het werkt de bestaande webhooks bij. Voer het opnieuw uit wanneer je een repository aanmaakt. Op GitHub toont *Settings → Webhooks* van een repository elke levering en het antwoord erop (`202 accepted`).

### Als er iets misgaat

| Symptoom | Waar te kijken |
|---|---|
| `Configuration error: repos.base_dirs must list at least one directory` | verkeerd bestand gelezen (`-c`), of `base_dirs` leeg gelaten |
| `MQTT connection lost: …` telkens opnieuw | adres van de broker, gebruikersnaam, `GRM_MQTT_PASSWORD` |
| Geen apparaat in Home Assistant terwijl de logs in orde zijn | **MQTT**-integratie ontbreekt, of een andere `discovery_prefix` dan `homeassistant` |
| `Cannot list <directory>` | verkeerde `base_dirs`, of een map die de uid van de daemon niet kan lezen |
| Geen repository gevonden | werkkopieën dieper dan `depth`, of een te ruim `exclude`-patroon |
| Repository's gepubliceerd, maar geen GitHub-gegevens | geen token (`No GitHub token` in de logs) of ontbrekende rechten |
| `git fetch failed for <repo>` | token zonder **Contents** (lezen), of een privérepository buiten het bereik ervan |
| `dubious ownership` in de logs | container gestart met een andere uid dan de eigenaar van de repository's |
| *Git Repo Monitor* ontbreekt in de kaartenlijst | HACS-download niet afgerond, of pagina niet herladen |

## Home Assistant-entiteiten

Eén apparaat per repository (`<host>` is `host_id`, `<repo>` de naam van de map):

| Entiteit | Inhoud |
|---|---|
| `sensor.git_<repo>_status` | `ok`, `ci_failed`, `ci_running`, `needs_sync`, `no_upstream`, `unknown`; alle details als attributen |
| `binary_sensor.git_<repo>_ci_problem` | een workflow is mislukt (voor je meldingen) |
| `binary_sensor.git_<repo>_needs_sync` | niet-gecommitte wijzigingen of commits om te pushen/pullen |
| `sensor.git_<repo>_version` | versie in de werkkopie |
| `sensor.git_<repo>_stars` | sterren (langetermijnstatistieken) |
| `sensor.git_<repo>_active_installs` | actieve installaties (alleen integraties) |
| `sensor.git_<repo>_estimated_installs` | geschatte actieve installaties: getelde × `analytics.factor` (standaard 4) |
| `sensor.git_<repo>_coverage` | coverage in % (als er een rapport bestaat) |
| `button.git_<repo>_refresh` / `_fetch` / `_rerun_failed` | commando's |

Plus één apparaat voor de daemon: aantal repository's, resterend quotum van de GitHub-API, knop *Refresh all*. Elke entiteit wordt onbeschikbaar wanneer de daemon stopt (MQTT last will).

## Kaartopties

```yaml
type: custom:git-repo-monitor-card
title: My repositories     # optioneel
host: alare                # alleen deze machine (standaard: alle)
repos:                     # alleen deze repository's, in deze volgorde (standaard: allemaal)
  - alare/ha-reef-card
  - alare/ha-reefbeat-component
sort: status               # status (problemen eerst) | name | unreleased | user_prs
show_ok: true              # toon repository's die up-to-date zijn (begintoestand; een knop op de kaart wisselt)
expand_problems: false     # klap repository's uit waarvan de CI is mislukt
compact: false             # één regel per repository
show_version: true
show_ci: true
show_coverage: true
show_stars: true
show_installs: true
```

Alles is in te stellen in de visuele editor, ook de lijst met repository's: voeg de gewenste toe en verplaats ze omhoog of omlaag tot de volgorde je bevalt. Een lege lijst toont ze allemaal, gesorteerd volgens `sort`; een hier ingestelde lijst gaat voor op `sort`. Een item mag ook alleen een mapnaam zijn (`ha-reef-card`), die dan op elke host overeenkomt. Klik op een rij om de mislukte workflows, de open pull requests, de laatste commit, de laatste release, de installaties per versie en de knoppen *Refresh*, *Fetch* en *Re-run failed* te zien.

Twee van de sorteervolgordes beantwoorden een vraag in plaats van namen op te sommen: `unreleased` zet de repository's met de meeste commits sinds hun laatste release bovenaan — degene die een release waard zijn — en `user_prs` die met de meeste pull requests die door mensen zijn geopend.

Pull requests die door mensen zijn geopend staan in het rood, met het aantal automatische (Dependabot, GitHub Actions, Renovate…) ernaast in het grijs achter een robotpictogram, zodat een bijdrage die op je wacht nooit schuilgaat achter een stapel afhankelijkheidsupdates.

## MQTT-topics

| Topic | Inhoud |
|---|---|
| `git_repo_monitor/<host>/availability` | `online` / `offline` (retained, last will) |
| `git_repo_monitor/<host>/<repo>/state` | JSON-toestand van de repository (retained) |
| `git_repo_monitor/<host>/<repo>/cmd` | `refresh`, `fetch`, `rerun_failed` |
| `git_repo_monitor/<host>/bridge` | samenvatting van de daemon |
| `git_repo_monitor/<host>/cmd` | `refresh_all` |

## Ontwikkeling

```bash
pip install -e ".[test]" && pytest     # 100 % coverage vereist, rapport in reports/
cd card && npm install && npm run build
```

Releases worden gemaakt met de workflow *Release* (versienummer als invoer): hij werkt de versies bij, bouwt de kaart die aan de GitHub-release wordt gehangen en publiceert de image `ghcr.io/elwinmage/ha-git-repo-monitor`.
