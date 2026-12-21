<!-- eslint-disable vue/require-default-prop -->
<!-- Bootstrap-native select dropdown implementation. -->
<script setup lang="ts" generic="TValue, TOption = TValue">
const props = withDefaults(
    defineProps<{
        modelValue?: TValue | null;
        options?: TOption[];
        optionLabel?: string;
        optionValue?: string;
        placeholder?: string;
        emptyText?: string;
        filter?: boolean;
        filterPlaceholder?: string;
        filterText?: string;
        showClear?: boolean;
        disabled?: boolean;
        loading?: boolean;
        allowDisabledSelection?: boolean;
        invalid?: boolean;
    }>(),
    {
        modelValue: null,
        options: () => [],
    }
);

const emit = defineEmits<{
    'update:modelValue': [value: TValue | null];
    'update:filterText': [value: string];
}>();

const { t } = useI18n();
const open = ref(false);
const localQ = ref('');
const query = computed({
    get: () => props.filterText ?? localQ.value,
    set: (value: string) => {
        localQ.value = value;
        emit('update:filterText', value);
    },
});

function recordOf(option: unknown): Record<string, unknown> {
    return option !== null && typeof option === 'object'
        ? (option as Record<string, unknown>)
        : {};
}

function labelOf(option: unknown): string {
    if (option == null) return '';
    if (typeof option !== 'object') return String(option);
    const record = recordOf(option);
    if (props.optionLabel) return String(record[props.optionLabel] ?? '');
    return String(record.label ?? record.name ?? '');
}

function valueOf(option: unknown): unknown {
    if (option == null || typeof option !== 'object') return option;
    const record = recordOf(option);
    if (props.optionValue) return record[props.optionValue];
    return record.value ?? option;
}

function isSelected(option: unknown): boolean {
    return (
        props.modelValue != null &&
        String(valueOf(option)) === String(props.modelValue)
    );
}

function isDisabled(option: unknown): boolean {
    return recordOf(option).disabled === true;
}

const visibleOptions = computed(() => {
    if (!props.filter || !query.value) return props.options ?? [];
    const normalized = query.value.toLowerCase();
    return (props.options ?? []).filter((option) =>
        labelOf(option).toLowerCase().includes(normalized)
    );
});

function selectOption(option: TOption) {
    if (isDisabled(option) && !props.allowDisabledSelection) return;
    emit('update:modelValue', valueOf(option) as TValue);
    open.value = false;
}

function clearSelection() {
    emit('update:modelValue', null);
    open.value = false;
}

const displayText = computed(() => {
    if (props.modelValue == null) return '';
    const selected = (props.options ?? []).find(
        (option) => String(valueOf(option)) === String(props.modelValue)
    );
    return selected ? labelOf(selected) : String(props.modelValue);
});

watch(open, (isOpen) => {
    if (isOpen) localQ.value = '';
});
</script>

<template>
    <BDropdown
        v-model="open"
        :variant="null"
        no-caret
        auto-close="outside"
        :disabled="disabled"
        menu-class="w-100 p-0 shadow-sm"
        :toggle-class="[
            'bootstrap-select-toggle',
            'form-control',
            'd-flex',
            'align-items-center',
            'justify-content-between',
            'text-start',
            'border',
            invalid ? 'is-invalid' : '',
        ]"
        class="w-100"
    >
        <template #button-content>
            <span class="d-flex align-items-center gap-2 flex-grow-1 min-w-0">
                <slot
                    name="value"
                    :value="modelValue"
                    :placeholder="placeholder"
                >
                    {{ modelValue != null ? displayText : placeholder }}
                </slot>
            </span>
            <div class="d-flex align-items-center gap-2 ms-2 flex-shrink-0">
                <BSpinner v-if="loading" small />
                <Icon
                    v-else
                    :name="open ? 'ph:caret-up' : 'ph:caret-down'"
                    :size="14"
                />
            </div>
        </template>

        <div v-if="filter" class="p-2 border-bottom">
            <BInputGroup size="sm">
                <BInputGroupText>
                    <Icon name="ph:magnifying-glass" :size="14" />
                </BInputGroupText>
                <BFormInput
                    v-model="query"
                    :placeholder="filterPlaceholder || 'Search...'"
                    @keydown.stop
                />
            </BInputGroup>
        </div>

        <div v-if="loading" class="text-muted text-center small py-3">
            {{ t('common.loading') }}
        </div>
        <div
            v-else-if="visibleOptions.length === 0"
            class="text-muted text-center small py-3"
        >
            {{ emptyText ?? t('common.noResults') }}
        </div>
        <template v-else>
            <BDropdownItem
                v-if="showClear && modelValue != null"
                @click.stop="clearSelection"
            >
                <span
                    class="d-inline-flex align-items-center gap-2 text-secondary"
                >
                    <Icon name="ph:x" :size="14" />
                    {{ t('common.clear') }}
                </span>
            </BDropdownItem>
            <BDropdownItem
                v-for="(option, index) in visibleOptions"
                :key="index"
                :active="isSelected(option)"
                :disabled="
                    isDisabled(option) && !allowDisabledSelection
                        ? true
                        : undefined
                "
                @click="selectOption(option)"
            >
                <slot name="option" :option="option" :label="labelOf(option)">
                    <span>{{ labelOf(option) }}</span>
                </slot>
            </BDropdownItem>
        </template>
    </BDropdown>
</template>
