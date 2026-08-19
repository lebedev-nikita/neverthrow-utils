import { ResultAsync, err, ok } from "neverthrow";
import type { Result } from "neverthrow";

import { erro } from "./erro.js";

/** An HTTP response whose status is outside the successful 2xx range. */
export type HttpError = {
  type: "http error";
  status: number;
  statusText: string;
  headers: Headers;
  url: string;
  redirected: boolean;
  /**
   * The response body read before returning the error. It is absent when the
   * response has no body or reading it fails.
   */
  text?: string;
  /** The reason reading the response body failed, when applicable. */
  bodyError?: unknown;
};

/** A failure that happened before fetch produced an HTTP response. */
export type FetchError = {
  type: "fetch error";
  cause: unknown;
  isAbort: boolean;
};

export type SafeFetchError = HttpError | FetchError;

const isAbortError = (reason: unknown) =>
  typeof reason === "object" && reason !== null && "name" in reason && reason.name === "AbortError";

async function toHttpError(response: Response): Promise<HttpError> {
  const error: HttpError = {
    type: "http error" as const,
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
    url: response.url,
    redirected: response.redirected,
  };

  if (response.body === null) {
    return erro.fmt(error);
  }

  try {
    return erro.fmt({ ...error, text: await response.text() });
  } catch (bodyError) {
    return erro.fmt({ ...error, bodyError });
  }
}

/**
 * Run fetch without rejected promises.
 *
 * Successful 2xx response bodies are returned as `Ok` strings. Other HTTP
 * responses are returned as `HttpError`; their body is available as `text`.
 */
export function safeFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): ResultAsync<string, SafeFetchError> {
  return new ResultAsync(
    (async (): Promise<Result<string, SafeFetchError>> => {
      try {
        const response = await fetch(input, init);

        if (response.ok) {
          return ok(await response.text());
        }

        return err(await toHttpError(response));
      } catch (cause) {
        return erro({
          type: "fetch error",
          cause,
          isAbort: isAbortError(cause),
        });
      }
    })(),
  );
}
