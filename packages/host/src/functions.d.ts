/**
 * Every function a view can call by name beside the core library of `@we/expressions`: `today`, `can`, `signalTally`, … Each
 * takes one object with its options. Who shows views from others has to have them all: which one a view calls is not known
 * before.
 */
export declare const catalogFunctions: Readonly<Record<string, (options: never, host?: FunctionHost) => unknown>>;

/** What the program can lend a function. Without it, every DID is its own person and `t()` finds no messages. */
export interface FunctionHost {
  /** The person a DID speaks for: a device or a bot of somebody counts as that person. */
  personOf: (did: string) => string;
  /** The languages of who looks, the most wanted first, as BCP 47 tags. */
  languages?: () => readonly string[];
  /** The messages of the view the call stands in, and the language it is written in. */
  messages?: unknown;
}
