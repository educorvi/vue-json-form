<script setup lang="ts">
/**
 * /groups/edit?path=<path> — Edit a group.
 * Path is the URL-encoded group path.
 */
import type { Visibility } from '@/utils/api-types';
import type { PermissionEntry } from '@/composables/usePermission';

import ConfirmTypingDelete from '@/components/utils/ConfirmTypingDelete.vue';
import { getErrorMessage } from '@/utils/errors';

definePageMeta({ middleware: ['authenticated'], layout: 'base-layout' });

const { t } = useI18n();
const { notify } = useNotify();
const route = useRoute();
const router = useRouter();
const orpc = useNuxtApp().$orpc;

const { set: setBreadcrumb } = useAppBreadcrumb();

const groupPath = computed(() => decodedPathQuery(route.query));

const {
    data: group,
    error: groupError,
    status,
} = useAsyncData(
    () => `group-edit-${groupPath.value}`,
    () => orpc.groups.get({ params: { id: groupPath.value } }),
    {
        watch: [groupPath],
        transform: (raw) => {
            if (raw) setBreadcrumb('groups', raw, t('groups.edit.title'));
            return raw;
        },
    }
);
const pending = computed(() => status.value === 'pending');

const { isNotFound, hasError, errorMessage } = usePageError(groupError, status);

// ── General section state ─────────────────────────────────────────────────
const editTitle = ref('');
const editDescription = ref('');
const editVisibility = ref<Visibility>('visible');
const saving = ref(false);
const savedMsg = ref(false);
const saveErrorMsg = ref<string | null>(null);
const formTouched = ref(false);

const showTitleInvalid = computed(
    () => formTouched.value && !editTitle.value.trim()
);
function titleState(): boolean | undefined {
    return showTitleInvalid.value ? false : undefined;
}

watch(
    group,
    (g) => {
        if (g) {
            editTitle.value = g.title ?? '';
            editDescription.value = g.description ?? '';
            editVisibility.value = g.visibility ?? 'visible';
        }
    },
    { immediate: true }
);

const hasChanges = computed(() => {
    if (!group.value) return false;
    return (
        editTitle.value.trim() !== (group.value.title ?? '') ||
        (editDescription.value.trim() || null) !==
            (group.value.description ?? null) ||
        editVisibility.value !== (group.value.visibility ?? 'visible')
    );
});

async function onSaveGeneral() {
    if (!group.value) return;
    formTouched.value = true;
    if (!editTitle.value.trim()) return;
    saving.value = true;
    savedMsg.value = false;
    saveErrorMsg.value = null;
    try {
        await orpc.groups.update({
            params: { id: groupPath.value },
            body: {
                title: editTitle.value.trim(),
                description: editDescription.value.trim() || null,
                visibility: editVisibility.value,
            },
        });
        savedMsg.value = true;
        notify(t('settings.saved'), 'success');
        refreshNuxtData(`group-${groupPath.value}`);
    } catch (err: unknown) {
        const msg = getErrorMessage(err);
        saveErrorMsg.value = msg;
        notify(msg, 'danger');
    } finally {
        saving.value = false;
    }
}

// ── Advanced section (delete) state ───────────────────────────────────────
const ownPermission = ref<PermissionEntry | null>(null);
const leavePending = ref(false);
const leaveError = ref<string | null>(null);
const leaveDisabled = computed(
    () =>
        ownPermission.value?.role === 'owner' &&
        !ownPermission.value.expire &&
        (group.value?.is_only_owner ?? false)
);

async function onLeave() {
    if (!group.value || !ownPermission.value || leaveDisabled.value) return;
    leavePending.value = true;
    leaveError.value = null;
    try {
        await orpc.groups.permissions.delete({
            params: {
                id: groupPath.value,
                permissionId: ownPermission.value.id,
            },
        });
        ownPermission.value = null;
        notify(t('permissions.leaveGroupSuccess'), 'success');
        await refreshNuxtData(`group-edit-${groupPath.value}`);
        router.push(Routes.GROUPS);
    } catch (err: unknown) {
        leaveError.value = getErrorMessage(err);
    } finally {
        leavePending.value = false;
    }
}

