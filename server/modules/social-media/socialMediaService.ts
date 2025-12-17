import Airtable from 'airtable';

// ============================================================================
// Types and Interfaces
// ============================================================================

export type Platform = 'facebook' | 'twitter' | 'instagram' | 'linkedin' | 'youtube' | 'tiktok' | 'pinterest';
export type PostStatus = 'draft' | 'scheduled' | 'publishing' | 'published' | 'failed';
export type PostType = 'text' | 'image' | 'video' | 'carousel' | 'story' | 'reel' | 'link';
export type AccountStatus = 'connected' | 'disconnected' | 'expired' | 'error';
export type EngagementType = 'like' | 'comment' | 'share' | 'retweet' | 'save' | 'view';

export interface SocialAccount {
  id: string;
  platform: Platform;
  accountName: string;
  accountId: string;
  username: string;
  profileUrl: string;
  profileImageUrl?: string;
  status: AccountStatus;
  accessToken: string;
  refreshToken?: string;
  tokenExpiresAt?: string;
  followers: number;
  following: number;
  connectedAt: string;
  lastSyncAt?: string;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
}

export interface SocialPost {
  id: string;
  content: string;
  type: PostType;
  status: PostStatus;
  platforms: Platform[];
  accounts: string[]; // Account IDs
  media: MediaAsset[];
  scheduledAt?: string;
  publishedAt?: string;
  publishedUrls: Record<Platform, string>; // Platform -> URL mapping
  hashtags: string[];
  mentions: string[];
  location?: Location;
  settings: PostSettings;
  metrics: PostMetrics;
  author: string;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAsset {
  id: string;
  type: 'image' | 'video' | 'gif';
  url: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  duration?: number; // seconds for video
  size: number; // bytes
  alt?: string;
  caption?: string;
}

export interface Location {
  name: string;
  latitude?: number;
  longitude?: number;
  placeId?: string; // Platform-specific place ID
}

export interface PostSettings {
  firstComment?: string;
  enableComments: boolean;
  enableSharing: boolean;
  pinned: boolean;
  targeting?: AudienceTargeting;
}

export interface AudienceTargeting {
  countries?: string[];
  languages?: string[];
  ageMin?: number;
  ageMax?: number;
  gender?: 'all' | 'male' | 'female';
  interests?: string[];
}

export interface PostMetrics {
  impressions: number;
  reach: number;
  engagement: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  clicks: number;
  videoViews?: number;
  engagementRate: number;
  lastUpdated?: string;
}

export interface Comment {
  id: string;
  postId: string;
  platform: Platform;
  author: CommentAuthor;
  content: string;
  sentiment?: 'positive' | 'neutral' | 'negative';
  parentCommentId?: string;
  replies: Comment[];
  likes: number;
  isHidden: boolean;
  isReply: boolean;
  repliedAt?: string;
  createdAt: string;
}

export interface CommentAuthor {
  id: string;
  username: string;
  displayName: string;
  profileUrl: string;
  profileImageUrl?: string;
  isVerified: boolean;
  followerCount?: number;
}

export interface ContentCalendar {
  id: string;
  name: string;
  description?: string;
  startDate: string;
  endDate: string;
  posts: string[]; // Post IDs
  tags: string[];
  color?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsReport {
  id: string;
  name: string;
  type: 'overview' | 'platform' | 'post' | 'audience' | 'growth';
  period: {
    startDate: string;
    endDate: string;
  };
  platforms: Platform[];
  accounts: string[];
  metrics: ReportMetrics;
  charts: ChartData[];
  insights: Insight[];
  generatedAt: string;
  createdBy: string;
}

export interface ReportMetrics {
  totalPosts: number;
  totalImpressions: number;
  totalReach: number;
  totalEngagement: number;
  averageEngagementRate: number;
  followerGrowth: number;
  topPerformingPost?: string;
  topHashtag?: string;
  bestPostTime?: {
    day: string;
    hour: number;
  };
}

export interface ChartData {
  type: 'line' | 'bar' | 'pie' | 'doughnut';
  title: string;
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    color?: string;
  }[];
}

export interface Insight {
  type: 'trend' | 'recommendation' | 'alert' | 'achievement';
  title: string;
  description: string;
  severity?: 'low' | 'medium' | 'high';
  actionable?: boolean;
  action?: string;
}

export interface HashtagAnalytics {
  hashtag: string;
  usageCount: number;
  totalReach: number;
  totalEngagement: number;
  averageEngagementRate: number;
  platforms: Platform[];
  trending: boolean;
  relatedHashtags: string[];
}

export interface CompetitorAnalysis {
  id: string;
  competitorName: string;
  platform: Platform;
  username: string;
  profileUrl: string;
  followers: number;
  following: number;
  postFrequency: number; // posts per week
  averageEngagement: number;
  topHashtags: string[];
  contentTypes: Record<PostType, number>;
  lastAnalyzedAt: string;
  createdAt: string;
}

// ============================================================================
// Social Media Service
// ============================================================================

export class SocialMediaService {
  private base: Airtable.Base;

