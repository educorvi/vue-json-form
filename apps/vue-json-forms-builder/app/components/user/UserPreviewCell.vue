<script setup lang="ts">
import UserRoleCell from '~/components/user/UserRoleCell.vue';

const props = defineProps<{
    name: string;
    email: string;
    role?: string;
    userId?: string;
    isCurrentUser?: boolean;
    inheritTextColor?: boolean;
}>();

const { t } = useI18n();
const { user: sessionUser } = useUserSession();

const showCurrentUserBadge = computed(() => {
    if (props.isCurrentUser === true) return true;
    if (props.userId && props.userId === sessionUser.value?.id) return true;
    if (
        props.email &&
        props.email.toLowerCase() ===
            sessionUser.value?.email?.toLowerCase()
    )
        return true;
    return false;
});

function initials(name: string): string {
    return name
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .join('');
}
</script>

<template>
    <div class="d-flex align-items-center gap-3">
        <span
            class="d-inline-flex align-items-center justify-content-center rounded-circle fw-semibold small flex-shrink-0 text-primary-emphasis"
            style="
                width: 40px;
                height: 40px;
                background-color: var(--bs-primary-bg-subtle);
            "
        >
            {{ initials(name) }}
        </span>
        <div class="d-flex flex-column min-w-0">
            <span
                class="fw-medium d-flex align-items-center gap-2"
            >
                {{ name }}
                <span
                    v-if="showCurrentUserBadge"
                    class="badge rounded-pill bg-secondary-subtle text-secondary-emphasis fw-normal"
                >
                    {{ t('permissions.currentUser') }}
                </span>
                <UserRoleCell v-if="role" :role="role" />
            </span>
            <span
                class="small"
                :class="inheritTextColor ? '' : 'text-secondary'"
            >
                {{ email }}
            </span>
        </div>
    </div>
</template>
