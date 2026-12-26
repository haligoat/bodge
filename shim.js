// Lets the server (functions/api) and tests load the same price files the pages use: there, "window" is just the global object.
globalThis.window ??= globalThis;
