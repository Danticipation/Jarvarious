import Airtable from 'airtable';

const airtableApiKey = process.env.AIRTABLE_API_KEY || '';
const commandCenterBaseId = process.env.COMMAND_CENTER_BASE_ID || '';

const base = new Airtable({ apiKey: airtableApiKey }).base(commandCenterBaseId);

// ============================================================================
// TYPES
// ============================================================================

export interface Team {
  teamId?: string;
  name: string;
  description?: string;
  teamType: 'sales' | 'support' | 'operations' | 'development' | 'management' | 'custom';
  status: 'active' | 'inactive';
  leaderId?: string;
  memberIds?: string[];
  settings?: TeamSettings;
  metadata?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
}

export interface TeamSettings {
  workingHours?: {
    timezone?: string;
    days?: string[];
    startTime?: string;
    endTime?: string;
  };
  notifications?: {
    email?: boolean;
    slack?: boolean;
    inApp?: boolean;
  };
  permissions?: {
    canCreateLeads?: boolean;
    canDeleteRecords?: boolean;
    canExportData?: boolean;
    canManageTeam?: boolean;
  };
}

export interface TeamMember {
  memberId?: string;
  teamId: string;
  userId: string;
  role: 'leader' | 'member' | 'viewer';
  joinedAt?: string;
  addedBy?: string;
}

export interface TeamStatistics {
  total: number;
  byType: Record<string, number>;
  byStatus: Record<string, number>;
  totalMembers: number;
  avgTeamSize: number;
  activeTeams: number;
  teamsWithLeaders: number;
}

// ============================================================================
// TEAM SERVICE
// ============================================================================

