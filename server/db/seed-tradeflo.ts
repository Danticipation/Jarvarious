/**
 * TradeFlo Seed Data Script
 *
 * Populates database with realistic demo data for development/testing
 *
 * Usage:
 *   npm run seed:tradeflo
 *   or
 *   tsx server/db/seed-tradeflo.ts
 */

import { db, pool } from './tradeflo';
import * as schema from './schema/tradeflo';
import bcrypt from 'bcrypt';

const DEMO_PASSWORD = 'Demo123!'; // Default password for all demo users

async function seed() {
  console.log('🌱 Starting TradeFlo database seeding...\n');

  try {
    // ============================================================================
    // 1. CREATE DEMO COMPANY
    // ============================================================================
    console.log('📊 Creating demo company...');

    const [demoCompany] = await db.insert(schema.companies).values({
      name: 'Elite Roofing & Construction',
      slug: 'elite-roofing-demo',
      businessType: 'roofing',
      phone: '(555) 123-4567',
      email: 'info@eliteroofing.demo',
      website: 'https://eliteroofing.demo',
      addressLine1: '123 Construction Way',
      city: 'Austin',
      state: 'TX',
      zipCode: '78701',
      timezone: 'America/Chicago',
      licenseNumber: 'TX-ROF-12345',
      licenseState: 'TX',
      insuranceProvider: 'State Farm Commercial',
      primaryColor: '#1e40af',
      secondaryColor: '#3b82f6',
      subscriptionTier: 'professional',
      subscriptionStatus: 'active',
      settings: {
        businessHours: {
          monday: { open: '07:00', close: '18:00', enabled: true },
          tuesday: { open: '07:00', close: '18:00', enabled: true },
          wednesday: { open: '07:00', close: '18:00', enabled: true },
          thursday: { open: '07:00', close: '18:00', enabled: true },
          friday: { open: '07:00', close: '18:00', enabled: true },
          saturday: { open: '08:00', close: '14:00', enabled: true },
          sunday: { open: '00:00', close: '00:00', enabled: false },
        },
        emergencyHours: true,
        autoDispatch: true,
        requireSignature: true,
        allowOnlineBooking: true,
        defaultLaborRate: 85,
        defaultTaxRate: 8.25,
        estimateValidityDays: 30,
      },
      aiSettings: {
        receptionistEnabled: true,
        dispatcherEnabled: true,
        estimatorEnabled: true,
        coachEnabled: true,
        copilotEnabled: true,
        autoRespond: true,
      },
    }).returning();

    console.log(`✅ Created company: ${demoCompany.name}\n`);

    // ============================================================================
    // 2. CREATE USERS (ALL ROLES)
    // ============================================================================
    console.log('👥 Creating demo users...');

    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    const users = await db.insert(schema.tfUsers).values([
      {
        companyId: demoCompany.id,
        email: 'owner@eliteroofing.demo',
        firstName: 'John',
        lastName: 'Smith',
        passwordHash,
        role: 'owner',
        permissions: ['*'], // Full access
        status: 'active',
      },
      {
        companyId: demoCompany.id,
        email: 'dispatcher@eliteroofing.demo',
        firstName: 'Sarah',
        lastName: 'Johnson',
        passwordHash,
        role: 'dispatcher',
        permissions: ['jobs.view', 'jobs.edit', 'jobs.dispatch', 'customers.view'],
        status: 'active',
      },
      {
        companyId: demoCompany.id,
        email: 'tech1@eliteroofing.demo',
        firstName: 'Mike',
        lastName: 'Williams',
        phone: '(555) 234-5678',
        passwordHash,
        role: 'technician',
        isTechnician: true,
        permissions: ['jobs.view', 'jobs.edit', 'time.track'],
        skills: ['roofing', 'repairs', 'inspections'],
        certifications: [
          {
            name: 'OSHA 30-Hour Construction',
            issuer: 'OSHA',
            number: 'OSH-123456',
            issuedDate: '2023-01-15',
            expiryDate: '2028-01-15',
          },
          {
            name: 'GAF Master Elite',
            issuer: 'GAF',
            number: 'GAF-789012',
            issuedDate: '2022-06-01',
          },
        ],
        hourlyRate: '45.00',
        commissionRate: '5.00',
        workSchedule: {
          monday: { start: '07:00', end: '16:00', enabled: true },
          tuesday: { start: '07:00', end: '16:00', enabled: true },
          wednesday: { start: '07:00', end: '16:00', enabled: true },
          thursday: { start: '07:00', end: '16:00', enabled: true },
          friday: { start: '07:00', end: '16:00', enabled: true },
          saturday: { start: '08:00', end: '12:00', enabled: true },
          sunday: { start: '00:00', end: '00:00', enabled: false },
        },
        status: 'active',
      },
      {
        companyId: demoCompany.id,
        email: 'tech2@eliteroofing.demo',
        firstName: 'David',
        lastName: 'Martinez',
        phone: '(555) 345-6789',
        passwordHash,
        role: 'technician',
        isTechnician: true,
        permissions: ['jobs.view', 'jobs.edit', 'time.track'],
        skills: ['roofing', 'installations', 'commercial'],
        hourlyRate: '50.00',
        commissionRate: '7.00',
        workSchedule: {
          monday: { start: '07:00', end: '16:00', enabled: true },
          tuesday: { start: '07:00', end: '16:00', enabled: true },
          wednesday: { start: '07:00', end: '16:00', enabled: true },
          thursday: { start: '07:00', end: '16:00', enabled: true },
          friday: { start: '07:00', end: '16:00', enabled: true },
          saturday: { start: '00:00', end: '00:00', enabled: false },
          sunday: { start: '00:00', end: '00:00', enabled: false },
        },
        status: 'active',
      },
    ]).returning();

    console.log(`✅ Created ${users.length} users\n`);

    // ============================================================================
    // 3. CREATE DEMO CUSTOMERS
    // ============================================================================
    console.log('👤 Creating demo customers...');

    const customers = await db.insert(schema.customers).values([
      {
        companyId: demoCompany.id,
        type: 'residential',
        firstName: 'Robert',
        lastName: 'Anderson',
        email: 'robert.anderson@email.com',
        phone: '(555) 456-7890',
        addressLine1: '456 Oak Street',
        city: 'Austin',
        state: 'TX',
        zipCode: '78702',
        source: 'google_lsa',
        lifetimeValue: '15750.00',
        totalJobs: 2,
        aiScore: 92,
        preferredContactMethod: 'phone',
        status: 'active',
      },
      {
        companyId: demoCompany.id,
        type: 'residential',
        firstName: 'Emily',
        lastName: 'Davis',
        email: 'emily.davis@email.com',
        phone: '(555) 567-8901',
        addressLine1: '789 Pine Avenue',
        city: 'Austin',
        state: 'TX',
        zipCode: '78703',
        source: 'referral',
        lifetimeValue: '8500.00',
        totalJobs: 1,
        aiScore: 88,
        preferredContactMethod: 'email',
        status: 'active',
      },
      {
        companyId: demoCompany.id,
        type: 'commercial',
        companyName: 'Austin Property Management LLC',
        firstName: 'James',
        lastName: 'Wilson',
        email: 'jwilson@austinpm.com',
        phone: '(555) 678-9012',
        addressLine1: '321 Business Park Drive',
        city: 'Austin',
        state: 'TX',
        zipCode: '78704',
        source: 'website',
        lifetimeValue: '45000.00',
        totalJobs: 5,
        aiScore: 95,
        preferredContactMethod: 'email',
        status: 'active',
      },
    ]).returning();

    console.log(`✅ Created ${customers.length} customers\n`);

    // ============================================================================
    // 4. CREATE CUSTOMER PROPERTIES
    // ============================================================================
    console.log('🏠 Creating customer properties...');

    const properties = await db.insert(schema.customerProperties).values([
      {
        companyId: demoCompany.id,
        customerId: customers[0].id,
        name: 'Main Residence',
        type: 'single_family',
        addressLine1: '456 Oak Street',
        city: 'Austin',
        state: 'TX',
        zipCode: '78702',
        yearBuilt: 2005,
        squareFeet: 2400,
        bedrooms: 4,
        bathrooms: 2.5,
        stories: 2,
        tradeDetails: {
          roofType: 'Asphalt Shingle',
          roofAge: 18,
          roofSquares: 24,
          roofPitch: '6/12',
        },
        isPrimary: true,
      },
      {
        companyId: demoCompany.id,
        customerId: customers[1].id,
        name: 'Main Residence',
        type: 'single_family',
        addressLine1: '789 Pine Avenue',
        city: 'Austin',
        state: 'TX',
        zipCode: '78703',
        yearBuilt: 2015,
        squareFeet: 1800,
        bedrooms: 3,
        bathrooms: 2,
        stories: 1,
        tradeDetails: {
          roofType: 'Architectural Shingle',
          roofAge: 8,
          roofSquares: 18,
          roofPitch: '4/12',
        },
        isPrimary: true,
      },
    ]).returning();

    console.log(`✅ Created ${properties.length} properties\n`);

    // ============================================================================
    // 5. CREATE PRICEBOOK
    // ============================================================================
    console.log('💰 Creating pricebook...');

    const [pricebook] = await db.insert(schema.pricebooks).values({
      companyId: demoCompany.id,
      name: 'Standard Roofing Services',
      description: 'Standard pricing for roofing services',
      tradeType: 'roofing',
      isDefault: true,
      isActive: true,
      laborRate: '85.00',
      markupPercentage: '35.00',
      taxRate: '8.25',
    }).returning();

    const pricebookItems = await db.insert(schema.pricebookItems).values([
      {
        companyId: demoCompany.id,
        pricebookId: pricebook.id,
        code: 'ROOF-INSPECT',
        name: 'Roof Inspection',
        description: 'Complete roof inspection with detailed report',
        category: 'Services',
        type: 'service',
        priceGood: '199.00',
        priceBetter: '299.00',
        priceBest: '399.00',
        laborMinutes: 90,
        isActive: true,
        sortOrder: 1,
      },
      {
        companyId: demoCompany.id,
        pricebookId: pricebook.id,
        code: 'ROOF-REPAIR',
        name: 'Roof Repair (per square)',
        description: 'Standard roof repair work',
        category: 'Services',
        type: 'service',
        priceGood: '350.00',
        priceBetter: '450.00',
        priceBest: '550.00',
        cost: '200.00',
        laborMinutes: 240,
        isActive: true,
        sortOrder: 2,
      },
      {
        companyId: demoCompany.id,
        pricebookId: pricebook.id,
        code: 'ROOF-REPLACE-ARCH',
        name: 'Roof Replacement - Architectural Shingles',
        description: 'Complete roof replacement with architectural shingles',
        category: 'Services',
        subcategory: 'Replacement',
        type: 'package',
        priceGood: '450.00', // per square
        priceBetter: '550.00',
        priceBest: '650.00',
        cost: '250.00',
        laborMinutes: 480,
        isActive: true,
        sortOrder: 3,
      },
      {
        companyId: demoCompany.id,
        pricebookId: pricebook.id,
        code: 'MAT-SHINGLE-ARCH',
        name: 'Architectural Shingles',
        description: '30-year architectural shingles',
        category: 'Materials',
        subcategory: 'Shingles',
        type: 'material',
        priceGood: '95.00',
        priceBetter: '125.00',
        priceBest: '175.00',
        cost: '75.00',
        unit: 'square',
        isActive: true,
        sortOrder: 10,
      },
    ]).returning();

    console.log(`✅ Created pricebook with ${pricebookItems.length} items\n`);

    // ============================================================================
    // 6. CREATE DEMO ESTIMATES
    // ============================================================================
    console.log('📋 Creating demo estimates...');

    const estimates = await db.insert(schema.estimates).values([
      {
        companyId: demoCompany.id,
        customerId: customers[0].id,
        propertyId: properties[0].id,
        estimateNumber: 'EST-2024-001',
        name: 'Roof Replacement - 456 Oak Street',
        description: 'Complete roof replacement with architectural shingles',
        tradeType: 'roofing',
        jobType: 'Replacement',
        options: [
          {
            id: 'good',
            tier: 'good',
            name: 'Standard Package',
            description: '25-year 3-tab shingles',
            lineItems: [
              {
                name: 'Roof Replacement',
                quantity: 24,
                unitPrice: 450,
                total: 10800,
                type: 'service',
              },
            ],
            subtotal: 10800,
            tax: 891,
            discount: 0,
            total: 11691,
          },
          {
            id: 'better',
            tier: 'better',
            name: 'Premium Package',
            description: '30-year architectural shingles with upgraded underlayment',
            lineItems: [
              {
                name: 'Roof Replacement - Premium',
                quantity: 24,
                unitPrice: 550,
                total: 13200,
                type: 'service',
              },
            ],
            subtotal: 13200,
            tax: 1089,
            discount: 0,
            total: 14289,
          },
          {
            id: 'best',
            tier: 'best',
            name: 'Elite Package',
            description: '50-year designer shingles with lifetime warranty',
            lineItems: [
              {
                name: 'Roof Replacement - Elite',
                quantity: 24,
                unitPrice: 650,
                total: 15600,
                type: 'service',
              },
            ],
            subtotal: 15600,
            tax: 1287,
            discount: 0,
            total: 16887,
          },
        ],
        selectedOptionId: 'better',
        subtotal: '13200.00',
        taxAmount: '1089.00',
        total: '14289.00',
        aiGenerated: true,
        aiConfidence: '92.50',
        status: 'approved',
        sentAt: new Date('2024-01-10T10:00:00Z'),
        approvedAt: new Date('2024-01-12T14:30:00Z'),
        validUntil: new Date('2024-02-10'),
        createdById: users[0].id,
      },
    ]).returning();

    console.log(`✅ Created ${estimates.length} estimates\n`);

    // ============================================================================
    // 7. CREATE DEMO JOBS
    // ============================================================================
    console.log('🔧 Creating demo jobs...');

    const jobs = await db.insert(schema.jobs).values([
      {
        companyId: demoCompany.id,
        customerId: customers[0].id,
        propertyId: properties[0].id,
        estimateId: estimates[0].id,
        jobNumber: 'JOB-2024-001',
        name: 'Roof Replacement - Anderson',
        description: 'Complete roof replacement - 24 squares',
        tradeType: 'roofing',
        jobType: 'replacement',
        priority: 'normal',
        status: 'completed',
        scheduledStartDate: new Date('2024-01-15T07:00:00Z'),
        scheduledEndDate: new Date('2024-01-17T16:00:00Z'),
        actualStartDate: new Date('2024-01-15T07:15:00Z'),
        actualEndDate: new Date('2024-01-17T15:30:00Z'),
        primaryTechnicianId: users[2].id,
        assignedTechnicianIds: [users[2].id, users[3].id],
        estimatedRevenue: '14289.00',
        actualRevenue: '14289.00',
        laborCost: '4200.00',
        materialCost: '5800.00',
        totalCost: '10000.00',
        profit: '4289.00',
        profitMargin: '30.00',
        customerRating: 5,
        customerFeedback: 'Excellent work! The crew was professional and cleaned up perfectly.',
        completedById: users[2].id,
      },
      {
        companyId: demoCompany.id,
        customerId: customers[1].id,
        propertyId: properties[1].id,
        jobNumber: 'JOB-2024-002',
        name: 'Roof Inspection - Davis',
        description: 'Annual roof inspection',
        tradeType: 'roofing',
        jobType: 'inspection',
        priority: 'normal',
        status: 'scheduled',
        scheduledStartDate: new Date(Date.now() + 86400000 * 2), // 2 days from now
        estimatedDuration: 90,
        primaryTechnicianId: users[2].id,
        assignedTechnicianIds: [users[2].id],
        estimatedRevenue: '299.00',
      },
    ]).returning();

    console.log(`✅ Created ${jobs.length} jobs\n`);

    // ============================================================================
    // 8. CREATE DEMO INVOICES
    // ============================================================================
    console.log('💵 Creating demo invoices...');

    const invoices = await db.insert(schema.invoices).values([
      {
        companyId: demoCompany.id,
        customerId: customers[0].id,
        jobId: jobs[0].id,
        invoiceNumber: 'INV-2024-001',
        invoiceDate: new Date('2024-01-17'),
        dueDate: new Date('2024-02-17'),
        lineItems: [
          {
            name: 'Roof Replacement - Premium Package',
            description: '24 squares, 30-year architectural shingles',
            quantity: 1,
            unitPrice: 13200,
            total: 13200,
            taxable: true,
          },
        ],
        subtotal: '13200.00',
        taxAmount: '1089.00',
        total: '14289.00',
        amountPaid: '14289.00',
        amountDue: '0.00',
        status: 'paid',
        sentAt: new Date('2024-01-17T16:00:00Z'),
      },
    ]).returning();

    console.log(`✅ Created ${invoices.length} invoices\n`);

    // ============================================================================
    // 9. CREATE DEMO PAYMENTS
    // ============================================================================
    console.log('💳 Creating demo payments...');

    const payments = await db.insert(schema.payments).values([
      {
        companyId: demoCompany.id,
        customerId: customers[0].id,
        invoiceId: invoices[0].id,
        amount: '14289.00',
        method: 'credit_card',
        status: 'completed',
        processedAt: new Date('2024-01-17T16:30:00Z'),
        processingFee: '428.67', // 3% processing fee
        netAmount: '13860.33',
      },
    ]).returning();

    console.log(`✅ Created ${payments.length} payments\n`);

    // ============================================================================
    // 10. CREATE AI AGENTS
    // ============================================================================
    console.log('🤖 Creating AI agents...');

    const aiAgents = await db.insert(schema.aiAgents).values([
      {
        companyId: demoCompany.id,
        name: 'Elite Roofing AI Receptionist',
        type: 'receptionist',
        description: '24/7 AI-powered phone receptionist',
        voiceId: 'elevenlabs-voice-id',
        personality: {
          tone: 'professional',
          style: 'friendly',
          greeting: 'Thank you for calling Elite Roofing! How can I help you today?',
        },
        systemPrompt: 'You are a professional receptionist for Elite Roofing & Construction...',
        canScheduleJobs: true,
        canCreateEstimates: true,
        canEscalate: true,
        isActive: true,
      },
      {
        companyId: demoCompany.id,
        name: 'Smart Dispatcher',
        type: 'dispatcher',
        description: 'AI-powered route optimization and scheduling',
        canDispatch: true,
        isActive: true,
      },
    ]).returning();

    console.log(`✅ Created ${aiAgents.length} AI agents\n`);

    // ============================================================================
    // SEEDING COMPLETE
    // ============================================================================
    console.log('✅ Seeding completed successfully!\n');
    console.log('📊 Summary:');
    console.log(`   - Company: ${demoCompany.name}`);
    console.log(`   - Users: ${users.length}`);
    console.log(`   - Customers: ${customers.length}`);
    console.log(`   - Properties: ${properties.length}`);
    console.log(`   - Pricebook Items: ${pricebookItems.length}`);
    console.log(`   - Estimates: ${estimates.length}`);
    console.log(`   - Jobs: ${jobs.length}`);
    console.log(`   - Invoices: ${invoices.length}`);
    console.log(`   - Payments: ${payments.length}`);
    console.log(`   - AI Agents: ${aiAgents.length}`);
    console.log('\n🔑 Login credentials (all users):');
    console.log(`   Email: owner@eliteroofing.demo (or dispatcher@, tech1@, tech2@)`);
    console.log(`   Password: ${DEMO_PASSWORD}`);

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run seeding if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seed()
    .then(() => {
      console.log('\n✅ Seed script completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Seed script failed:', error);
      process.exit(1);
    });
}

export default seed;
