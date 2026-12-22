<script setup lang="ts">
/**
 * /forms/edit?path=<path> — Edit a form.
 * Path is the URL-encoded form path.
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

const formPath = computed(() => decodedPathQuery(route.query));

const {
    data: form,
    error: formError,
    status,
} = useAsyncData(
    () => `form-edit-${formPath.value}`,
    () => orpc.forms.get({ params: { id: formPath.value } }),
    {
        watch: [formPath],
        transform: (raw) => {
            if (raw) setBreadcrumb('forms', raw, t('forms.edit.title'));
            return raw;
        },
    }
);
const pending = computed(() => status.value === 'pending');

const { isNotFound, hasError, errorMessage } = usePageError(formError, status);

// ── General section state ─────────────────────────────────────────────────
const editTitle = ref('');
const editDescription = ref('');
const editSlug = ref('');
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
    form,
    (f) => {
        if (f) {
            editTitle.value = f.title ?? '';
            editDescription.value = f.description ?? '';
            editSlug.value = f.name ?? '';
            editVisibility.value = f.visibility ?? 'visible';
        }
    },
    { immediate: true }
);

const hasChanges = computed(() => {
    if (!form.value) return false;
    return (
        editTitle.value.trim() !== (form.value.title ?? '') ||
        (editDescription.value.trim() || null) !==
            (form.value.description ?? null) ||
        editVisibility.value !== (form.value.visibility ?? 'visible')
    );
});

async function onSaveGeneral() {
    if (!form.value) return;
    formTouched.value = true;
    if (!editTitle.value.trim()) return;
    saving.value = true;
    savedMsg.value = false;
    saveErrorMsg.value = null;
    try {
        // NOTE: the `query.id` param on update means "parent group to move
        // the form into" — this page only edits metadata, so it is NOT sent
        // here (sending the form's own path made the server try to resolve
        // it as a group: "Group not found at path …").
        await orpc.forms.update({
            params: { id: formPath.value },
            body: {
                title: editTitle.value.trim(),
                description: editDescription.value.trim() || null,
                visibility: editVisibility.value,
            },
        });
        savedMsg.value = true;
        notify(t('settings.saved'), 'success');
        refreshNuxtData(`form-${formPath.value}`);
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
        (form.value?.is_only_owner ?? false)
);

async function onLeave() {
    if (!form.value || !ownPermission.value || leaveDisabled.value) return;
    leavePending.value = true;
    leaveError.value = null;
    try {
        await orpc.forms.permissions.delete({
            params: {
                id: formPath.value,
                permissionId: ownPermission.value.id,
            },
        });
        ownPermission.value = null;
        notify(t('permissions.leaveFormSuccess'), 'success');
        await refreshNuxtData(`form-edit-${formPath.value}`);
        router.push(Routes.FORMS);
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
    if (!form.value) return;
    deletePending.value = true;
    deleteError.value = null;
    try {
        await orpc.forms.delete({ params: { id: String(form.value.id) } });
        showDeleteModal.value = false;
        notify(t('forms.delete.deleteSuccess'), 'success');
        router.push(Routes.FORMS);
    } catch (err: unknown) {
        const msg = getErrorMessage(err);
        deleteError.value = msg;
        notify(msg, 'danger');
    } finally {
        deletePending.value = false;
    }
}

function goDetail() {
    router.push(Routes.formsDetail(formPath.value));
}
</script>

<template>
    <BasePage
        icon="ph:pencil"
        :title="t('forms.edit.title')"
        :description="t('forms.edit.subtitle')"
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
                </div>
            </BCardBody>
        </BCard>
        <template v-else-if="hasError">
            <BaseErrorState
                v-if="isNotFound"
                icon="ph:warning-circle"
                :title="t('forms.detail.notFound')"
                :description="errorMessage ?? ''"
                :action-route="Routes.FORMS"
                :action-label="t('forms.detail.backToForms')"
            />
            <BaseErrorState
                v-else
                icon="ph:bug"
                :title="t('common.errorTitle')"
                :description="errorMessage ?? ''"
                :action-route="Routes.FORMS"
                :action-label="t('forms.detail.backToForms')"
            />
        </template>
        <template v-else-if="form">
            <!-- General settings (includes read-only metadata + edit fields) -->
            <ResourceSettingsGeneral
                resource-type="forms"
                v-model="editTitle"
                :description="editDescription"
                :resource-id="form.id"
                :resource-path="formPath"
                :resource-name="editSlug"
                :saving="saving"
                :saved-msg="savedMsg"
                :save-error="saveErrorMsg"
                :has-changes="hasChanges"
                :title-state="titleState()"
                :visibility="editVisibility"
                :parent-visibility="form.parent_visibility ?? null"
                @update:description="editDescription = $event"
                @update:visibility="editVisibility = $event"
                @save="onSaveGeneral"
            />

            <!-- Permission settings -->
            <PermissionSettings
                resource-type="forms"
                :resource-id="formPath"
                :resource="form"
                @update-own-permission="ownPermission = $event"
            />

            <!-- Advanced settings -->
            <ResourceSettingsAdvanced
                resource-type="forms"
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
            v-if="form"
            v-model="showDeleteModal"
            :title="t('forms.delete.title')"
            :warning="t('forms.delete.warning')"
            :item-name="form.title ?? ''"
            :confirm-label="t('forms.delete.confirm')"
            :cancel-label="t('common.cancel')"
            :pending="deletePending"
            :error="deleteError"
            @confirm="onDeleteConfirm"
        />
    </BasePage>
</template>
