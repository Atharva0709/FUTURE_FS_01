# Project Setup and Development Guide

This is a full-stack application using Vite, TypeScript, React, and Supabase. The project uses [Bun](https://bun.sh/) as the package manager and runtime.

## Prerequisites

- [Bun](https://bun.sh/) installed on your machine.
- [Docker](https://www.docker.com/) (required for running the Supabase local backend).
- [Supabase CLI](https://supabase.com/docs/guides/cli) installed.

## Installation

1. Clone the repository and navigate to the project root.
2. Install dependencies using Bun:

```sh
bun install
```

3. Set up your environment variables. Copy the `.env.example` (if available) to `.env` and fill in the required values.

## Running the Backend (Supabase)

This project uses Supabase for the backend. To start the local Supabase stack (database, auth, storage, etc.):

```sh
# Start the local Supabase services
supabase start
```

This command will output your local Supabase credentials (API URL, anon key, etc.). Make sure these match the values in your `.env` file.

To stop the backend later, run:

```sh
supabase stop
```

## Running the Frontend / App Server

With dependencies installed and the backend running, start the development server:

```sh
bun run dev
```

This will typically start your Vite development server (or full-stack server if using a framework like TanStack Start) and will be accessible at `http://localhost:5173` (or the port specified in your terminal output).

## Project Structure Highlights

- `src/` - Frontend components, routes, hooks, and utilities.
- `src/server.ts` / `src/start.ts` - Server entry points.
- `supabase/` - Supabase configuration (`config.toml`) and database migrations.
- `vite.config.ts` - Vite configuration.