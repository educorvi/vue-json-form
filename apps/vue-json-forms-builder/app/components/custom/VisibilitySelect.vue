<script setup lang="ts">
import type { Visibility } from '@/utils/api-types';
import BootstrapSelect from '~/components/custom/BootstrapSelect.vue';

const props = defineProps<{
    modelValue: Visibility;
    disabled?: boolean;
}>();

const emit = defineEmits<{
    'update:modelValue': [value: Visibility];
}>();

const { t } = useI18n();

const options = computed(() => [
    {
        value: 'visible' as const,
        label: t('visibility.visible'),
        description: t('visibility.visibleDescription'),
        icon: 'ph:globe',
    },
    {
        value: 'private' as const,
        label: t('visibility.private'),
        description: t('visibility.privateDescription'),
        icon: 'ph:lock',
    },
]);

const selectedOption = computed(() =>
    options.value.find((option) => option.value === props.modelValue)
);
</script>

<template>
    <BootstrapSelect
        :model-value="modelValue"
        :options="options"
        option-label="label"
        option-value="value"
        :disabled="disabled"
        class="w-100"
        @update:model-value="
            (value) => emit('update:modelValue', value as Visibility)
        "
    >
        <template #value="{ value }">
            <span
                v-if="value && selectedOption"
                class="d-inline-flex align-items-center gap-2 fw-medium"
            >
                <Icon :name="selectedOption.icon" :size="15" />
                {{ selectedOption.label }}
            </span>
        </template>
        <template #option="{ option }">
            <div class="d-flex flex-column flex-grow-1 min-w-0">
                <span class="d-inline-flex align-items-center gap-2 fw-medium">
                    <Icon :name="option.icon" :size="15" />
                    {{ option.label }}
                </span>
                <span class="small text-break">
                    {{ option.description }}
                </span>
            </div>
        </template>
    </BootstrapSelect>
</template>
