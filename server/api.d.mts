import type { IncomingMessage, ServerResponse } from 'node:http'

export function createApi(options?: {
  dbPath?: string
  now?: () => number
  secureCookies?: boolean
}): {
  (req: IncomingMessage, res: ServerResponse, next: () => void): Promise<void>
  close(): void
}
