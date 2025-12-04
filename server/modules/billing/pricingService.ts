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
        name: 'YoBot Starter',
        description: 'Perfect for small businesses getting started with AI automation',
        tier: 'starter',
        monthlyPrice: 299,
        setupFee: 500,
        features: [
          'Up to 500 voice minutes/month',
          'Basic lead scraping (100 leads/month)',
          '1 user account',
          'Email support',
          'Standard integrations'
        ],
        includedMinutes: 500,
        includedLeads: 100,
        includedUsers: 1,
        active: true,
        displayOrder: 1
      },
      {
        packageId: 'pkg-professional',
        name: 'YoBot Professional',
        description: 'For growing businesses needing advanced automation',
        tier: 'professional',
        monthlyPrice: 799,
        setupFee: 1000,
        features: [
          'Up to 2,000 voice minutes/month',
          'Advanced lead scraping (500 leads/month)',
          '5 user accounts',
          'Priority support',
          'Custom integrations',
          'Advanced analytics'
        ],
        includedMinutes: 2000,
        includedLeads: 500,
        includedUsers: 5,
        active: true,
        displayOrder: 2
      },
      {
        packageId: 'pkg-enterprise',
        name: 'YoBot Enterprise',
        description: 'For large organizations requiring enterprise-grade solutions',
        tier: 'enterprise',
        monthlyPrice: 2499,
        setupFee: 5000,
        features: [
          'Unlimited voice minutes',
          'Unlimited lead scraping',
          'Unlimited users',
          'Dedicated success manager',
          'Custom development',
          'SLA guarantees',
          'White-label options'
        ],
        active: true,
        displayOrder: 3
      }
    ];
  }

  /**
   * Default add-ons (fallback when Airtable unavailable)
   */
  private getDefaultAddOns(): AddOn[] {
    return [
      {
        addonId: 'addon-extra-minutes',
        name: 'Additional Voice Minutes',
        description: 'Extra voice call minutes beyond package limits',
        category: 'voice',
        pricingModel: 'tiered',
        unit: 'minute',
        tiers: [
          { minQuantity: 1, maxQuantity: 500, pricePerUnit: 0.10 },
          { minQuantity: 501, maxQuantity: 2000, pricePerUnit: 0.08 },
          { minQuantity: 2001, pricePerUnit: 0.06 }
        ],
        active: true
      },
      {
        addonId: 'addon-extra-leads',
        name: 'Additional Lead Credits',
        description: 'Extra lead scraping credits beyond package limits',
        category: 'leads',
        pricingModel: 'per_unit',
        unitPrice: 2.50,
        unit: 'lead',
        active: true
      },
      {
        addonId: 'addon-extra-users',
        name: 'Additional User Seats',
        description: 'Extra user accounts for team members',
        category: 'users',
        pricingModel: 'per_unit',
        unitPrice: 50,
        unit: 'user',
        active: true
      },
      {
        addonId: 'addon-premium-support',
        name: 'Premium Support Package',
        description: '24/7 phone support with 1-hour response time SLA',
        category: 'other',
        pricingModel: 'flat_rate',
        flatRate: 499,
        active: true
      }
    ];
  }
}

export default new PricingService();
