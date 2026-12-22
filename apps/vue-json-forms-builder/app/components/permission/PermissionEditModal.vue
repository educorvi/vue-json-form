<!--
    PermissionEditModal – Modal for editing an existing permission (role, expiration).

    Changes are patched instantly on submit.
-->
<script setup lang="ts">
import type { PermissionEntry } from '@/composables/usePermission';
import type { ElementRole } from '@/utils/api-types';
import { isRoleAssignable } from '@/composables/usePermission';
import { tomorrowDateOnly } from '@/utils/date';

const props = defineProps<{
    modelValue: boolean;
    permission: PermissionEntry | null;
    resourceType: 'groups' | 'forms';
    resourceId: string;
    /** The inherited role for this user (if any) – used to restrict role downgrades */
    inheritedRole: ElementRole | null;
    /**
     * True when this is the user's OWN owner permission and they are the
     * only owner of the resource — the role may not be lowered at all.
     */
    lockOwnerRole?: boolean;
}>();

const emit = defineEmits<{
    'update:modelValue': [value: boolean];
    save: [
        permissionId: number,
        data: { role?: ElementRole; expire?: string | null },
    ];
}>();

const { t } = useI18n();
const orpc = useNuxtApp().$orpc;

const ROLES = ['owner', 'editor', 'guest'] as const;
const editRole = ref<ElementRole>('editor');
const editExpire = ref('');
const expireExpanded = ref(false);
const exactInheritedRole = ref<ElementRole | null>(props.inheritedRole);

const futureDateMin = tomorrowDateOnly();

const roleOptions = computed(() => {
    return ROLES.map((role) => {
        const lockedByOnlyOwner =
            props.lockOwnerRole && role !== 'owner';
        const assignable = lockedByOnlyOwner
            ? false
            : isRoleAssignable(role, exactInheritedRole.value);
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
        (!!exactInheritedRole.value &&
            !isRoleAssignable(editRole.value, exactInheritedRole.value)) ||
        (!!props.lockOwnerRole &&
            editRole.value !== 'owner')
);

const canSubmit = computed(
    () =>
        !!editRole.value &&
        !roleInvalid.value
);

function handleSave(event?: { preventDefault: () => void }) {
    if (!props.permission || !canSubmit.value) {
        event?.preventDefault();
        return;
    }
    const data: { role?: ElementRole; expire?: string | null } = {};
    if (editRole.value !== props.permission.role) {
        data.role = editRole.value;
    }
    const newExpire = editExpire.value || null;
    if (newExpire !== props.permission.expire) {
        data.expire = newExpire;
    }
    emit('save', props.permission.id, data);
}

// Reset form when modal opens
watch(
    () => props.modelValue,
    (open) => {
        if (open && props.permission) {
            editRole.value = props.permission.role ?? 'editor';
            editExpire.value = props.permission.expire
                ? props.permission.expire.slice(0, 10)
                : '';
            expireExpanded.value = !!editExpire.value;
            exactInheritedRole.value = props.inheritedRole;
            if (props.permission.user?.id) {
                const userId = props.permission.user.id;
                const router =
                    props.resourceType === 'groups'
                        ? orpc.groups
                        : orpc.forms;
                void router.users
                    .inheritedRole({
                        params: { id: props.resourceId, userId },
                    })
                    .then((user) => {
                        if (props.permission?.user?.id === userId) {
                            exactInheritedRole.value =
                                (user.inherited_role as ElementRole | null) ?? null;
                        }
                    })
                    .catch(() => {
                        if (props.permission?.user?.id === userId) {
                            exactInheritedRole.value = props.inheritedRole;
                        }
                    });
            }
        }
    }
);
</script>

<template>
    <BModal
        :model-value="modelValue"
        :title="t('permissions.editTitle')"
        @update:model-value="emit('update:modelValue', $event)"
        @ok="handleSave"
        :ok-disabled="!canSubmit"
        :ok-title="t('settings.save')"
        :cancel-title="t('common.cancel')"
    >
        <div v-if="permission" class="mb-3">
            <UserPreviewCell
                :name="permission.user?.name ?? ''"
                :email="permission.user?.email ?? ''"
                :user-id="permission.user?.id"
            />
        </div>

        <BFormGroup
            :label="t('permissions.form.role')"
            label-class="fw-medium"
            class="mb-3"
            :state="roleInvalid ? false : null"
        >
            <PermissionRoleSelect
                v-model="editRole"
                :options="roleOptions"
                :placeholder="t('permissions.form.rolePlaceholder')"
                allow-disabled-selection
                :invalid="roleInvalid"
                class="w-100"
            />
            <BFormInvalidFeedback
                v-if="roleInvalid && lockOwnerRole"
                :state="false"
                force-show
            >
                <Icon name="ph:warning" :size="14" />
                {{ t('permissions.onlyOwner.roleLockedHint') }}
            </BFormInvalidFeedback>
            <BFormInvalidFeedback
                v-else-if="roleInvalid && exactInheritedRole"
                :state="false"
                force-show
            >
                <Icon name="ph:info" :size="14" />
                {{
                    t('permissions.form.inheritHint', {
                        role: t(`permissions.roles.${exactInheritedRole}`),
                    })
                }}
            </BFormInvalidFeedback>
        </BFormGroup>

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
                    v-model="editExpire"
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
