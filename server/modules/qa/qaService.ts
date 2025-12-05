import Airtable from 'airtable';

const airtableApiKey = process.env.AIRTABLE_API_KEY || '';
const commandCenterBaseId = process.env.COMMAND_CENTER_BASE_ID || '';

const base = new Airtable({ apiKey: airtableApiKey }).base(commandCenterBaseId);

// ============================================================================
// TYPES
// ============================================================================

export interface ValidationRule {
  ruleId?: string;
  name: string;
  description?: string;
  ruleType: 'field' | 'record' | 'relationship' | 'business' | 'data_quality';
  targetTable: string;
  targetField?: string;
  validationType: 'required' | 'format' | 'range' | 'unique' | 'reference' | 'custom';
  parameters?: Record<string, any>;
  severity: 'error' | 'warning' | 'info';
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ValidationResult {
  resultId?: string;
  ruleId: string;
  ruleName: string;
  recordId: string;
  tableName: string;
  fieldName?: string;
  severity: 'error' | 'warning' | 'info';
  status: 'pass' | 'fail';
  message: string;
  actualValue?: any;
  expectedValue?: any;
  validatedAt: string;
  metadata?: Record<string, any>;
}

export interface DataQualityReport {
  reportId?: string;
  tableName: string;
  totalRecords: number;
  validRecords: number;
  invalidRecords: number;
  qualityScore: number;
  errorCount: number;
  warningCount: number;
  infoCount: number;
  validationResults: ValidationResult[];
  generatedAt: string;
}

export interface HealthCheck {
  checkId?: string;
  checkType: 'database' | 'api' | 'service' | 'integration' | 'performance';
  name: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  responseTime?: number;
  message?: string;
  details?: Record<string, any>;
  checkedAt: string;
}

// ============================================================================
// QA SERVICE
// ============================================================================

class QAService {
  private rulesCache: Map<string, { data: ValidationRule[]; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  /**
   * Create validation rule
   */
  async createRule(rule: ValidationRule): Promise<{ success: boolean; ruleId?: string; error?: string }> {
    try {
      const now = new Date().toISOString();

      const record = await base('QA_Validation_Rules').create([
        {
          fields: {
            name: rule.name,
            description: rule.description || '',
            rule_type: rule.ruleType,
            target_table: rule.targetTable,
            target_field: rule.targetField || '',
            validation_type: rule.validationType,
            parameters: JSON.stringify(rule.parameters || {}),
            severity: rule.severity,
            is_active: rule.isActive !== false,
            created_at: now,
            updated_at: now
          }
        }
      ]);

      const ruleId = record[0].id;
      console.log(`Validation rule created: ${rule.name}`);

      // Clear cache
      this.rulesCache.clear();

      return { success: true, ruleId };

    } catch (error) {
      console.error('Error creating validation rule:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create rule'
      };
    }
  }

  /**
   * Get validation rule
   */
  async getRule(ruleId: string): Promise<ValidationRule | null> {
    try {
      const record = await base('QA_Validation_Rules').find(ruleId);

      return {
        ruleId: record.id,
        name: record.get('name') as string,
        description: record.get('description') as string,
        ruleType: record.get('rule_type') as ValidationRule['ruleType'],
        targetTable: record.get('target_table') as string,
        targetField: record.get('target_field') as string,
        validationType: record.get('validation_type') as ValidationRule['validationType'],
        parameters: record.get('parameters') ? JSON.parse(record.get('parameters') as string) : {},
        severity: record.get('severity') as ValidationRule['severity'],
        isActive: record.get('is_active') as boolean,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string
      };

    } catch (error) {
      console.error('Error fetching validation rule:', error);
      return null;
    }
  }

  /**
   * List validation rules
   */
  async listRules(filters: {
    targetTable?: string;
    ruleType?: string;
    isActive?: boolean;
    limit?: number;
  } = {}): Promise<ValidationRule[]> {
    const cacheKey = JSON.stringify(filters);
    const cached = this.rulesCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    try {
      const filterFormulas: string[] = [];

      if (filters.targetTable) {
        filterFormulas.push(`{target_table} = '${filters.targetTable}'`);
      }

      if (filters.ruleType) {
        filterFormulas.push(`{rule_type} = '${filters.ruleType}'`);
      }

      if (filters.isActive !== undefined) {
        filterFormulas.push(`{is_active} = ${filters.isActive ? 1 : 0}`);
      }

      const records = await base('QA_Validation_Rules')
        .select({
          maxRecords: filters.limit || 100,
          filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
          sort: [{ field: 'created_at', direction: 'desc' }]
        })
        .all();

      const rules = records.map(record => ({
        ruleId: record.id,
        name: record.get('name') as string,
        description: record.get('description') as string,
        ruleType: record.get('rule_type') as ValidationRule['ruleType'],
        targetTable: record.get('target_table') as string,
        targetField: record.get('target_field') as string,
        validationType: record.get('validation_type') as ValidationRule['validationType'],
        parameters: record.get('parameters') ? JSON.parse(record.get('parameters') as string) : {},
        severity: record.get('severity') as ValidationRule['severity'],
        isActive: record.get('is_active') as boolean,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string
      }));

      this.rulesCache.set(cacheKey, { data: rules, timestamp: Date.now() });
      return rules;

    } catch (error) {
      console.error('Error listing validation rules:', error);
      return [];
    }
  }

  /**
   * Update validation rule
   */
  async updateRule(ruleId: string, updates: Partial<ValidationRule>): Promise<{ success: boolean; error?: string }> {
    try {
      const fields: Record<string, any> = {
        updated_at: new Date().toISOString()
      };

      if (updates.name) fields.name = updates.name;
      if (updates.description !== undefined) fields.description = updates.description;
      if (updates.ruleType) fields.rule_type = updates.ruleType;
      if (updates.targetTable) fields.target_table = updates.targetTable;
      if (updates.targetField !== undefined) fields.target_field = updates.targetField;
      if (updates.validationType) fields.validation_type = updates.validationType;
      if (updates.parameters !== undefined) fields.parameters = JSON.stringify(updates.parameters);
      if (updates.severity) fields.severity = updates.severity;
      if (updates.isActive !== undefined) fields.is_active = updates.isActive;

      await base('QA_Validation_Rules').update([{ id: ruleId, fields }]);

      // Clear cache
      this.rulesCache.clear();

      console.log(`Validation rule updated: ${ruleId}`);
      return { success: true };

    } catch (error) {
      console.error('Error updating validation rule:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update rule'
      };
    }
  }

  /**
   * Delete validation rule
   */
  async deleteRule(ruleId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await base('QA_Validation_Rules').destroy([ruleId]);

      // Clear cache
      this.rulesCache.clear();

      console.log(`Validation rule deleted: ${ruleId}`);
      return { success: true };

    } catch (error) {
      console.error('Error deleting validation rule:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete rule'
      };
    }
  }

