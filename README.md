# American Political Corruption Tracker

A free, open-source, searchable tracker of potential corruption, conflicts of
interest and abuses of power involving Donald Trump, his administration and
Republican officials, with historical coverage from **20 January 2025**.

Built for [poidh Base bounty #1577 — “Build an American Political Corruption
Tracker”](https://poidh.xyz/base/bounty/1577).

**Live app:** https://fandeadalter.github.io/american-political-corruption-tracker/

![Open Graph image referencing poidh bounty 1577](og.png)

## What it does

- **36 sourced records** (20 Jan 2025 – 13 Nov 2026 at first compile) covering
  events, people, organizations, financial transactions, investigations and
  relationships — 55 people, 57 organizations, 36 original-source links.
- **Evidence status on every record**, so readers never have to guess what is
  proven and what is merely claimed:
  - *Allegation* — a claim not established by a court or official body.
  - *Documented fact* — an event documented in a primary record or
    contemporaneous reporting; motive may still be disputed.
  - *Official finding* — a court ruling, inspector-general report, GAO audit,
    conviction or sentence.
  - *Ongoing investigation* — a formal inquiry, ethics review or prosecution
    open at the date of the source.
- **Search and filters** by keyword, category, evidence status and year, with
  sorting by date or amount.
- **Five views:** record cards with detail pages, a month-by-month timeline,
  a “follow the money” chart (amounts as reported, never summed), a
  relationship co-occurrence map, and people/organization profiles.
- **Downloadable structured dataset:** [`data/records.json`](data/records.json)
  and [`data/records.csv`](data/records.csv), plus a filtered-CSV export in the
  app. Dataset license: CC BY 4.0.
- **Link back to the bounty** in the header and footer, and an Open Graph
  image (`og.png`, 1200×630) referencing poidh bounty #1577.

## Methodology

Scope follows the bounty: potential corruption, conflicts of interest and
abuses of power involving Donald Trump, his administration, and Republican
officials. Inclusion is not a finding of wrongdoing.

Source rules:

1. Primary and official records first — court opinions, the Federal Register,
   DOJ/SEC/GAO/inspector-general releases, congressional letters and committee
   statements, financial disclosures.
2. Reputable reporting second (AP, NPR, FactCheck.org, etc.), always linked to
   the original article. Summaries are written for this tracker; no article
   text is reproduced.
3. Partisan sources (e.g. a minority staff report) are labeled as such and are
   never upgraded to an official finding.
4. Amounts are reproduced as reported, with a label stating what the amount
   is. They are not added together, because transactions, commitments and
   restitution overlap.
5. Where the source records a denial or response from the subject, the record
   carries it.

This project amplifies the work of journalists, historians, researchers and
public-record keepers. Every record names its publisher and links to the
original — please read and support the original reporting. Nothing here
implies endorsement by those creators.

Limitations: this is a curated starting dataset, not an exhaustive census.
Absence of a record means “not yet added”. Statuses reflect each source's date
and can change as cases conclude.

## Repeatable update process

1. Add one object to `data/records.json` (copy an existing record): unique
   date-prefixed `id`, `date`, `title`, `category`, `status` (one of the four
   above), `summary` in your own words, `people[]`, `orgs[]`,
   `relationships[]` as `"A -> verb -> B"`, `amount_usd`/`amount_label`,
   `response`, and `source_title` / `source_publisher` / `source_type` /
   `source_url` pointing at the original source.
2. Run `python3 scripts/build_dataset.py`. It validates required fields, the
   four statuses, unique IDs, the 2025-01-20 coverage floor and source URLs,
   then regenerates `data/records.csv` and `data.js`.
3. Commit `data/records.json`, `data/records.csv` and `data.js` together.
   GitHub Pages redeploys automatically. Pull requests with a cited source
   are welcome.

## Run locally

No build step and no dependencies — it is a static site:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## License

Code: MIT (see `LICENSE`). Dataset (`data/`): CC BY 4.0. Source articles
remain the property of their publishers.
