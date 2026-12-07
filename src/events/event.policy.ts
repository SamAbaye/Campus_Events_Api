import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser, Event } from './events.types.js';

export type EventAction = 'create' | 'update' | 'cancel';

@Injectable()
export class EventPolicy {
  can(user: AuthenticatedUser, action: EventAction, event?: Event): boolean {
    if (action === 'create') {
      return user.roles.includes('ADMIN') || user.roles.includes('ORGANIZER');
    }
    if (!event) return false;
    if (action === 'cancel' && event.status !== 'Upcoming') return false;
    return this.canManage(user, event);
  }

  canManage(user: AuthenticatedUser, event: Event): boolean {
    return (
      user.roles.includes('ADMIN') ||
      (user.roles.includes('ORGANIZER') && event.organizerId === user.id)
    );
  }

  canView(user: AuthenticatedUser, event: Event): boolean {
    return (
      event.isPublished ||
      user.roles.includes('ADMIN') ||
      (user.roles.includes('ORGANIZER') && event.organizerId === user.id)
    );
  }
}
