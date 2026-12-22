<script setup lang="ts">
import type { ElementRole } from '@/utils/api-types';

const props = withDefaults(
    defineProps<{
        mode: 'leave' | 'remove';
        inheritedRole?: ElementRole | null;
        name?: string;
        resourceType: 'groups' | 'forms';
    }>(),
    {
        inheritedRole: null,
        name: '',
    }
);
</script>

<template>
    <BAlert
        show
        :variant="inheritedRole ? 'warning' : 'danger'"
        :dismissible="false"
        class="mb-3"
    >
        <Icon
            :name="inheritedRole ? 'ph:info' : 'ph:warning'"
            :size="14"
            class="me-1"
        />
        {{
            mode === 'leave'
                ? inheritedRole
                    ? $t('permissions.delete.afterLeaveInherited', {
                          role: $t(
                              `permissions.roles.${inheritedRole}`
                          ),
                          resource: $t(
                              `permissions.resource.${resourceType === 'groups' ? 'group' : 'form'}`
                          ),
                      })
                    : $t('permissions.delete.afterLeaveNoAccess', {
                          resource: $t(
                              `permissions.resource.${resourceType === 'groups' ? 'group' : 'form'}`
                          ),
                      })
                : inheritedRole
                  ? $t('permissions.delete.afterRemoveInherited', {
                        name,
                        role: $t(
                            `permissions.roles.${inheritedRole}`
                        ),
                        resource: $t(
                            `permissions.resource.${resourceType === 'groups' ? 'group' : 'form'}`
                        ),
                    })
                  : $t('permissions.delete.afterRemoveNoAccess', {
                        name,
                        resource: $t(
                            `permissions.resource.${resourceType === 'groups' ? 'group' : 'form'}`
                        ),
                    })
        }}
    </BAlert>
</template>
