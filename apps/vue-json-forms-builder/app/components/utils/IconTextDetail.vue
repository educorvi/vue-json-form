<script setup lang="ts">
defineProps<{
    icon: string;
    text: string | number;
    title: string; // Tooltip text and aria-label for accessibility.
}>();
</script>

<template>
    <BTooltip :title="title" placement="top" lazy>
        <template #target>
            <span
                class="d-inline-flex align-items-center gap-1"
                :aria-label="title"
            >
                <Icon :name="icon" :size="14" aria-hidden="true" />
                {{ text }}
            </span>
        </template>
    </BTooltip>
</template>
