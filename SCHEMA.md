# Format des données

Base Cloudflare D1 `vie` (liaison `DB`), table `items(uid, col, id, data, maj, del)` : un document JSON par ligne.
`uid` = `(SELECT id FROM users LIMIT 1)`. À chaque écriture, `maj` = heure actuelle en ms, toujours plus grande que l'ancienne.
Aucune donnée personnelle dans ce dépôt : tout vit dans la base.

| Collection | Id | Contenu |
|---|---|---|
| `p_ev` | libre | Événement : `t` titre, `c` espace, `d` jour, `s`/`e` minutes depuis minuit, `j` journée entière, `df` dernier jour, `r` répétition (`''`, `j` jour, `o` jours ouvrés, `s` semaine, `s2` deux semaines, `m` mois, `a` an), `fin` dernière date, `ex` dates sautées, `l` lieu, `n` notes |
| `p_taches` | libre | `t`, `c`, `d` échéance, `pr` prioritaire, `p` projet, `n` notes, `f` date de fin, `at` création |
| `p_projets` | libre | `t`, `c`, `n`, `et` étapes `[{t,f}]`, `at` |
| `p_jours` | AAAA-MM-JJ | `rout`, `sup`, `self` (`{id:1}`), `wake`, `sleep` h, `water` L, `steps`, `screen` HH:MM, `read` pages, `mood`, `en`, `good`, `mus` indices des muscles, `gym` heure de validation, `run` `{km,mn}` |
| `p_bilans` | lundi | `bien`, `mieux`, `cap` |
| `p_listes` | `rout`, `sup`, `self`, `esp` | `{l:[{i,t,k}]}` : id, texte, couleur |
| `p_reglages` | `moi`, `plan` | prénom et décor ; plan d'argent `{goal, weeks:[{w,sun,par,pay,budget}]}` |
| `saisies`, `prevues`, `reglages` | | Argent, partagés avec l'appli Finance (`Tracker-/SCHEMA.md`) |

Muscles, dans l'ordre des indices : mollet, adducteur, ischio-fessier, quadriceps, lombaire, abdos, avant-bras, biceps, triceps, deltoïde antérieur, deltoïde latéral, deltoïde postérieur, pectoraux, dos.
