import { SetMetadata } from '@nestjs/common';
import type { EventAction } from '../event.policy.js';

export const EVENT_POLICY_KEY = 'eventPolicy';

export const CheckEventPolicy = (action: EventAction) =>
  SetMetadata(EVENT_POLICY_KEY, action);
