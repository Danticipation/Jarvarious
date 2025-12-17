import {
  COMMAND_CENTER_BASE_ID,
  TABLE_NAMES,
  tableUrl,
  getAirtableApiKey
} from '../../../shared/airtableConfig.js';

export interface ServicePackage {
  packageId: string;
  name: string;
  description: string;
  tier: 'starter' | 'professional' | 'enterprise' | 'custom';
  monthlyPrice: number;
  setupFee: number;
  features: string[];
  includedMinutes?: number;
  includedLeads?: number;
  includedUsers?: number;
  active: boolean;
  displayOrder: number;
}

export interface AddOn {
  addonId: string;
  name: string;
  description: string;
  category: 'voice' | 'leads' | 'users' | 'storage' | 'integration' | 'other';
  pricingModel: 'per_unit' | 'flat_rate' | 'tiered';
  unitPrice?: number;
  flatRate?: number;
  unit?: string; // e.g., "minute", "lead", "GB", "user"
  tiers?: PricingTier[];
  active: boolean;
}

export interface PricingTier {
  minQuantity: number;
  maxQuantity?: number;
  pricePerUnit: number;
}

export interface CustomPricingRule {
  ruleId: string;
  name: string;
  description: string;
  type: 'volume_discount' | 'package_bundle' | 'promotional' | 'enterprise';
  discountType: 'percentage' | 'fixed_amount';
  discountValue: number;
  conditions: PricingCondition[];
  validFrom?: string;
  validUntil?: string;
  active: boolean;
}

export interface PricingCondition {
  field: string;
  operator: 'equals' | 'greater_than' | 'less_than' | 'in_range';
  value: any;
}

export interface PricingCalculationRequest {
  packageId?: string;
  addons?: { addonId: string; quantity: number }[];
  customDiscounts?: string[]; // Rule IDs
  companySize?: number;
  contractLength?: number; // in months
}

export interface PricingCalculationResult {
  packageCost: number;
  addonsCost: number;
  subtotal: number;
  discounts: { name: string; amount: number }[];
  totalDiscount: number;
  setupFee: number;
  monthlyRecurring: number;
  firstMonthTotal: number;
  breakdown: {
    package?: { name: string; monthlyPrice: number; setupFee: number };
    addons: { name: string; quantity: number; unitPrice: number; total: number }[];
  };
}

class PricingService {
  private readonly PACKAGES_TABLE = 'tblServicePackages';
  private readonly ADDONS_TABLE = 'tblPricingAddOns';
  private readonly RULES_TABLE = 'tblPricingRules';

  // Cached pricing data (refresh every 5 minutes)
  private packagesCache: { data: ServicePackage[]; timestamp: number } | null = null;
  private addonsCache: { data: AddOn[]; timestamp: number } | null = null;
  private rulesCache: { data: CustomPricingRule[]; timestamp: number } | null = null;
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  /**
   * Get all active service packages
   */
  async getServicePackages(includeInactive = false): Promise<ServicePackage[]> {
    // Check cache
    if (this.packagesCache && Date.now() - this.packagesCache.timestamp < this.CACHE_TTL) {
      const packages = this.packagesCache.data;
      return includeInactive ? packages : packages.filter(p => p.active);
    }

    // Fetch from Airtable
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured, using default packages');
      return this.getDefaultPackages();
    }

    try {
      const response = await fetch(tableUrl(COMMAND_CENTER_BASE_ID, this.PACKAGES_TABLE), {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch service packages:', response.status);
        return this.getDefaultPackages();
      }

      const result = await response.json();
      const packages = result.records.map((record: any) => this.transformAirtableToPackage(record));

      // Update cache
      this.packagesCache = { data: packages, timestamp: Date.now() };

      return includeInactive ? packages : packages.filter(p => p.active);

    } catch (error) {
      console.error('Error fetching service packages:', error);
      return this.getDefaultPackages();
    }
  }

  /**
   * Get service package by ID
   */
  async getServicePackage(packageId: string): Promise<ServicePackage | null> {
    const packages = await this.getServicePackages(true);
    return packages.find(p => p.packageId === packageId) || null;
  }

  /**
   * Get all active add-ons
   */
  async getAddOns(category?: string, includeInactive = false): Promise<AddOn[]> {
    // Check cache
    if (this.addonsCache && Date.now() - this.addonsCache.timestamp < this.CACHE_TTL) {
      let addons = this.addonsCache.data;
      if (!includeInactive) addons = addons.filter(a => a.active);
      if (category) addons = addons.filter(a => a.category === category);
      return addons;
    }

    // Fetch from Airtable
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured, using default add-ons');
      return this.getDefaultAddOns();
    }

