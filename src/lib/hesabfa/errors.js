export class HesabfaError extends Error {
  constructor(
    message,
    {
      code = null,
      status = null,
      endpoint = "",
      details = null,
      cause = null,
    } = {}
  ) {
    super(message);

    this.name = "HesabfaError";
    this.code = code;
    this.status = status;
    this.endpoint = endpoint;
    this.details = details;
    this.cause = cause;
  }
}

export class HesabfaHttpError extends HesabfaError {
  constructor(message, options = {}) {
    super(message, options);
    this.name = "HesabfaHttpError";
  }
}

export class HesabfaApiError extends HesabfaError {
  constructor(message, options = {}) {
    super(message, options);
    this.name = "HesabfaApiError";
  }
}

export class HesabfaTimeoutError extends HesabfaError {
  constructor(message, options = {}) {
    super(message, options);
    this.name = "HesabfaTimeoutError";
  }
}