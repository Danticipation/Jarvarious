import axios from 'axios';

export interface Metrics {
  conversations: number;
  messages: number;
  leads: number;
  revenue: number;
}

const BASE_ID = process.env.AIRTABLE_BASE_ID || process.env.COMMAND_CENTER_BASE_ID || 'base';
const TABLE_NAME = process.env.AIRTABLE_TABLE_NAME || 'Command Center - Metrics Tracker Table';
const API_KEY = process.env.AIRTABLE_API_KEY;

const FIELD_IDS = {
  conversations: 'fldcA7pxYCafK3DUw',
  messages: 'fldfPk5WrGABynlHl',
  leads: 'fldiGhisCfsshtBnP',
  revenue: 'fldwvwGDKQ2c8E7Hx'
};

export async function fetchMetrics(): Promise<Metrics> {
  if (!API_KEY) {
    console.warn('Airtable configuration missing');
    return { conversations: 0, messages: 0, leads: 0, revenue: 0 };
  }

  try {
    const url = `https://api.airtable.com/v0/${BASE_ID}/${encodeURIComponent(TABLE_NAME)}`;
    const response = await axios.get(url, {
      headers: { Authorization: `Bearer ${API_KEY}` }
    });

    const fields = response.data.records?.[0]?.fields || {};
    return {
      conversations: fields[FIELD_IDS.conversations] || 0,
      messages: fields[FIELD_IDS.messages] || 0,
      leads: fields[FIELD_IDS.leads] || 0,
      revenue: fields[FIELD_IDS.revenue] || 0
    };
  } catch (error) {
    console.error('Failed to fetch Airtable metrics:', error);
    return { conversations: 0, messages: 0, leads: 0, revenue: 0 };
  }
}
