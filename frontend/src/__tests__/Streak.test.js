import { currentStreak, daysThisMonth, loadDays, markReadToday } from '../streak.js';
import { savePrefs } from '../reader-prefs.js';

const D = (s) => new Date(`${s}T12:00:00`);

describe('streak', () => {
  it("kunni bir marta yozadi, tartiblaydi", () => {
    markReadToday(D('2026-12-06'));
    markReadToday(D('2026-12-05'));
    expect(markReadToday(D('2026-12-06'))).toEqual(['2026-12-05', '2026-12-06']);
  });
  it("ketma-ketlikni hisoblaydi; bugun hali o'qilmagan bo'lsa kechagidan davom etadi", () => {
    const days = ['2026-12-03', '2026-12-05', '2026-12-06'];
    expect(currentStreak(days, D('2026-12-06'))).toBe(2);
    expect(currentStreak(days, D('2026-12-07'))).toBe(2);
    expect(currentStreak(days, D('2026-12-08'))).toBe(0);
    expect(currentStreak([], D('2026-12-07'))).toBe(0);
  });
  it("oy chegarasi va yil almashishida ham ishlaydi", () => {
    expect(currentStreak(['2026-12-31', '2027-01-01'], D('2027-01-01'))).toBe(2);
    expect(daysThisMonth(['2026-11-30', '2026-12-01', '2026-12-02'], D('2026-12-15'))).toBe(2);
  });
  it("buzuq ma'lumot e'tiborsiz qoldiriladi; o'qish sozlamasi saqlanganda kun belgilanadi", () => {
    localStorage.setItem('read:days', '{buzuq');
    expect(loadDays()).toEqual([]);
    localStorage.setItem('read:days', JSON.stringify(['2026-12-01', 'xato', 5]));
    expect(loadDays()).toEqual(['2026-12-01']);
    localStorage.removeItem('read:days');
    savePrefs(1, { page: 2 });
    expect(loadDays()).toHaveLength(1);
  });
});
