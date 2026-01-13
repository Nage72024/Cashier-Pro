# Cashier Pro Frontend

React-based frontend for Cashier Pro POS system.

## Structure

```
src/
├── features/         # Feature modules (organized by domain)
├── components/       # Reusable UI components
│   └── ui/          # shadcn/ui components
├── lib/             # Libraries and utilities
├── hooks/           # Custom React hooks
├── layouts/         # Layout components
├── pages/           # Page components
├── assets/          # Static assets
├── locales/         # i18n translations
├── types/           # TypeScript types
└── store/           # State management (Zustand)
```

## Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Technologies

- **React 18** - UI library
- **TypeScript** - Type safety
- **TailwindCSS** - Styling
- **shadcn/ui** - UI components
- **TanStack Query** - Server state management
- **Zustand** - Client state management
- **i18next** - Internationalization
- **Vite** - Build tool

## Adding Components

Use shadcn/ui CLI to add new components:

```bash
npx shadcn-ui@latest add button
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add input
```

## i18n

Add translations in `src/locales/ar.json` and `src/locales/en.json`.

Use in components:

```tsx
import { useTranslation } from 'react-i18next';

function MyComponent() {
  const { t } = useTranslation();
  return <div>{t('common.save')}</div>;
}
```

