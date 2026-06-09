import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const connectionString = process.env.DATABASE_URL || 'postgres://localhost:5432/cantonflow'

// Establish a connection client suited for serverless/Next.js environment
// We set max: 1 to prevent connection pooling exhaustion in high-concurrency serverless executions
const client = postgres(connectionString, { max: 1 })

export const db = drizzle(client, { schema })
export type DbType = typeof db
