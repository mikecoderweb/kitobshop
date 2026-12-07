import { orderTotal } from './order';

describe('orderTotal', () => {
  // Tayyorlash (Arrange) → Chaqirish (Act) → Tekshirish (Assert)
  it('2 kitob narxini hisoblaydi', () => {
    const result = orderTotal(10000, 2);
    expect(result).toBe(20000);
  });

  it('3 kitob narxini hisoblaydi', () => {
    expect(orderTotal(5000, 3)).toBe(15000);
  });

  it('1 dona kitob — narxning o\'zi', () => {
    expect(orderTotal(12000, 1)).toBe(12000);
  });

  it('7000 × 4 = 28000', () => {
    expect(orderTotal(7000, 4)).toBe(28000);
  });

  it('3000 × 5 = 15000', () => {
    expect(orderTotal(3000, 5)).toBe(15000);
  });

  it('0 dona — summa 0', () => {
    expect(orderTotal(10000, 0)).toBe(0);
  });
});
