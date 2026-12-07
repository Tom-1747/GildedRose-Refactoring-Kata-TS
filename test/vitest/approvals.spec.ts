import { execSync } from 'node:child_process';
import { StockItem, MerchantShop } from '@/merchant-shop';

/**
 * This test uses Vitest Snapshot, similar to [Jest Snapshot](https://goo.gl/fbAQLP).
 *
 * There are two test cases here with different styles:
 * <li>"foo" is more similar to the unit test from the 'Java' version
 * <li>"thirtyDays" is more similar to the TextTest from the 'Java' version
 *
 * I suggest choosing one style to develop and deleting the other.
 */

describe('MerchantShop Approval', () => {
  it('should foo', () => {
    const shop = new MerchantShop([new StockItem('foo', 0, 0)]);
    const items = shop.passOneDay();

    expect(items).toMatchSnapshot();
  });

  it('should thirtyDays', () => {
    const consoleOutput = execSync(
      'ts-node test/golden-master-text-test.ts 30',
      { encoding: 'utf-8' }
    );

    expect(consoleOutput).toMatchSnapshot();
  });
});
