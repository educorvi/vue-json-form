import { formCrudProcedures } from './crud';
import { formSchemaProcedures } from './schema';
import {
    formPermissionProcedures,
    formUserProcedures,
} from './permissions';
import { formVersionProcedures } from './versions';

export const formsRouter = {
    ...formCrudProcedures,
    schema: { ...formSchemaProcedures },
    permissions: { ...formPermissionProcedures },
    users: {
        search: formUserProcedures.searchUsers,
        inheritedRole: formUserProcedures.getUserInheritedRole,
    },
    versions: { ...formVersionProcedures },
};
