type Lifetime = { maxAge?: number; expires?: Date };

export function authCookieOptions<T extends Lifetime>(options: T, persistent: boolean) {
  if (persistent || (options.maxAge !== undefined && options.maxAge <= 0)) return options;
  const { maxAge, expires, ...sessionOptions } = options;
  if (expires && expires.getTime() <= Date.now()) return options;
  return sessionOptions;
}