const showDeleteModal = ref(false);
const deletePending = ref(false);
const deleteError = ref<string | null>(null);

async function onDeleteConfirm() {
    if (!group.value) return;
    deletePending.value = true;
    deleteError.value = null;
    try {
        await orpc.groups.delete({ params: { id: String(group.value.id) } });
        showDeleteModal.value = false;
        notify(t('groups.delete.deleteSuccess'), 'success');
        router.push(Routes.GROUPS);
    } catch (err: unknown) {
        const msg = getErrorMessage(err);
        deleteError.value = msg;
        notify(msg, 'danger');
    } finally {
        deletePending.value = false;
    }
}

function goDetail() {
    router.push(Routes.groupsDetail(groupPath.value));
}
</script>

<template>
    <BasePage
        icon="ph:pencil"
        :title="t('groups.edit.title')"
        :description="t('groups.edit.subtitle')"
    >
        <template #actions>
            <BButton variant="outline-secondary" size="sm" @click="goDetail">
                {{ t('common.cancel') }}
            </BButton>
        </template>

        <BCard v-if="pending">
            <BCardBody>
                <div class="d-flex flex-column gap-3">
                    <BPlaceholder
                        animation="glow"
                        width="100%"
                        height="2.5rem"
                    />
                    <BPlaceholder
                        animation="glow"
                        width="100%"
                        height="2.5rem"
                    />
                    <BPlaceholder animation="glow" width="100%" height="5rem" />
                </div>
            </BCardBody>
        </BCard>
        <template v-else-if="hasError">
            <BaseErrorState
                v-if="isNotFound"
                icon="ph:warning-circle"
                :title="t('groups.notFound')"
                :description="errorMessage ?? ''"
                :action-route="Routes.GROUPS"
                :action-label="t('groups.backToGroups')"
            />
            <BaseErrorState
                v-else
                icon="ph:bug"
                :title="t('common.errorTitle')"
                :description="errorMessage ?? ''"
                :action-route="Routes.GROUPS"
                :action-label="t('groups.backToGroups')"
            />
        </template>
        <template v-else-if="group">
            <!-- General settings (includes read-only metadata + edit fields) -->
            <ResourceSettingsGeneral
                resource-type="groups"
                v-model="editTitle"
                :description="editDescription"
                :resource-id="group.id"
                :resource-path="groupPath"
                :resource-name="group.name ?? ''"
                :saving="saving"
                :saved-msg="savedMsg"
                :save-error="saveErrorMsg"
                :has-changes="hasChanges"
                :title-state="titleState()"
                :visibility="editVisibility"
                :parent-visibility="group.parent_visibility ?? null"
                @update:description="editDescription = $event"
                @update:visibility="editVisibility = $event"
                @save="onSaveGeneral"
            />

            <!-- Permission settings -->
            <PermissionSettings
                resource-type="groups"
                :resource-id="groupPath"
                :resource="group"
                @update-own-permission="ownPermission = $event"
            />

            <!-- Advanced settings -->
            <ResourceSettingsAdvanced
                resource-type="groups"
                :leave-permission="ownPermission"
                :leave-disabled="leaveDisabled"
                :leave-pending="leavePending"
                :leave-error="leaveError"
                @leave="onLeave"
                @delete="showDeleteModal = true"
            />
        </template>

        <!-- Delete modal -->
        <ConfirmTypingDelete
            v-if="group"
            v-model="showDeleteModal"
            :title="t('groups.delete.title')"
            :warning="t('groups.delete.warning')"
            :item-name="group.title ?? group.name ?? ''"
            :confirm-label="t('groups.delete.confirm')"
            :cancel-label="t('common.cancel')"
            :pending="deletePending"
            :error="deleteError"
            @confirm="onDeleteConfirm"
        />
    </BasePage>
</template>
