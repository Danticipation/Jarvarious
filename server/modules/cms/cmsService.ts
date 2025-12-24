import Airtable from 'airtable';

// Initialize Airtable
const base = new Airtable({
  apiKey: process.env.AIRTABLE_API_KEY,
}).base(process.env.COMMAND_CENTER_BASE_ID!);

// ============================================================================
// Type Definitions
// ============================================================================

export interface ContentPage {
  id: string;
  title: string;
  slug: string;
  content: ContentBlock[];
  excerpt?: string;
  featuredImage?: string;
  template: string;
  status: PageStatus;
  publishedAt?: string;
  scheduledAt?: string;
  author: string;
  category?: string;
  tags: string[];
  seo: SEOMetadata;
  customFields: Record<string, any>;
  version: number;
  parent?: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type PageStatus = 'draft' | 'published' | 'scheduled' | 'archived';

export interface ContentBlock {
  id: string;
  type: BlockType;
  content: any;
  settings: Record<string, any>;
  order: number;
}

export type BlockType =
  | 'text'
  | 'heading'
  | 'image'
  | 'video'
  | 'gallery'
  | 'code'
  | 'quote'
  | 'list'
  | 'table'
  | 'embed'
  | 'button'
  | 'divider'
  | 'spacer'
  | 'columns';

export interface SEOMetadata {
  metaTitle?: string;
  metaDescription?: string;
  keywords: string[];
  ogImage?: string;
  ogTitle?: string;
  ogDescription?: string;
  twitterCard?: 'summary' | 'summary_large_image';
  canonicalUrl?: string;
  noIndex?: boolean;
  noFollow?: boolean;
}

export interface MediaAsset {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  alt?: string;
  caption?: string;
  folder?: string;
  tags: string[];
  uploadedBy: string;
  uploadedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  parent?: string;
  icon?: string;
  color?: string;
  sortOrder: number;
  createdAt: string;
}

export interface Menu {
  id: string;
  name: string;
  location: MenuLocation;
  items: MenuItem[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type MenuLocation = 'header' | 'footer' | 'sidebar' | 'custom';

export interface MenuItem {
  id: string;
  label: string;
  url?: string;
  pageId?: string;
  target: '_self' | '_blank';
  icon?: string;
  parent?: string;
  children?: MenuItem[];
  order: number;
}

export interface ContentRevision {
  id: string;
  pageId: string;
  version: number;
  content: ContentBlock[];
  author: string;
  changeDescription?: string;
  createdAt: string;
}

export interface ContentType {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  fields: ContentField[];
  templates: string[];
  isBuiltIn: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ContentField {
  id: string;
  name: string;
  key: string;
  type: FieldType;
  required: boolean;
  defaultValue?: any;
  validation?: FieldValidation;
  options?: any;
}

export type FieldType =
  | 'text'
  | 'textarea'
  | 'richtext'
  | 'number'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'select'
  | 'multiselect'
  | 'image'
  | 'file'
  | 'relation'
  | 'json';

export interface FieldValidation {
  min?: number;
  max?: number;
  pattern?: string;
  custom?: string;
}

export interface PublishSchedule {
  id: string;
  pageId: string;
  scheduledAt: string;
  action: 'publish' | 'unpublish' | 'archive';
  status: 'pending' | 'completed' | 'cancelled' | 'failed';
  completedAt?: string;
  error?: string;
  createdBy: string;
  createdAt: string;
}

// ============================================================================
// CMS Service
// ============================================================================

class CMSService {
  private base = base;

  // ==========================================================================
  // Content Page Management
  // ==========================================================================

  async createPage(params: {
    title: string;
    slug: string;
    content: ContentBlock[];
    excerpt?: string;
    featuredImage?: string;
    template: string;
    status: PageStatus;
    author: string;
    category?: string;
    tags?: string[];
    seo?: SEOMetadata;
    customFields?: Record<string, any>;
    parent?: string;
  }): Promise<ContentPage> {
    const now = new Date().toISOString();

    const record = await this.base('ContentPages').create({
      title: params.title,
      slug: params.slug,
      content: JSON.stringify(params.content),
      excerpt: params.excerpt,
      featuredImage: params.featuredImage,
      template: params.template,
      status: params.status,
      publishedAt: params.status === 'published' ? now : undefined,
      author: params.author,
      category: params.category,
      tags: params.tags || [],
      seo: JSON.stringify(params.seo || {}),
      customFields: JSON.stringify(params.customFields || {}),
      version: 1,
      parent: params.parent,
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    });

    // Create initial revision
    await this.createRevision({
      pageId: record.id,
      version: 1,
      content: params.content,
      author: params.author,
      changeDescription: 'Initial version',
    });

    return this.formatPageRecord(record);
  }

  async listPages(params?: {
    status?: PageStatus;
    category?: string;
    author?: string;
    search?: string;
    limit?: number;
  }): Promise<ContentPage[]> {
    const filters: string[] = [];
    if (params?.status) filters.push(`{status} = '${params.status}'`);
    if (params?.category) filters.push(`{category} = '${params.category}'`);
    if (params?.author) filters.push(`{author} = '${params.author}'`);
    if (params?.search) filters.push(`SEARCH('${params.search}', {title})`);

    const filterFormula = filters.length > 0 ? `AND(${filters.join(', ')})` : undefined;

    const records = await this.base('ContentPages')
      .select({
        filterByFormula,
        maxRecords: params?.limit || 100,
        sort: [{ field: 'updatedAt', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatPageRecord(record));
  }

  async getPage(pageId: string): Promise<ContentPage | null> {
    try {
      const record = await this.base('ContentPages').find(pageId);
      return this.formatPageRecord(record);
    } catch (error: any) {
      return null;
    }
  }

  async getPageBySlug(slug: string): Promise<ContentPage | null> {
    const records = await this.base('ContentPages')
      .select({
        filterByFormula: `{slug} = '${slug}'`,
        maxRecords: 1,
      })
      .all();

    return records.length > 0 ? this.formatPageRecord(records[0]) : null;
  }

  async updatePage(
    pageId: string,
    params: {
      title?: string;
      slug?: string;
      content?: ContentBlock[];
      excerpt?: string;
      featuredImage?: string;
      template?: string;
      status?: PageStatus;
      category?: string;
      tags?: string[];
      seo?: SEOMetadata;
      customFields?: Record<string, any>;
      author: string;
      changeDescription?: string;
    }
  ): Promise<ContentPage> {
    const page = await this.getPage(pageId);
    if (!page) throw new Error('Page not found');

    const newVersion = page.version + 1;
    const now = new Date().toISOString();

    const updateData: any = {
      version: newVersion,
      updatedAt: now,
    };

    if (params.title) updateData.title = params.title;
    if (params.slug) updateData.slug = params.slug;
    if (params.content) updateData.content = JSON.stringify(params.content);
    if (params.excerpt !== undefined) updateData.excerpt = params.excerpt;
    if (params.featuredImage !== undefined) updateData.featuredImage = params.featuredImage;
    if (params.template) updateData.template = params.template;
    if (params.status) {
      updateData.status = params.status;
      if (params.status === 'published' && !page.publishedAt) {
        updateData.publishedAt = now;
      }
    }
    if (params.category !== undefined) updateData.category = params.category;
    if (params.tags) updateData.tags = params.tags;
    if (params.seo) updateData.seo = JSON.stringify(params.seo);
    if (params.customFields) updateData.customFields = JSON.stringify(params.customFields);

    const record = await this.base('ContentPages').update(pageId, updateData);

    // Create revision
    await this.createRevision({
      pageId,
      version: newVersion,
      content: params.content || page.content,
      author: params.author,
      changeDescription: params.changeDescription,
    });

    return this.formatPageRecord(record);
  }

  async deletePage(pageId: string): Promise<void> {
    await this.base('ContentPages').destroy(pageId);
  }

  async publishPage(pageId: string): Promise<ContentPage> {
    const record = await this.base('ContentPages').update(pageId, {
      status: 'published',
      publishedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return this.formatPageRecord(record);
  }

  async unpublishPage(pageId: string): Promise<ContentPage> {
    const record = await this.base('ContentPages').update(pageId, {
      status: 'draft',
      updatedAt: new Date().toISOString(),
    });

    return this.formatPageRecord(record);
  }

  // ==========================================================================
  // Media Management
  // ==========================================================================

  async uploadMedia(params: {
    filename: string;
    originalName: string;
    mimeType: string;
    size: number;
    url: string;
    thumbnailUrl?: string;
    width?: number;
    height?: number;
    alt?: string;
    caption?: string;
    folder?: string;
    tags?: string[];
    uploadedBy: string;
  }): Promise<MediaAsset> {
    const record = await this.base('MediaAssets').create({
      filename: params.filename,
      originalName: params.originalName,
      mimeType: params.mimeType,
      size: params.size,
      url: params.url,
      thumbnailUrl: params.thumbnailUrl,
      width: params.width,
      height: params.height,
      alt: params.alt,
      caption: params.caption,
      folder: params.folder,
      tags: params.tags || [],
      uploadedBy: params.uploadedBy,
      uploadedAt: new Date().toISOString(),
    });

    return this.formatMediaRecord(record);
  }

  async listMedia(params?: {
    folder?: string;
    mimeType?: string;
    tags?: string[];
    search?: string;
    limit?: number;
  }): Promise<MediaAsset[]> {
    const filters: string[] = [];
    if (params?.folder) filters.push(`{folder} = '${params.folder}'`);
    if (params?.mimeType) filters.push(`{mimeType} = '${params.mimeType}'`);
    if (params?.search) filters.push(`SEARCH('${params.search}', {originalName})`);

    const filterFormula = filters.length > 0 ? `AND(${filters.join(', ')})` : undefined;

    const records = await this.base('MediaAssets')
      .select({
        filterByFormula,
        maxRecords: params?.limit || 100,
        sort: [{ field: 'uploadedAt', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatMediaRecord(record));
  }

  async deleteMedia(mediaId: string): Promise<void> {
    await this.base('MediaAssets').destroy(mediaId);
  }

  // ==========================================================================
  // Category Management
  // ==========================================================================

  async createCategory(params: {
    name: string;
    slug: string;
    description?: string;
    parent?: string;
    icon?: string;
    color?: string;
  }): Promise<Category> {
    const record = await this.base('Categories').create({
      name: params.name,
      slug: params.slug,
      description: params.description,
      parent: params.parent,
      icon: params.icon,
      color: params.color,
      sortOrder: 0,
      createdAt: new Date().toISOString(),
    });

    return this.formatCategoryRecord(record);
  }

  async listCategories(parent?: string): Promise<Category[]> {
    const filterFormula = parent ? `{parent} = '${parent}'` : '{parent} = BLANK()';

    const records = await this.base('Categories')
      .select({
        filterByFormula,
        sort: [{ field: 'sortOrder', direction: 'asc' }],
      })
      .all();

    return records.map(record => this.formatCategoryRecord(record));
  }

  async updateCategory(
    categoryId: string,
    params: {
      name?: string;
      description?: string;
      icon?: string;
      color?: string;
    }
  ): Promise<Category> {
    const record = await this.base('Categories').update(categoryId, params);
    return this.formatCategoryRecord(record);
  }

  async deleteCategory(categoryId: string): Promise<void> {
    await this.base('Categories').destroy(categoryId);
  }

  // ==========================================================================
  // Menu Management
  // ==========================================================================

  async createMenu(params: { name: string; location: MenuLocation; items: MenuItem[] }): Promise<Menu> {
    const now = new Date().toISOString();

    const record = await this.base('Menus').create({
      name: params.name,
      location: params.location,
      items: JSON.stringify(params.items),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatMenuRecord(record);
  }

  async getMenu(location: MenuLocation): Promise<Menu | null> {
    const records = await this.base('Menus')
      .select({
        filterByFormula: `AND({location} = '${location}', {isActive} = TRUE())`,
        maxRecords: 1,
      })
      .all();

    return records.length > 0 ? this.formatMenuRecord(records[0]) : null;
  }

  async updateMenu(
    menuId: string,
    params: {
      name?: string;
      items?: MenuItem[];
      isActive?: boolean;
    }
  ): Promise<Menu> {
    const updateData: any = {
      updatedAt: new Date().toISOString(),
    };

    if (params.name) updateData.name = params.name;
    if (params.items) updateData.items = JSON.stringify(params.items);
    if (params.isActive !== undefined) updateData.isActive = params.isActive;

    const record = await this.base('Menus').update(menuId, updateData);
    return this.formatMenuRecord(record);
  }

  // ==========================================================================
  // Content Revisions
  // ==========================================================================

  async createRevision(params: {
    pageId: string;
    version: number;
    content: ContentBlock[];
    author: string;
    changeDescription?: string;
  }): Promise<ContentRevision> {
    const record = await this.base('ContentRevisions').create({
      pageId: params.pageId,
      version: params.version,
      content: JSON.stringify(params.content),
      author: params.author,
      changeDescription: params.changeDescription,
      createdAt: new Date().toISOString(),
    });

    return this.formatRevisionRecord(record);
  }

  async listRevisions(pageId: string, limit: number = 20): Promise<ContentRevision[]> {
    const records = await this.base('ContentRevisions')
      .select({
        filterByFormula: `{pageId} = '${pageId}'`,
        maxRecords: limit,
        sort: [{ field: 'version', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatRevisionRecord(record));
  }

  async restoreRevision(pageId: string, version: number, author: string): Promise<ContentPage> {
    const revisions = await this.listRevisions(pageId);
    const revision = revisions.find(r => r.version === version);

    if (!revision) throw new Error('Revision not found');

    return await this.updatePage(pageId, {
      content: revision.content,
      author,
      changeDescription: `Restored from version ${version}`,
    });
  }

  // ==========================================================================
  // Content Types
  // ==========================================================================

  async createContentType(params: {
    name: string;
    slug: string;
    icon?: string;
    fields: ContentField[];
    templates?: string[];
  }): Promise<ContentType> {
    const now = new Date().toISOString();

    const record = await this.base('ContentTypes').create({
      name: params.name,
      slug: params.slug,
      icon: params.icon,
      fields: JSON.stringify(params.fields),
      templates: params.templates || [],
      isBuiltIn: false,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatContentTypeRecord(record);
  }

  async listContentTypes(): Promise<ContentType[]> {
    const records = await this.base('ContentTypes')
      .select({
        sort: [{ field: 'name', direction: 'asc' }],
      })
      .all();

    return records.map(record => this.formatContentTypeRecord(record));
  }

  // ==========================================================================
  // Publish Scheduling
  // ==========================================================================

  async schedulePublish(params: {
    pageId: string;
    scheduledAt: string;
    action: 'publish' | 'unpublish' | 'archive';
    createdBy: string;
  }): Promise<PublishSchedule> {
    const record = await this.base('PublishSchedules').create({
      pageId: params.pageId,
      scheduledAt: params.scheduledAt,
      action: params.action,
      status: 'pending',
      createdBy: params.createdBy,
      createdAt: new Date().toISOString(),
    });

    return this.formatPublishScheduleRecord(record);
  }

  async listScheduledPublishes(pageId?: string): Promise<PublishSchedule[]> {
    const filterFormula = pageId ? `AND({pageId} = '${pageId}', {status} = 'pending')` : `{status} = 'pending'`;

    const records = await this.base('PublishSchedules')
      .select({
        filterByFormula,
        sort: [{ field: 'scheduledAt', direction: 'asc' }],
      })
      .all();

    return records.map(record => this.formatPublishScheduleRecord(record));
  }

  async cancelScheduledPublish(scheduleId: string): Promise<void> {
    await this.base('PublishSchedules').update(scheduleId, {
      status: 'cancelled',
    });
  }

  // ==========================================================================
  // Helper Methods
  // ==========================================================================

  private formatPageRecord(record: any): ContentPage {
    return {
      id: record.id,
      title: record.fields.title,
      slug: record.fields.slug,
      content: JSON.parse(record.fields.content || '[]'),
      excerpt: record.fields.excerpt,
      featuredImage: record.fields.featuredImage,
      template: record.fields.template,
      status: record.fields.status,
      publishedAt: record.fields.publishedAt,
      scheduledAt: record.fields.scheduledAt,
      author: record.fields.author,
      category: record.fields.category,
      tags: record.fields.tags || [],
      seo: JSON.parse(record.fields.seo || '{}'),
      customFields: JSON.parse(record.fields.customFields || '{}'),
      version: record.fields.version,
      parent: record.fields.parent,
      sortOrder: record.fields.sortOrder || 0,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatMediaRecord(record: any): MediaAsset {
    return {
      id: record.id,
      filename: record.fields.filename,
      originalName: record.fields.originalName,
      mimeType: record.fields.mimeType,
      size: record.fields.size,
      url: record.fields.url,
      thumbnailUrl: record.fields.thumbnailUrl,
      width: record.fields.width,
      height: record.fields.height,
      alt: record.fields.alt,
      caption: record.fields.caption,
      folder: record.fields.folder,
      tags: record.fields.tags || [],
      uploadedBy: record.fields.uploadedBy,
      uploadedAt: record.fields.uploadedAt,
    };
  }

  private formatCategoryRecord(record: any): Category {
    return {
      id: record.id,
      name: record.fields.name,
      slug: record.fields.slug,
      description: record.fields.description,
      parent: record.fields.parent,
      icon: record.fields.icon,
      color: record.fields.color,
      sortOrder: record.fields.sortOrder || 0,
      createdAt: record.fields.createdAt,
    };
  }

  private formatMenuRecord(record: any): Menu {
    return {
      id: record.id,
      name: record.fields.name,
      location: record.fields.location,
      items: JSON.parse(record.fields.items || '[]'),
      isActive: record.fields.isActive,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatRevisionRecord(record: any): ContentRevision {
    return {
      id: record.id,
      pageId: record.fields.pageId,
      version: record.fields.version,
      content: JSON.parse(record.fields.content || '[]'),
      author: record.fields.author,
      changeDescription: record.fields.changeDescription,
      createdAt: record.fields.createdAt,
    };
  }

  private formatContentTypeRecord(record: any): ContentType {
    return {
      id: record.id,
      name: record.fields.name,
      slug: record.fields.slug,
      icon: record.fields.icon,
      fields: JSON.parse(record.fields.fields || '[]'),
      templates: record.fields.templates || [],
      isBuiltIn: record.fields.isBuiltIn || false,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatPublishScheduleRecord(record: any): PublishSchedule {
    return {
      id: record.id,
      pageId: record.fields.pageId,
      scheduledAt: record.fields.scheduledAt,
      action: record.fields.action,
      status: record.fields.status,
      completedAt: record.fields.completedAt,
      error: record.fields.error,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
    };
  }
}

export const cmsService = new CMSService();
