# Step 9: Organigramme (executive board)

`organigramme.html` (menu Contact ▾ → Organigramme) draws the chart from **`data/team.json`**:
Assemblée générale at the top, then the President, then each officer with their deputies.

Current board (from the association's document):
- **Président**: Bonaventure Compaoré
- **Secrétaire général**: Naké Pierre Azania Bassolé, with two deputies: Oumarou Kombelemsigri
  (information and ICT) and Roland W. Ouédraogo (cultural and sports activities)
- **Trésorier**: Hado Bernard Silga, deputy Harouna Kafando

To update it: edit `data/team.json` on GitHub. Each person has `role` (and `role_en`), `name` and an
optional `photo`. A position can have one deputy or a list (`"deputy": [ … ]`). An empty name shows
"À confirmer". Photos are square images in `images/bureau/` (without a photo, initials are shown).
