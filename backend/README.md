# Cashier Pro Backend

This is the Electron main process for Cashier Pro.

## Structure

```
src/
├── core/               # Core business logic (Clean Architecture)
│   ├── entities/      # Domain models
│   ├── interfaces/    # Repository interfaces
│   └── types/         # Type definitions
├── application/        # Use cases
│   ├── use-cases/     # Business use cases
│   └── services/      # Application services
├── infrastructure/     # Infrastructure implementations
│   ├── database/      # Database repositories
│   ├── ipc/          # IPC handlers
│   ├── api/          # External API clients
│   └── cache/        # Caching layer
├── config/            # Configuration
├── utils/            # Utilities
└── main/             # Electron main process
```

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build
npm run build

# Run Prisma migrations
npm run prisma:migrate

# Open Prisma Studio
npm run prisma:studio
```

## Environment Variables

Copy `.env.example` to `.env` and configure your environment.

See `.env.example` for all available options.