class TeamService {
  private teamsCache: Map<string, { data: Team; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  /**
   * Create team
   */
  async createTeam(team: Team): Promise<{ success: boolean; teamId?: string; error?: string }> {
    try {
      const now = new Date().toISOString();

      const record = await base('Teams').create([
        {
          fields: {
            name: team.name,
            description: team.description || '',
            team_type: team.teamType || 'custom',
            status: team.status || 'active',
            leader_id: team.leaderId || '',
            member_ids: JSON.stringify(team.memberIds || []),
            settings: JSON.stringify(team.settings || {}),
            metadata: JSON.stringify(team.metadata || {}),
            created_by: team.createdBy || 'system',
            created_at: now,
            updated_at: now
          }
        }
      ]);

      const teamId = record[0].id;
      console.log(`Team created: ${team.name}`);

      return { success: true, teamId };

    } catch (error) {
      console.error('Error creating team:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create team'
      };
    }
  }

  /**
   * Get team by ID
   */
  async getTeam(teamId: string): Promise<Team | null> {
    const cached = this.teamsCache.get(teamId);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    try {
      const record = await base('Teams').find(teamId);

      const team: Team = {
        teamId: record.id,
        name: record.get('name') as string,
        description: record.get('description') as string,
        teamType: record.get('team_type') as Team['teamType'],
        status: record.get('status') as Team['status'],
        leaderId: record.get('leader_id') as string,
        memberIds: record.get('member_ids') ? JSON.parse(record.get('member_ids') as string) : [],
        settings: record.get('settings') ? JSON.parse(record.get('settings') as string) : {},
        metadata: record.get('metadata') ? JSON.parse(record.get('metadata') as string) : {},
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string,
        createdBy: record.get('created_by') as string
      };

      this.teamsCache.set(teamId, { data: team, timestamp: Date.now() });
      return team;

    } catch (error) {
      console.error('Error fetching team:', error);
      return null;
    }
  }

  /**
   * List teams with filters
   */
  async listTeams(filters: {
    teamType?: string;
    status?: string;
    leaderId?: string;
    limit?: number;
  } = {}): Promise<Team[]> {
    try {
      const filterFormulas: string[] = [];

      if (filters.teamType) {
        filterFormulas.push(`{team_type} = '${filters.teamType}'`);
      }

      if (filters.status) {
        filterFormulas.push(`{status} = '${filters.status}'`);
      }

      if (filters.leaderId) {
        filterFormulas.push(`{leader_id} = '${filters.leaderId}'`);
      }

      const records = await base('Teams')
        .select({
          maxRecords: filters.limit || 100,
          filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
          sort: [{ field: 'created_at', direction: 'desc' }]
        })
        .all();

      const teams = records.map(record => ({
        teamId: record.id,
        name: record.get('name') as string,
        description: record.get('description') as string,
        teamType: record.get('team_type') as Team['teamType'],
        status: record.get('status') as Team['status'],
        leaderId: record.get('leader_id') as string,
        memberIds: record.get('member_ids') ? JSON.parse(record.get('member_ids') as string) : [],
        settings: record.get('settings') ? JSON.parse(record.get('settings') as string) : {},
        metadata: record.get('metadata') ? JSON.parse(record.get('metadata') as string) : {},
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string,
        createdBy: record.get('created_by') as string
      }));

      return teams;

    } catch (error) {
      console.error('Error listing teams:', error);
      return [];
    }
  }

  /**
   * Update team
   */
  async updateTeam(teamId: string, updates: Partial<Team>): Promise<{ success: boolean; error?: string }> {
    try {
      const fields: Record<string, any> = {
        updated_at: new Date().toISOString()
      };

      if (updates.name) fields.name = updates.name;
      if (updates.description !== undefined) fields.description = updates.description;
      if (updates.teamType) fields.team_type = updates.teamType;
      if (updates.status) fields.status = updates.status;
      if (updates.leaderId !== undefined) fields.leader_id = updates.leaderId;
      if (updates.memberIds !== undefined) fields.member_ids = JSON.stringify(updates.memberIds);
      if (updates.settings !== undefined) fields.settings = JSON.stringify(updates.settings);
      if (updates.metadata !== undefined) fields.metadata = JSON.stringify(updates.metadata);

      await base('Teams').update([{ id: teamId, fields }]);

      // Clear cache
      this.teamsCache.delete(teamId);

      console.log(`Team updated: ${teamId}`);
      return { success: true };

    } catch (error) {
      console.error('Error updating team:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update team'
      };
    }
  }

  /**
   * Delete team
   */
  async deleteTeam(teamId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await base('Teams').destroy([teamId]);
      this.teamsCache.delete(teamId);

      console.log(`Team deleted: ${teamId}`);
      return { success: true };

    } catch (error) {
      console.error('Error deleting team:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete team'
      };
    }
  }

  /**
   * Add member to team
   */
  async addMember(teamId: string, userId: string, role: TeamMember['role'] = 'member', addedBy?: string): Promise<{ success: boolean; memberId?: string; error?: string }> {
    try {
      // Get current team
      const team = await this.getTeam(teamId);
      if (!team) {
        return { success: false, error: 'Team not found' };
      }

      // Check if user is already a member
      if (team.memberIds && team.memberIds.includes(userId)) {
        return { success: false, error: 'User is already a team member' };
      }

      // Create team member record
      const now = new Date().toISOString();
      const record = await base('Team_Members').create([
        {
          fields: {
            team_id: teamId,
            user_id: userId,
            role,
            joined_at: now,
            added_by: addedBy || 'system'
          }
        }
      ]);

      const memberId = record[0].id;

      // Update team member list
      const updatedMemberIds = [...(team.memberIds || []), userId];
      await this.updateTeam(teamId, { memberIds: updatedMemberIds });

      console.log(`Member ${userId} added to team ${teamId}`);
      return { success: true, memberId };

    } catch (error) {
      console.error('Error adding team member:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add team member'
      };
    }
  }

