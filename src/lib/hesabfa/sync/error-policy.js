/*
|--------------------------------------------------------------------------
| Hesabfa Sync Error Policy
|--------------------------------------------------------------------------
|
| transient:
|   خطای موقت؛ Retry خودکار ارزش دارد.
|
| permanent:
|   مشکل داده یا Mapping؛ Retry بدون اصلاح مشکل فایده ندارد.
|
| control:
|   مربوط به کنترل Worker/Job است و نباید به‌عنوان خرابی Product
|   ثبت شود.
|
*/


const CONTROL_ERROR_CODES =
    new Set([
        "JOB_STOPPED_OR_LOCK_LOST",
        "JOB_LOCKED_OR_NOT_RUNNABLE",
        "JOB_CANCELLED",
        "JOB_PAUSED",
    ]);


const PERMANENT_ERROR_CODES =
    new Set([
        "CATEGORY_NOT_FOUND",
        "PARENT_NOT_FOUND",
        "INVALID_PRODUCT_GROUP",
        "INVALID_HESABFA_ITEM",
        "INVALID_MAPPING",
        "INVALID_VARIANT",
        "INVALID_CATEGORY_MAPPING",
    ]);


const TRANSIENT_ERROR_CODES =
    new Set([
        "ETIMEDOUT",
        "ECONNRESET",
        "ECONNREFUSED",
        "EAI_AGAIN",
        "ENETUNREACH",
        "EHOSTUNREACH",
        "UND_ERR_CONNECT_TIMEOUT",
        "UND_ERR_HEADERS_TIMEOUT",
        "UND_ERR_BODY_TIMEOUT",
        "MONGONETWORKERROR",
        "MONGOSERVERSELECTIONERROR",
    ]);


function normalizeCode(code) {
    return String(
        code || ""
    )
        .trim()
        .toUpperCase();
}


function normalizeMessage(message) {
    return String(
        message || ""
    )
        .trim()
        .toLowerCase();
}


/*
|--------------------------------------------------------------------------
| HTTP Status
|--------------------------------------------------------------------------
*/

function getHttpStatus(error) {
    const candidates = [
        error?.status,
        error?.statusCode,
        error?.response?.status,
        error?.cause?.status,
        error?.cause?.statusCode,
    ];


    for (
        const value
        of candidates
    ) {
        const status =
            Number(value);

        if (
            Number.isInteger(status) &&
            status >= 100 &&
            status <= 599
        ) {
            return status;
        }
    }


    return null;
}


/*
|--------------------------------------------------------------------------
| Classify Error
|--------------------------------------------------------------------------
*/

export function classifySyncError(
    error
) {
    const code =
        normalizeCode(
            error?.code
        );

    const message =
        normalizeMessage(
            error?.message
        );

    const httpStatus =
        getHttpStatus(
            error
        );


    /*
    |--------------------------------------------------------------------------
    | Control
    |--------------------------------------------------------------------------
    */

    if (
        CONTROL_ERROR_CODES.has(
            code
        )
    ) {
        return {
            type:
                "control",

            retryable:
                false,

            code:
                code ||
                "CONTROL_ERROR",

            httpStatus,
        };
    }


    /*
    |--------------------------------------------------------------------------
    | Permanent
    |--------------------------------------------------------------------------
    */

    if (
        PERMANENT_ERROR_CODES.has(
            code
        )
    ) {
        return {
            type:
                "permanent",

            retryable:
                false,

            code:
                code ||
                "PERMANENT_ERROR",

            httpStatus,
        };
    }


    /*
    |--------------------------------------------------------------------------
    | HTTP
    |--------------------------------------------------------------------------
    |
    | 408  → timeout
    | 425  → too early
    | 429  → rate limit
    | 5xx  → server/upstream temporary failure
    |
    */

    if (
        httpStatus === 408 ||
        httpStatus === 425 ||
        httpStatus === 429 ||
        (
            httpStatus >= 500 &&
            httpStatus <= 599
        )
    ) {
        return {
            type:
                "transient",

            retryable:
                true,

            code:
                code ||
                `HTTP_${httpStatus}`,

            httpStatus,
        };
    }


    /*
    |--------------------------------------------------------------------------
    | Known Network Errors
    |--------------------------------------------------------------------------
    */

    if (
        TRANSIENT_ERROR_CODES.has(
            code
        )
    ) {
        return {
            type:
                "transient",

            retryable:
                true,

            code:
                code,

            httpStatus,
        };
    }


    /*
    |--------------------------------------------------------------------------
    | Message Fallback
    |--------------------------------------------------------------------------
    |
    | فقط برای خطاهایی که library کد استاندارد نداده.
    |
    */

    const transientMessagePatterns = [
        "timeout",
        "timed out",
        "socket hang up",
        "connection reset",
        "network error",
        "temporary failure",
        "server selection",
        "too many requests",
        "rate limit",
    ];


    if (
        transientMessagePatterns.some(
            (pattern) =>
                message.includes(
                    pattern
                )
        )
    ) {
        return {
            type:
                "transient",

            retryable:
                true,

            code:
                code ||
                "TRANSIENT_ERROR",

            httpStatus,
        };
    }


    /*
    |--------------------------------------------------------------------------
    | Unknown
    |--------------------------------------------------------------------------
    |
    | Unknown را retryable در نظر می‌گیریم ولی maxAttempts جلوی
    | Loop بی‌نهایت را می‌گیرد.
    |
    */

    return {
        type:
            "unknown",

        retryable:
            true,

        code:
            code ||
            "UNKNOWN_ERROR",

        httpStatus,
    };
}


/*
|--------------------------------------------------------------------------
| Business Result
|--------------------------------------------------------------------------
|
| syncHesabfaProductGroup بعضی خطاها را throw نمی‌کند و به صورت:
|
| {
|   action: "error",
|   code: "CATEGORY_NOT_FOUND"
| }
|
| برمی‌گرداند.
|
*/

export function classifySyncResult(
    result
) {
    if (
        result?.action !==
        "error"
    ) {
        return {
            type:
                "success",

            retryable:
                false,

            code:
                "",
        };
    }


    return classifySyncError({
        code:
            result?.code,

        message:
            result?.message,

        status:
            result?.status,
    });
}