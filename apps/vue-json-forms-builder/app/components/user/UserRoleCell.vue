<script setup lang="ts">
const props = defineProps<{
    role: string;
}>();

const roleIcon = computed(() =>
    props.role === 'admin' ? 'ph:shield-check' : 'ph:user'
);
</script>

<template>
    <span
        class="badge rounded-pill bg-secondary-subtle text-secondary-emphasis d-inline-flex align-items-center gap-1 text-capitalize"
    >
        <Icon :name="roleIcon" :size="12" />
        {{ props.role }}
    </span>
</template>
