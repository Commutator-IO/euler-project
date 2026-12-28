# Plan : comment Euler fabriquait ses tables, d'après leurs fautes

Article visé : *Revue d'histoire des mathématiques* (en français ou en anglais ; les autres
articles du dépôt sont en anglais). Auteur : Independent researcher, Paris, France,
ORCID 0009-0002-8304-0683.

## La question

Une table imprimée garde la trace de sa fabrication. Quand une table est calculée par une
règle qui se sert des nombres déjà trouvés (une récurrence, des différences, une table
auxiliaire), une faute de calcul se répercute sur les nombres suivants, alors qu'une faute de
composition reste isolée. En recalculant chaque table entière et en situant chaque faute
dans le graphe des dépendances, on peut dire, case par case, si l'erreur vient du calcul ou de
l'atelier. On en tire comment la table a été faite, et par qui ou à quelle étape elle s'est
abîmée.

Ce qui distingue l'article de `euler-calculator` : celui-ci mesure la *justesse* des valeurs
(décimales, tables d'entiers, § « Tables ») ; ici, on se sert des fautes pour reconstituer le
*procédé*. Les cas E283 et E467 de `euler-calculator` (fautes venues d'une table de diviseurs
auxiliaire) seront repris sous cet angle, avec un renvoi.

## Corpus (tables recalculées en entier, déjà dans les transcriptions)

| Mémoire | Table | Règle de fabrication | Fautes | Diagnostic attendu |
|---|---|---|---|---|
| E191 (1753), pp. 165–169 | n^(m), n ≤ 59, m ≤ 20 et ∞ : 1260 nombres principaux et leurs ajouts | n^(m) = n^(m−1) + (n−m)^(m), « par la seule addition continue » (§ 34) | 10 nombres principaux, 2 ajouts | aucune ne se propage : calcul juste, composition fautive. Prouvé en Lean (`E191.printed_ne`) |
| E191, § 51 | partitions binaires jusqu'à x³⁷ | b(2n+1) = b(2n), b(2n) = b(2n−1) + b(n) | 1 (285 pour 284, dernier terme) | isolée |
| E175 (1751), pp. 77–78 | σ(n), n ≤ 100 | récurrence des nombres pentagonaux | aucune faute de Euler | table de contrôle d'une loi « trouvée par observation » |
| E323, table de p, q (Pell) | solutions de pp − lqq = 1 | fractions continues | z = 367 : indice 9 pour 3, d'où p, q faux (propagée) ; l = 53 : xx+1 pour 2xx+1 ; l = 85, 89 : un chiffre | contraste : une faute de calcul qui se propage, à côté de fautes d'un chiffre |
| E283, pp. 112–125 | premiers aa+1, table de diviseurs | table auxiliaire de diviseurs | diviseur 421 manqué, 773 mal placé | propagation depuis la table auxiliaire (déjà dans `euler-calculator`) |
| E467, après p. 180 | 800 plus petits diviseurs, 161 premiers | table auxiliaire | 29 et 11 | au moins 11 fautes viennent de la table auxiliaire (idem) |
| E798 | 577 sommes de diviseurs | — | 13 | à classer (Lean : `E798`) |
| E474 (1776) | 10 et 20 solutions diophantiennes | règle de la solution II | aucune dans les tables ; fautes dans le texte (§ 6, § 11, pp. 55–56) | table juste, texte fautif : autre atelier ? (Lean : `E474`) |
| E029 | 60 lignes de la table | récurrences des §§ 6–7 | à relever dans l'en-tête | à classer |
| E101 (*Introductio*), ch. XVI, table « ad paginam 275 » | n^(m), n ≤ 69, m ≤ 11 : 759 nombres | même règle que E191 | 1 (XI, 32 : 5788 pour 5708), isolée | fait : 649 cases communes avec E191, aucune faute commune (article, § 4) |
| E256 | deux tables, pp. 227–228 | soustractions soulignées | à relever | à classer |

À compléter : relever pour E029, E101, E256, E798 la liste exacte des fautes et leur place dans
la table ; chercher d'autres tables à récurrence (E152 nombres amiables, E394, E541…).

## Plan de l'article

1. **Introduction.** Les tables comme sources sur la pratique du calcul ; ce que les
   historiens ont fait pour d'autres tables (Bürgi, Prony, tables de facteurs), ce qui manque
   pour Euler.
2. **Méthode.**
   - Lire la table sur l'édition originale, pas sur l'*Opera Omnia* (qui peut avoir corrigé
     sans le dire).
   - La recalculer en entier ; pour les tables d'entiers, une preuve Lean de chaque
     valeur et de la liste exacte des cases fausses.
   - Reconstituer le graphe de dépendance que suit la règle de Euler (quelle case est
     calculée à partir de quelles autres).
   - Classer chaque faute : *isolée* (aucune case qui en dépend n'est fausse) ou
     *propagée* (les cases qui en dépendent portent la même erreur). Ajouter le type de faute
     (chiffre changé, chiffre perdu, inversion, ligne décalée), qui renseigne sur la
     composition.
3. **E191, une table faite par addition continue.** La règle de § 34 ; les 1260 nombres ;
   les dix fautes, toutes isolées, et de quelle sorte (chiffre perdu dans 41^(8) = 1108 pour
   11018, chiffres changés…) ; conclusion : calcul juste, faute à la composition. Les nombres
   imprimés en petit au-dessus de chaque case, l'ajout (n−m)^(m) par lequel elle dépasse la case
   d'au-dessus, qui montrent le calcul sur la page même.
4. **Les autres tables à récurrence** : E191 § 51, E175, E101 ch. XVI. Comparer avec E191
   la table de l'*Introductio* (1748) : mêmes nombres ? mêmes fautes ?
5. **Quand l'erreur se propage** : E323 (indice faux à z = 367, puis p et q faux),
   E283 et E467 (table auxiliaire). Ce qu'elles disent de l'ordre du travail.
6. **Ce qu'on peut en conclure sur l'atelier.** Calculateurs et compositeurs ; tables à
   l'époque de la cécité (après 1771 : assistants Johann Albrecht Euler, Krafft, Lexell,
   Fuss) comparées aux tables d'avant ; à vérifier sur les dates du corpus.
7. **Limites.** Corpus choisi parmi les transcriptions ; pas de manuscrits consultés ;
   l'*Opera Omnia* non consultée.

## Littérature

Vérifiée le 28 décembre 2026 (recherche web) : aucune étude trouvée qui recalcule une table
entière de Euler pour en déduire sa fabrication.

- [Traduction anglaise de E152, arXiv:2409.08783](https://arxiv.org/abs/2409.08783) (lue) :
  relève une à une les fautes de la table des nombres amiables, sans en tirer le procédé.
  Précédent le plus proche.
- D. R. Bellhouse, « An analysis of errors in mathematical tables », *Historia Mathematica*,
  2015 (résumé seul) : classe les erreurs d'après les écarts aux valeurs justes pour retrouver la
  construction d'une table. Modèle de méthode ; lire le texte et voir quelles tables.
- J. Waldvogel, sur la table de Bürgi, *Elemente der Mathematik*, 2014 (résumé seul) :
  vérification de toute la table par ordinateur.
- L. E. Dickson, *History of the Theory of Numbers* II, 1920, ch. III (lu, recherche dans le
  texte entier) : cite la récurrence et la table de E191, ne relève aucune faute.
- [Traduction de E191 du Euler-Kreis de Mayence](https://download.uni-mainz.de/mathematik/Algebraische%20Geometrie/Euler-Kreis%20Mainz/E191RevisedVersion1.pdf)
  (lue) : ne reproduit pas la table.
- [G. E. Andrews, *Bull. AMS* 44 (2007)](https://www.ams.org/journals/bull/2007-44-04/S0273-0979-07-01180-9)
  (extrait seul) : porte sur les mathématiques de E191.
- [M. Bullynck, « Factor tables 1657–1817 », *RHM* 16 (2010)](https://www.numdam.org/item/RHM_2010__16_2_133_0/)
  (résumé) : Euler n'y figure pas comme auteur de tables ; référence pour le style RHM.
- M. Campbell-Kelly, M. Croarken, R. Flood, E. Robson (éd.), *The History of Mathematical
  Tables*, OUP, 2003 (table des matières seule) : aucun chapitre sur Euler.

À lire avant d'écrire, sinon à marquer « non consulté » :

- les notes de F. Rudio dans l'*Opera Omnia* I.2 (E191, pp. 254–294 ; E175, pp. 241–253) :
  a-t-il corrigé les tables, et l'a-t-il dit ?
- le texte complet de Bellhouse (2015) ;
- l'*Opera Omnia* pour E323 et E474.

## Travail à faire

1. Relever les fautes de E029, E101 ch. XVI, E256, E798 et leur place ; écrire le graphe de
   dépendance de chaque table.
2. Prouver en Lean, comme pour E191, la liste exacte des cases fausses de E175 et de la table
   de E323.
3. Comparer la table de E101 ch. XVI à celle de E191.
4. Écrire les sections 3 et 5, qui portent l'argument, puis le reste.