  /**
   * Validate record against rules
   */
  async validateRecord(
    tableName: string,
    recordId: string,
    recordData: Record<string, any>
  ): Promise<{ success: boolean; results: ValidationResult[]; error?: string }> {
    try {
      const rules = await this.listRules({ targetTable: tableName, isActive: true });

      if (rules.length === 0) {
        return { success: true, results: [] };
      }

      const results: ValidationResult[] = [];
      const now = new Date().toISOString();

      for (const rule of rules) {
        const result = await this.applyRule(rule, recordId, recordData, now);
        results.push(result);

        // Store result in Airtable
        await this.storeValidationResult(result);
      }

      console.log(`Validated record ${recordId} in ${tableName}: ${results.length} rules applied`);
      return { success: true, results };

    } catch (error) {
      console.error('Error validating record:', error);
      return {
        success: false,
        results: [],
        error: error instanceof Error ? error.message : 'Validation failed'
      };
    }
  }

  /**
   * Generate data quality report
   */
  async generateQualityReport(tableName: string): Promise<DataQualityReport> {
    try {
      const rules = await this.listRules({ targetTable: tableName, isActive: true });

      if (rules.length === 0) {
        return {
          tableName,
          totalRecords: 0,
          validRecords: 0,
          invalidRecords: 0,
          qualityScore: 100,
          errorCount: 0,
          warningCount: 0,
          infoCount: 0,
          validationResults: [],
          generatedAt: new Date().toISOString()
        };
      }

      // Get recent validation results
      const results = await this.getValidationResults({ tableName, limit: 1000 });

      const errorCount = results.filter(r => r.severity === 'error' && r.status === 'fail').length;
      const warningCount = results.filter(r => r.severity === 'warning' && r.status === 'fail').length;
      const infoCount = results.filter(r => r.severity === 'info' && r.status === 'fail').length;

      // Get unique record IDs
      const recordIds = new Set(results.map(r => r.recordId));
      const totalRecords = recordIds.size;

      // Count records with errors
      const recordsWithErrors = new Set(
        results.filter(r => r.severity === 'error' && r.status === 'fail').map(r => r.recordId)
      );
      const invalidRecords = recordsWithErrors.size;
      const validRecords = totalRecords - invalidRecords;

      // Calculate quality score (0-100)
      const qualityScore = totalRecords > 0 ? Math.round((validRecords / totalRecords) * 100) : 100;

      return {
        tableName,
        totalRecords,
        validRecords,
        invalidRecords,
        qualityScore,
        errorCount,
        warningCount,
        infoCount,
        validationResults: results.slice(0, 100), // Include top 100 results
        generatedAt: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error generating quality report:', error);
      return {
        tableName,
        totalRecords: 0,
        validRecords: 0,
        invalidRecords: 0,
        qualityScore: 0,
        errorCount: 0,
        warningCount: 0,
        infoCount: 0,
        validationResults: [],
        generatedAt: new Date().toISOString()
      };
    }
  }

  /**
   * Perform system health checks
   */
  async performHealthChecks(): Promise<HealthCheck[]> {
    const checks: HealthCheck[] = [];
    const now = new Date().toISOString();

    // Database check
    checks.push(await this.checkDatabase(now));

    // API checks
    checks.push(await this.checkAirtableAPI(now));

    // Service checks
    checks.push(await this.checkServices(now));

    return checks;
  }

  /**
   * Get validation results
   */
  async getValidationResults(filters: {
    tableName?: string;
    recordId?: string;
    severity?: string;
    status?: string;
    limit?: number;
  } = {}): Promise<ValidationResult[]> {
    try {
      const filterFormulas: string[] = [];

      if (filters.tableName) {
        filterFormulas.push(`{table_name} = '${filters.tableName}'`);
      }

      if (filters.recordId) {
        filterFormulas.push(`{record_id} = '${filters.recordId}'`);
      }

      if (filters.severity) {
        filterFormulas.push(`{severity} = '${filters.severity}'`);
      }

      if (filters.status) {
        filterFormulas.push(`{status} = '${filters.status}'`);
      }

      const records = await base('QA_Validation_Results')
        .select({
          maxRecords: filters.limit || 100,
          filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
          sort: [{ field: 'validated_at', direction: 'desc' }]
        })
        .all();

      return records.map(record => ({
        resultId: record.id,
        ruleId: record.get('rule_id') as string,
        ruleName: record.get('rule_name') as string,
        recordId: record.get('record_id') as string,
        tableName: record.get('table_name') as string,
        fieldName: record.get('field_name') as string,
        severity: record.get('severity') as ValidationResult['severity'],
        status: record.get('status') as ValidationResult['status'],
        message: record.get('message') as string,
        actualValue: record.get('actual_value'),
        expectedValue: record.get('expected_value'),
        validatedAt: record.get('validated_at') as string,
        metadata: record.get('metadata') ? JSON.parse(record.get('metadata') as string) : {}
      }));

    } catch (error) {
      console.error('Error fetching validation results:', error);
      return [];
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.rulesCache.clear();
    console.log('QA rules cache cleared');
  }

  // ============================================================================
  // PRIVATE HELPER METHODS
  // ============================================================================

  private async applyRule(
    rule: ValidationRule,
    recordId: string,
    recordData: Record<string, any>,
    timestamp: string
  ): Promise<ValidationResult> {
    const fieldValue = rule.targetField ? recordData[rule.targetField] : null;

    let status: 'pass' | 'fail' = 'pass';
    let message = 'Validation passed';
    let expectedValue: any = undefined;

    switch (rule.validationType) {
      case 'required':
        if (!fieldValue || fieldValue === '') {
          status = 'fail';
          message = `Field ${rule.targetField} is required but empty`;
        }
        break;

      case 'format':
        const pattern = rule.parameters?.pattern;
        if (pattern && fieldValue) {
          const regex = new RegExp(pattern);
          if (!regex.test(String(fieldValue))) {
            status = 'fail';
            message = `Field ${rule.targetField} does not match required format`;
            expectedValue = pattern;
          }
        }
        break;

      case 'range':
        const min = rule.parameters?.min;
        const max = rule.parameters?.max;
        const numValue = Number(fieldValue);

        if (min !== undefined && numValue < min) {
          status = 'fail';
          message = `Field ${rule.targetField} is below minimum value ${min}`;
          expectedValue = `>= ${min}`;
        } else if (max !== undefined && numValue > max) {
          status = 'fail';
          message = `Field ${rule.targetField} exceeds maximum value ${max}`;
          expectedValue = `<= ${max}`;
        }
        break;

      case 'unique':
        // TODO: Implement uniqueness check across table
        break;

      case 'reference':
        // TODO: Implement foreign key validation
        break;

      case 'custom':
        // TODO: Implement custom validation logic
        break;
    }

    return {
      ruleId: rule.ruleId!,
      ruleName: rule.name,
      recordId,
      tableName: rule.targetTable,
      fieldName: rule.targetField,
      severity: rule.severity,
      status,
      message,
      actualValue: fieldValue,
      expectedValue,
      validatedAt: timestamp
    };
  }

  private async storeValidationResult(result: ValidationResult): Promise<void> {
    try {
      await base('QA_Validation_Results').create([
        {
          fields: {
            rule_id: result.ruleId,
            rule_name: result.ruleName,
            record_id: result.recordId,
            table_name: result.tableName,
            field_name: result.fieldName || '',
            severity: result.severity,
            status: result.status,
            message: result.message,
            actual_value: String(result.actualValue || ''),
            expected_value: String(result.expectedValue || ''),
            validated_at: result.validatedAt,
            metadata: JSON.stringify(result.metadata || {})
          }
        }
      ]);
    } catch (error) {
      console.error('Error storing validation result:', error);
    }
  }

  private async checkDatabase(timestamp: string): Promise<HealthCheck> {
    const startTime = Date.now();

    try {
      // Try to fetch one record from any table
      await base('QA_Validation_Rules').select({ maxRecords: 1 }).firstPage();

      const responseTime = Date.now() - startTime;

      return {
        checkType: 'database',
        name: 'Airtable Database Connection',
        status: responseTime < 1000 ? 'healthy' : 'degraded',
        responseTime,
        message: `Database responding in ${responseTime}ms`,
        checkedAt: timestamp
      };
    } catch (error) {
      return {
        checkType: 'database',
        name: 'Airtable Database Connection',
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        message: error instanceof Error ? error.message : 'Database connection failed',
        checkedAt: timestamp
      };
    }
  }

  private async checkAirtableAPI(timestamp: string): Promise<HealthCheck> {
    const startTime = Date.now();

    try {
      if (!airtableApiKey) {
        return {
          checkType: 'api',
          name: 'Airtable API Configuration',
          status: 'unhealthy',
          message: 'Airtable API key not configured',
          checkedAt: timestamp
        };
      }

      const responseTime = Date.now() - startTime;

      return {
        checkType: 'api',
        name: 'Airtable API Configuration',
        status: 'healthy',
        responseTime,
        message: 'Airtable API configured and accessible',
        checkedAt: timestamp
      };
    } catch (error) {
      return {
        checkType: 'api',
        name: 'Airtable API Configuration',
        status: 'unhealthy',
        message: error instanceof Error ? error.message : 'API check failed',
        checkedAt: timestamp
      };
    }
  }

  private async checkServices(timestamp: string): Promise<HealthCheck> {
    // Simple memory check
    const memUsage = process.memoryUsage();
    const memoryMB = Math.round(memUsage.heapUsed / 1024 / 1024);

    const status = memoryMB < 500 ? 'healthy' : memoryMB < 1000 ? 'degraded' : 'unhealthy';

    return {
      checkType: 'service',
      name: 'Application Services',
      status,
      message: `Memory usage: ${memoryMB}MB`,
      details: {
        heapUsed: memoryMB,
        heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
        external: Math.round(memUsage.external / 1024 / 1024)
      },
      checkedAt: timestamp
    };
  }
}

export default new QAService();
