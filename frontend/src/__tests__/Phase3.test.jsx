import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminOverview from '../AdminOverview.jsx';
import { bodyOf, callsTo, fail, mockApi } from './helpers.js';

describe('Admin — boshqaruv paneli', () => {
  const routes = (extra = {}) => ({
    'GET /analytics': {
      totalUsers: 12, activeRentals: 3, rentalRevenue: 20000, orderRevenue: 80000,
      mostRented: [], mostPurchased: [{ bookId: 1, title: 'Kitob X', count: 4 }], mostPopular: [],
    },
    'GET /order': [{ id: 1, customer_name: 'Ali', book: { title: 'Kitob X' }, paymentStatus: 'paid', createdAt: '2026-01-01T00:00:00Z' }],
    'GET /rental?status=pending': [{ id: 9, days: 14, price: 5000, book: { title: 'Kitob Y' }, user: { username: 'vali' } }],
    'GET /analytics/daily?days=14': [{ day: '2026-01-01', orders: 1, rentals: 2 }],
    'POST /rental/9/reject': { id: 9, status: 'cancelled' },
    ...extra,
  });

  it("KPI, top kitob, buyurtma va ijara so'rovlari chiqadi", async () => {
    mockApi(routes());
    render(<AdminOverview />);

    expect(await screen.findByText('Foydalanuvchilar')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getAllByText('Kitob X').length).toBeGreaterThan(0);
    expect(screen.getByText('Ali')).toBeInTheDocument();
    expect(screen.getByText('Kitob Y')).toBeInTheDocument();
  });

  it("'Rad etish' ijara so'rovini rad etadi (POST /rental/:id/reject)", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(routes());
    render(<AdminOverview />);
    await user.click(await screen.findByRole('button', { name: 'Rad etish' }));

    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/rental/9/reject')).toHaveLength(1));
  });

  it("xato bo'lsa xabar chiqadi", async () => {
    mockApi(routes({ 'GET /analytics': fail(500, 'Server xatosi') }));
    render(<AdminOverview />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
