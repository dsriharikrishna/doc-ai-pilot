import { validateEnv } from './env.schema';

describe('validateEnv', () => {
  const validBase = {
    NODE_ENV: 'development',
    PORT: '4000',
    DATABASE_URL: 'postgresql://postgres:pass@localhost:5432/db',
    REDIS_URL: 'redis://localhost:6379',
    CORS_ORIGIN: 'http://localhost:3000',
  };

  it('parses valid environment config and coerces PORT', () => {
    const result = validateEnv(validBase);
    expect(result.PORT).toBe(4000);
    expect(result.NODE_ENV).toBe('development');
  });

  it('throws clear error when DATABASE_URL is missing', () => {
    const { DATABASE_URL: _, ...missingDb } = validBase;
    expect(() => validateEnv(missingDb)).toThrow(
      /Invalid environment configuration.*DATABASE_URL/,
    );
  });

  it('throws clear error when REDIS_URL is empty', () => {
    expect(() => validateEnv({ ...validBase, REDIS_URL: '' })).toThrow(
      /Invalid environment configuration.*REDIS_URL/,
    );
  });
});
