import * as cookieSignature from "cookie-signature";
import { MemoryStore } from "express-session";
import { SessionEventsService } from "src/auth/session-events.service";
import { config } from "src/config";
import { UserRoles } from "../user/user.model";
import { ReviewGateway } from "./review.gateway";
import { ReviewService } from "./review.service";

const USER = { id: 1, role: UserRoles.USER, username: "foo" };

function createSocket(sessionId: string) {
  const signedId = cookieSignature.sign(sessionId, config.COOKIE_SECRET);
  const rooms = new Set<string>();

  return {
    connected: true,
    rooms,
    data: {},
    handshake: {
      headers: {
        cookie: `${config.SESSION_COOKIE_NAME}=${encodeURIComponent(`s:${signedId}`)}`,
      },
      query: { ticketId: "7" },
    },
    join: async (room: string) => {
      rooms.add(room);
    },
    emit: () => true,
    disconnect() {
      this.connected = false;
    },
  };
}

function createNamespace(sockets: ReturnType<typeof createSocket>[]) {
  return {
    in: (room: string) => ({
      disconnectSockets: () =>
        sockets
          .filter((socket) => socket.rooms.has(room))
          .forEach((socket) => socket.disconnect()),
    }),
  };
}

describe("ReviewGateway connections", () => {
  let store: MemoryStore;
  let sessionEvents: SessionEventsService;
  let gateway: ReviewGateway;
  let ownSocket: ReturnType<typeof createSocket>;
  let otherSocket: ReturnType<typeof createSocket>;

  beforeEach(() => {
    store = new MemoryStore();
    store.set("own", { user: USER } as never);
    store.set("other", { user: USER } as never);
    sessionEvents = new SessionEventsService();
    gateway = new ReviewGateway(
      new ReviewService(store, { getSessionUser: async () => USER } as never),
      {} as never,
      {} as never,
      sessionEvents,
      {} as never,
    );
    ownSocket = createSocket("own");
    otherSocket = createSocket("other");
    gateway.afterInit(createNamespace([ownSocket, otherSocket]) as never);
  });

  afterEach(() => {
    gateway.onModuleDestroy();
  });

  it("disconnects only the sockets of the session that ended", async () => {
    await gateway.handleConnection(ownSocket as never);
    await gateway.handleConnection(otherSocket as never);
    expect(ownSocket.connected).toBe(true);

    sessionEvents.end("own");

    expect(ownSocket.connected).toBe(false);
    expect(otherSocket.connected).toBe(true);
  });

  it("disconnects a socket whose session ends while it is connecting", async () => {
    const connecting = gateway.handleConnection(ownSocket as never);
    await Promise.resolve();

    sessionEvents.end("own");
    await connecting;

    expect(ownSocket.connected).toBe(false);
  });

  it("rejects a socket without a stored session", async () => {
    const socket = createSocket("unknown");

    await gateway.handleConnection(socket as never);

    expect(socket.connected).toBe(false);
  });
});