  /**
   * Remove member from team
   */
  async removeMember(teamId: string, userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Get current team
      const team = await this.getTeam(teamId);
      if (!team) {
        return { success: false, error: 'Team not found' };
      }

      // Remove member from Airtable
      const records = await base('Team_Members')
        .select({
          filterByFormula: `AND({team_id} = '${teamId}', {user_id} = '${userId}')`,
          maxRecords: 1
        })
        .all();

      if (records.length > 0) {
        await base('Team_Members').destroy([records[0].id]);
      }

      // Update team member list
      const updatedMemberIds = (team.memberIds || []).filter(id => id !== userId);
      await this.updateTeam(teamId, { memberIds: updatedMemberIds });

      console.log(`Member ${userId} removed from team ${teamId}`);
      return { success: true };

    } catch (error) {
      console.error('Error removing team member:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to remove team member'
      };
    }
  }

  /**
   * Get team members
   */
  async getMembers(teamId: string): Promise<TeamMember[]> {
    try {
      const records = await base('Team_Members')
        .select({
          filterByFormula: `{team_id} = '${teamId}'`,
          sort: [{ field: 'joined_at', direction: 'asc' }]
        })
        .all();

      return records.map(record => ({
        memberId: record.id,
        teamId: record.get('team_id') as string,
        userId: record.get('user_id') as string,
        role: record.get('role') as TeamMember['role'],
        joinedAt: record.get('joined_at') as string,
        addedBy: record.get('added_by') as string
      }));

    } catch (error) {
      console.error('Error fetching team members:', error);
      return [];
    }
  }

  /**
   * Get user's teams
   */
  async getUserTeams(userId: string): Promise<Team[]> {
    try {
      // Get all team memberships for user
      const memberRecords = await base('Team_Members')
        .select({
          filterByFormula: `{user_id} = '${userId}'`
        })
        .all();

      const teamIds = memberRecords.map(record => record.get('team_id') as string);

      if (teamIds.length === 0) {
        return [];
      }

      // Fetch all teams
      const teams: Team[] = [];
      for (const teamId of teamIds) {
        const team = await this.getTeam(teamId);
        if (team) {
          teams.push(team);
        }
      }

      return teams;

    } catch (error) {
      console.error('Error fetching user teams:', error);
      return [];
    }
  }

  /**
   * Update member role
   */
  async updateMemberRole(teamId: string, userId: string, role: TeamMember['role']): Promise<{ success: boolean; error?: string }> {
    try {
      const records = await base('Team_Members')
        .select({
          filterByFormula: `AND({team_id} = '${teamId}', {user_id} = '${userId}')`,
          maxRecords: 1
        })
        .all();

      if (records.length === 0) {
        return { success: false, error: 'Team member not found' };
      }

      await base('Team_Members').update([
        {
          id: records[0].id,
          fields: { role }
        }
      ]);

      console.log(`Member ${userId} role updated to ${role} in team ${teamId}`);
      return { success: true };

    } catch (error) {
      console.error('Error updating member role:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update member role'
      };
    }
  }

  /**
   * Get team statistics
   */
  async getStatistics(): Promise<TeamStatistics> {
    try {
      const teams = await this.listTeams({ limit: 1000 });

      const byType: Record<string, number> = {};
      const byStatus: Record<string, number> = {};
      let totalMembers = 0;
      let teamsWithLeaders = 0;

      for (const team of teams) {
        byType[team.teamType] = (byType[team.teamType] || 0) + 1;
        byStatus[team.status] = (byStatus[team.status] || 0) + 1;

        if (team.memberIds) {
          totalMembers += team.memberIds.length;
        }

        if (team.leaderId) {
          teamsWithLeaders++;
        }
      }

      const activeTeams = teams.filter(t => t.status === 'active').length;
      const avgTeamSize = teams.length > 0 ? Math.round(totalMembers / teams.length) : 0;

      return {
        total: teams.length,
        byType,
        byStatus,
        totalMembers,
        avgTeamSize,
        activeTeams,
        teamsWithLeaders
      };

    } catch (error) {
      console.error('Error fetching team statistics:', error);
      return {
        total: 0,
        byType: {},
        byStatus: {},
        totalMembers: 0,
        avgTeamSize: 0,
        activeTeams: 0,
        teamsWithLeaders: 0
      };
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.teamsCache.clear();
    console.log('Teams cache cleared');
  }
}

export default new TeamService();
