import { fireEvent, render, screen } from '@testing-library/react';
import Cover from '../Cover.jsx';

const book = { title: "O'tkan kunlar", author: 'Abdulla Qodiriy', coverUrl: '/uploads/covers/a.jpg' };

describe('Cover — faqat haqiqiy muqova', () => {
  it("coverUrl bo'lsa rasmni alt matni bilan ko'rsatadi", () => {
    render(<Cover book={book} />);
    const img = screen.getByAltText("O'tkan kunlar muqovasi");
    expect(img).toHaveAttribute('src', '/uploads/covers/a.jpg');
  });

  it("coverUrl bo'lmasa soxta (nom bilan) muqova chizilmaydi", () => {
    const { container } = render(<Cover book={{ ...book, coverUrl: null }} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.ph')).toBeNull();
    expect(screen.queryByText("O'tkan kunlar")).toBeNull();
  });

  it("rasm yuklanmasa (onError) ham soxta muqova o'rniga bo'sh qoladi", () => {
    const { container } = render(<Cover book={book} />);
    fireEvent.error(screen.getByAltText("O'tkan kunlar muqovasi"));
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.ph')).toBeNull();
  });
});
