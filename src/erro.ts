import { err } from "neverthrow";

const proto = {
  toString() {
    return JSON.stringify(this, null, 2);
  },
};

const fmt = <const T extends { type: string }>(error: T) => {
  Object.setPrototypeOf(error, proto);
  return error;
};

export const erro = <const T extends { type: string }>(error: T) => err(fmt(error));

erro.fmt = fmt;
