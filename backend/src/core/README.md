# Core Layer Documentation

## Overview

The Core Layer contains the pure business logic of the application, independent of any infrastructure concerns.

## Structure

```
core/
├── entities/       # Domain entities (data structures)
├── interfaces/     # Repository interfaces (contracts)
└── types/         # TypeScript type definitions
```

## Principles

### 1. Clean Architecture
- **Core** depends on nothing
- **Application** depends only on Core
- **Infrastructure** depends on Core and Application

### 2. Dependency Inversion
- Core defines interfaces
- Infrastructure implements interfaces
- Application uses interfaces

### 3. Separation of Concerns
- **Entities**: Data structures
- **Interfaces**: Contracts for data access
- **Use Cases**: Business logic orchestration

## Entities

Entities represent the core business objects:

- **ProductEntity**: Product information
- **CustomerEntity**: Customer information
- **InvoiceEntity**: Invoice data
- **ShiftSessionEntity**: Shift data
- **UserEntity**: User data
- **LicenseRecordEntity**: License information

## Repository Interfaces

Repository interfaces define how to access data without specifying implementation:

- `IProductRepository`
- `ICustomerRepository`
- `IInvoiceRepository`
- `IShiftRepository`
- `IUserRepository`
- `ILicenseRepository`

## Types

Common types used throughout the application:

- `PaginationParams`: For paginated queries
- `PaginatedResult<T>`: Generic paginated response
- `Decimal`: Number or string representation
- Status enums: `ProductStatus`, `UserStatus`, etc.

## Usage Example

```typescript
// Define a use case
class CreateProductUseCase {
  constructor(private productRepository: IProductRepository) {}
  
  async execute(data: Partial<ProductEntity>): Promise<ProductEntity> {
    // Business logic here
    return await this.productRepository.create(data);
  }
}

// In infrastructure, inject the concrete implementation
const useCase = new CreateProductUseCase(new PrismaProductRepository());
```

## Benefits

1. **Testability**: Easy to mock interfaces for testing
2. **Flexibility**: Can swap implementations without changing business logic
3. **Maintainability**: Clear separation makes code easier to understand
4. **Portability**: Core logic is database-agnostic

