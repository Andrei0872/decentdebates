import { ApiTags } from "@nestjs/swagger";
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  SetMetadata,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { Response, Request } from "express";
import { AuthService } from "./auth.service";
import { RegisterUserDTO } from "../entities/user/dtos/register-user.dto";
import { LoginUserDTO } from "src/entities/user/dtos/login-user.dto";
import { getPublicUser } from "src/entities/user/user.model";
import { config } from "src/config";
import { SESSION_COOKIE_OPTIONS } from "src/middlewares/session-cookie";
import { destroySession, startUserSession } from "./session";
import { SessionEventsService } from "./session-events.service";

export const AUTH_THROTTLE = { ttl: 60_000, limit: config.AUTH_THROTTLE_LIMIT };

@ApiTags("auth")
@SetMetadata("skipAuth", true)
@Controller("auth")
export class AuthController {
  constructor(
    private authService: AuthService,
    private sessionEvents: SessionEventsService,
  ) {}

  @Post("register")
  @Throttle({ default: AUTH_THROTTLE })
  async register(
    @Body() registerUserDTO: RegisterUserDTO,
    @Res() res: Response,
    @Req() req: Request,
  ) {
    const user = await this.authService.register(registerUserDTO);

    await startUserSession(
      req,
      this.authService.getUserCookieFields(user),
      this.sessionEvents,
    );

    return res.status(HttpStatus.CREATED).json({
      data: getPublicUser(user),
    });
  }

  @Post("login")
  @Throttle({ default: AUTH_THROTTLE })
  async login(
    @Body() loginUserDTO: LoginUserDTO,
    @Res() res: Response,
    @Req() req: Request,
  ) {
    const user = await this.authService.login(loginUserDTO);

    await startUserSession(
      req,
      this.authService.getUserCookieFields(user),
      this.sessionEvents,
    );

    return res.status(HttpStatus.CREATED).json({
      data: getPublicUser(user),
    });
  }

  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await destroySession(req, this.sessionEvents);
    res.clearCookie(config.SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS);
  }
}