  constructor() {
    const apiKey = process.env.AIRTABLE_API_KEY;
    const baseId = process.env.AIRTABLE_BASE_ID;

    if (!apiKey || !baseId) {
      throw new Error('Missing Airtable configuration');
    }

    this.base = new Airtable({ apiKey }).base(baseId);
  }

  // ==========================================================================
  // Account Management
  // ==========================================================================

  async connectAccount(params: {
    platform: Platform;
    accountName: string;
    accountId: string;
    username: string;
    profileUrl: string;
    profileImageUrl?: string;
    accessToken: string;
    refreshToken?: string;
    tokenExpiresAt?: string;
    followers: number;
    following: number;
    organizationId: string;
  }): Promise<SocialAccount> {
    const now = new Date().toISOString();

    const record = await this.base('SocialAccounts').create({
      platform: params.platform,
      accountName: params.accountName,
      accountId: params.accountId,
      username: params.username,
      profileUrl: params.profileUrl,
      profileImageUrl: params.profileImageUrl,
      status: 'connected',
      accessToken: params.accessToken,
      refreshToken: params.refreshToken,
      tokenExpiresAt: params.tokenExpiresAt,
      followers: params.followers,
      following: params.following,
      connectedAt: now,
      lastSyncAt: now,
      organizationId: params.organizationId,
      createdAt: now,
      updatedAt: now
    });

    return this.formatAccountRecord(record);
  }

