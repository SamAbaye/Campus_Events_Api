import { Module } from '@nestjs/common';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';
import { EVENTS_REPOSITORY_TOKEN } from './events.constants.js';
import { EventsRepositoryImpl } from './events.repository.js';
import { EventPolicy } from './event.policy.js';
import { EventPolicyGuard } from './guards/event-policy.guard.js';
import { RolesGuard } from './guards/roles.guard.js';
@Module({
  controllers: [EventsController],
  providers: [
    EventsService,
    {
      provide: EVENTS_REPOSITORY_TOKEN,
      useClass: EventsRepositoryImpl,
    },
    EventPolicy,
    EventPolicyGuard,
    RolesGuard,
  ]
})
export class EventsModule {}
