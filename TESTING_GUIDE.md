# Testing Guide for Cashier-Pro

## Overview

هذا الدليل يشرح كيفية إضافة وتشغيل الاختبارات للمشروع.

---

## Setup Testing Environment

### 1. Install Testing Dependencies

#### Backend (Jest + ts-jest)

```bash
cd backend
npm install --save-dev jest @types/jest ts-jest
npm install --save-dev @testing-library/jest-dom
```

#### Frontend (Jest + React Testing Library)

```bash
cd frontend
npm install --save-dev jest @types/jest ts-jest
npm install --save-dev @testing-library/react @testing-library/jest-dom
npm install --save-dev @testing-library/user-event
npm install --save-dev @vitejs/plugin-react
```

---

## Backend Testing

### Jest Configuration

Create `backend/jest.config.js`:

```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/main/**',
  ],
};
```

### Example: Use Case Test

```typescript
// backend/src/__tests__/auth.use-case.test.ts

import { AuthenticateUserUseCase } from '@/application/use-cases/auth.use-case';
import { IUserRepository } from '@/core/interfaces/user-repository.interface';

describe('AuthenticateUserUseCase', () => {
  let mockUserRepository: jest.Mocked<IUserRepository>;
  let useCase: AuthenticateUserUseCase;

  beforeEach(() => {
    mockUserRepository = {
      findByUsername: jest.fn(),
    } as any;
    
    useCase = new AuthenticateUserUseCase(mockUserRepository);
  });

  it('should authenticate user with valid credentials', async () => {
    const mockUser = {
      id: '1',
      username: 'admin',
      password_hash: '$2a$10$validhash',
    };

    mockUserRepository.findByUsername.mockResolvedValue(mockUser as any);

    const result = await useCase.execute('admin', 'Admin@123');

    expect(result).toBeDefined();
    expect(result.username).toBe('admin');
  });

  it('should throw error for invalid username', async () => {
    mockUserRepository.findByUsername.mockResolvedValue(null);

    await expect(useCase.execute('invalid', 'password'))
      .rejects
      .toThrow('User not found');
  });
});
```

### Example: Repository Test

```typescript
// backend/src/__tests__/product.repository.test.ts

import { PrismaProductRepository } from '@/infrastructure/database/product.repository';
import { PrismaClient } from '@prisma/client';

describe('PrismaProductRepository', () => {
  let prisma: PrismaClient;
  let repository: PrismaProductRepository;

  beforeAll(async () => {
    prisma = new PrismaClient();
    repository = new PrismaProductRepository(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should create a product', async () => {
    const product = await repository.create({
      name: 'Test Product',
      sell_price: 100,
    });

    expect(product).toBeDefined();
    expect(product.name).toBe('Test Product');
  });

  it('should find product by id', async () => {
    const created = await repository.create({
      name: 'Find Me',
      sell_price: 50,
    });

    const found = await repository.findById(created.id);

    expect(found).toBeDefined();
    expect(found?.name).toBe('Find Me');
  });
});
```

---

## Frontend Testing

### Jest Configuration

Create `frontend/jest.config.js`:

```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.tsx', '**/__tests__/**/*.test.ts'],
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
  },
};
```

### Setup File

Create `frontend/src/setupTests.ts`:

```typescript
import '@testing-library/jest-dom';
```

### Example: Component Test

```typescript
// frontend/src/__tests__/Button.test.tsx

import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '@/components/ui/button';

describe('Button Component', () => {
  it('should render button with text', () => {
    render(<Button>Click Me</Button>);
    
    const button = screen.getByText('Click Me');
    expect(button).toBeInTheDocument();
  });

  it('should call onClick handler when clicked', () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click Me</Button>);
    
    const button = screen.getByText('Click Me');
    fireEvent.click(button);
    
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('should be disabled when disabled prop is true', () => {
    render(<Button disabled>Disabled</Button>);
    
    const button = screen.getByText('Disabled');
    expect(button).toBeDisabled();
  });
});
```

### Example: Page Test