    try {
      const response = await fetch(tableUrl(COMMAND_CENTER_BASE_ID, this.ADDONS_TABLE), {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch add-ons:', response.status);
        return this.getDefaultAddOns();
      }

      const result = await response.json();
      const addons = result.records.map((record: any) => this.transformAirtableToAddOn(record));

      // Update cache
      this.addonsCache = { data: addons, timestamp: Date.now() };

      let filteredAddons = includeInactive ? addons : addons.filter(a => a.active);
      if (category) filteredAddons = filteredAddons.filter(a => a.category === category);

      return filteredAddons;

    } catch (error) {
      console.error('Error fetching add-ons:', error);
      return this.getDefaultAddOns();
    }
  }

  /**
   * Get add-on by ID
   */
  async getAddOn(addonId: string): Promise<AddOn | null> {
    const addons = await this.getAddOns(undefined, true);
    return addons.find(a => a.addonId === addonId) || null;
  }

  /**
   * Get active pricing rules
   */
  async getPricingRules(includeInactive = false): Promise<CustomPricingRule[]> {
    // Check cache
    if (this.rulesCache && Date.now() - this.rulesCache.timestamp < this.CACHE_TTL) {
      const rules = this.rulesCache.data;
      return includeInactive ? rules : rules.filter(r => r.active && this.isRuleValid(r));
    }

    // Fetch from Airtable
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured');
      return [];
    }

    try {
      const response = await fetch(tableUrl(COMMAND_CENTER_BASE_ID, this.RULES_TABLE), {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch pricing rules:', response.status);
        return [];
      }

      const result = await response.json();
      const rules = result.records.map((record: any) => this.transformAirtableToRule(record));

      // Update cache
      this.rulesCache = { data: rules, timestamp: Date.now() };

      return includeInactive ? rules : rules.filter(r => r.active && this.isRuleValid(r));

    } catch (error) {
      console.error('Error fetching pricing rules:', error);
      return [];
    }
  }

  /**
   * Calculate pricing based on package, add-ons, and discounts
   */
  async calculatePricing(request: PricingCalculationRequest): Promise<PricingCalculationResult> {
    let packageCost = 0;
    let setupFee = 0;
    let packageInfo: { name: string; monthlyPrice: number; setupFee: number } | undefined;

    // Calculate package cost
    if (request.packageId) {
      const pkg = await this.getServicePackage(request.packageId);
      if (pkg) {
        packageCost = pkg.monthlyPrice;
        setupFee = pkg.setupFee;
        packageInfo = {
          name: pkg.name,
          monthlyPrice: pkg.monthlyPrice,
          setupFee: pkg.setupFee
        };
      }
    }

    // Calculate add-ons cost
    let addonsCost = 0;
    const addonBreakdown: { name: string; quantity: number; unitPrice: number; total: number }[] = [];

    if (request.addons && request.addons.length > 0) {
      for (const addonRequest of request.addons) {
        const addon = await this.getAddOn(addonRequest.addonId);
        if (!addon || !addon.active) continue;

        const addonCost = this.calculateAddonCost(addon, addonRequest.quantity);
        addonsCost += addonCost;

        addonBreakdown.push({
          name: addon.name,
          quantity: addonRequest.quantity,
          unitPrice: addon.unitPrice || addon.flatRate || 0,
          total: addonCost
        });
      }
    }

    const subtotal = packageCost + addonsCost;

    // Calculate discounts
    const discounts: { name: string; amount: number }[] = [];
    const rules = await this.getPricingRules();

    // Apply contract length discount
    if (request.contractLength && request.contractLength >= 12) {
      const discount = subtotal * 0.10; // 10% for annual
      discounts.push({ name: '12-Month Contract Discount', amount: discount });
    } else if (request.contractLength && request.contractLength >= 24) {
      const discount = subtotal * 0.20; // 20% for 2-year
      discounts.push({ name: '24-Month Contract Discount', amount: discount });
    }

    // Apply custom discount rules
    if (request.customDiscounts && request.customDiscounts.length > 0) {
      for (const ruleId of request.customDiscounts) {
        const rule = rules.find(r => r.ruleId === ruleId);
        if (!rule) continue;

        const discountAmount = rule.discountType === 'percentage'
          ? subtotal * (rule.discountValue / 100)
          : rule.discountValue;

        discounts.push({ name: rule.name, amount: discountAmount });
      }
    }

    const totalDiscount = discounts.reduce((sum, d) => sum + d.amount, 0);
    const monthlyRecurring = subtotal - totalDiscount;
    const firstMonthTotal = monthlyRecurring + setupFee;

    return {
      packageCost,
      addonsCost,
      subtotal,
      discounts,
      totalDiscount,
      setupFee,
      monthlyRecurring,
      firstMonthTotal,
      breakdown: {
        package: packageInfo,
        addons: addonBreakdown
      }
    };
  }

