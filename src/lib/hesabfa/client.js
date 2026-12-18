import "server-only";

import { hesabfaConfig } from "./config";
import {
    HesabfaApiError,
    HesabfaError,
    HesabfaHttpError,
    HesabfaTimeoutError,
} from "./errors";

import {
    isRetryableHttpStatus,
    normalizeEndpoint,
    removeUndefined,
    sleep,
} from "./utils";

function buildAuthPayload() {
    return removeUndefined({
        apiKey: hesabfaConfig.apiKey,
        loginToken: hesabfaConfig.loginToken,
        yearId: hesabfaConfig.yearId,
    });
}

function calculateRetryDelay(attempt) {
    return (
        hesabfaConfig.retry.baseDelay *
        Math.pow(2, attempt)
    );
}

async function executeRequest(
    endpoint,
    payload,
    {
        timeout = hesabfaConfig.timeout,
    } = {}
) {
    const normalizedEndpoint = normalizeEndpoint(endpoint);

    const url =
        `${hesabfaConfig.baseUrl}/${normalizedEndpoint}`;

    const controller = new AbortController();

    const timeoutId = setTimeout(() => {
        controller.abort();
    }, timeout);

    try {
        const response = await fetch(url, {
            method: "POST",

            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
            },

            body: JSON.stringify({
                ...buildAuthPayload(),
                ...removeUndefined(payload || {}),
            }),

            signal: controller.signal,

            // داده حسابفا نباید توسط Next.js cache شود.
            cache: "no-store",
        });

        if (!response.ok) {
            throw new HesabfaHttpError(
                `Hesabfa returned HTTP ${response.status}`,
                {
                    status: response.status,
                    endpoint: normalizedEndpoint,
                }
            );
        }

        let body;

        try {
            body = await response.json();
        } catch (error) {
            throw new HesabfaHttpError(
                "Invalid JSON response received from Hesabfa",
                {
                    status: response.status,
                    endpoint: normalizedEndpoint,
                    cause: error,
                }
            );
        }

        if (!body || body.Success !== true) {
            throw new HesabfaApiError(
                body?.ErrorMessage ||
                "Unknown Hesabfa API error",
                {
                    code: body?.ErrorCode ?? null,
                    status: response.status,
                    endpoint: normalizedEndpoint,
                    details: body,
                }
            );
        }

        return {
            success: true,

            result: body.Result,

            errorCode: body.ErrorCode ?? 0,

            errorMessage: body.ErrorMessage ?? "",

            raw: body,
        };
    } catch (error) {
        if (error?.name === "AbortError") {
            throw new HesabfaTimeoutError(
                `Hesabfa request timed out after ${timeout}ms`,
                {
                    endpoint: normalizedEndpoint,
                    cause: error,
                }
            );
        }

        if (error instanceof HesabfaError) {
            throw error;
        }

        throw new HesabfaError(
            error?.message ||
            "Unable to communicate with Hesabfa",
            {
                endpoint: normalizedEndpoint,
                cause: error,
            }
        );
    } finally {
        clearTimeout(timeoutId);
    }
}
export async function hesabfaRequest(
    endpoint,
    payload = {},
    {
        retry = false,
        retryAttempts = hesabfaConfig.retry.attempts,
        timeout = hesabfaConfig.timeout,
    } = {}
) {
    let lastError;

    const attempts = retry
        ? Math.max(1, retryAttempts)
        : 1;

    for (let attempt = 0; attempt < attempts; attempt++) {
        try {
            return await executeRequest(
                endpoint,
                payload,
                { timeout }
            );
        } catch (error) {
            lastError = error;

            const retryable =
                error instanceof HesabfaTimeoutError ||
                (
                    error instanceof HesabfaHttpError &&
                    isRetryableHttpStatus(error.status)
                );

            const canRetry =
                retryable &&
                attempt < attempts - 1;

            if (!canRetry) {
                throw error;
            }

            await sleep(
                calculateRetryDelay(attempt)
            );
        }
    }

    throw lastError;
}