<script setup lang="ts">
import type { Visibility } from '@/utils/api-types';
import { zVisibility } from '~~/server/orpc/generated/zod.gen';
import VisibilitySelect from '~/components/custom/VisibilitySelect.vue';

const props = defineProps<{
    resourceType: 'groups' | 'forms';
    modelValue: string;
    description: string;
    resourceId: number;
    resourcePath: string;
    resourceName: string;
    saving?: boolean;
    savedMsg?: boolean;
    saveError?: string | null;
    hasChanges?: boolean;
    titleState?: boolean | undefined;
    visibility?: Visibility;
    parentVisibility?: Visibility | null;
}>();

const emit = defineEmits<{
    'update:modelValue': [value: string];
    'update:description': [value: string];
    'update:visibility': [value: Visibility];
    save: [];
}>();
</script>

<template>
    <SettingsSection
        :title="$t('settings.general')"
        :description="$t('settings.generalDescription')"
        icon="ph:sliders-horizontal"
    >
        <template #actions>
            <BButton
                variant="primary"
                size="sm"
                :disabled="!hasChanges || saving"
                @click="emit('save')"
            >
                <BSpinner v-if="saving" small class="me-1" />
                {{ $t('settings.save') }}
            </BButton>
        </template>

        <BRow class="g-2 mb-3">
            <BCol cols="2">
                <BFormGroup
                    label="ID"
                    label-class="fw-medium text-secondary small"
                >
                    <div class="form-control opacity-50 small py-1" disabled>
                        {{ resourceId }}
                    </div>
                </BFormGroup>
            </BCol>
            <BCol>
                <BFormGroup
                    :label="$t('groups.edit.fields.path')"
                    label-class="fw-medium text-secondary small"
                >
                    <div
                        class="form-control font-monospace opacity-50 small py-1"
                        disabled
                    >
                        /{{ resourcePath }}
                    </div>
                </BFormGroup>
            </BCol>
            <BCol cols="4">
                <BFormGroup
                    :label="
                        $t(
                            resourceType === 'groups'
                                ? 'groups.edit.fields.name'
                                : 'forms.edit.fields.name'
                        )
                    "
                    label-class="fw-medium text-secondary small"
                >
                    <div
                        class="form-control font-monospace opacity-50 small py-1"
                        disabled
                    >
                        {{ resourceName }}
                    </div>
                </BFormGroup>
            </BCol>
        </BRow>

        <div class="d-flex flex-column gap-3">
            <BFormGroup
                :label="
                    $t(
                        resourceType === 'groups'
                            ? 'groups.edit.fields.title'
                            : 'forms.edit.fields.title'
                    )
                "
                label-class="fw-medium"
                class="mb-0"
            >
                <BFormInput
                    :model-value="modelValue"
                    :placeholder="
                        $t(
                            resourceType === 'groups'
                                ? 'groups.edit.fields.titlePlaceholder'
                                : 'forms.edit.fields.titlePlaceholder'
                        )
                    "
                    :state="titleState"
                    @update:model-value="
                        emit('update:modelValue', String($event ?? ''))
                    "
                />
                <BFormInvalidFeedback :force-show="titleState === false">
                    {{ $t('common.required') }}
                </BFormInvalidFeedback>
            </BFormGroup>

            <BFormGroup
                :label="
                    $t(
                        resourceType === 'groups'
                            ? 'groups.edit.fields.description'
                            : 'forms.edit.fields.description'
                    )
                "
                label-class="fw-medium"
                class="mb-0"
            >
                <BFormTextarea
                    :model-value="description"
                    :placeholder="
                        $t(
                            resourceType === 'groups'
                                ? 'groups.edit.fields.descriptionPlaceholder'
                                : 'forms.edit.fields.descriptionPlaceholder'
                        )
                    "
                    rows="2"
                    @update:model-value="
                        emit('update:description', String($event ?? ''))
                    "
                />
            </BFormGroup>

            <BFormGroup
                :label="$t('visibility.label')"
                label-class="fw-medium"
                class="mb-0"
            >
                <VisibilitySelect
                    :model-value="visibility ?? 'visible'"
                    :disabled="parentVisibility === 'private'"
                    @update:model-value="
                        emit(
                            'update:visibility',
                            zVisibility.catch('visible').parse($event)
                        )
                    "
                />
                <BFormText
                    v-if="parentVisibility === 'private'"
                    class="text-warning"
                >
                    <Icon name="ph:lock" :size="14" class="me-1" />
                    {{ $t('visibility.parentPrivate') }}
                </BFormText>
                <BFormText v-else-if="visibility === 'visible'">
                    {{ $t('visibility.visibleDescription') }}
                </BFormText>
                <BFormText v-else>
                    {{ $t('visibility.privateDescription') }}
                </BFormText>
            </BFormGroup>
        </div>

        <BAlert
            v-if="savedMsg"
            show
            variant="success"
            :dismissible="true"
            class="mb-0 mt-2"
        >
            {{ $t('settings.saved') }}
        </BAlert>
        <BAlert
            v-if="saveError"
            show
            variant="danger"
            :dismissible="false"
            class="mb-0 mt-2"
        >
            {{ saveError }}
        </BAlert>
    </SettingsSection>
</template>
