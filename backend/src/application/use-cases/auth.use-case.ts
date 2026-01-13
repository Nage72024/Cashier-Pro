import { UserEntity } from '@/core/entities/user.entity';
import { IUserRepository } from '@/core/interfaces/user-repository.interface';
import { UserStatus } from '@/core/types/common.types';
import * as bcrypt from 'bcryptjs';

export class AuthenticateUserUseCase {
  constructor(private userRepository: IUserRepository) {}

  async execute(username: string, password: string): Promise<UserEntity> {
    const user = await this.userRepository.findByUsername(username);

    if (!user) {
      throw new Error('User not found');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      throw new Error('Invalid password');
    }

    // Update last login
    await this.userRepository.update(user.id, {
      last_login_at: new Date(),
    });

    return user;
  }
}

export class ValidatePinUseCase {
  constructor(private userRepository: IUserRepository) {}

  async execute(pinCode: string): Promise<UserEntity> {
    const users = await this.userRepository.findAll();
    const user = users.data.find(u => u.pin_code === pinCode);

    if (!user) {
      throw new Error('Invalid PIN');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new Error('User is not active');
    }

    return user;
  }
}

