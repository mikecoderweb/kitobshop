import 'reflect-metadata';
import { AnalyticsController } from './analytics/analytics.controller';
import { ROLES_KEY } from './common/roles.decorator';
import { RentalController } from './rental/rental.controller';
import { ReviewController } from './review/review.controller';
import { UserAdminController } from './user-admin/user-admin.controller';

const rolesOf = (controller: any, method: string): string[] =>
  Reflect.getMetadata(ROLES_KEY, controller.prototype[method]);

const ADMIN = ['admin'];
const AUTHED = ['admin', 'user'];

describe('2-bosqich endpointlari ruxsatlari', () => {
  describe.each([
    ['RentalController', RentalController, {
      listOptions: ['public'], createOption: ADMIN, updateOption: ADMIN, removeOption: ADMIN,
      request: AUTHED, mine: AUTHED, cancel: AUTHED, extend: AUTHED, listAll: ADMIN,
      confirm: ADMIN, markReturned: ADMIN, listExtensions: ADMIN, confirmExtension: ADMIN, rejectExtension: ADMIN, rejectRequest: ADMIN,
    }],
    ['ReviewController', ReviewController, {
      forBook: ['public'], mine: AUTHED, create: AUTHED, update: AUTHED, remove: AUTHED, listAll: ADMIN, moderate: ADMIN,
    }],
    ['UserAdminController', UserAdminController, { list: ADMIN, setStatus: ADMIN, setRole: ADMIN, history: ADMIN }],
    ['AnalyticsController', AnalyticsController, { summary: ADMIN, daily: ADMIN, readingStats: ADMIN }],
  ] as [string, any, Record<string, string[]>][])('%s', (_name, controller, expected) => {
    it.each(Object.entries(expected))('%s → %j', (method, roles) => {
      expect(rolesOf(controller, method)).toEqual(roles);
    });
  });

  it("admin-only endpointlar hech qachon oddiy foydalanuvchiga ochiq emas", () => {
    [RentalController, ReviewController, UserAdminController, AnalyticsController].forEach((c) => {
      Object.getOwnPropertyNames(c.prototype).filter((m) => m !== 'constructor').forEach((m) => {
        const roles = rolesOf(c, m) ?? [];
        if (roles.includes('admin') && roles.length === 1) expect(roles).not.toContain('user');
      });
    });
  });
});
