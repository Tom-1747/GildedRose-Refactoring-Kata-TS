import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { StockItem, MerchantShop } from '@/merchant-shop';

/**
 * Tests de caractérisation.
 *
 * Ces tests figent le comportement réel du code livré, y compris ses écarts
 * par rapport à la spécification (par exemple : les objets "Conjured" se
 * dégradent comme des objets normaux). Ils servent de filet de sécurité
 * pendant le refactoring : toute modification de comportement doit les faire
 * échouer.
 */

const MATURING_CHEESE = 'Aged Brie';
const CONCERT_TICKET = 'Backstage passes to a TAFKAL80ETC concert';
const LEGENDARY_RELIC = 'Sulfuras, Hand of Ragnaros';
const CONJURED = 'Conjured Mana Cake';
const NORMAL = '+5 Dexterity Vest';

type OneDayCase = [
  description: string,
  name: string,
  daysToSell: number,
  quality: number,
  expectedDaysToSell: number,
  expectedQuality: number
];

const oneDayCases: OneDayCase[] = [
  // Objets normaux
  ['normal: dégradation simple', NORMAL, 10, 20, 9, 19],
  ['normal: elixir', 'Elixir of the Mongoose', 5, 7, 4, 6],
  ['normal: qualité à 0 reste à 0', 'Normal item', 5, 0, 4, 0],
  ['normal: qualité à 1 tombe à 0', 'Normal item', 0, 1, -1, 0],
  ['normal: péremption, dégradation double', 'Normal item', 0, 20, -1, 18],
  ['normal: déjà périmé, dégradation double', 'Normal item', -1, 20, -2, 18],
  ['normal: qualité négative inchangée', 'Normal item', 5, -3, 4, -3],
  ['normal: qualité 50 devient 49', 'Normal item', 10, 50, 9, 49],
  ['normal: qualité 60 devient 59 (pas de plafond en baisse)', 'Normal item', 5, 60, 4, 59],
  ['normal: qualité 60 périmé devient 58', 'Normal item', 0, 60, -1, 58],

  // Aged Brie
  ['brie: +1 avant péremption', MATURING_CHEESE, 2, 0, 1, 1],
  ['brie: +2 le jour de la péremption', MATURING_CHEESE, 0, 0, -1, 2],
  ['brie: +2 après péremption', MATURING_CHEESE, -1, 0, -2, 2],
  ['brie: 49 -> 50 avant péremption', MATURING_CHEESE, 5, 49, 4, 50],
  ['brie: 49 -> 50 le jour de la péremption (plafond)', MATURING_CHEESE, 0, 49, -1, 50],
  ['brie: 50 reste 50', MATURING_CHEESE, 5, 50, 4, 50],
  ['brie: 50 périmé reste 50', MATURING_CHEESE, 0, 50, -1, 50],
  ['brie: 60 reste 60 (plafond non appliqué à la baisse)', MATURING_CHEESE, 5, 60, 4, 60],
  ['brie: 60 périmé reste 60', MATURING_CHEESE, 0, 60, -1, 60],
  ['brie: qualité négative augmente', MATURING_CHEESE, 5, -3, 4, -2],
  ['brie: qualité négative augmente deux fois si périmé', MATURING_CHEESE, 0, -3, -1, -1],

  // Sulfuras
  ['sulfuras: daysToSell et qualité intacts', LEGENDARY_RELIC, 0, 80, 0, 80],
  ['sulfuras: daysToSell négatif intact', LEGENDARY_RELIC, -1, 80, -1, 80],
  ['sulfuras: qualité non standard intacte', LEGENDARY_RELIC, 5, 10, 5, 10],
  ['sulfuras: qualité 0 intacte', LEGENDARY_RELIC, 0, 0, 0, 0],
  ['sulfuras: qualité 60 intacte', LEGENDARY_RELIC, 5, 60, 5, 60],

  // Backstage passes
  ['backstage: +1 à 15 jours', CONCERT_TICKET, 15, 20, 14, 21],
  ['backstage: +1 à 11 jours (seuil strict < 11)', CONCERT_TICKET, 11, 20, 10, 21],
  ['backstage: +2 à 10 jours', CONCERT_TICKET, 10, 20, 9, 22],
  ['backstage: +2 à 9 jours', CONCERT_TICKET, 9, 20, 8, 22],
  ['backstage: +2 à 6 jours (seuil strict < 6)', CONCERT_TICKET, 6, 20, 5, 22],
  ['backstage: +3 à 5 jours', CONCERT_TICKET, 5, 20, 4, 23],
  ['backstage: plafond 50 avant péremption', CONCERT_TICKET, 11, 49, 10, 50],
  ['backstage: plafond 50 avec bonus (+3 bridé)', CONCERT_TICKET, 5, 48, 4, 50],
  ['backstage: plafond 50 à 1 jour', CONCERT_TICKET, 1, 49, 0, 50],
  ['backstage: qualité 50 reste 50', CONCERT_TICKET, 10, 50, 9, 50],
  ['backstage: qualité 0 monte à 3 à 5 jours', CONCERT_TICKET, 5, 0, 4, 3],
  ['backstage: qualité négative monte jusqu\'à 0', CONCERT_TICKET, 5, -3, 4, 0],
  ['backstage: qualité 60 au-dessus du plafond, non augmentée', CONCERT_TICKET, 5, 60, 4, 60],
  ['backstage: jour du concert, qualité remise à 0', CONCERT_TICKET, 0, 20, -1, 0],
  ['backstage: déjà périmé, qualité remise à 0', CONCERT_TICKET, -1, 20, -2, 0],
  ['backstage: périmé avec qualité 60 -> 0', CONCERT_TICKET, 0, 60, -1, 0],

  // Conjured (bug documenté : traité comme un objet normal)
  ['conjured: -1/jour, PAS -2 (comportement actuel)', CONJURED, 3, 6, 2, 5],
  ['conjured: -2/jour après péremption', CONJURED, 0, 6, -1, 4],
  ['conjured: qualité 1 -> 0 le jour de la péremption', CONJURED, 0, 1, -1, 0],
  ['conjured: déjà périmé et à 0 reste à 0', CONJURED, -1, 0, -2, 0],
  ['conjured: qualité 60 -> 59 (normal)', CONJURED, 5, 60, 4, 59],

  // Correspondance des noms (exacte, sensible à la casse)
  ['nom avec espace final traité comme normal', 'Aged Brie ', 5, 10, 4, 9],
  ['nom en minuscules traité comme normal', 'aged brie', 5, 10, 4, 9],
  ['Sulfuras tronqué traité comme normal', 'Sulfuras', 5, 10, 4, 9],
  ['Backstage avec ! traité comme normal', `${CONCERT_TICKET}!`, 5, 10, 4, 9],
  ['nom vide traité comme normal', '', 5, 10, 4, 9],
];