  /**
   * Calculate cost for a specific add-on based on pricing model
   */
  private calculateAddonCost(addon: AddOn, quantity: number): number {
    if (addon.pricingModel === 'flat_rate') {
      return addon.flatRate || 0;
    }

    if (addon.pricingModel === 'per_unit') {
      return (addon.unitPrice || 0) * quantity;
    }

    if (addon.pricingModel === 'tiered' && addon.tiers) {
      // Find applicable tier
      const tier = addon.tiers.find(t =>
        quantity >= t.minQuantity && (!t.maxQuantity || quantity <= t.maxQuantity)
      );
      return tier ? tier.pricePerUnit * quantity : 0;
    }

    return 0;
  }

  /**
   * Check if pricing rule is currently valid
   */
  private isRuleValid(rule: CustomPricingRule): boolean {
    const now = new Date();

    if (rule.validFrom) {
      const validFrom = new Date(rule.validFrom);
      if (now < validFrom) return false;
    }

    if (rule.validUntil) {
      const validUntil = new Date(rule.validUntil);
      if (now > validUntil) return false;
    }

    return true;
  }

  /**
   * Clear pricing cache (useful after updates)
   */
  clearCache(): void {
    this.packagesCache = null;
    this.addonsCache = null;
    this.rulesCache = null;
  }

  /**
   * Helper: Transform Airtable record to ServicePackage
   */
  private transformAirtableToPackage(record: any): ServicePackage {
    const fields = record.fields;
    return {
      packageId: record.id,
      name: fields['Package Name'] || '',
      description: fields['Description'] || '',
      tier: fields['Tier'] || 'custom',
      monthlyPrice: fields['Monthly Price'] || 0,
      setupFee: fields['Setup Fee'] || 0,
      features: fields['Features'] ? JSON.parse(fields['Features']) : [],
      includedMinutes: fields['Included Minutes'],
      includedLeads: fields['Included Leads'],
      includedUsers: fields['Included Users'],
      active: fields['Active'] !== false,
      displayOrder: fields['Display Order'] || 999
    };
  }

  /**
   * Helper: Transform Airtable record to AddOn
   */
  private transformAirtableToAddOn(record: any): AddOn {
    const fields = record.fields;
    return {
      addonId: record.id,
      name: fields['Add-on Name'] || '',
      description: fields['Description'] || '',
      category: fields['Category'] || 'other',
      pricingModel: fields['Pricing Model'] || 'per_unit',
      unitPrice: fields['Unit Price'],
      flatRate: fields['Flat Rate'],
      unit: fields['Unit'],
      tiers: fields['Pricing Tiers'] ? JSON.parse(fields['Pricing Tiers']) : undefined,
      active: fields['Active'] !== false
    };
  }

  /**
   * Helper: Transform Airtable record to CustomPricingRule
   */
  private transformAirtableToRule(record: any): CustomPricingRule {
    const fields = record.fields;
    return {
      ruleId: record.id,
      name: fields['Rule Name'] || '',
      description: fields['Description'] || '',
      type: fields['Type'] || 'promotional',
      discountType: fields['Discount Type'] || 'percentage',
      discountValue: fields['Discount Value'] || 0,
      conditions: fields['Conditions'] ? JSON.parse(fields['Conditions']) : [],
      validFrom: fields['Valid From'],
      validUntil: fields['Valid Until'],
      active: fields['Active'] !== false
    };
  }

