import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../../decorators/public.decorator.js';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
    constructor(private readonly reflector: Reflector) {
        super();
    }

    canActivate(context: ExecutionContext) {
        const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
        ]);

        if (isPublic) {
        const request = context.switchToHttp().getRequest<{
            headers?: { authorization?: string };
        }>();
        // Public routes work anonymously, while still honoring a valid token
        // when a client supplies one (for example, to view its own drafts).
        if (!request?.headers?.authorization) {
            return true;
        }
        }

        return super.canActivate(context);
    }
}
