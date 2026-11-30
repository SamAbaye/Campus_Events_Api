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
import { Public } from '../auth/decorators/public.decorator.js';
import { CheckEventPolicy } from './decorators/check-event-policy.decorator.js';
import { CreateEventDto } from './dto/create-events.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { FindEventsQueryDto } from './dto/find-events-query.dto.js';
import { EventsService } from './events.service.js';
import { TimingInterceptor } from '../common/timing/timing.interceptor.js';
import { EventPolicyGuard } from './guards/event-policy.guard.js';
import type { Event } from './events.types.js';

@Controller('events')
@UseInterceptors(TimingInterceptor)
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}
  @Public()
  @Get('upcoming')
  findUpcoming() {
    return this.eventsService.findUpcoming();
  }
  @Public()
  @Get()
  findAll(@Query() query: FindEventsQueryDto) {
    return this.eventsService.findAll(query);
  }
  @Public()
  @Get(':eventId/sessions/:sessionId')
  findSession(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Param('sessionId', ParseIntPipe) sessionId: number,
  ) {
    return this.eventsService.findSession(eventId, sessionId);
  }
  @Public()
  @Get(':eventId/sessions')
  findSessions(@Param('eventId', ParseIntPipe) eventId: number) {
    return this.eventsService.findSessions(eventId);
  }
  @Public()
  @Get(':id')
  findById(@Param('id', ParseIntPipe) id: number) {
    return this.eventsService.findById(id);
  }
  @Post()
  @CheckEventPolicy('create')
  @UseGuards(EventPolicyGuard)
  create(
    @Body() body: CreateEventDto,
    @Req() request: { user: { id: number } },
  ) {
    return this.eventsService.create(body, request.user.id);
  }

  @Patch(':id')
  @CheckEventPolicy('update')
  @UseGuards(EventPolicyGuard)
  update(
    @Body() body: UpdateEventDto,
    @Req() request: { event: Event },
  ) {
    // EventPolicyGuard loads and attaches the event before the controller runs.
    return this.eventsService.update(request.event, body);
  }

  @Delete(':id')
  @CheckEventPolicy('cancel')
  @UseGuards(EventPolicyGuard)
  cancel(
    @Req() request: { event: Event },
  ) {
    return this.eventsService.cancel(request.event);
  }
}
