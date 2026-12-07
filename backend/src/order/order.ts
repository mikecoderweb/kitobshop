/**
 * Buyurtma summasi: kitob narxi × dona soni.
 * Sof funksiya (pure function) — bazaga yoki tarmoqqa bog'lanmagan,
 * shuning uchun uni sinash juda oson.
 */
export function orderTotal(price: number, quantity: number): number {
  return price * quantity;
}
