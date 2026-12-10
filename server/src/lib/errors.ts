import type { ApiErrorBody } from "../../../shared/user";

/** An error that already knows the HTTP status and body to answer with. */
export class HttpError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    super(body.error);
    this.name = "HttpError";
    this.status = status;
    this.body = body;
  }
}