describe.each(oneDayCases)('%s', (_description, name, daysToSell, quality, expectedDaysToSell, expectedQuality) => {
  it('fige le comportement après un jour', () => {
    const item = new StockItem(name, daysToSell, quality);

    new MerchantShop([item]).passOneDay();

    expect(item.daysToSell).toBe(expectedDaysToSell);
    expect(item.quality).toBe(expectedQuality);
  });
});

function expectItemState(item: StockItem, expectedDaysToSell: number, expectedQuality: number): void {
  expect(item.daysToSell, `daysToSell de '${item.name}'`).toBe(expectedDaysToSell);
  expect(item.quality, `quality de '${item.name}'`).toBe(expectedQuality);
}

describe('MerchantShop — séquences multi-jours', () => {
  it('objet normal : dégradation accélérée après péremption, plancher 0', () => {
    const item = new StockItem('Normal item', 1, 5);
    const app = new MerchantShop([item]);

    app.passOneDay();
    expectItemState(item, 0, 4);
    app.passOneDay();
    expectItemState(item, -1, 2);
    app.passOneDay();
    expectItemState(item, -2, 0);
    app.passOneDay();
    expectItemState(item, -3, 0);
  });

  it('Aged Brie : +1 puis +2, plafond 50', () => {
    const item = new StockItem(MATURING_CHEESE, 1, 48);
    const app = new MerchantShop([item]);

    app.passOneDay();
    expectItemState(item, 0, 49);
    app.passOneDay();
    expectItemState(item, -1, 50);
    app.passOneDay();
    expectItemState(item, -2, 50);
  });

  it('Backstage : +1, puis +2, puis +3, puis 0 après le concert', () => {
    const item = new StockItem(CONCERT_TICKET, 12, 20);
    const app = new MerchantShop([item]);

    const expectedStates: Array<[number, number]> = [
      [11, 21], // daysToSell 12 -> 11 : +1
      [10, 22], // daysToSell 11 -> 10 : +1 (seuil < 11 pas encore atteint)
      [9, 24],  // daysToSell 10 -> 9  : +2
      [8, 26],
      [7, 28],
      [6, 30],  // daysToSell 7 -> 6  : +2 (seuil < 6 pas encore atteint)
      [5, 32],
      [4, 35],  // daysToSell 6 -> 5  : +3
      [3, 38],
      [2, 41],
      [1, 44],
      [0, 47],
      [-1, 0],  // jour du concert : montée puis remise à 0
    ];

    for (const [daysToSell, quality] of expectedStates) {
      app.passOneDay();
      expectItemState(item, daysToSell, quality);
    }
  });

  it('Sulfuras : aucun changement sur plusieurs jours', () => {
    const item = new StockItem(LEGENDARY_RELIC, 0, 80);
    const app = new MerchantShop([item]);

    for (let day = 0; day < 10; day++) {
      app.passOneDay();
      expectItemState(item, 0, 80);
    }
  });

  it('Conjured : comportement de fait identique à un objet normal', () => {
    const item = new StockItem(CONJURED, 3, 6);
    const app = new MerchantShop([item]);

    app.passOneDay();
    expectItemState(item, 2, 5);
    app.passOneDay();
    expectItemState(item, 1, 4);
    app.passOneDay();
    expectItemState(item, 0, 3);
    app.passOneDay();
    expectItemState(item, -1, 1);
    app.passOneDay();
    expectItemState(item, -2, 0);
    app.passOneDay();
    expectItemState(item, -3, 0);
  });
});

