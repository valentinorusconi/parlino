import type { Server } from 'node:http'
import type { ApiOptions } from './api.mjs'

export interface ParlinoServerOptions extends ApiOptions {
  /** Built client to serve. Default: `dist/` in the project. */
  distDir?: string
}

/** The static app and the API on one port. Call `listen()`; `close()` also closes the API. */
export function createParlinoServer(options?: ParlinoServerOptions): Server
