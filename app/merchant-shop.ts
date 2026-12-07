export class StockItem {
  constructor(
    public name: string,
    public daysToSell: number,
    public quality: number,
  ) {}
}

export class MerchantShop {
  private static readonly MATURING_CHEESE = 'Aged Brie';
  private static readonly CONCERT_TICKET = 'Backstage passes to a TAFKAL80ETC concert';
  private static readonly LEGENDARY_RELIC = 'Sulfuras, Hand of Ragnaros';

  private static readonly QUALITY_FLOOR = 0;
  private static readonly QUALITY_CEILING = 50;

  private static readonly TICKET_DOUBLE_GAIN_DAYS = 10;

  private static readonly TICKET_TRIPLE_GAIN_DAYS = 5;

  constructor(private readonly stock: StockItem[] = []) {}

  passOneDay(): StockItem[] {
    for (const item of this.stock) {
      this.ageItem(item);
    }

    return this.stock;
  }

  private ageItem(item: StockItem): void {
    if (this.isLegendaryRelic(item)) {
      return;
    }

    this.applyDailyQualityChange(item);
    item.daysToSell = item.daysToSell - 1;
    this.applyExpiredQualityChange(item);
  }

  /**
   * Applique la variation de qualité liée au type d'article, en utilisant
   * le daysToSell d'avant la décrémentation (état "avant la fin de journée").
   */
  private applyDailyQualityChange(item: StockItem): void {
    if (this.isMaturingCheese(item)) {
      this.raiseQuality(item);
    } else if (this.isConcertTicket(item)) {
      this.raiseQuality(item);

      if (item.daysToSell <= MerchantShop.TICKET_DOUBLE_GAIN_DAYS) {
        this.raiseQuality(item);
      }

      if (item.daysToSell <= MerchantShop.TICKET_TRIPLE_GAIN_DAYS) {
        this.raiseQuality(item);
      }
    } else {
      this.lowerQuality(item);
    }
  }

  /**
   * Applique la variation de qualité liée à la péremption, en utilisant le
   * daysToSell d'après la décrémentation (état "après la fin de journée").
   */
  private applyExpiredQualityChange(item: StockItem): void {
    if (item.daysToSell >= 0) {
      return;
    }

    if (this.isMaturingCheese(item)) {
      this.raiseQuality(item);
    } else if (this.isConcertTicket(item)) {
      item.quality = 0;
    } else {
      this.lowerQuality(item);
    }
  }

  private isMaturingCheese(item: StockItem): boolean {
    return item.name === MerchantShop.MATURING_CHEESE;
  }

  private isConcertTicket(item: StockItem): boolean {
    return item.name === MerchantShop.CONCERT_TICKET;
  }

  private isLegendaryRelic(item: StockItem): boolean {
    return item.name === MerchantShop.LEGENDARY_RELIC;
  }

  private raiseQuality(item: StockItem): void {
    if (item.quality < MerchantShop.QUALITY_CEILING) {
      item.quality = item.quality + 1;
    }
  }

  private lowerQuality(item: StockItem): void {
    if (item.quality > MerchantShop.QUALITY_FLOOR) {
      item.quality = item.quality - 1;
    }
  }
}
