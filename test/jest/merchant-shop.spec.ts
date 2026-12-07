import { StockItem, MerchantShop } from '@/merchant-shop';

describe('MerchantShop', () => {
  it('lowers quality and days to sell of a normal item by one', () => {
    const shop = new MerchantShop([new StockItem('foo', 5, 10)]);

    const [item] = shop.passOneDay();

    expect(item.name).toBe('foo');
    expect(item.daysToSell).toBe(4);
    expect(item.quality).toBe(9);
  });
});
