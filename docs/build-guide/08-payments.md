# Step 8: Paying dues: card, Cash App, Zelle

`payer.html` lets members pay their dues. It opens from the success message of the membership form,
from the link under the form, and from the welcome email (`payer.html?tier=student|individual|family`).

All settings are in **`data/payments.json`**. An option left empty is hidden; if all are empty the
page says online payment opens soon.

| Option | Field to fill | How to get it |
|---|---|---|
| Card (also Apple Pay / Google Pay) | `card.student`, `card.individual`, `card.family` | stripe.com → association account → Product catalog → Add product "Cotisation ABH – Famille / Entreprise", one-time $100 → **Create payment link** → copy `https://buy.stripe.com/…`. Repeat for Individuel ($60) and Étudiant ($25). |
| Cash App | `cashapp.cashtag` (e.g. `$ABHouston`) | Cash App for Business account for the association |
| Zelle | `zelle.recipient` (email or US phone) and `zelle.name` | The association's bank Zelle enrollment |

Amounts are in `amounts` (25 / 60 / 100) and also on the homepage membership choices: change both together.
Every payment carries the memo `ABH cotisation <year> – <formule> – <name>` so the treasurer can match
it with `members.csv` and set `statut` to `payé`. The website never sees card or bank details.

**Still to provide:** the three Stripe links, the $Cashtag and the Zelle recipient.
