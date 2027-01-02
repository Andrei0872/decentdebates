import {
  Controller,
  Get,
  INestApplication,
  SetMetadata,
  UseGuards,
} from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import * as request from "supertest";
import { Roles } from "src/decorators/roles.decorator";
import { UserRoles } from "src/entities/user/user.model";
import { UserService } from "src/entities/user/user.service";
import { AuthenticateGuard } from "./authenticate.guard";
import { RolesGuard } from "./roles.guard";

@Controller()
class TestController {
  @Get("protected")
  getProtected() {
    return {};
  }

  @Get("moderator")
  @UseGuards(RolesGuard)
  @Roles(UserRoles.MODERATOR)
  getModerator() {
    return {};
  }

  @Get("public")
  @SetMetadata("skipAuth", true)
  getPublic() {
    return {};
  }
}

describe("AuthenticateGuard", () => {
  const getSessionUser = jest.fn();
  let app: INestApplication;

  beforeEach(async () => {
    getSessionUser.mockReset();
    const moduleRef = await Test.createTestingModule({
      controllers: [TestController],
      providers: [
        { provide: APP_GUARD, useClass: AuthenticateGuard },
        { provide: UserService, useValue: { getSessionUser } },
      ],
    }).compile();

    app = moduleRef.createNestApplication({ logger: false });
    app.use((req, _res, next) => {
      req.session = {
        user: { id: 1, role: UserRoles.MODERATOR, username: "foo" },
      };
      next();
    });
    await app.listen(0, "127.0.0.1");
  });

  afterEach(async () => {
    await app.close();
  });

  it.each([
    [UserRoles.MODERATOR, 200],
    [UserRoles.USER, 403],
  ])(
    "checks the current role, %s, instead of the one from login",
    async (role, status) => {
      getSessionUser.mockResolvedValue({ id: 1, role, username: "foo" });

      await request(app.getHttpServer()).get("/moderator").expect(status);
    },
  );

  it("rejects a session whose user no longer exists", async () => {
    getSessionUser.mockResolvedValue(undefined);

    await request(app.getHttpServer()).get("/protected").expect(401);
  });

  it("reports a failed user lookup as a server error", async () => {
    getSessionUser.mockRejectedValue(new Error("database unavailable"));

    await request(app.getHttpServer()).get("/protected").expect(500);
  });

  it("does not look up the user on public routes", async () => {
    await request(app.getHttpServer()).get("/public").expect(200);

    expect(getSessionUser).not.toHaveBeenCalled();
  });
});
