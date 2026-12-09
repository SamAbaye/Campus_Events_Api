import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EVENTS_REPOSITORY_TOKEN } from './events.constants.js';
import type { CreateEventDto } from './dto/create-events.dto.js';
import type { EventsRepository } from './events.repository.js';
import type { AuthenticatedUser, Event, FindEventsQuery, Session } from './events.types.js';
import type { UpdateEventDto } from './dto/update-event.dto.js';
import type { UpdateSessionDto } from './dto/update-session.dto.js';
import { EventPolicy } from './event.policy.js';

@Injectable()
export class EventsService {
  constructor(
    @Inject(EVENTS_REPOSITORY_TOKEN)
    private readonly eventsRepository: EventsRepository,
    private readonly eventPolicy: EventPolicy,
  ) {}

  findAll(query: FindEventsQuery, user?: AuthenticatedUser) {
    const filtered = this.eventsRepository.all().filter((event) => {
      const matchesCategory = query.category
        ? event.category.toLowerCase() === query.category.toLowerCase()
        : true;
      const matchesLocation = query.location
        ? event.location.toLowerCase() === query.location.toLowerCase()
        : true;
      const matchesPublished =
        query.isPublished === undefined || event.isPublished === query.isPublished;

      const isVisible = user ? this.eventPolicy.canView(user, event) : event.isPublished;
      return matchesCategory && matchesLocation && matchesPublished && isVisible;
    });

    const sortBy = query.sortBy ?? 'eventDate';
    const direction = query.order === 'desc' ? -1 : 1;
    const sorted = [...filtered].sort((a, b) => {
      const comparison =
        sortBy === 'title'
          ? a.title.localeCompare(b.title)
          : a.eventDate.getTime() - b.eventDate.getTime();
      return comparison * direction;
    });

    const page = query.page ?? 1;
    const limit = query.limit ?? 5;
    const offset = (page - 1) * limit;

    return {
      items: sorted.slice(offset, offset + limit),
      total: filtered.length,
      page,
      limit,
      totalPages: Math.ceil(filtered.length / limit),
    };
  }

  findUpcoming(user?: AuthenticatedUser): Event[] {
    const now = new Date();
    const startOfToday = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );

    return this.eventsRepository
      .all()
      .filter(
        (event) =>
          event.eventDate.getTime() >= startOfToday.getTime() &&
          (user ? this.eventPolicy.canView(user, event) : event.isPublished),
      )
      .sort((a, b) => a.eventDate.getTime() - b.eventDate.getTime());
  }

  findById(id: number, user?: AuthenticatedUser): Event {
    const event = this.eventsRepository.byId(id);
    if (!event) {
      throw new NotFoundException(`Event ${id} was not found`);
    }
    if (user ? !this.eventPolicy.canView(user, event) : !event.isPublished) {
      throw new NotFoundException('Event not found');
    }
    return event;
  }

  findSessions(eventId: number, user?: AuthenticatedUser): Session[] {
    return this.findById(eventId, user).sessions;
  }

  findSession(eventId: number, sessionId: number, user?: AuthenticatedUser): Session {
    const event = this.findById(eventId, user);
    const session = event.sessions.find((item) => item.id === sessionId);
    if (!session) {
      throw new NotFoundException(
        `Session ${sessionId} was not found under event ${eventId}`,
      );
    }
    return session;
  }

  create(dto: CreateEventDto, organizerId: number): Event {
    const nextId = Math.max(0, ...this.eventsRepository.all().map((event) => event.id)) + 1;
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const status = dto.eventDate >= today ? 'Upcoming' : 'Past';

    return this.eventsRepository.save({
      ...dto,
      id: nextId,
      organizerId,
      status,
      isPublished: dto.isPublished ?? true,
      sessions: [],
    });
  }

  update(user: AuthenticatedUser, eventId: number, dto: UpdateEventDto): Event {
    const event = this.eventsRepository.byId(eventId);
    if (!event || !this.eventPolicy.canManage(user, event)) {
      throw new NotFoundException('Event not found');
    }
    const { title, description, category, location, eventDate, isPublished } = dto;
    return this.eventsRepository.save({
      ...event,
      ...(title !== undefined && { title }),
      ...(description !== undefined && { description }),
      ...(category !== undefined && { category }),
      ...(location !== undefined && { location }),
      ...(eventDate !== undefined && { eventDate }),
      ...(isPublished !== undefined && { isPublished }),
    });
  }

  updateSession(
    user: AuthenticatedUser,
    eventId: number,
    sessionId: number,
    dto: UpdateSessionDto,
  ): Session {
    const event = this.eventsRepository.byId(eventId);
    if (!event) {
      throw new NotFoundException('Session not found');
    }
    const session = event.sessions.find((item) => item.id === sessionId);
    if (!session || session.eventId !== event.id) {
      throw new NotFoundException('Session not found');
    }
    if (!this.eventPolicy.canManage(user, event)) {
      throw new NotFoundException('Session not found');
    }
    const { title, startAt, endAt, room, mode } = dto;
    const updated = {
      ...session,
      ...(title !== undefined && { title }),
      ...(startAt !== undefined && { startAt }),
      ...(endAt !== undefined && { endAt }),
      ...(room !== undefined && { room }),
      ...(mode !== undefined && { mode }),
    };
    this.eventsRepository.save({
      ...event,
      sessions: event.sessions.map((item) => (item.id === sessionId ? updated : item)),
    });
    return updated;
  }

  cancel(event: Event): Event {
    return this.eventsRepository.save({ ...event, status: 'Canceled' });
  }
}
