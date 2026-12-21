<!--
    PermissionAddModal – Modal for adding a new permission to a group or form.

    Features:
    - User search with autocomplete (fetches from users API sorted by last_activity)
    - Role selection with inherited role awareness
    - Optional expiration date
-->
<script setup lang="ts">
import type { PermissionEntry } from '@/composables/usePermission';
import type { ElementRole } from '@/utils/api-types';
import {
    isRoleAssignable,
    getHighestInheritedRole,
} from '@/composables/usePermission';
import { tomorrowDateOnly } from '@/utils/date';
import BootstrapSelect from '~/components/custom/BootstrapSelect.vue';

const props = defineProps<{
    modelValue: boolean;
    /** The inherited/existing permissions – used to suggest minimum role */
    existingPermissions: PermissionEntry[];
    /** Resource the permission is added to ('groups' | 'forms') */
    resourceType: 'groups' | 'forms';
    /** Numeric id or URL path of the resource (passed to the user search) */
    resourceId: string;
}>();

const orpc = useNuxtApp().$orpc;

const emit = defineEmits<{
    'update:modelValue': [value: boolean];
    add: [data: { role: ElementRole; user_id: string; expire: string | null }];
}>();

const { t } = useI18n();

// ── User search (async via BootstrapSelect filter) ────────────────────────

/**
 * A search result user. When the search is resource-scoped the server
 * excludes users that already hold a direct permission on the resource
 * and annotates each user with its highest inherited role.
 */
interface SearchUser {
    id: string;
    name: string;
    email: string;
    inherited_role: ElementRole | null;
}

const userOptions = ref<SearchUser[]>([]);
const searching = ref(false);
const selectedUser = ref<string | null>(null);
const userFilterText = ref('');
/** Cached info of the selected user — survives search filtering */
const selectedUserInfo = ref<{
    id: string;
    name: string;
    email: string;
} | null>(null);

let userSearchTimer: ReturnType<typeof setTimeout> | null = null;

async function loadUsers(searchTerm?: string) {
    searching.value = true;
    try {
        const result = await orpc.users.list({
            query: {
                page: 1,
                page_size: 20,
                search: searchTerm || undefined,
                sort_order: 'desc',
                order_by: 'last_activity',
                // Scope the search to the resource: users already present
                // are excluded and each user carries its inherited role.
                resource_type:
                    props.resourceType === 'groups' ? 'group' : 'form',
                resource_id: props.resourceId,
            },
        });
        userOptions.value = (result?.data ?? []).map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            inherited_role: u.inherited_role ?? null,
        }));
    } catch {
        userOptions.value = [];
    } finally {
        searching.value = false;
    }
}

watch(userFilterText, (val) => {
    if (userSearchTimer) clearTimeout(userSearchTimer);
    if (!val || val.length < 2) {
        // Show all users when filter is empty/short
        loadUsers();
        return;
    }
    userSearchTimer = setTimeout(() => {
        loadUsers(val);
    }, 300);
});

// Overwrite the selectedUserInfo when user picks someone
watch(selectedUser, (userId) => {
    if (!userId) {
        selectedUserInfo.value = null;
        suggestedMinRole.value = null;
        return;
    }
    const user = userOptions.value.find((u) => u.id === userId);
    if (user) {
        selectedUserInfo.value = {
            id: user.id,
            name: user.name,
            email: user.email,
        };
    }
    // Prefer the inherited role the server computed for the resource;
    // fall back to the client-side derivation from existing permissions.
    const inheritedRole =
        user?.inherited_role ??
        getHighestInheritedRole(props.existingPermissions, userId);
    suggestedMinRole.value = inheritedRole;
});

// ── Role selection ────────────────────────────────────────────────────────

const ROLES = ['owner', 'editor', 'guest'] as const;
const selectedRole = ref<ElementRole>('editor');
const suggestedMinRole = ref<ElementRole | null>(null);
const expireExpanded = ref(false);
const submitAttempted = ref(false);

const futureDateMin = tomorrowDateOnly();

const roleOptions = computed(() => {
    return ROLES.map((role) => {
        const assignable = isRoleAssignable(role, suggestedMinRole.value);
        return {
            value: role,
            label: t(`permissions.roles.${role}`),
            description: t(`permissions.roles.${role}Description`),
            disabled: !assignable,
        };
    });
});

const roleInvalid = computed(
    () =>
        !!suggestedMinRole.value &&
        !isRoleAssignable(selectedRole.value, suggestedMinRole.value)
);

const userInvalid = computed(
    () => submitAttempted.value && !selectedUser.value
);

// ── Expiration date ───────────────────────────────────────────────────────

const expireDate = ref('');

// ── Validation ────────────────────────────────────────────────────────────

