import type { CampaignMember } from './campaign-member';
import { ForbiddenError, NotFoundError } from './errors';

export interface Policy<Row, Scope> {
  listScope(me: CampaignMember): Scope;
  canRead(me: CampaignMember, row: Row): boolean;
  canCreate(me: CampaignMember): boolean;
  canUpdate(me: CampaignMember, row: Row): boolean;
  canDelete(me: CampaignMember, row: Row): boolean;
}

export interface CrudRepository<Row, Create, Update, Filters, Scope> {
  findMany(campaignId: string, filters: Filters, scope: Scope): Promise<Row[]>;
  findById(campaignId: string, id: string): Promise<Row | null>;
  create(campaignId: string, data: Create): Promise<Row>;
  update(campaignId: string, id: string, data: Update): Promise<Row>;
  remove(campaignId: string, id: string): Promise<void>;
}

export interface CrudService<Row, Create, Update, Filters> {
  list(me: CampaignMember, filters: Filters): Promise<Row[]>;
  get(me: CampaignMember, id: string): Promise<Row>;
  create(me: CampaignMember, input: () => Create): Promise<Row>;
  update(me: CampaignMember, id: string, input: () => Update): Promise<Row>;
  remove(me: CampaignMember, id: string): Promise<void>;
}

export function makeCrudService<Row, Create, Update, Filters, Scope>(
  repository: CrudRepository<Row, Create, Update, Filters, Scope>,
  policy: Policy<Row, Scope>,
): CrudService<Row, Create, Update, Filters> {
  async function get(me: CampaignMember, id: string) {
    const row = await repository.findById(me.campaignId, id);
    if (!row || !policy.canRead(me, row)) throw new NotFoundError();
    return row;
  }

  return {
    list: (me, filters) => repository.findMany(me.campaignId, filters, policy.listScope(me)),

    get,

    async create(me, input) {
      if (!policy.canCreate(me)) throw new ForbiddenError();
      return repository.create(me.campaignId, input());
    },

    async update(me, id, input) {
      const row = await get(me, id);
      if (!policy.canUpdate(me, row)) throw new ForbiddenError();
      return repository.update(me.campaignId, id, input());
    },

    async remove(me, id) {
      const row = await get(me, id);
      if (!policy.canDelete(me, row)) throw new ForbiddenError();
      await repository.remove(me.campaignId, id);
    },
  };
}