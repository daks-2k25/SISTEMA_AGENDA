import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import { IS_PUBLIC_KEY } from '../common/public.decorator.js';
import { parseCookies } from '../common/http.js';
import { AuthService } from './auth.service.js';
import { SESSION_COOKIE } from './auth.constants.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<FastifyRequest & { user?: unknown }>();
    const bearer = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : undefined;
    const token = parseCookies(req.headers.cookie)[SESSION_COOKIE] || bearer;
    if (!token) throw new UnauthorizedException('Faça login para continuar');
    const payload = await this.auth.verify(token);
    if (!payload) throw new UnauthorizedException('Sessão expirada. Faça login de novo.');
    req.user = payload;
    return true;
  }
}
