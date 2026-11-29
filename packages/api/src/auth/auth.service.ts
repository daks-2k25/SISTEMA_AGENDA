import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import type { Env } from '../config/env.js';
import { SESSION_MAX_AGE_SECONDS, type SessionPayload } from './auth.constants.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, password: string): Promise<string> {
    const adminEmail = this.config.get('ADMIN_EMAIL', { infer: true });
    const hash = this.config.get('ADMIN_PASSWORD_HASH', { infer: true });
    const emailOk = email.trim().toLowerCase() === adminEmail.trim().toLowerCase();
    // Sempre roda o bcrypt (evita diferença de tempo entre e-mail errado e senha errada)
    const passwordOk = await bcrypt.compare(password, hash);
    if (!emailOk || !passwordOk) throw new UnauthorizedException('E-mail ou senha incorretos');
    const payload: SessionPayload = { sub: 'admin', email: adminEmail };
    return this.jwt.signAsync(payload, { expiresIn: SESSION_MAX_AGE_SECONDS });
  }

  async verify(token: string): Promise<SessionPayload | null> {
    try {
      return await this.jwt.verifyAsync<SessionPayload>(token);
    } catch {
      return null;
    }
  }
}
