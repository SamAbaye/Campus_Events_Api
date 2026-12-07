import { ForbiddenException } from '@nestjs/common';
import { RolesGuard } from './roles.guard.js';

describe('RolesGuard', () => {
  it('returns 403 for a STUDENT on an ADMIN/ORGANIZER write route', () => {
    const reflector = {
      getAllAndOverride: () => ['ADMIN', 'ORGANIZER'],
    };
    const context = {
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({
        getRequest: () => ({ user: { id: 30, roles: ['STUDENT'] } }),
      }),
    };
    const guard = new RolesGuard(reflector as never);
    expect(() => guard.canActivate(context as never)).toThrow(ForbiddenException);
  });
});