describe('MerchantShop — golden master', () => {
  it('reproduit la sortie du test d\'approbation de 30 jours', () => {
    const items = [
      new StockItem('+5 Dexterity Vest', 10, 20),
      new StockItem('Aged Brie', 2, 0),
      new StockItem('Elixir of the Mongoose', 5, 7),
      new StockItem('Sulfuras, Hand of Ragnaros', 0, 80),
      new StockItem('Sulfuras, Hand of Ragnaros', -1, 80),
      new StockItem('Backstage passes to a TAFKAL80ETC concert', 15, 20),
      new StockItem('Backstage passes to a TAFKAL80ETC concert', 10, 49),
      new StockItem('Backstage passes to a TAFKAL80ETC concert', 5, 49),
      new StockItem('Conjured Mana Cake', 3, 6),
    ];

    const app = new MerchantShop(items);
    let actual = 'OMGHAI!\n';

    for (let day = 0; day <= 30; day++) {
      actual += `-------- day ${day} --------\n`;
      actual += 'name, daysToSell, quality\n';
      for (const item of items) {
        actual += `${item.name}, ${item.daysToSell}, ${item.quality}\n`;
      }
      actual += '\n';
      if (day < 30) {
        app.passOneDay();
      }
    }

    const expected = readFileSync(
      join(process.cwd(), 'test/resources/thirty-days-expected.txt'),
      'utf8'
    );

    expect(actual).toBe(expected);
  });

  it('passOneDay retourne le tableau d\'items fourni', () => {
    const items = [new StockItem('Normal item', 1, 1)];

    const returned = new MerchantShop(items).passOneDay();

    expect(returned).toBe(items);
  });
});
