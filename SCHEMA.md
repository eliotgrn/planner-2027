# Format des données

Sur l'appareil, `localStorage["pl:data"]` : `{ collection: { id: document } }`. Fichier de sauvegarde : `{ app: "planner", date, data }`, même forme.

Sur le compte : table `items(uid, col, id, data, maj, del)`, un document JSON par ligne, `maj` = version en ms.

| Collection | Id | Contenu |
|---|---|---|
| `p_ev` | libre | Événement : `t` titre, `c` espace, `d` jour, `s`/`e` minutes depuis minuit, `j` journée entière, `df` dernier jour, `r` répétition (`''`, `j` jour, `o` jours ouvrés, `s` semaine, `s2` deux semaines, `m` mois, `a` an), `fin` dernière date, `ex` dates sautées, `l` lieu, `n` notes |
| `p_seances` | libre | Séance de salle créée : `t`, `mus`, `n` exercices ou notes, `o` ordre, `at` ; placée = événement `p_ev` avec `c:'salle'`, `sc` séance, `bl` bloc |
| `p_blocs` | libre | Période de programmation `{t,d,fin,n,at}` |
| `p_taches` | libre | `t`, `c`, `d` échéance, `pr` prioritaire, `p` projet, `n` notes, `f` date de fin, `at` création |
| `p_projets` | libre | `t`, `c`, `n`, `et` étapes `[{t,f,d,fd}]` (`d` prévue le, `fd` faite le), `at` |
| `p_jours` | AAAA-MM-JJ | `rout`, `sup`, `self` (`{id:1}`), `wake`, `sleep` h, `zz` coucher souhaité en minutes (plus de 1440 après minuit), `water` L, `steps`, `screen` HH:MM, `read` pages, `mood`, `en`, `good` (ancien champ, plus affiché), `mus` indices des muscles, `gym` heure de validation, `gt` nom de la séance, `gn` notes, `gs` / `gx` ids des séances prévues faites / passées, `run` `{km,mn}` |
| `p_bilans` | lundi | `bien`, `mieux`, `cap` |
| `p_listes` | `rout`, `sup`, `self`, `esp`, `fcat` | `{l:[{i,t,k}]}` : id, texte, couleur |
| `p_reglages` | `moi` | prénom, décor, `guide` masqué |
| `p_soldes` | libre | Solde fixé à la main `{m,d,at}` ; le plus récent fait foi, les saisies notées après (`at`) s'y ajoutent |
| `p_saisies` | libre ou `pv-id-date` | `t` `dep`/`rev`, `m`, `d`, `quoi`, `c` catégorie, `at` ; `pv-…` = date prévue validée |
| `p_prevus` | libre | `t`, `quoi`, `m`, `d` première date, `r` (`''`, `s`, `s2`, `m`, `a`), `fin`, `ex` dates passées, `c`, `at` |
| `p_objectifs`, `p_budgets` | libre | `{t,m,d,at}` ; `{t,m,per:'s'/'m',cat,at}` |

Finance : l'appli n'estime rien, tout montant affiché est saisi ou est une somme de saisies.
Les collections sans `p_` sont à l'appli Finance : le planner ne les lit pas et n'y écrit pas.

Muscles, dans l'ordre des indices : mollet, adducteur, ischio-fessier, quadriceps, lombaire, abdos, avant-bras, biceps, triceps, deltoïde antérieur, deltoïde latéral, deltoïde postérieur, pectoraux, dos.
