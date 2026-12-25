export const usernamePattern = /^[a-z0-9_]{3,24}$/;
export const validEmail = (email: string) => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
export const validPassword = (password: string) => password.length >= 8 && new TextEncoder().encode(password).length <= 72;
export const fieldValue = (data: FormData, key: string) => String(data.get(key) ?? "");
