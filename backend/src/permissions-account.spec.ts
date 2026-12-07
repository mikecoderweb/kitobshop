import 'reflect-metadata';
import { DashboardController } from './dashboard/dashboard.controller';
import { NotificationController } from './notification/notification.controller';
import { ROLES_KEY } from './common/roles.decorator';
import { ProfileController } from './profile/profile.controller';
import { WishlistController } from './wishlist/wishlist.controller';

const rolesOf = (controller: any, method: string): string[] =>
  Reflect.getMetadata(ROLES_KEY, controller.prototype[method]);

const AUTHED = ['admin', 'user'];

/** Hisob (profil, sevimlilar, bildirishnoma, dashboard) endpointlari ruxsatlari. */
describe('Hisob endpointlari ruxsatlari', () => {
  describe.each([
    ['ProfileController', ProfileController, { get: AUTHED, update: AUTHED, changePassword: AUTHED, uploadAvatar: AUTHED, removeAvatar: AUTHED }],
    ['WishlistController', WishlistController, { list: AUTHED, add: AUTHED, remove: AUTHED }],
    ['NotificationController', NotificationController, { list: AUTHED, markAllRead: AUTHED, markRead: AUTHED, announce: ['admin'] }],
    ['DashboardController', DashboardController, { summary: AUTHED }],
  ] as [string, any, Record<string, string[]>][])('%s', (_name, controller, expected) => {
    it.each(Object.entries(expected))('%s → %j', (method, roles) => {
      expect(rolesOf(controller, method)).toEqual(roles);
    });
  });

  it("hech bir hisob endpointi 'public' emas", () => {
    [ProfileController, WishlistController, NotificationController, DashboardController].forEach((c) => {
      Object.getOwnPropertyNames(c.prototype)
        .filter((m) => m !== 'constructor')
        .forEach((m) => expect(rolesOf(c, m)).not.toContain('public'));
    });
  });

  it("e'lon yuborish faqat admin uchun", () => {
    expect(rolesOf(NotificationController, 'announce')).toEqual(['admin']);
    expect(rolesOf(NotificationController, 'announce')).not.toContain('user');
  });
});
