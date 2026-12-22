<script setup lang="ts">
import type { PermissionEntry } from '@/composables/usePermission';
import PermissionAccessNotice from '~/components/permission/PermissionAccessNotice.vue';

defineProps<{
    resourceType: 'groups' | 'forms';
    leavePermission?: PermissionEntry | null;
    leaveDisabled?: boolean;
    leavePending?: boolean;
    leaveError?: string | null;
}>();

const emit = defineEmits<{
    delete: [];
    leave: [];
}>();

const showLeaveModal = ref(false);
</script>

<template>
    <SettingsSection
        :title="$t('settings.otherSettings')"
        :description="$t('settings.otherSettingsDescription')"
        icon="ph:dots-three-circle"
    >
        <div
            v-if="leavePermission"
            class="d-flex align-items-center justify-content-between gap-3 mb-3"
        >
            <div class="flex-grow-1 min-w-0">
                <h6 class="fw-semibold mb-1">
                    {{
                        $t(
                            resourceType === 'groups'
                                ? 'permissions.leaveGroup'
                                : 'permissions.leaveForm'
                        )
                    }}
                </h6>
                <p class="small text-secondary mb-0">
                    {{
                        $t(
                            resourceType === 'groups'
                                ? 'permissions.leaveGroupConfirm'
                                : 'permissions.leaveFormConfirm'
                        )
                    }}
                </p>
            </div>
            <BTooltip
                :title="
                    leaveDisabled
                        ? $t('permissions.leaveOwnerDisabledHint')
                        : ''
                "
                placement="top"
                lazy
            >
                <template #target>
                    <BButton
                        variant="outline-danger"
                        size="sm"
                        class="text-nowrap flex-shrink-0"
                        :disabled="leaveDisabled"
                        @click="showLeaveModal = true"
                    >
                        <Icon name="ph:sign-out" :size="16" class="me-1" />
                        {{
                            $t(
                                resourceType === 'groups'
                                    ? 'permissions.leaveGroup'
                                    : 'permissions.leaveForm'
                            )
                        }}
                    </BButton>
                </template>
            </BTooltip>
        </div>

        <BModal
            v-model="showLeaveModal"
            :title="
                $t(
                    resourceType === 'groups'
                        ? 'permissions.leaveGroup'
                        : 'permissions.leaveForm'
                )
            "
            :ok-title="
                $t(
                    resourceType === 'groups'
                        ? 'permissions.leaveGroup'
                        : 'permissions.leaveForm'
                )
            "
            :cancel-title="$t('common.cancel')"
            ok-variant="danger"
            :ok-disabled="leavePending"
            @ok="emit('leave')"
        >
            <p>
                {{
                    $t(
                        resourceType === 'groups'
                            ? 'permissions.leaveGroupConfirm'
                            : 'permissions.leaveFormConfirm'
                    )
                }}
            </p>
            <PermissionAccessNotice
                v-if="leavePermission"
                mode="leave"
                :inherited-role="leavePermission.inherited_role"
                :resource-type="resourceType"
            />
            <BAlert v-if="leaveError" show variant="danger" class="mb-0">
                {{ leaveError }}
            </BAlert>
        </BModal>

        <div class="d-flex align-items-center justify-content-between gap-3">
            <div class="flex-grow-1 min-w-0">
                <h6 class="fw-semibold mb-1">
                    {{
                        $t(
                            resourceType === 'groups'
                                ? 'settings.deleteGroupTitle'
                                : 'settings.deleteFormTitle'
                        )
                    }}
                </h6>
                <p class="small text-secondary mb-0">
                    {{
                        $t(
                            resourceType === 'groups'
                                ? 'settings.deleteGroupDescription'
                                : 'settings.deleteFormDescription'
                        )
                    }}
                </p>
            </div>
            <BButton
                variant="outline-danger"
                size="sm"
                class="text-nowrap flex-shrink-0"
                @click="emit('delete')"
            >
                <Icon name="ph:trash" :size="16" class="me-1" />
                {{
                    $t(
                        resourceType === 'groups'
                            ? 'groups.delete.title'
                            : 'forms.delete.title'
                    )
                }}
            </BButton>
        </div>
    </SettingsSection>
</template>
