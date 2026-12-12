import { render, screen } from '@testing-library/react';
import AdminOverview from '../AdminOverview.jsx';
import { fail, mockApi } from './helpers.js';

describe('Admin — boshqaruv paneli', () => {
  const routes = (extra = {}) => ({
    'GET /analytics': { totalUsers: 12, mostPopular: [{ bookId: 2, title: 'Kitob Y', count: 3 }] },
    'GET /analytics/reading': { readers: 7, readers7d: 4, notes: 9, later: 1, done: 2, topRead: [{ bookId: 1, title: 'Kitob X', count: 6 }], topRated: [], formats: [] },
    ...extra,
  });

  it("KPI va top kitoblar chiqadi; ijara/buyurtma ko'rsatkichlari yo'q", async () => {
    mockApi(routes());
    const { container } = render(<AdminOverview />);

    expect(await screen.findByText('Foydalanuvchilar')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText("O'quvchilar")).toBeInTheDocument();
    expect(screen.getByText('Kitob X')).toBeInTheDocument();
    expect(screen.getByText('Kitob Y')).toBeInTheDocument();
    expect(container).not.toHaveTextContent(/ijara|buyurtma/i);
  });

  it("o'qish statistikasi yuklanmasa ham panel ochiladi", async () => {
    mockApi(routes({ 'GET /analytics/reading': fail(500, 'xato') }));
    render(<AdminOverview />);
    expect(await screen.findByText('Foydalanuvchilar')).toBeInTheDocument();
  });

  it("xato bo'lsa xabar chiqadi", async () => {
    mockApi(routes({ 'GET /analytics': fail(500, 'Server xatosi') }));
    render(<AdminOverview />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