function handleSubmit(event?: { preventDefault: () => void }) {
    submitAttempted.value = true;
    if (!selectedUser.value || roleInvalid.value) {
        event?.preventDefault();
        return;
    }
    emit('add', {
        role: selectedRole.value,
        user_id: selectedUser.value,
        expire: expireDate.value || null,
    });
}

// ── Reset on open ─────────────────────────────────────────────────────────

watch(
    () => props.modelValue,
    (open) => {
        if (open) {
            selectedUser.value = null;
            selectedUserInfo.value = null;
            userFilterText.value = '';
            selectedRole.value = 'editor';
            expireDate.value = '';
            expireExpanded.value = false;
            submitAttempted.value = false;
            suggestedMinRole.value = null;
            // Load the first page of users so the dropdown has content
            loadUsers();
        }
    }
);
</script>

<template>
    <BModal
        :model-value="modelValue"
        :title="t('permissions.addTitle')"
        :ok-title="t('permissions.addButton')"
        :ok-disabled="false"
        :cancel-title="t('common.cancel')"
        @update:model-value="emit('update:modelValue', $event)"
        @ok="handleSubmit"
    >
        <!-- User search (async with BootstrapSelect) -->
        <BFormGroup
            :label="t('permissions.form.user')"
            label-class="fw-medium"
            class="mb-3"
            :state="userInvalid ? false : null"
        >
            <BootstrapSelect
                v-model="selectedUser"
                v-model:filter-text="userFilterText"
                :options="userOptions"
                option-label="name"
                option-value="id"
                :placeholder="t('permissions.form.userPlaceholder')"
                :empty-text="t('permissions.form.userNotFound')"
                filter
                filter-placeholder="Search users..."
                :loading="searching"
                show-clear
                :invalid="userInvalid"
                class="w-100"
            >
                <template #value="{ value }">
                    <div
                        v-if="value && selectedUserInfo"
                        class="d-flex align-items-center gap-2 w-100"
                    >
                        <UserPreviewCell
                            :name="selectedUserInfo.name"
                            :email="selectedUserInfo.email"
                            :user-id="selectedUserInfo.id"
                            inherit-text-color
                        />
                    </div>
                    <span v-else class="text-body-tertiary">{{
                        t('permissions.form.userPlaceholder')
                    }}</span>
                </template>
                <template #option="{ option }">
                    <div
                        class="d-flex align-items-center justify-content-between gap-2 w-100"
                    >
                        <UserPreviewCell
                            :name="option.name"
                            :email="option.email"
                            :user-id="option.id"
                            inherit-text-color
                        />
                        <BBadge
                            v-if="option.inherited_role"
                            variant="warning"
                            pill
                            class="text-nowrap"
                        >
                            <Icon
                                name="ph:arrow-bend-up-left"
                                :size="12"
                                class="me-1"
                            />
                            {{
                                t(`permissions.roles.${option.inherited_role}`)
                            }}
                        </BBadge>
                    </div>
                </template>
            </BootstrapSelect>

            <BFormInvalidFeedback v-if="userInvalid" :state="false" force-show>
                {{ t('permissions.form.userRequired') }}
            </BFormInvalidFeedback>
        </BFormGroup>

        <!-- Role selection (BootstrapSelect) -->
        <BFormGroup
            :label="t('permissions.form.role')"
            label-class="fw-medium"
            class="mb-3"
            :state="roleInvalid ? false : null"
        >
            <PermissionRoleSelect
                v-model="selectedRole"
                :options="roleOptions"
                :placeholder="t('permissions.form.rolePlaceholder')"
                allow-disabled-selection
                :invalid="roleInvalid"
                class="w-100"
            />
            <BFormInvalidFeedback v-if="roleInvalid" :state="false" force-show>
                <Icon name="ph:info" :size="14" />
                {{
                    t('permissions.form.inheritHint', {
                        role: t(`permissions.roles.${suggestedMinRole}`),
                    })
                }}
            </BFormInvalidFeedback>
        </BFormGroup>

        <!-- Expiration date -->
        <BButton
            variant="link"
            size="sm"
            class="p-0 mb-2 text-decoration-none"
            :aria-expanded="expireExpanded"
            @click="expireExpanded = !expireExpanded"
        >
            <Icon
                :name="expireExpanded ? 'ph:caret-down' : 'ph:caret-right'"
                :size="14"
                class="me-1"
            />
            {{ t('permissions.form.expireAdd') }}
        </BButton>
        <div
            v-if="expireExpanded"
            class="permission-expiration border rounded px-3 py-3"
        >
            <BFormGroup
                :label="t('permissions.form.expire')"
                label-class="fw-medium"
            >
                <BFormInput
                    v-model="expireDate"
                    type="date"
                    :min="futureDateMin"
                />
                <BFormText>
                    {{ t('permissions.form.expireHint') }}
                </BFormText>
            </BFormGroup>
        </div>
    </BModal>
</template>
