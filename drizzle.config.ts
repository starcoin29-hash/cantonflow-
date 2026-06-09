import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  // Path to our schema definition file
  schema: './db/schema.ts',
  
  // Target folder where SQL migrations will be generated
  out: './drizzle',
  
  // Database dialect
  dialect: 'postgresql',
  
  // Connection credentials pulling directly from our environment variables
  dbCredentials: {
    url: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/cantonflow',
  },
  
  // Enable strict safety constraints during migration runs
  strict: true,
  verbose: true,
})
