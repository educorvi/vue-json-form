import {
    ILike,
    In,
    Not,
    type FindOptionsOrder,
    type FindOptionsWhere,
    type DataSource,
    type Repository,
} from 'typeorm';
import { User as DbUser } from '@educorvi/vue-json-forms-builder-db-layer';
import { paginatedResponse } from '~~/server/orpc/api-helpers';
import type { User } from '#auth-utils';
import {
    zListUsersQuery,
    zListUsersResponse,
    zResourceSearchUser,
    zUser,
} from '../orpc/generated/zod.gen';
import z from 'zod';
import { syncUser } from '../lib/user-sync';
import {
    MAP_API_ORDER_BY_TO_DB,
    mapDbUserToApiUser,
} from '../orpc/mapping/user';
import { mapApiSortOrderToDbSortOrder } from '../orpc/mapping/shared';
import { ORPCError } from '@orpc/server';
import { GroupService } from './GroupService';
import { FormService } from './FormService';
import { PermissionService } from './PermissionService';
import type { Role } from '../lib/permissions/roles';

export type ApiUser = z.infer<typeof zUser>;

type ApiListUser = z.infer<typeof zListUsersResponse>;
type ApiResourceSearchUser = z.infer<typeof zResourceSearchUser>;
type ApiResourceSearchResponse = ReturnType<
    typeof paginatedResponse<ApiResourceSearchUser>
>;

type ApiListUserQuery = z.infer<typeof zListUsersQuery>;

export type ApiUserOrderBy = ApiListUserQuery['order_by'];

export class UserService {
    private readonly repo: Repository<DbUser>;
    private readonly dataSource: DataSource;

    constructor(dataSource: DataSource) {
        this.repo = dataSource.getRepository(DbUser);
        this.dataSource = dataSource;
    }

    async getById(id: string): Promise<ApiUser | null> {
        const user = await this.repo.findOne({ where: { id } });
        return user ? mapDbUserToApiUser(user) : null;
    }

    async getInheritedRoleById(
        id: string,
        resourceType: 'group' | 'form',
        resourceId: string
    ): Promise<Role | null> {
        const user = await this.repo.findOne({ where: { id } });
        if (!user) {
            throw new ORPCError('NOT_FOUND', { message: 'User not found.' });
        }

        const scope = await this._resolveResourceScope(resourceType, resourceId);
        return new PermissionService(this.dataSource).getHighestInheritedRole(
            id,
            scope.type,
            scope.id
        );
    }

    /**
     * Upsert: create if new, update name if it changed.
     */
    async upsert(data: User): Promise<ApiUser> {
        const dbUser = await syncUser(this.repo, {
            id: data.id,
            username: data.username,
            email: data.email,
            firstName: data.firstName,
            lastName: data.lastName,
            roles: data.roles,
        });
        return mapDbUserToApiUser(dbUser);
    }

    /**
     * List users with pagination, sorting, and search.
     *
     * Global instance user search. Resource-scoped searches are handled by
     * `searchScoped` and require the resource permission-management policy.
     */
    async list(params: ApiListUserQuery): Promise<ApiListUser> {
        const { page, page_size, sort_order, order_by, search } = params;
        const excludeClause: FindOptionsWhere<DbUser> = {};

        // OR of the search fields, each ANDed with the exclusion.
        const where: FindOptionsWhere<DbUser>[] = [];
        if (search) {
            where.push({ ...excludeClause, name: ILike(`%${search}%`) });
            where.push({ ...excludeClause, email: ILike(`%${search}%`) });
        } else if (Object.keys(excludeClause).length > 0) {
            where.push(excludeClause);
        }

        const order: FindOptionsOrder<DbUser> =
            order_by && MAP_API_ORDER_BY_TO_DB[order_by]
                ? {
                      [MAP_API_ORDER_BY_TO_DB[order_by]]:
                          mapApiSortOrderToDbSortOrder(sort_order),
                  }
                : {};

        const [rows, total] = await this.repo.findAndCount({
            where: where.length ? where : undefined,
            order,
            skip: (page - 1) * page_size,
            take: page_size,
        });

        const data: ApiResourceSearchUser[] = rows.map((row) => {
            return {
                ...mapDbUserToApiUser(row),
                inherited_role: null,
            };
        });

        return paginatedResponse(data, total, page, page_size);
    }

    /**
     * Search users for permission assignment to one resource.
     * Direct members are excluded and matching users carry their inherited role.
     */
    async searchScoped(
        search: string,
        page: number,
        pageSize: number,
        resourceType: 'group' | 'form',
        resourceId: string
    ): Promise<ApiResourceSearchResponse> {
        const term = search.trim();
        if (term.length < 2) {
            throw new ORPCError('BAD_REQUEST', {
                message: 'Search term must contain at least 2 characters.',
            });
        }

        const scope = await this._resolveResourceScope(resourceType, resourceId);
        const permissionService = new PermissionService(this.dataSource);
        const existingUserIds =
            await permissionService.getDirectPermissionUserIds(
                scope.type,
                scope.id
            );

        const excludeClause: FindOptionsWhere<DbUser> =
            existingUserIds.length > 0
                ? { id: Not(In(existingUserIds)) }
                : {};
        const where: FindOptionsWhere<DbUser>[] = [
            { ...excludeClause, name: ILike(`%${term}%`) },
            { ...excludeClause, email: ILike(`%${term}%`) },
        ];

        const [rows, total] = await this.repo.findAndCount({
            where,
            order: { name: 'ASC' },
            skip: (page - 1) * pageSize,
            take: pageSize,
        });

        const data: ApiResourceSearchUser[] = rows.map((row) => ({
            ...mapDbUserToApiUser(row),
            inherited_role: null,
        }));
        if (data.length > 0) {
            const inherited =
                await permissionService.fetchInheritedRolesForUsers(
                    rows.map((row) => row.id),
                    scope.type,
                    scope.id
                );
            for (const user of data) {
                user.inherited_role = inherited.get(user.id) ?? null;
            }
        }

        return paginatedResponse(data, total, page, pageSize);
    }

    /**
     * Resolve a group or form id-or-path to a numeric resource id.
     * Throws NOT_FOUND when unresolvable.
     */
    private async _resolveResourceScope(
        type: 'group' | 'form',
        idOrPath: string
    ): Promise<{ type: 'group' | 'form'; id: number }> {
        if (/^\d+$/.test(idOrPath)) {
            return { type, id: parseInt(idOrPath, 10) };
        }
        if (type === 'group') {
            const group = await new GroupService(this.dataSource).getByIdOrSlug(
                idOrPath
            );
            return { type, id: group.id };
        }
        const form = await new FormService(this.dataSource).getByIdOrSlug(
            idOrPath
        );
        return { type, id: form.id };
    }
}
