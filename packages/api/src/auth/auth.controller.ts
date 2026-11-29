import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IsEmail, IsString, MinLength } from 'class-validator';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { Public } from '../common/public.decorator.js';
import { serializeCookie } from '../common/http.js';
import type { Env } from '../config/env.js';
import { AuthService } from './auth.service.js';
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from './auth.constants.js';
import { assertLoginAllowed, clearLoginFailures, registerLoginFailure } from './login-rate-limit.js';

class LoginDto {
  @IsEmail({}, { message: 'Digite um e-mail válido' })
  email: string;

  @IsString()
  @MinLength(1, { message: 'Digite a senha' })
  password: string;
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  private get secureCookie() {
    return this.config.get('NODE_ENV', { infer: true }) === 'production';
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body() body: LoginDto, @Req() req: FastifyRequest, @Res({ passthrough: true }) res: FastifyReply) {
    const ip = req.ip || 'unknown';
    assertLoginAllowed(ip);
    try {
      const token = await this.auth.login(body.email, body.password);
      clearLoginFailures(ip);
      res.header(
        'set-cookie',
        serializeCookie(SESSION_COOKIE, token, { maxAge: SESSION_MAX_AGE_SECONDS, secure: this.secureCookie }),
      );
      return { ok: true };
    } catch (err) {
      registerLoginFailure(ip);
      throw err;
    }
  }

  @Public()
  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: FastifyReply) {
    res.header('set-cookie', serializeCookie(SESSION_COOKIE, '', { maxAge: 0, secure: this.secureCookie }));
    return { ok: true };
  }

  @Get('me')
  me(@Req() req: FastifyRequest & { user?: { email: string } }) {
    return { email: req.user?.email };
  }
}
