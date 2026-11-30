import { Injectable } from '@nestjs/common';
import type { Event, User } from './events.types.js';

export type EventAction = 'create' | 'update' | 'cancel';
type AuthenticatedUser = Pick<User, 'id' | 'roles'>;

@Injectable()
export class EventPolicy {
  can(user: AuthenticatedUser, action: EventAction, event?: Event): boolean {
    // Cancellation has a state rule for every role, including staff.
    if (action === 'cancel' && event?.status !== 'Upcoming') return false;

    // Staff is the event API's broad-access role, like the deck's staff role.
    if (user.roles.includes('staff')) return true;
    if (!user.roles.includes('Organizer')) return false;

    if (action === 'create') return true;
    if (!event || event.createdBy !== user.id) return false;
    return true;
  }
}
