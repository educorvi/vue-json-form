import { groupCrudProcedures } from './crud';
import {
    groupPermissionProcedures,
    groupUserProcedures,
} from './permissions';
import { groupTreeProcedures } from './tree';

export const groupsRouter = {
    ...groupCrudProcedures,
    permissions: { ...groupPermissionProcedures },
    users: {
        search: groupUserProcedures.searchUsers,
        inheritedRole: groupUserProcedures.getUserInheritedRole,
    },
    ...groupTreeProcedures,
};
