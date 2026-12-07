import { splitWeeks } from './split-weeks';

const tasks = [
  { name: 'found-button', days: 1 },
  { name: 'notify-owner', days: 2 },
  { name: 'mine-badge', days: 2 },
  { name: 'add-photo', days: 2 },
  { name: 'chat', days: 4 },
];
const names = (weeks: { name: string }[][]) => weeks.map((w) => w.map((t) => t.name));

describe('splitWeeks', () => {
  it('dars misoli: 3 hafta, tartib saqlanadi', () => {
    expect(names(splitWeeks(tasks))).toEqual([
      ['found-button', 'notify-owner', 'mine-badge'],
      ['add-photo'],
      ['chat'],
    ]);
  });

  it('capacity = 7 bo\'lsa 2 hafta chiqadi', () => {
    expect(splitWeeks(tasks, 7)).toHaveLength(2);
  });

  it('har haftadagi yig\'indi sig\'imdan oshmaydi', () => {
    for (const w of splitWeeks(tasks)) {
      expect(w.reduce((s, t) => s + t.days, 0)).toBeLessThanOrEqual(5);
    }
  });

  it('bo\'sh ro\'yxat -> bo\'sh natija (oxirgi hafta qo\'shilmaydi)', () => {
    expect(splitWeeks([])).toEqual([]);
  });

  it('aniq sig\'im (5 = 5) birinchi haftaga sig\'adi', () => {
    expect(splitWeeks([{ name: 'a', days: 5 }])).toEqual([[{ name: 'a', days: 5 }]]);
  });

  it('sig\'imdan katta ish (8 kun) bo\'sh hafta qoldirmaydi', () => {
    const r = splitWeeks([{ name: 'big', days: 8 }, { name: 'x', days: 1 }]);
    expect(names(r)).toEqual([['big'], ['x']]);
  });

  it('katta ish birinchi bo\'lmasa ham bo\'sh hafta yo\'q', () => {
    const r = splitWeeks([{ name: 'a', days: 2 }, { name: 'big', days: 9 }]);
    expect(names(r)).toEqual([['a'], ['big']]);
    expect(r.every((w) => w.length > 0)).toBe(true);
  });

  it('0 kunlik ish xavfsiz', () => {
    expect(names(splitWeeks([{ name: 'z', days: 0 }, { name: 'a', days: 5 }]))).toEqual([['z', 'a']]);
  });

  it('kirish massivini o\'zgartirmaydi', () => {
    const copy = JSON.parse(JSON.stringify(tasks));
    splitWeeks(tasks);
    expect(tasks).toEqual(copy);
  });

  it('qo\'shimcha maydonlar saqlanadi (generic)', () => {
    const r = splitWeeks([{ name: 'a', days: 1, owner: 'ali' }]);
    expect(r[0][0].owner).toBe('ali');
  });

  it.each([0, -1, NaN, Infinity])('noto\'g\'ri capacity (%p) xato beradi', (c) => {
    expect(() => splitWeeks(tasks, c)).toThrow(RangeError);
  });

  it.each([-1, NaN, Infinity])('noto\'g\'ri days (%p) xato beradi', (d) => {
    expect(() => splitWeeks([{ name: 'bad', days: d }])).toThrow(RangeError);
  });
});
