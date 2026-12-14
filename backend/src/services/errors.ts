import { HttpError } from '../http/http-error';

export class ProfileNotFoundError extends HttpError {
  constructor() {
    super(404, 'Perfil no trobat');
  }
}

export class NotFoundError extends HttpError {
  constructor(message = 'No trobat') {
    super(404, message);
  }
}

export class ForbiddenError extends HttpError {
  constructor() {
    super(403, 'No tens permís per fer això');
  }
}

export class BadRequestError extends HttpError {
  constructor(message: string) {
    super(400, message);
  }
}

export class ConflictError extends HttpError {
  constructor(message: string) {
    super(409, message);
  }
}