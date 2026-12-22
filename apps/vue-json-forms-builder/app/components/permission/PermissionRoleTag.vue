<!--
    PermissionRoleTag – Displays a role as a BootstrapVue badge with a tooltip
    that explains what the role allows.
-->
<script setup lang="ts">
const props = defineProps<{
    role: string;
}>();

const { t } = useI18n();

const roleLabel = computed(() => t(`permissions.roles.${props.role}`));
const roleDescription = computed(() =>
    t(`permissions.roles.${props.role}Description`)
);

const roleIcon = computed(() => {
    switch (props.role) {
        case 'owner':
            return 'ph:shield-check';
        case 'editor':
            return 'ph:pencil-simple';
        default:
            return 'ph:eye';
    }
});
</script>

<template>
    <BTooltip :title="roleDescription" placement="top" lazy>
        <template #target>
            <span
                class="badge rounded-pill bg-secondary-subtle text-secondary-emphasis d-inline-flex align-items-center gap-1 flex-shrink-0"
                style="cursor: help"
            >
                <Icon :name="roleIcon" :size="12" />
                {{ roleLabel }}
            </span>
        </template>
    </BTooltip>
</template>