```typescript
// frontend/src/__tests__/LoginPage.test.tsx

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { LoginPage } from '@/pages/LoginPage';

describe('LoginPage', () => {
  it('should render login form', () => {
    render(
      <BrowserRouter>
        <LoginPage />
      </BrowserRouter>
    );

    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /login/i })).toBeInTheDocument();
  });

  it('should submit form with valid data', async () => {
    render(
      <BrowserRouter>
        <LoginPage />
      </BrowserRouter>
    );

    const usernameInput = screen.getByLabelText(/username/i);
    const passwordInput = screen.getByLabelText(/password/i);
    const submitButton = screen.getByRole('button', { name: /login/i });

    fireEvent.change(usernameInput, { target: { value: 'admin' } });
    fireEvent.change(passwordInput, { target: { value: 'Admin@123' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      // Assert expected behavior after form submission
    });
  });
});
```

---

## Integration Tests

### Example: IPC Integration Test

```typescript
// backend/src/__tests__/integration/auth.ipc.test.ts

import { ipcMain } from 'electron';
import { setupIpc } from '@/infrastructure/ipc';

describe('Auth IPC Integration', () => {
  beforeAll(() => {
    setupIpc();
  });

  it('should handle auth:login channel', async () => {
    const event = {} as any;
    const args = { username: 'admin', password: 'Admin@123' };

    // Mock IPC invoke
    const result = await ipcMain.handle('auth:login', event, args);

    expect(result).toBeDefined();
    expect(result.username).toBe('admin');
  });
});
```

---

## Running Tests

### Backend

```bash
cd backend
npm test                  # Run all tests
npm test -- --watch       # Watch mode
npm test -- --coverage    # With coverage
```

### Frontend

```bash
cd frontend
npm test                  # Run all tests
npm test -- --watch       # Watch mode
npm test -- --coverage    # With coverage
```

---

## Test Coverage Goals

- **Use Cases:** 80%+
- **Repositories:** 70%+
- **IPC Handlers:** 60%+
- **UI Components:** 50%+
- **Overall:** 70%+

---

## Best Practices

### 1. Test Organization

```
src/
├── __tests__/
│   ├── unit/
│   │   ├── use-cases/
│   │   ├── repositories/
│   │   └── utils/
│   ├── integration/
│   │   ├── ipc/
│   │   └── api/
│   └── e2e/
```

### 2. Naming Conventions

- Test files: `*.test.ts` or `*.test.tsx`
- Test suites: `describe('ComponentName', () => {})`
- Test cases: `it('should do something', () => {})`

### 3. AAA Pattern

```typescript
it('should calculate total correctly', () => {
  // Arrange
  const items = [{ price: 10, quantity: 2 }, { price: 5, quantity: 3 }];
  
  // Act
  const total = calculateTotal(items);
  
  // Assert
  expect(total).toBe(35);
});
```

### 4. Mocking

- Mock external dependencies
- Use `jest.fn()` for function mocks
- Use `jest.mock()` for module mocks

### 5. Coverage

- Aim for high coverage but prioritize critical paths
- Don't test implementation details
- Focus on business logic

---

## E2E Testing (Optional)

### Using Playwright

```bash
npm install --save-dev @playwright/test
```

### Example E2E Test

```typescript
// e2e/login.spec.ts

import { test, expect } from '@playwright/test';

test('should login successfully', async ({ page }) => {
  await page.goto('http://localhost:5173');
  
  await page.fill('input[name="username"]', 'admin');
  await page.fill('input[name="password"]', 'Admin@123');
  await page.click('button[type="submit"]');
  
  await expect(page).toHaveURL(/.*dashboard/);
});
```

---

## Continuous Integration

### GitHub Actions Example

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm run install:all
      
      - name: Run backend tests
        run: cd backend && npm test -- --coverage
      
      - name: Run frontend tests
        run: cd frontend && npm test -- --coverage
```

---

## Summary

لإضافة الاختبارات الكاملة:

1. ✅ تثبيت dependencies المطلوبة
2. ✅ إعداد Jest configs
3. ✅ كتابة unit tests للـ use cases
4. ✅ كتابة unit tests للـ repositories
5. ✅ كتابة integration tests للـ IPC
6. ✅ كتابة component tests للـ UI
7. ✅ تشغيل الاختبارات بانتظام
8. ✅ متابعة test coverage

**الوقت المتوقع:** 1-2 أسابيع لتغطية كاملة

---

**ملاحظة:** الاختبارات اختيارية للمشروع الحالي، والبنية التحتية جاهزة للاستخدام مباشرة.

