import { Injectable } from "@nestjs/common";
import { Subject } from "rxjs";

@Injectable()
export class SessionEventsService {
  private readonly _ended$ = new Subject<string>();

  readonly ended$ = this._ended$.asObservable();

  end(sessionId: string) {
    this._ended$.next(sessionId);
  }
}
