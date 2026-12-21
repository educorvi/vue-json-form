<script setup lang="ts">
import BootstrapSelect from '~/components/custom/BootstrapSelect.vue';

interface RoleOption {
    value: string;
    label: string;
    description: string;
    disabled?: boolean;
}

const props = defineProps<{
    modelValue: string;
    options: RoleOption[];
    placeholder: string;
    allowDisabledSelection?: boolean;
    invalid?: boolean;
}>();

const emit = defineEmits<{
    'update:modelValue': [value: string];
}>();

const selectedOption = computed(() =>
    props.options.find((option) => option.value === props.modelValue)
);

function roleIcon(role: string): string {
    switch (role) {
        case 'owner':
            return 'ph:shield-check';
        case 'editor':
            return 'ph:pencil-simple';
        default:
            return 'ph:eye';
    }
}
</script>

<template>
    <BootstrapSelect
        :model-value="modelValue"
        :options="options"
        option-label="label"
        option-value="value"
        :placeholder="placeholder"
        :allow-disabled-selection="allowDisabledSelection"
        :invalid="invalid"
        class="w-100"
        @update:model-value="
            emit('update:modelValue', $event ?? '')
        "
    >
        <template #value="{ value }">
            <span
                v-if="value && selectedOption"
                class="fw-medium d-inline-flex align-items-center gap-2"
            >
                <Icon :name="roleIcon(selectedOption.value)" :size="15" />
                {{ selectedOption.label }}
            </span>
            <span v-else class="text-body-tertiary">
                {{ placeholder }}
            </span>
        </template>
        <template #option="{ option }">
            <div
                class="d-flex flex-column flex-grow-1 min-w-0"
                style="white-space: normal"
            >
                <span class="fw-medium d-inline-flex align-items-center gap-2">
                    <Icon :name="roleIcon(option.value)" :size="14" />
                    {{ option.label }}
                </span>
                <span class="small text-break">
                    {{ option.description }}
                </span>
            </div>
        </template>
    </BootstrapSelect>
</template>
