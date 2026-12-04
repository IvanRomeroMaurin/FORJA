import { Injectable } from '@nestjs/common';
import argon2 from 'argon2';
import type { IPasswordHasher } from '../../domain/ports/password-hasher.port';

@Injectable()
export class Argon2PasswordHasherAdapter implements IPasswordHasher {
  async hash(plainPassword: string): Promise<string> {
    return argon2.hash(plainPassword, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });
  }

  async verify(passwordHash: string, plainPassword: string): Promise<boolean> {
    try {
      return await argon2.verify(passwordHash, plainPassword);
    } catch {
      return false;
    }
  }
}
