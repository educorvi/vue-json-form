export interface ErrorLike {
    message?: unknown;
    statusCode?: unknown;
    status?: unknown;
    statusMessage?: unknown;
    data?: {
        message?: unknown;
    } | null;
}

export function getErrorMessage(error: unknown, fallback = ''): string {
    if (error instanceof Error && error.message) return error.message;
    if (!error || typeof error !== 'object') {
        return fallback || String(error ?? '');
    }

    const candidate = error as ErrorLike;
    if (typeof candidate.data?.message === 'string') {
        return candidate.data.message;
    }
    if (typeof candidate.message === 'string') {
        return candidate.message;
    }
    if (typeof candidate.statusMessage === 'string') {
        return candidate.statusMessage;
    }
    return fallback || String(error);
}
