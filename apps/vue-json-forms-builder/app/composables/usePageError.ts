/**
 * usePageError — Centralized error detection for API-loaded pages.
 */

export function usePageError(
    error: MaybeRefOrGetter<unknown>,
    status?: MaybeRefOrGetter<string | undefined>
) {
    const resolvedError = computed(() => {
        const err = toValue(error);
        if (!err) return null;
        return err;
    });

    const resolvedStatus = computed(() => toValue(status));

    /** True when useAsyncData is in 'error' status OR an explicit error is set. */
    const hasError = computed(() => {
        if (resolvedError.value) return true;
        if (resolvedStatus.value === 'error') return true;
        return false;
    });

    const isNotFound = computed(() => {
        const err = resolvedError.value;
        if (!err) return false;
        if (typeof err !== 'object') return false;
        const candidate = err as {
            statusCode?: number;
            status?: number;
        };
        if (candidate.statusCode === 404 || candidate.status === 404) {
            return true;
        }
        return false;
    });

    const errorMessage = computed(() => {
        const err = resolvedError.value;
        if (!err) return null;
        if (typeof err === 'object') {
            const candidate = err as {
                data?: { message?: unknown } | null;
                message?: unknown;
                statusMessage?: unknown;
            };
            if (typeof candidate.data?.message === 'string') {
                return candidate.data.message;
            }
            if (typeof candidate.message === 'string') {
                return candidate.message;
            }
            if (typeof candidate.statusMessage === 'string') {
                return candidate.statusMessage;
            }
        }
        return String(err);
    });

    return {
        hasError,
        isNotFound,
        errorMessage,
        error: resolvedError,
    };
}
