import { createParlinoServer } from '../server/index.mjs'

createParlinoServer({ dbPath: ':memory:' }).listen(4398, '127.0.0.1')
