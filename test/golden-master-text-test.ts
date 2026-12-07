import { StockItem, MerchantShop } from '../app/merchant-shop';

console.log("OMGHAI!")

const items = [
  new StockItem("+5 Dexterity Vest", 10, 20), //
  new StockItem("Aged Brie", 2, 0), //
  new StockItem("Elixir of the Mongoose", 5, 7), //
  new StockItem("Sulfuras, Hand of Ragnaros", 0, 80), //
  new StockItem("Sulfuras, Hand of Ragnaros", -1, 80),
  new StockItem("Backstage passes to a TAFKAL80ETC concert", 15, 20),
  new StockItem("Backstage passes to a TAFKAL80ETC concert", 10, 49),
  new StockItem("Backstage passes to a TAFKAL80ETC concert", 5, 49),
  // this conjured item does not work properly yet
  new StockItem("Conjured Mana Cake", 3, 6)];


const shop = new MerchantShop(items);

let days: number = 2;
if (process.argv.length > 2) {
    days = +process.argv[2];
  }

for (let i = 0; i < days + 1; i++) {
  console.log("-------- day " + i + " --------");
  console.log("name, daysToSell, quality");
  items.forEach(element => {
    console.log(element.name + ', ' + element.daysToSell + ', ' + element.quality);

  });
  console.log();
  shop.passOneDay();
}
