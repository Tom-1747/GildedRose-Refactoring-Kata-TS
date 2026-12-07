# Merchant Shop — Analyse, tests de caractérisation et refactoring (TypeScript)

> Ce document explique le fonctionnement du code livré, ce que les tests figent,
> et comment le refactoring a été mené sans changer le comportement.

## 1. Objectif et périmètre

- Lire les règles métier et le code **sans le modifier**.
- Écrire des **tests de caractérisation** qui figent le comportement actuel, y
  compris ses bugs.
- Refactorer **à petits pas**, en gardant les tests verts après chaque étape.
- Les classes sont **renommées** (`Item` → `StockItem`, `GildedRose` → `MerchantShop`),
  `sellIn` devient `daysToSell` et `updateQuality()` devient `passOneDay()`.
  Le comportement métier est strictement identique : `passOneDay()` retourne
  toujours le tableau d'articles fourni.

## 2. Règles métier (spécification)

À la fin de chaque journée :

| Article | `daysToSell` | `quality` |
|---|---|---|
| Normal | -1 | -1 ; -2 après péremption ; jamais < 0 ; jamais > 50 |
| Aged Brie | -1 | +1 ; +2 après péremption ; plafond 50 |
| Sulfuras | inchangé | inchangée (80 dans les exemples) |
| Backstage passes | -1 | +1 ; +2 à ≤ 10 jours ; +3 à ≤ 5 jours ; 0 après le concert ; plafond 50 |
| Conjured (nouveau) | -1 | -2 par jour (attendu par la spec) ; -4 après péremption |

## 3. Fonctionnement du code initial

Le code livré est une boucle `for` avec des `if` imbriqués et des accès répétés
à `this.items[i]`. Chaque article est traité en **trois phases**, dans cet ordre
précis :

1. **Variation de qualité « avant péremption »**, avec le `daysToSell` d'avant la
   décrémentation :
   - article normal (et `Conjured` !) : `quality - 1` si `quality > 0` ;
   - `Aged Brie` : `quality + 1` si `quality < 50` ;
   - `Backstage` : `quality + 1` si `quality < 50`, puis encore `+1` si
     `daysToSell < 11`, puis encore `+1` si `daysToSell < 6` (chaque incrément est
     plafonné à 50) ;
   - `Sulfuras` : rien.
2. **Décrément de `daysToSell`** de 1, sauf pour `Sulfuras`.
3. **Effet de péremption** si le nouveau `daysToSell < 0` :
   - normal : `quality - 1` si `quality > 0` ;
   - `Aged Brie` : `quality + 1` si `quality < 50` ;
   - `Backstage` : `quality = 0` ;
   - `Sulfuras` : rien.

Pseudo-code du code d'origine :

```text
pour chaque item :
    si item n'est ni Aged Brie ni Backstage :
        si quality > 0 et item != Sulfuras : quality -= 1
    sinon :
        si quality < 50 :
            quality += 1
            si Backstage :
                si daysToSell < 11 et quality < 50 : quality += 1
                si daysToSell < 6  et quality < 50 : quality += 1
    si item != Sulfuras : daysToSell -= 1
    si daysToSell < 0 :
        si item n'est pas Aged Brie :
            si item n'est pas Backstage :
                si quality > 0 et item != Sulfuras : quality -= 1
            sinon : quality = 0
        sinon :
            si quality < 50 : quality += 1
retourner items
```

## 4. Comportement réel figé par les tests (écarts avec la spec)

Les tests de caractérisation figent le comportement **actuel**, pas le
comportement idéal. Les écarts suivants sont donc volontairement conservés :

1. **`Conjured` n'est pas implémenté.** Il est traité comme un article normal :
   `-1` par jour (`-2` après péremption), et non `-2` / `-4`.
2. **Le plafond 50 ne s'applique qu'aux augmentations.** Un article qui commence
   au-dessus de 50 n'est pas ramené à 50 : `Aged Brie` à 60 reste à 60 ;
   un article normal à 60 descend à 59.