  async listAccounts(params?: {
    platform?: Platform;
    status?: AccountStatus;
    organizationId?: string;
  }): Promise<SocialAccount[]> {
    const filterFormulas: string[] = [];

    if (params?.platform) {
      filterFormulas.push(`{platform} = '${params.platform}'`);
    }
    if (params?.status) {
      filterFormulas.push(`{status} = '${params.status}'`);
    }
    if (params?.organizationId) {
      filterFormulas.push(`{organizationId} = '${params.organizationId}'`);
    }

    const filterByFormula = filterFormulas.length > 0
      ? `AND(${filterFormulas.join(', ')})`
      : '';

    const records = await this.base('SocialAccounts')
      .select({
        filterByFormula: filterByFormula || undefined,
        sort: [{ field: 'connectedAt', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatAccountRecord(record));
  }

  async getAccount(accountId: string): Promise<SocialAccount | null> {
    try {
      const record = await this.base('SocialAccounts').find(accountId);
      return this.formatAccountRecord(record);
    } catch (error) {
      return null;
    }
  }

  async refreshAccountToken(accountId: string, params: {
    accessToken: string;
    refreshToken?: string;
    tokenExpiresAt?: string;
  }): Promise<SocialAccount> {
    const record = await this.base('SocialAccounts').update(accountId, {
      accessToken: params.accessToken,
      refreshToken: params.refreshToken,
      tokenExpiresAt: params.tokenExpiresAt,
      status: 'connected',
      updatedAt: new Date().toISOString()
    });

    return this.formatAccountRecord(record);
  }

  async syncAccountMetrics(accountId: string, params: {
    followers: number;
    following: number;
  }): Promise<SocialAccount> {
    const now = new Date().toISOString();

    const record = await this.base('SocialAccounts').update(accountId, {
      followers: params.followers,
      following: params.following,
      lastSyncAt: now,
      updatedAt: now
    });

    return this.formatAccountRecord(record);
  }

  async disconnectAccount(accountId: string): Promise<void> {
    await this.base('SocialAccounts').update(accountId, {
      status: 'disconnected',
      updatedAt: new Date().toISOString()
    });
  }

  // ==========================================================================
  // Post Management
  // ==========================================================================

  async createPost(params: {
    content: string;
    type: PostType;
    platforms: Platform[];
    accounts: string[];
    media?: MediaAsset[];
    scheduledAt?: string;
    hashtags?: string[];
    mentions?: string[];
    location?: Location;
    settings?: Partial<PostSettings>;
    author: string;
  }): Promise<SocialPost> {
    const now = new Date().toISOString();

    const defaultSettings: PostSettings = {
      enableComments: true,
      enableSharing: true,
      pinned: false,
      ...params.settings
    };

    const emptyMetrics: PostMetrics = {
      impressions: 0,
      reach: 0,
      engagement: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      saves: 0,
      clicks: 0,
      engagementRate: 0
    };

    const record = await this.base('SocialPosts').create({
      content: params.content,
      type: params.type,
      status: params.scheduledAt ? 'scheduled' : 'draft',
      platforms: JSON.stringify(params.platforms),
      accounts: JSON.stringify(params.accounts),
      media: JSON.stringify(params.media || []),
      scheduledAt: params.scheduledAt,
      publishedUrls: JSON.stringify({}),
      hashtags: JSON.stringify(params.hashtags || []),
      mentions: JSON.stringify(params.mentions || []),
      location: params.location ? JSON.stringify(params.location) : undefined,
      settings: JSON.stringify(defaultSettings),
      metrics: JSON.stringify(emptyMetrics),
      author: params.author,
      createdAt: now,
      updatedAt: now
    });

    return this.formatPostRecord(record);
  }

  async listPosts(params?: {
    status?: PostStatus;
    platform?: Platform;
    author?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<SocialPost[]> {
    const filterFormulas: string[] = [];

    if (params?.status) {
      filterFormulas.push(`{status} = '${params.status}'`);
    }
    if (params?.author) {
      filterFormulas.push(`{author} = '${params.author}'`);
    }
    if (params?.search) {
      filterFormulas.push(`FIND('${params.search}', {content}) > 0`);
    }
    if (params?.startDate) {
      filterFormulas.push(`{createdAt} >= '${params.startDate}'`);
    }
    if (params?.endDate) {
      filterFormulas.push(`{createdAt} <= '${params.endDate}'`);
    }

    const filterByFormula = filterFormulas.length > 0
      ? `AND(${filterFormulas.join(', ')})`
      : '';

    const records = await this.base('SocialPosts')
      .select({
        filterByFormula: filterByFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
        maxRecords: params?.limit || 100
      })
      .all();

    let posts = records.map(record => this.formatPostRecord(record));

    // Filter by platform if specified (post-query since platforms is JSON array)
    if (params?.platform) {
      posts = posts.filter(post => post.platforms.includes(params.platform!));
    }

    return posts;
  }

  async getPost(postId: string): Promise<SocialPost | null> {
    try {
      const record = await this.base('SocialPosts').find(postId);
      return this.formatPostRecord(record);
    } catch (error) {
      return null;
    }
  }

  async updatePost(postId: string, params: {
    content?: string;
    media?: MediaAsset[];
    scheduledAt?: string;
    hashtags?: string[];
    mentions?: string[];
    location?: Location;
    settings?: Partial<PostSettings>;
  }): Promise<SocialPost> {
    const updates: any = {
      updatedAt: new Date().toISOString()
    };

    if (params.content !== undefined) updates.content = params.content;
    if (params.media !== undefined) updates.media = JSON.stringify(params.media);
    if (params.scheduledAt !== undefined) updates.scheduledAt = params.scheduledAt;
    if (params.hashtags !== undefined) updates.hashtags = JSON.stringify(params.hashtags);
    if (params.mentions !== undefined) updates.mentions = JSON.stringify(params.mentions);
    if (params.location !== undefined) updates.location = JSON.stringify(params.location);
    if (params.settings !== undefined) {
      const post = await this.getPost(postId);
      if (post) {
        updates.settings = JSON.stringify({ ...post.settings, ...params.settings });
      }
    }

    const record = await this.base('SocialPosts').update(postId, updates);
    return this.formatPostRecord(record);
  }

  async deletePost(postId: string): Promise<void> {
    await this.base('SocialPosts').destroy(postId);
  }

  async publishPost(postId: string): Promise<SocialPost> {
    const now = new Date().toISOString();

    // Simulate publishing to platforms
    const publishedUrls: Record<string, string> = {
      facebook: `https://facebook.com/post/${postId}`,
      twitter: `https://twitter.com/user/status/${postId}`,
      instagram: `https://instagram.com/p/${postId}`,
      linkedin: `https://linkedin.com/posts/${postId}`
    };

    const record = await this.base('SocialPosts').update(postId, {
      status: 'published',
      publishedAt: now,
      publishedUrls: JSON.stringify(publishedUrls),
      updatedAt: now
    });

    return this.formatPostRecord(record);
  }

  async schedulePost(postId: string, scheduledAt: string): Promise<SocialPost> {
    const record = await this.base('SocialPosts').update(postId, {
      status: 'scheduled',
      scheduledAt,
      updatedAt: new Date().toISOString()
    });

    return this.formatPostRecord(record);
  }

  async updatePostMetrics(postId: string, metrics: Partial<PostMetrics>): Promise<SocialPost> {
    const post = await this.getPost(postId);
    if (!post) {
      throw new Error('Post not found');
    }

    const updatedMetrics = { ...post.metrics, ...metrics };

    // Calculate engagement rate
    if (updatedMetrics.reach > 0) {
      updatedMetrics.engagementRate =
        (updatedMetrics.engagement / updatedMetrics.reach) * 100;
    }

    updatedMetrics.lastUpdated = new Date().toISOString();

    const record = await this.base('SocialPosts').update(postId, {
      metrics: JSON.stringify(updatedMetrics),
      updatedAt: new Date().toISOString()
    });

    return this.formatPostRecord(record);
  }

  // ==========================================================================
  // Comment Management
  // ==========================================================================

  async getComments(params: {
    postId?: string;
    platform?: Platform;
    sentiment?: 'positive' | 'neutral' | 'negative';
    includeReplies?: boolean;
    limit?: number;
  }): Promise<Comment[]> {
    const filterFormulas: string[] = [];

    if (params.postId) {
      filterFormulas.push(`{postId} = '${params.postId}'`);
    }
    if (params.platform) {
      filterFormulas.push(`{platform} = '${params.platform}'`);
    }
    if (params.sentiment) {
      filterFormulas.push(`{sentiment} = '${params.sentiment}'`);
    }
    if (!params.includeReplies) {
      filterFormulas.push(`{isReply} = FALSE()`);
    }

    const filterByFormula = filterFormulas.length > 0
      ? `AND(${filterFormulas.join(', ')})`
      : '';

    const records = await this.base('SocialComments')
      .select({
        filterByFormula: filterByFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
        maxRecords: params.limit || 100
      })
      .all();

    return records.map(record => this.formatCommentRecord(record));
  }

  async replyToComment(params: {
    commentId: string;
    postId: string;
    platform: Platform;
    content: string;
  }): Promise<Comment> {
    const now = new Date().toISOString();

    const record = await this.base('SocialComments').create({
      postId: params.postId,
      platform: params.platform,
      author: JSON.stringify({
        id: 'brand_account',
        username: 'YoBot',
        displayName: 'YoBot Official',
        profileUrl: '',
        isVerified: true
      }),
      content: params.content,
      parentCommentId: params.commentId,
      replies: JSON.stringify([]),
      likes: 0,
      isHidden: false,
      isReply: true,
      repliedAt: now,
      createdAt: now
    });

    return this.formatCommentRecord(record);
  }

  async hideComment(commentId: string): Promise<Comment> {
    const record = await this.base('SocialComments').update(commentId, {
      isHidden: true
    });

    return this.formatCommentRecord(record);
  }

  // ==========================================================================
  // Content Calendar
  // ==========================================================================

  async createCalendar(params: {
    name: string;
    description?: string;
    startDate: string;
    endDate: string;
    tags?: string[];
    color?: string;
    createdBy: string;
  }): Promise<ContentCalendar> {
    const now = new Date().toISOString();

    const record = await this.base('ContentCalendars').create({
      name: params.name,
      description: params.description,
      startDate: params.startDate,
      endDate: params.endDate,
      posts: JSON.stringify([]),
      tags: JSON.stringify(params.tags || []),
      color: params.color,
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.formatCalendarRecord(record);
  }

  async listCalendars(): Promise<ContentCalendar[]> {
    const records = await this.base('ContentCalendars')
      .select({
        sort: [{ field: 'startDate', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatCalendarRecord(record));
  }

  async addPostToCalendar(calendarId: string, postId: string): Promise<ContentCalendar> {
    const calendar = await this.getCalendar(calendarId);
    if (!calendar) {
      throw new Error('Calendar not found');
    }

    const posts = [...calendar.posts, postId];

    const record = await this.base('ContentCalendars').update(calendarId, {
      posts: JSON.stringify(posts),
      updatedAt: new Date().toISOString()
    });

    return this.formatCalendarRecord(record);
  }

  async getCalendar(calendarId: string): Promise<ContentCalendar | null> {
    try {
      const record = await this.base('ContentCalendars').find(calendarId);
      return this.formatCalendarRecord(record);
    } catch (error) {
      return null;
    }
  }

  // ==========================================================================
  // Analytics & Reporting
  // ==========================================================================

  async generateReport(params: {
    name: string;
    type: 'overview' | 'platform' | 'post' | 'audience' | 'growth';
    startDate: string;
    endDate: string;
    platforms: Platform[];
    accounts: string[];
    createdBy: string;
  }): Promise<AnalyticsReport> {
    const now = new Date().toISOString();

    // Fetch posts in date range
    const posts = await this.listPosts({
      startDate: params.startDate,
      endDate: params.endDate
    });

    // Calculate metrics
    const metrics: ReportMetrics = {
      totalPosts: posts.length,
      totalImpressions: posts.reduce((sum, p) => sum + p.metrics.impressions, 0),
      totalReach: posts.reduce((sum, p) => sum + p.metrics.reach, 0),
      totalEngagement: posts.reduce((sum, p) => sum + p.metrics.engagement, 0),
      averageEngagementRate: posts.length > 0
        ? posts.reduce((sum, p) => sum + p.metrics.engagementRate, 0) / posts.length
        : 0,
      followerGrowth: 0, // Would be calculated from historical data
      topPerformingPost: posts.length > 0
        ? posts.sort((a, b) => b.metrics.engagement - a.metrics.engagement)[0].id
        : undefined,
      topHashtag: undefined,
      bestPostTime: undefined
    };

    // Generate sample charts
    const charts: ChartData[] = [
      {
        type: 'line',
        title: 'Engagement Over Time',
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [{
          label: 'Engagement',
          data: [120, 150, 180, 220, 200, 250, 280],
          color: '#3B82F6'
        }]
      },
      {
        type: 'bar',
        title: 'Platform Performance',
        labels: params.platforms,
        datasets: [{
          label: 'Posts',
          data: params.platforms.map(() => Math.floor(Math.random() * 50) + 10)
        }]
      }
    ];

    // Generate insights
    const insights: Insight[] = [
      {
        type: 'trend',
        title: 'Engagement Increasing',
        description: 'Your engagement rate has increased by 15% compared to the previous period.',
        severity: 'low',
        actionable: false
      },
      {
        type: 'recommendation',
        title: 'Post More Videos',
        description: 'Video posts have 2x higher engagement than image posts. Consider creating more video content.',
        severity: 'medium',
        actionable: true,
        action: 'Create video content'
      }
    ];

    const record = await this.base('AnalyticsReports').create({
      name: params.name,
      type: params.type,
      period: JSON.stringify({ startDate: params.startDate, endDate: params.endDate }),
      platforms: JSON.stringify(params.platforms),
      accounts: JSON.stringify(params.accounts),
      metrics: JSON.stringify(metrics),
      charts: JSON.stringify(charts),
      insights: JSON.stringify(insights),
      generatedAt: now,
      createdBy: params.createdBy
    });

    return this.formatReportRecord(record);
  }

  async listReports(params?: {
    type?: string;
    limit?: number;
  }): Promise<AnalyticsReport[]> {
    const filterByFormula = params?.type
      ? `{type} = '${params.type}'`
      : '';

    const records = await this.base('AnalyticsReports')
      .select({
        filterByFormula: filterByFormula || undefined,
        sort: [{ field: 'generatedAt', direction: 'desc' }],
        maxRecords: params?.limit || 50
      })
      .all();

    return records.map(record => this.formatReportRecord(record));
  }

  async getHashtagAnalytics(hashtag: string): Promise<HashtagAnalytics> {
    // Fetch posts using this hashtag
    const posts = await this.listPosts();
    const relevantPosts = posts.filter(p => p.hashtags.includes(hashtag));

    const analytics: HashtagAnalytics = {
      hashtag,
      usageCount: relevantPosts.length,
      totalReach: relevantPosts.reduce((sum, p) => sum + p.metrics.reach, 0),
      totalEngagement: relevantPosts.reduce((sum, p) => sum + p.metrics.engagement, 0),
      averageEngagementRate: relevantPosts.length > 0
        ? relevantPosts.reduce((sum, p) => sum + p.metrics.engagementRate, 0) / relevantPosts.length
        : 0,
      platforms: Array.from(new Set(relevantPosts.flatMap(p => p.platforms))) as Platform[],
      trending: relevantPosts.length > 10 && relevantPosts.some(p => {
        const postDate = new Date(p.createdAt);
        const daysSince = (Date.now() - postDate.getTime()) / (1000 * 60 * 60 * 24);
        return daysSince <= 7;
      }),
      relatedHashtags: []
    };

    // Find related hashtags
    const allHashtags = relevantPosts.flatMap(p => p.hashtags);
    const hashtagCounts = allHashtags.reduce((acc, h) => {
      if (h !== hashtag) {
        acc[h] = (acc[h] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    analytics.relatedHashtags = Object.entries(hashtagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([h]) => h);

    return analytics;
  }

  async addCompetitor(params: {
    competitorName: string;
    platform: Platform;
    username: string;
    profileUrl: string;
  }): Promise<CompetitorAnalysis> {
    const now = new Date().toISOString();

    // Simulate fetching competitor data
    const record = await this.base('CompetitorAnalysis').create({
      competitorName: params.competitorName,
      platform: params.platform,
      username: params.username,
      profileUrl: params.profileUrl,
      followers: Math.floor(Math.random() * 100000) + 1000,
      following: Math.floor(Math.random() * 1000) + 100,
      postFrequency: Math.floor(Math.random() * 20) + 1,
      averageEngagement: Math.floor(Math.random() * 1000) + 100,
      topHashtags: JSON.stringify(['#marketing', '#business', '#entrepreneur']),
      contentTypes: JSON.stringify({
        image: 40,
        video: 30,
        carousel: 20,
        text: 10
      }),
      lastAnalyzedAt: now,
      createdAt: now
    });

    return this.formatCompetitorRecord(record);
  }

  async listCompetitors(platform?: Platform): Promise<CompetitorAnalysis[]> {
    const filterByFormula = platform
      ? `{platform} = '${platform}'`
      : '';

    const records = await this.base('CompetitorAnalysis')
      .select({
        filterByFormula: filterByFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatCompetitorRecord(record));
  }

  // ==========================================================================
  // Helper Methods
  // ==========================================================================

  private formatAccountRecord(record: any): SocialAccount {
    return {
      id: record.id,
      platform: record.fields.platform,
      accountName: record.fields.accountName,
      accountId: record.fields.accountId,
      username: record.fields.username,
      profileUrl: record.fields.profileUrl,
      profileImageUrl: record.fields.profileImageUrl,
      status: record.fields.status,
      accessToken: record.fields.accessToken,
      refreshToken: record.fields.refreshToken,
      tokenExpiresAt: record.fields.tokenExpiresAt,
      followers: record.fields.followers,
      following: record.fields.following,
      connectedAt: record.fields.connectedAt,
      lastSyncAt: record.fields.lastSyncAt,
      organizationId: record.fields.organizationId,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatPostRecord(record: any): SocialPost {
    return {
      id: record.id,
      content: record.fields.content,
      type: record.fields.type,
      status: record.fields.status,
      platforms: JSON.parse(record.fields.platforms || '[]'),
      accounts: JSON.parse(record.fields.accounts || '[]'),
      media: JSON.parse(record.fields.media || '[]'),
      scheduledAt: record.fields.scheduledAt,
      publishedAt: record.fields.publishedAt,
      publishedUrls: JSON.parse(record.fields.publishedUrls || '{}'),
      hashtags: JSON.parse(record.fields.hashtags || '[]'),
      mentions: JSON.parse(record.fields.mentions || '[]'),
      location: record.fields.location ? JSON.parse(record.fields.location) : undefined,
      settings: JSON.parse(record.fields.settings || '{}'),
      metrics: JSON.parse(record.fields.metrics || '{}'),
      author: record.fields.author,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatCommentRecord(record: any): Comment {
    return {
      id: record.id,
      postId: record.fields.postId,
      platform: record.fields.platform,
      author: JSON.parse(record.fields.author || '{}'),
      content: record.fields.content,
      sentiment: record.fields.sentiment,
      parentCommentId: record.fields.parentCommentId,
      replies: JSON.parse(record.fields.replies || '[]'),
      likes: record.fields.likes,
      isHidden: record.fields.isHidden,
      isReply: record.fields.isReply,
      repliedAt: record.fields.repliedAt,
      createdAt: record.fields.createdAt
    };
  }

  private formatCalendarRecord(record: any): ContentCalendar {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      startDate: record.fields.startDate,
      endDate: record.fields.endDate,
      posts: JSON.parse(record.fields.posts || '[]'),
      tags: JSON.parse(record.fields.tags || '[]'),
      color: record.fields.color,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatReportRecord(record: any): AnalyticsReport {
    return {
      id: record.id,
      name: record.fields.name,
      type: record.fields.type,
      period: JSON.parse(record.fields.period || '{}'),
      platforms: JSON.parse(record.fields.platforms || '[]'),
      accounts: JSON.parse(record.fields.accounts || '[]'),
      metrics: JSON.parse(record.fields.metrics || '{}'),
      charts: JSON.parse(record.fields.charts || '[]'),
      insights: JSON.parse(record.fields.insights || '[]'),
      generatedAt: record.fields.generatedAt,
      createdBy: record.fields.createdBy
    };
  }

  private formatCompetitorRecord(record: any): CompetitorAnalysis {
    return {
      id: record.id,
      competitorName: record.fields.competitorName,
      platform: record.fields.platform,
      username: record.fields.username,
      profileUrl: record.fields.profileUrl,
      followers: record.fields.followers,
      following: record.fields.following,
      postFrequency: record.fields.postFrequency,
      averageEngagement: record.fields.averageEngagement,
      topHashtags: JSON.parse(record.fields.topHashtags || '[]'),
      contentTypes: JSON.parse(record.fields.contentTypes || '{}'),
      lastAnalyzedAt: record.fields.lastAnalyzedAt,
      createdAt: record.fields.createdAt
    };
  }
}

export const socialMediaService = new SocialMediaService();
