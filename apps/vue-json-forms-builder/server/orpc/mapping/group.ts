import { Group } from '@educorvi/vue-json-forms-builder-db-layer';
import type {
    GroupStats,
    ApiParentPath,
    ApiGroup,
    ApiGroupHierarchyNode,
} from '~~/server/services/GroupService';
import { mapVisibilityToApi, toAuditRef } from './shared';
import type { Role } from '~~/server/lib/permissions/roles';

export function toApiGroup(
    g: Group,
    stats: GroupStats,
    parentPath: ApiParentPath | null = null,
    directRole: Role | null = null
): ApiGroup {
    return {
        id: g.id,
        name: g.name,
        title: g.title,
        visibility: mapVisibilityToApi(g.visibility),
        direct_role: directRole,
        description: g.description ?? null,
        parent_id: g.parent_id ?? null,
        parent_path: parentPath,
        member_count: stats.member_count,
        group_count: stats.group_count,
        form_count: stats.form_count,
        created_by: toAuditRef(g.created_by, g.created.toISOString()),
        updated_by: toAuditRef(g.updated_by, g.updated.toISOString()),
    };
}
export function toHierarchyNode(g: Group): ApiGroupHierarchyNode {
    return {
        id: g.id,
        name: g.name,
        title: g.title,
        visibility: mapVisibilityToApi(g.visibility),
        children:
            g.children && g.children.length > 0
                ? g.children.map(toHierarchyNode)
                : null,
    };
}
