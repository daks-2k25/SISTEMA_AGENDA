import path from 'node:path';
import type { NextConfig } from 'next';

const monorepoRoot = path.join(import.meta.dirname, '../..');
const isProd = process.env.NODE_ENV === 'production';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Em dev, SAMEORIGIN permite a prévia do login na moldura de iPhone; em produção, nada pode embutir o app.
  { key: 'X-Frame-Options', value: isProd ? 'DENY' : 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  ...(isProd
    ? [
        {
          key: 'Content-Security-Policy',
          value: [
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline'",
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: blob:",
            "font-src 'self' data:",
            "connect-src 'self'",
            "worker-src 'self'",
            "manifest-src 'self'",
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'",
          ].join('; '),
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Monorepo: o Next precisa enxergar packages/* (código e rastreamento de arquivos da função).
  outputFileTracingRoot: monorepoRoot,
  turbopack: { root: monorepoRoot },
  // Pacotes Node que NÃO devem ser empacotados: ficam como require/import em runtime.
  // (@app/api é empacotado — assim o hot reload do next dev pega as mudanças do tsc --watch.)
  serverExternalPackages: [
    '@nestjs/common',
    '@nestjs/core',
    '@nestjs/config',
    '@nestjs/jwt',
    '@nestjs/platform-fastify',
    'fastify',
    '@prisma/client',
    '@prisma/adapter-pg',
    'prisma',
    'pg',
    'pdfkit',
    'web-push',
    'ical-generator',
    'bcryptjs',
    'class-validator',
    'class-transformer',
    'reflect-metadata',
  ],
  // Garante que arquivos lidos dinamicamente entrem no bundle da função /api/* na Vercel.
  outputFileTracingIncludes: {
    '/api/[...path]': [
      '../../node_modules/@prisma/client/runtime/**/*',
      '../../node_modules/pdfkit/js/data/**/*',
    ],
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ];
  },
};

export default nextConfig;
