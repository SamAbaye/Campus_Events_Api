import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CheckEventPolicy } from './decorators/check-event-policy.decorator.js';
import { CreateEventDto } from './dto/create-events.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { FindEventsQueryDto } from './dto/find-events-query.dto.js';
import { EventsService } from './events.service.js';
import { TimingInterceptor } from '../common/timing/timing.interceptor.js';
import { EventPolicyGuard } from './guards/event-policy.guard.js';
import { Roles } from './decorators/roles.decorator.js';
import { RolesGuard } from './guards/roles.guard.js';
import { UpdateSessionDto } from './dto/update-session.dto.js';
import type { Event } from './events.types.js';
import { Public } from '../auth/decorators/public.decorator.js';

@Controller('events')
@UseInterceptors(TimingInterceptor)
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}
  @Public()
  @Get('upcoming')
  findUpcoming(@Req() request: { user?: { id: number; roles: ('ADMIN' | 'ORGANIZER' | 'STUDENT')[] } }) {
    return this.eventsService.findUpcoming(request.user);
  }
  @Public()
  @Get()
  findAll(
    @Query() query: FindEventsQueryDto,
    @Req() request: { user?: { id: number; roles: ('ADMIN' | 'ORGANIZER' | 'STUDENT')[] } },
  ) {
    return this.eventsService.findAll(query, request.user);
  }
  @Public()
  @Get(':eventId/sessions/:sessionId')
  findSession(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Param('sessionId', ParseIntPipe) sessionId: number,
    @Req() request: { user?: { id: number; roles: ('ADMIN' | 'ORGANIZER' | 'STUDENT')[] } },
  ) {
    return this.eventsService.findSession(eventId, sessionId, request.user);
  }
  @Public()
  @Get(':eventId/sessions')
  findSessions(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Req() request: { user?: { id: number; roles: ('ADMIN' | 'ORGANIZER' | 'STUDENT')[] } },
  ) {
    return this.eventsService.findSessions(eventId, request.user);
  }
  @Public()
  @Get(':id')
  findById(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: { user?: { id: number; roles: ('ADMIN' | 'ORGANIZER' | 'STUDENT')[] } },
  ) {
    return this.eventsService.findById(id, request.user);
  }
  @Post()
  @CheckEventPolicy('create')
  @Roles('ADMIN', 'ORGANIZER')
  @UseGuards(RolesGuard, EventPolicyGuard)
  create(
    @Body() body: CreateEventDto,
    @Req() request: { user: { id: number } },
  ) {
    return this.eventsService.create(body, request.user.id);
  }

  @Patch(':id')
  @Roles('ADMIN', 'ORGANIZER')
  @UseGuards(RolesGuard)
  update(
    @Body() body: UpdateEventDto,
    @Param('id', ParseIntPipe) id: number,
    @Req() request: { user: { id: number; roles: ('ADMIN' | 'ORGANIZER' | 'STUDENT')[] } },
  ) {
    return this.eventsService.update(request.user, id, body);
  }

  @Patch(':id/sessions/:sessionId')
  @Roles('ADMIN', 'ORGANIZER')
  @UseGuards(RolesGuard)
  updateSession(
    @Param('id', ParseIntPipe) eventId: number,
    @Param('sessionId', ParseIntPipe) sessionId: number,
    @Body() body: UpdateSessionDto,
    @Req() request: { user: { id: number; roles: ('ADMIN' | 'ORGANIZER' | 'STUDENT')[] } },
  ) {
    return this.eventsService.updateSession(request.user, eventId, sessionId, body);
  }

  @Delete(':id')
  @CheckEventPolicy('cancel')
  @Roles('ADMIN', 'ORGANIZER')
  @UseGuards(RolesGuard, EventPolicyGuard)
  cancel(
    @Req() request: { event: Event },
  ) {
    return this.eventsService.cancel(request.event);
  }
}
