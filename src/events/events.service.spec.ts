import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { EventPolicy } from './event.policy.js';
import { EVENTS_REPOSITORY_TOKEN } from './events.constants.js';
import { EventsService } from './events.service.js';
import { SEED_EVENTS } from './events.seed.js';
import type { Event, User } from './events.types.js';

describe('EventsService resource authorization', () => {
  let service: EventsService;
  let events: Event[];

  const admin: Pick<User, 'id' | 'roles'> = { id: 1, roles: ['ADMIN'] };
  const owner: Pick<User, 'id' | 'roles'> = { id: 10, roles: ['ORGANIZER'] };
  const otherOrganizer: Pick<User, 'id' | 'roles'> = { id: 20, roles: ['ORGANIZER'] };
  const student: Pick<User, 'id' | 'roles'> = { id: 30, roles: ['STUDENT'] };

  beforeEach(async () => {
    events = structuredClone(SEED_EVENTS);
    const repository = {
      all: () => [...events],
      byId: (id: number) => events.find((event) => event.id === id),
      save: (event: Event) => {
        events = events.map((row) => (row.id === event.id ? event : row));
        return event;
      },
    };
    const module = await Test.createTestingModule({
      providers: [
        EventsService,
        EventPolicy,
        { provide: EVENTS_REPOSITORY_TOKEN, useValue: repository },
      ],
    }).compile();
    service = module.get(EventsService);
  });

  it('allows ADMIN to update any existing event', () => {
    expect(service.update(admin, 1, { title: 'Admin edit' }).title).toBe('Admin edit');
  });

  it('allows an ORGANIZER to update their own event', () => {
    expect(service.update(owner, 1, { title: 'Owner edit' }).title).toBe('Owner edit');
  });

  it('hides another organizer\'s event with 404', () => {
    expect(() => service.update(otherOrganizer, 1, { title: 'Denied' })).toThrow(
      NotFoundException,
    );
  });

  it('denies STUDENT event updates', () => {
    expect(() => service.update(student, 1, { title: 'Denied' })).toThrow(
      NotFoundException,
    );
  });

  it('hides unpublished events from STUDENT while ADMIN can view them', () => {
    expect(() => service.findById(4, student)).toThrow(NotFoundException);
    expect(service.findById(4, admin).id).toBe(4);
  });

  it('allows ADMIN to update a session under any event', () => {
    expect(service.updateSession(admin, 1, 101, { room: 'Admin room' }).room).toBe(
      'Admin room',
    );
  });

  it('allows an ORGANIZER to update a session under their event', () => {
    expect(service.updateSession(owner, 1, 101, { room: 'Owner room' }).room).toBe(
      'Owner room',
    );
  });

  it('hides sessions under another organizer\'s event with 404', () => {
    expect(() => service.updateSession(otherOrganizer, 1, 101, { room: 'Denied' })).toThrow(
      NotFoundException,
    );
  });

  it('returns 404 when a session ID belongs to a different event in the URL', () => {
    expect(() => service.updateSession(admin, 1, 201, { room: 'Denied' })).toThrow(
      NotFoundException,
    );
  });
});
