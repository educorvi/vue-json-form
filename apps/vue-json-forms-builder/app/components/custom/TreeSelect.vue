<script setup lang="ts" generic="T">
import BootstrapSelect from './BootstrapSelect.vue';

export interface TreeNode<T = any> {
    id: number | string;
    label: string;
    data: T;
    children?: TreeNode<T>[] | null;
}

const props = withDefaults(
    defineProps<{
        modelValue: number | null;
        nodes: TreeNode<T>[];
        placeholder?: string;
        loading?: boolean;
    }>(),
    {}
);

const emit = defineEmits<{
    'update:modelValue': [value: number | null];
}>();

const { t } = useI18n();

interface FlatOption {
    value: number;
    label: string;
    depth: number;
    hasChildren: boolean;
    expandable: boolean;
    node: TreeNode<T>;
}

const expandedIds = ref(new Set<number>());
const treeSearch = ref('');

const flatOptions = computed<FlatOption[]>(() => {
    const result: FlatOption[] = [];
    const visit = (nodes: TreeNode<T>[], depth: number) => {
        for (const node of nodes) {
            result.push({
                value: Number(node.id),
                label: node.label,
                depth,
                hasChildren: !!node.children?.length,
                expandable: !!node.children?.length,
                node,
            });
            if (
                node.children?.length &&
                (expandedIds.value.has(Number(node.id)) ||
                    treeSearch.value.length > 0)
            ) {
                visit(node.children, depth + 1);
            }
        }
    };
    visit(props.nodes, 0);
    return result;
});

function toggleExpanded(option: FlatOption) {
    const id = option.value;
    if (expandedIds.value.has(id)) expandedIds.value.delete(id);
    else expandedIds.value.add(id);
    expandedIds.value = new Set(expandedIds.value);
}

watch(treeSearch, (value) => {
    if (!value) {
        expandedIds.value = new Set();
        return;
    }
    const addExpanded = (nodes: TreeNode<T>[]) => {
        for (const node of nodes) {
            if (node.children?.length) {
                expandedIds.value.add(Number(node.id));
                addExpanded(node.children);
            }
        }
    };
    expandedIds.value = new Set();
    addExpanded(props.nodes);
    expandedIds.value = new Set(expandedIds.value);
});

function findNode(
    nodes: TreeNode<T>[],
    targetId: number
): TreeNode<T> | null {
    for (const node of nodes) {
        if (Number(node.id) === targetId) return node;
        if (node.children?.length) {
            const found = findNode(node.children, targetId);
            if (found) return found;
        }
    }
    return null;
}

const selectedOption = computed(() =>
    props.modelValue == null
        ? null
        : findNode(props.nodes, props.modelValue)
);

function findAncestorChain(
    nodes: TreeNode<T>[],
    targetId: number
): TreeNode<T>[] {
    for (const node of nodes) {
        if (Number(node.id) === targetId) return [node];
        if (node.children?.length) {
            const found = findAncestorChain(node.children, targetId);
            if (found.length) return [node, ...found];
        }
    }
    return [];
}

const selectedPath = computed(() =>
    props.modelValue == null
        ? []
        : findAncestorChain(props.nodes, props.modelValue)
);
</script>

<template>
    <BootstrapSelect
        :model-value="modelValue"
        :options="flatOptions"
        option-label="label"
        option-value="value"
        :placeholder="placeholder ?? t('groups.treeSelect.placeholder')"
        :loading="loading"
        :empty-text="t('groups.noSearchResults', { query: '' })"
        filter
        filter-placeholder="Search..."
        v-model:filter-text="treeSearch"
        class="w-100"
        @update:model-value="
            (value) => emit('update:modelValue', value == null ? null : Number(value))
        "
    >
        <template #value="{ value }">
            <span
                v-if="value != null && selectedOption"
                class="d-inline-flex align-items-center gap-1 min-w-0"
            >
                <Icon
                    name="ph:folder"
                    :size="15"
                    class="flex-shrink-0 align-middle"
                />
                <template
                    v-for="(entry, index) in selectedPath"
                    :key="entry.id"
                >
                    <span
                        class="d-inline-flex align-items-center gap-1 min-w-0"
                    >
                        <Icon
                            v-if="index > 0"
                            name="ph:caret-right"
                            :size="11"
                            class="text-secondary flex-shrink-0"
                        />
                        <span class="text-truncate">{{ entry.label }}</span>
                    </span>
                </template>
            </span>
            <span v-else>
                {{ placeholder ?? t('groups.treeSelect.placeholder') }}
            </span>
        </template>
        <template #option="{ option }">
            <div
                class="d-flex align-items-center gap-1 min-w-0 flex-grow-1"
                :style="{ paddingLeft: `${option.depth * 16}px` }"
            >
                <button
                    v-if="option.expandable"
                    type="button"
                    class="btn btn-link p-0 border-0 flex-shrink-0"
                    style="color: inherit"
                    :aria-label="
                        expandedIds.has(option.value)
                            ? 'Collapse'
                            : 'Expand'
                    "
                    @mousedown.stop
                    @click.stop="toggleExpanded(option)"
                >
                    <Icon
                        :name="
                            expandedIds.has(option.value)
                                ? 'ph:caret-down'
                                : 'ph:caret-right'
                        "
                        :size="12"
                        style="color: inherit"
                    />
                </button>
                <span v-else class="flex-shrink-0" style="width: 13px" />
                <Icon name="ph:folder" :size="15" class="flex-shrink-0" />
                <span class="text-truncate">{{ option.label }}</span>
            </div>
        </template>
    </BootstrapSelect>
</template>