3. **Le plancher 0 ne s'applique qu'aux diminutions.** Une qualité négative au
   départ reste négative (et `Aged Brie` peut même l'augmenter : -3 → -2).
4. **Les bonus `Backstage` sont plafonnés incrément par incrément.** À 5 jours,
   une qualité de 48 devient 50, pas 51 : le bonus de +3 est bridé par le
   plafond.
5. **La remise à 0 de `Backstage` a lieu après l'augmentation et après le
   décrément de `daysToSell`.** Le jour où `daysToSell` passe de 0 à -1, la qualité
   augmente d'abord puis est remise à 0.
6. **`Sulfuras` ne change jamais**, quel que soit son `daysToSell` (même négatif) et
   quelle que soit sa qualité (pas seulement 80).
7. **La correspondance des noms est exacte**, sensible à la casse et aux
   espaces. Tout nom inconnu (y compris `"Aged Brie "` avec un espace final)
   est traité comme un article normal.
8. Le code d'origine utilisait `!=` (comparaison lâche). Comme les deux opérandes
   sont des chaînes, `===` est équivalent ; le refactoring utilise désormais
   l'égalité stricte.

## 5. Tests de caractérisation

Fichiers :

- `test/vitest/merchant-shop.spec.ts`
  - 52 cas paramétrés « un jour » (frontières 0/1/49/50/60, `daysToSell`
    positif/0/négatif, noms exacts et quasi-exacts) ;
  - 5 séquences multi-jours (normal, Brie, Backstage, Sulfuras, Conjured) ;
  - 2 tests golden master : sortie de 30 jours et retour du tableau d'items.
- `test/vitest/approvals.spec.ts`
  - les snapshots Vitest existants ont été générés avec la sortie actuelle
    (`test/vitest/__snapshots__/approvals.spec.ts.snap`), ce qui fige aussi le
    format.
- `test/resources/thirty-days-expected.txt`
  - copie de la sortie approuvée du TextTest (jours 0 à 30), utilisée comme
    golden master.

Résultats : **61 tests, 0 échec** (`npx vitest run`).

## 6. Grille de relecture utilisée

| Critère | Constat initial | Action |
|---|---|---|
| Nommage | `i`, `this.items[i]`, littéraux de noms | constantes nommées, `item`, prédicats `isMaturingCheese`, etc. |
| Chaînes magiques | mêmes noms répétés 8 fois | constantes `MATURING_CHEESE`, `CONCERT_TICKET`, `LEGENDARY_RELIC` |
| Nombres magiques | `0`, `50`, `11`, `6` | `QUALITY_FLOOR`, `QUALITY_CEILING`, seuils nommés |
| Duplication | mêmes blocs `quality ± 1` répétés | `raiseQuality` / `lowerQuality` |
| Longueur / imbrication | méthode de ~48 lignes, 4 niveaux de `if` | découpage en méthodes courtes |
| Responsabilité unique | tout dans `passOneDay` | `ageItem`, avant/après `daysToSell`, prédicats |
| Ordre des opérations | implicite et fragile | rendu explicite : avant → décrément → après |
| Encapsulation | tableau d'articles public, constructeur non typé | `stock` privé et `readonly`, propriétés typées via le constructeur |
| Lisibilité | répétition de `this.items[i]` | variable `item`, `for...of` |
| Couverture | 1 test volontairement rouge | 61 tests, snapshots et golden master |
| Conventions | `!=`, `==`, points-virgules irréguliers | `===`, `!==`, style homogène |

## 7. Refactoring par petits pas

Chaque étape a été suivie de `npx vitest run` : les 61 tests restent verts.

1. **Constantes, `for...of` et prédicats** : remplacement des littéraux de noms
   et des nombres magiques, ajout de `isMaturingCheese`, `isConcertTicket`,
   `isLegendaryRelic`, en conservant la structure imbriquée d'origine.
2. **Découpage par phase** : `passOneDay()` délègue à `ageItem()`, qui
   exécute `applyDailyQualityChange`, le décrément de `daysToSell`, puis
   `applyExpiredQualityChange`. Cette étape ajoute aussi les helpers
   `raiseQuality` / `lowerQuality` et les seuils explicites
   `TICKET_DOUBLE_GAIN_DAYS = 10`,
   `TICKET_TRIPLE_GAIN_DAYS = 5`.

Structure finale de `MerchantShop` :

```text
passOneDay()
  └─ pour chaque item : ageItem(item)
       ├─ si Sulfuras : retour (aucun changement)
       ├─ applyDailyQualityChange(item)
       ├─ item.daysToSell -= 1
       └─ applyExpiredQualityChange(item)
  └─ retourner this.items
```

`StockItem` porte désormais ses propriétés directement dans son constructeur.

## 8. Ce qui n'a volontairement pas été changé

- **Le bug `Conjured`** : l'ajouter est un **changement de comportement**, pas un
  refactoring. La démarche correcte est un cycle TDD séparé : écrire d'abord des
  tests rouges décrivant le comportement attendu (`-2` / `-4`), puis modifier le
  code. Les tests actuels documentent explicitement le comportement fautif.
- **Les qualités hors bornes** : non normalisées par le code actuel ; les tests
  figent ce comportement.
- **Les fichiers générés par npm** (`node_modules/`, `package-lock.json`) ne font
  pas partie du code métier.
- **`npx tsc --noEmit` sans option** remonte des erreurs de types internes à
  `node_modules` (versions récentes de `vite`/`type-fest` face à TypeScript
  4.4). Ce n'est pas lié au code du kata. `npx tsc --noEmit --skipLibCheck`
  passe.

## 9. Commandes

```bash
cd TypeScript
npm install
npx vitest run                          # 61 tests
npx tsc --noEmit --skipLibCheck        # vérification des types du code source
npx ts-node test/golden-master-text-test.ts 30   # sortie du fixture
```
