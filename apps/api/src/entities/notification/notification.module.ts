import { Module } from "@nestjs/common";
import { SessionEventsModule } from "src/auth/session-events.module";
import { NotificationController } from "./notification.controller";
import { NotificationService } from "./notification.service";

@Module({
  imports: [SessionEventsModule],
  controllers: [NotificationController],
  providers: [NotificationService],
})
export class NotificationModule {}
