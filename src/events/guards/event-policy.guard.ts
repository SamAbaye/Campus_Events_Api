import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { EVENT_POLICY_KEY } from '../decorators/check-event-policy.decorator.js';
import { EventPolicy } from '../event.policy.js';
import { EventsService } from '../events.service.js';
import type { EventAction } from '../event.policy.js';
import type { Event, User } from '../events.types.js';

type AuthenticatedUser = Pick<User, 'id' | 'roles'>;

type AuthenticatedRequest = {
  params: { id?: string };
  user?: AuthenticatedUser;
  event?: Event;
};

@Injectable()
export class EventPolicyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly eventsService: EventsService,
    private readonly eventPolicy: EventPolicy,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const action = this.reflector.getAllAndOverride<EventAction>(
      EVENT_POLICY_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!action) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) throw new ForbiddenException('Authenticated user required');

    if (action === 'create') {
      if (!this.eventPolicy.can(user, action)) {
        throw new ForbiddenException('Insufficient role to create events');
      }
      return true;
    }

    const event = this.eventsService.findById(Number(request.params.id));
    if (!this.eventPolicy.can(user, action, event)) {
      // Keep ownership and event-state refusals indistinguishable to callers.
      throw new NotFoundException('Event not found');
    }

    request.event = event;
    return true;
  }
}
