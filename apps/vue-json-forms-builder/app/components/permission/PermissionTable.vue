<!--
    PermissionTable – Displays permissions in a table with user info, role,
    scope (source), expiration, and actions.

    Reuses UserPreviewCell for rendering user details.
    Uses PermissionRoleTag for rendering role badges.
    Uses ListPaginator for pagination.
-->
<script setup lang="ts">
import type { PermissionEntry } from '@/composables/usePermission';
import TimestampStats from '~/components/utils/TimestampStats.vue';

const props = defineProps<{
    permissions: PermissionEntry[];
    loading?: boolean;
    totalCount: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
    /** Whether the current user may add/edit/remove permissions (owner/admin only). */
    canManage?: boolean;
    isOnlyOwner?: boolean;
    currentUserId?: string | null;
    resourceType: 'groups' | 'forms';
}>();

const emit = defineEmits<{
    'update:currentPage': [value: number];
    'update:pageSize': [value: number];
    edit: [permission: PermissionEntry];
    delete: [permission: PermissionEntry];
}>();

const { t, locale } = useI18n();

function isOwnRow(perm: PermissionEntry): boolean {
    return !!props.currentUserId && perm.user?.id === props.currentUserId;
}


function formatDate(dateStr: string | null | undefined): string {
    if (!dateStr) return t('permissions.never');
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return t('permissions.never');
    return new Intl.DateTimeFormat(locale.value, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    }).format(d);
}

function formatExpire(
    expire: string | null | undefined,
    expired: boolean
): string {
    if (!expire) return t('permissions.never');
    const prefix = expired ? `(${t('permissions.expired')}) ` : '';
    return prefix + formatDate(expire);
}
</script>

<template>
    <div>
        <!-- Loading overlay -->
        <div v-if="loading" class="text-center py-4">
            <BSpinner variant="primary" />
        </div>

        <!-- Empty state -->
        <div
            v-else-if="permissions.length === 0"
            class="text-center text-secondary small py-4"
        >
            {{ t('permissions.noPermissions') }}
        </div>

        <!-- Table -->
        <BTableSimple v-else striped hover responsive class="small mb-0">
            <BThead>
                <BTr>
                    <BTh>{{ t('permissions.columns.user') }}</BTh>
                    <BTh>{{ t('permissions.columns.role') }}</BTh>
                    <BTh>{{ t('permissions.columns.scope') }}</BTh>
                    <BTh>{{ t('permissions.columns.expires') }}</BTh>
                    <BTh>{{ t('permissions.columns.added') }}</BTh>
                    <BTh class="text-end">{{
                        t('permissions.columns.actions')
                    }}</BTh>
                </BTr>
            </BThead>
            <BTbody>
                <BTr v-for="perm in permissions" :key="perm.id">
                    <!-- User column -->
                    <BTd class="align-middle">
                        <UserPreviewCell
                            :name="perm.user?.name ?? ''"
                            :email="perm.user?.email ?? ''"
                            :user-id="perm.user?.id"
                            :is-current-user="isOwnRow(perm)"
                        />
                    </BTd>

                    <!-- Role column -->
                    <BTd class="align-middle">
                        <PermissionRoleTag :role="perm.role ?? ''" />
                    </BTd>

                    <!-- Scope / Source column -->
                    <BTd class="align-middle">
                        <template v-if="perm.scope === 'direct'">
                            <span class="text-secondary">
                                {{ t('permissions.scope.direct') }}
                            </span>
                        </template>
                        <template v-else>
                            <div
                                v-if="perm.source_group_path?.length"
                                class="d-block"
                            >
                                <span class="text-secondary d-block">
                                    {{ t('permissions.inheritedFrom') }}
                                </span>
                                <BreadcrumbInline
                                    :parent-path="perm.source_group_path"
                                    fragment="permissions"
                                    edit-page
                                    class="d-block mt-1 text-break"
                                />
                            </div>
                            <span v-else class="text-secondary">
                                {{ t('permissions.scope.inherited') }}
                            </span>
                        </template>
                    </BTd>

                    <!-- Expiration column -->
                    <BTd class="align-middle">
                        <span
                            :class="{
                                'text-danger fw-medium': perm.expired,
                                'text-secondary': !perm.expired,
                            }"
                        >
                            {{ formatExpire(perm.expire, perm.expired) }}
                        </span>
                    </BTd>

                    <!-- Added timestamp (using created_by/updated_by like user tables) -->
                    <BTd class="text-secondary align-middle">
                        <TimestampStats
                            :created="perm.created_by?.timestamp"
                            :updated="perm.updated_by?.timestamp"
                        />
                    </BTd>

                    <!-- Actions column -->
                    <BTd class="text-end align-middle">
                        <template
                            v-if="
                                perm.scope === 'direct' &&
                                (canManage || isOwnRow(perm))
                            "
                        >
                            <div
                                class="d-flex align-items-center justify-content-end"
                            >
                                <BDropdown
                                    variant="link"
                                    no-caret
                                    placement="bottom-end"
                                    teleport-to="body"
                                    toggle-class="text-secondary p-0 border-0"
                                    :toggle-attrs="{
                                        'aria-label': t(
                                            'permissions.columns.actions'
                                        ),
                                        'data-testid': `permission-actions-${perm.id}`,
                                    }"
                                >
                                    <template #button-content>
                                        <Icon name="ph:dots-three" :size="18" />
                                    </template>
                                    <BDropdownItem
                                        v-if="canManage"
                                        :data-testid="`permission-edit-${perm.id}`"
                                        @click="emit('edit', perm)"
                                    >
                                        <Icon name="ph:pencil" />
                                        {{ t('permissions.editMember') }}
                                    </BDropdownItem>
                                    <BDropdownItem
                                        v-if="!isOwnRow(perm) && canManage"
                                        :data-testid="`permission-delete-${perm.id}`"
                                        @click="emit('delete', perm)"
                                    >
                                        <Icon name="ph:trash" />
                                        {{ t('permissions.removeMember') }}
                                    </BDropdownItem>
                                    <BDropdownItem
                                        v-if="isOwnRow(perm)"
                                        :disabled="
                                            !!(
                                                perm.role === 'owner' &&
                                                props.isOnlyOwner &&
                                                !perm.expire
                                            )
                                        "
                                        :title="
                                            perm.role === 'owner' &&
                                            props.isOnlyOwner &&
                                            !perm.expire
                                                ? t(
                                                      'permissions.leaveOwnerDisabledHint'
                                                  )
                                                : undefined
                                        "
                                        :data-testid="`permission-leave-${perm.id}`"
                                        @click="emit('delete', perm)"
                                    >
                                        <Icon name="ph:sign-out" />
                                        {{
                                            props.resourceType === 'groups'
                                                ? t('permissions.leaveGroup')
                                                : t('permissions.leaveForm')
                                        }}
                                    </BDropdownItem>
                                </BDropdown>
                            </div>
                        </template>
                    </BTd>
                </BTr>
            </BTbody>
        </BTableSimple>

        <!-- Paginator -->
        <div v-if="totalCount > 0" class="mt-2">
            <ListPaginator
                :current-page="currentPage"
                :page-size="pageSize"
                :total-count="totalCount"
                @update:current-page="emit('update:currentPage', $event)"
                @update:page-size="emit('update:pageSize', $event)"
            />
        </div>
    </div>
</template>
