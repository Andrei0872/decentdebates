import { Controller, Get, Req } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import { PG_PROVIDER_TOKEN } from "@decentdebates/db";
import { MemoryStore } from "express-session";
import * as request from "supertest";
import { setupApp } from "src/app.setup";
import { config } from "src/config";
import { UserRoles } from "src/entities/user/user.model";
import { UserService } from "src/entities/user/user.service";
import { AuthenticateGuard } from "src/guards/authenticate.guard";
import { SESSION_MIDDLEWARE_PROVIDER } from "src/middlewares/session.middleware";
import { SESSION_STORE_TOKEN } from "src/redis/redis.module";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { SessionEventsService } from "./session-events.service";

jest.mock("bcrypt", () => ({
  hash: async () => "hashed",
  compare: async () => true,
}));

const PUBLIC_USER = {
  id: 1,
  username: "new-user",
  email: "new-user@example.com",
  role: UserRoles.USER,
};

const USER_ROW = {
  ...PUBLIC_USER,
  password: "hashed",
  created_at: new Date(),
};

const REGISTRATION = {
  username: PUBLIC_USER.username,
  email: PUBLIC_USER.email,
  password: "a-long-password",
};

const CREDENTIALS = {
  emailOrUsername: PUBLIC_USER.username,
  password: "pas123",
};

@Controller("me")
class MeController {
  @Get()
  get(@Req() req) {
    return req.session.user;
  }
}

function getSessionCookie(response: request.Response) {
  const cookies = (response.headers["set-cookie"] ?? []) as unknown as string[];
  return cookies.find((c) => c.startsWith(`${config.SESSION_COOKIE_NAME}=`));
}

function getSessionId(cookie: string) {
  const signedId = decodeURIComponent(cookie.split(";")[0].split("=")[1]);
  return signedId.slice("s:".length, signedId.lastIndexOf("."));
}

describe("AuthController", () => {
  let app: NestExpressApplication;
  let store: MemoryStore;

  beforeEach(async () => {
    store = new MemoryStore();
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController, MeController],
      providers: [
        AuthService,
        SessionEventsService,
        SESSION_MIDDLEWARE_PROVIDER,
        { provide: APP_GUARD, useClass: AuthenticateGuard },
        { provide: SESSION_STORE_TOKEN, useValue: store },
        { provide: PG_PROVIDER_TOKEN, useValue: {} },
        {
          provide: UserService,
          useValue: {
            insertOne: async () => USER_ROW,
            getOneByEmailOrUsername: async () => USER_ROW,
            getSessionUser: async () => ({
              id: PUBLIC_USER.id,
              role: PUBLIC_USER.role,
              username: PUBLIC_USER.username,
            }),
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>({
      logger: false,
    });
    setupApp(app);
    await app.listen(0, "127.0.0.1");
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await app.close();
  });

  const post = (path: string, body?: object, cookie = "") =>
    request(app.getHttpServer())
      .post(`/api/auth/${path}`)
      .set("Cookie", cookie)
      .send(body);

  const collectEndedSessions = () => {
    const sessionIds: string[] = [];
    app
      .get(SessionEventsService)
      .ended$.subscribe((sessionId) => sessionIds.push(sessionId));
    return sessionIds;
  };

  const getMe = (cookie: string) =>
    request(app.getHttpServer()).get("/api/me").set("Cookie", cookie);

  describe.each([
    ["register", REGISTRATION],
    ["login", CREDENTIALS],
  ])("%s", (path, body) => {
    it("responds with only the public user fields", async () => {
      const response = await post(path, body).expect(201);

      expect(response.body).toEqual({ data: PUBLIC_USER });
    });

    it("signs the user in", async () => {
      const response = await post(path, body).expect(201);

      const me = await getMe(getSessionCookie(response)).expect(200);
      expect(me.body.id).toBe(PUBLIC_USER.id);
    });

    it("replaces the session the request came with", async () => {
      const oldCookie = getSessionCookie(await post("login", CREDENTIALS));
      const endedSessions = collectEndedSessions();

      const response = await post(path, body, oldCookie).expect(201);
      const newCookie = getSessionCookie(response);

      expect(newCookie.split(";")[0]).not.toBe(oldCookie.split(";")[0]);
      expect(endedSessions).toEqual([getSessionId(oldCookie)]);
      await getMe(oldCookie).expect(401);
      await getMe(newCookie).expect(200);
    });

    it("fails when the session cannot be saved", async () => {
      jest
        .spyOn(store, "set")
        .mockImplementation((_sid, _session, callback) =>
          callback(new Error("store unavailable")),
        );

      await post(path, body).expect(500);
    });

    it("fails when the old session cannot be discarded", async () => {
      const oldCookie = getSessionCookie(await post("login", CREDENTIALS));
      jest
        .spyOn(store, "destroy")
        .mockImplementation((_sid, callback) =>
          callback(new Error("store unavailable")),
        );

      const endedSessions = collectEndedSessions();

      await post(path, body, oldCookie).expect(500);

      expect(endedSessions).toEqual([]);
    });
  });

  describe("logout", () => {
    it("invalidates the session and clears its cookie", async () => {
      const cookie = getSessionCookie(await post("login", CREDENTIALS));
      const endedSessions = collectEndedSessions();

      const response = await post("logout", undefined, cookie).expect(204);

      expect(getSessionCookie(response)).toBe(
        `${config.SESSION_COOKIE_NAME}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax`,
      );
      expect(endedSessions).toEqual([getSessionId(cookie)]);
      await getMe(cookie).expect(401);
    });

    it("succeeds without a session and when repeated", async () => {
      await post("logout").expect(204);

      const cookie = getSessionCookie(await post("login", CREDENTIALS));
      await post("logout", undefined, cookie).expect(204);
      await post("logout", undefined, cookie).expect(204);
    });

    it("fails when the session cannot be destroyed", async () => {
      const cookie = getSessionCookie(await post("login", CREDENTIALS));
      jest
        .spyOn(store, "destroy")
        .mockImplementation((_sid, callback) =>
          callback(new Error("store unavailable")),
        );

      const endedSessions = collectEndedSessions();

      await post("logout", undefined, cookie).expect(500);

      expect(endedSessions).toEqual([]);
    });
  });
});
