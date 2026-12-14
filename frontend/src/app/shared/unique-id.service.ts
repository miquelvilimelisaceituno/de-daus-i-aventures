import { Service } from '@angular/core';

@Service()
export class UniqueIdService {
  next(prefix: string): string {
    return `${prefix}-${crypto.randomUUID()}`;
  }
}