  /**
   * Default service packages (fallback when Airtable unavailable)
   */
  private getDefaultPackages(): ServicePackage[] {
    return [
      {
        packageId: 'pkg-starter',
        name: 'Starter Bot',
        description: 'AI Chatbot, SMS/Email Flows, Basic CRM Logging, Simple Integrations',
        tier: 'starter',
        monthlyPrice: 499,
        setupFee: 5000,
        features: [
          'AI Chatbot',
          'SMS/Email Flows',
          'Basic CRM Logging',
          'Simple Integrations'
        ],
        active: true,
        displayOrder: 1
      },
      {
        packageId: 'pkg-pro',
        name: 'Pro Bot',
        description: 'All Starter + VoiceBot, Calendar Tools, Smart Follow-Ups',
        tier: 'professional',
        monthlyPrice: 999,
        setupFee: 8500,
        features: [
          'All Starter features',
          'VoiceBot',
          'Calendar Tools',
          'Smart Follow-Ups'
        ],
        active: true,
        displayOrder: 2
      },
      {
        packageId: 'pkg-enterprise',
        name: 'Enterprise Bot',
        description: 'All Pro + Lead Scoring, Quoting Engine, Performance Dashboards, Multi-Platform Sync',
        tier: 'enterprise',
        monthlyPrice: 1499,
        setupFee: 12500,
        features: [
          'All Pro features',
          'Lead Scoring',
          'Quoting Engine',
          'Performance Dashboards',
          'Multi-Platform Sync'
        ],
        active: true,
        displayOrder: 3
      },
      {
        packageId: 'pkg-platinum',
        name: 'Platinum Bot',
        description: 'All Enterprise + Full White Label, Custom Analytics, Unlimited Workflows, Support Rep',
        tier: 'custom',
        monthlyPrice: 1999,
        setupFee: 25000,
        features: [
          'All Enterprise features',
          'Full White Label',
          'Custom Analytics',
          'Unlimited Workflows',
          'Dedicated Support Rep'
        ],
        active: true,
        displayOrder: 4
      }
    ];
  }

  /**
   * Default add-ons (fallback when Airtable unavailable)
   */
  private getDefaultAddOns(): AddOn[] {
    return [
      {
        addonId: 'addon-smartspend',
        name: 'SmartSpend™ Dashboard',
        description: 'Track expenses, budget, and ROI directly inside your bot system',
        category: 'integration',
        pricingModel: 'flat_rate',
        flatRate: 50,
        active: true
      },
      {
        addonId: 'addon-command-center',
        name: 'YoBot Command Center Dashboard',
        description: 'KPI dashboard – sales, leads, usage, reporting',
        category: 'integration',
        pricingModel: 'flat_rate',
        flatRate: 75,
        active: true
      },
      {
        addonId: 'addon-chatgpt-booster',
        name: 'ChatGPT Booster',
        description: 'Adds advanced AI logic (OpenAI API layer)',
        category: 'integration',
        pricingModel: 'flat_rate',
        flatRate: 499,
        active: true
      },
      {
        addonId: 'addon-slack-notifications',
        name: 'Slack Notifications',
        description: 'Sends hot-lead alerts to your team instantly',
        category: 'integration',
        pricingModel: 'flat_rate',
        flatRate: 249,
        active: true
      },
      {
        addonId: 'addon-ab-testing',
        name: 'A/B Script Testing Engine',
        description: 'Optimize messaging with data-backed split tests',
        category: 'other',
        pricingModel: 'flat_rate',
        flatRate: 299,
        active: true
      },
      {
        addonId: 'addon-live-transfer',
        name: 'Live Transfer Routing',
        description: 'Send leads directly to sales reps',
        category: 'voice',
        pricingModel: 'flat_rate',
        flatRate: 399,
        active: true
      },
      {
        addonId: 'addon-quoting-engine',
        name: 'Smart Quoting Engine',
        description: 'Auto-send branded quotes in chat/SMS',
        category: 'other',
        pricingModel: 'flat_rate',
        flatRate: 349,
        active: true
      },
      {
        addonId: 'addon-personality-pack',
        name: 'Custom Personality Pack',
        description: 'Define tone (e.g., Chill, Corporate, Wild)',
        category: 'other',
        pricingModel: 'flat_rate',
        flatRate: 299,
        active: true
      },
      {
        addonId: 'addon-quickbooks',
        name: 'QuickBooks Online Sync',
        description: 'Invoice + payment tracking with CRM sync',
        category: 'integration',
        pricingModel: 'flat_rate',
        flatRate: 20,
        active: true
      },
      {
        addonId: 'addon-booking-tool',
        name: 'Booking Tool Setup',
        description: 'Calendly, TidyCal, or Google Calendar integrations',
        category: 'integration',
        pricingModel: 'flat_rate',
        flatRate: 399,
        active: true
      },
      {
        addonId: 'addon-white-label',
        name: 'White Label Mode',
        description: 'Rebrand the bot + remove YoBot® branding',
        category: 'other',
        pricingModel: 'flat_rate',
        flatRate: 1999,
        active: true
      }
    ];
  }
}

export default new PricingService();
