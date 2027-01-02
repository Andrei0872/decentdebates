import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { UserService } from "src/entities/user/user.service";

@Injectable()
export class AuthenticateGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private userService: UserService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const hasSkipFlagOnController = !!this.reflector.get<boolean>(
      "skipAuth",
      context.getClass(),
    );
    const hasSkipFlagOnHandler = !!this.reflector.get<boolean>(
      "skipAuth",
      context.getHandler(),
    );
    const shouldSkipAuth = hasSkipFlagOnController || hasSkipFlagOnHandler;
    if (shouldSkipAuth) {
      return true;
    }

    const req = context.switchToHttp().getRequest();

    if (!req.session || !req.session.user) {
      throw new UnauthorizedException();
    }

    const user = await this.userService.getSessionUser(req.session.user.id);
    if (!user) {
      throw new UnauthorizedException();
    }

    req.session.user = user;

    return true;
  }
}
