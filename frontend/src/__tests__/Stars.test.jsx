import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { StarInput, StarRating } from '../Stars.jsx';

function Harness({ start = 0, onChange = () => {} }) {
  const [v, setV] = useState(start);
  return <StarInput value={v} onChange={(n) => { setV(n); onChange(n); }} />;
}
const checked = () => screen.getAllByRole('radio').find((r) => r.getAttribute('aria-checked') === 'true');

describe('StarInput — yulduz tanlash', () => {
  it("5 ta yulduz bor, hech biri tanlanmagan bo'lsa belgilangan yulduz yo'q", () => {
    render(<Harness />);
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(checked()).toBeUndefined();
  });

  it("4-yulduzni bossa, baho 4 bo'ladi", async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);
    await user.click(screen.getByRole('radio', { name: '4 yulduz' }));
    expect(onChange).toHaveBeenCalledWith(4);
    expect(checked()).toHaveAccessibleName('4 yulduz');
  });

  it("boshqa yulduzni bossa, baho almashadi (ikkalasi birga tanlanmaydi)", async () => {
    const user = userEvent.setup();
    render(<Harness start={5} />);
    await user.click(screen.getByRole('radio', { name: '2 yulduz' }));
    expect(screen.getAllByRole('radio').filter((r) => r.getAttribute('aria-checked') === 'true')).toHaveLength(1);
    expect(checked()).toHaveAccessibleName('2 yulduz');
  });

  it("klaviatura: o'ng strelka bahoni oshiradi, chap strelka kamaytiradi", async () => {
    const user = userEvent.setup();
    render(<Harness start={3} />);
    screen.getByRole('radio', { name: '3 yulduz' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(checked()).toHaveAccessibleName('4 yulduz');
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(checked()).toHaveAccessibleName('2 yulduz');
  });

  it("chekka holat: 5 dan oshib ketmaydi, 1 dan pastga tushmaydi", async () => {
    const user = userEvent.setup();
    render(<Harness start={5} />);
    screen.getByRole('radio', { name: '5 yulduz' }).focus();
    await user.keyboard('{ArrowRight}{ArrowUp}');
    expect(checked()).toHaveAccessibleName('5 yulduz');
    await user.keyboard('{Home}');
    expect(checked()).toHaveAccessibleName('1 yulduz');
    await user.keyboard('{ArrowLeft}{ArrowDown}');
    expect(checked()).toHaveAccessibleName('1 yulduz');
    await user.keyboard('{End}');
    expect(checked()).toHaveAccessibleName('5 yulduz');
  });

  it("hech narsa tanlanmagan bo'lsa ham klaviatura bilan boshlash mumkin (1 yulduzdan)", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    screen.getAllByRole('radio')[0].focus();
    await user.keyboard('{ArrowRight}');
    expect(checked()).toHaveAccessibleName('1 yulduz');
  });

  it("sichqonchani yulduz ustiga olib borganda izoh so'zi chiqadi", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.hover(screen.getByRole('radio', { name: '5 yulduz' }));
    expect(screen.getByText("A'lo")).toBeInTheDocument();
    await user.hover(screen.getByRole('radio', { name: '1 yulduz' }));
    expect(screen.getByText('Juda yomon')).toBeInTheDocument();
  });
});

describe('StarRating — baho ko\'rsatish', () => {
  it.each([[4.5, '4.5 yulduz', '90%'], [0, '0 yulduz', '0%'], [5, '5 yulduz', '100%']])('%s → %s', (value, label, width) => {
    render(<StarRating value={value} />);
    const el = screen.getByRole('img', { name: label });
    expect(el.querySelector('.stars-fg')).toHaveStyle({ width });
  });

  it("noto'g'ri qiymatlar (manfiy, 5 dan katta, matn, undefined) 0..5 oralig'iga keltiriladi", () => {
    const { rerender } = render(<StarRating value={-3} />);
    expect(screen.getByRole('img')).toHaveAccessibleName('0 yulduz');
    rerender(<StarRating value={99} />);
    expect(screen.getByRole('img')).toHaveAccessibleName('5 yulduz');
    rerender(<StarRating value="abc" />);
    expect(screen.getByRole('img')).toHaveAccessibleName('0 yulduz');
    rerender(<StarRating />);
    expect(screen.getByRole('img')).toHaveAccessibleName('0 yulduz');
  });
});
