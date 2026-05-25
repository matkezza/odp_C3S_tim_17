export const saveItem = (key: string, value: string): void => { try { localStorage.setItem(key, value); } catch { /* */ } };
export const readItem = (key: string): string | undefined => { try { return localStorage.getItem(key) ?? undefined; } catch { return undefined; } };
export const removeItem = (key: string): void => { try { localStorage.removeItem(key); } catch {  /* */ } };
