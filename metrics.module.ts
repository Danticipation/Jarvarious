<<<<<<< HEAD
import axios from 'axios';
import { getAirtableApiKey, BASE_ID, METRICS_TABLE_NAME } from './shared/airtableConfig';

const BASE_URL = `https://api.airtable.com/v0/${BASE_ID}/${encodeURIComponent(METRICS_TABLE_NAME)}`;

export interface Metrics {
  conversations: number;
  messages: number;
  leads: number;
  revenue: number;
}

export async function fetchMetrics(): Promise<Metrics> {
  try {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('AIRTABLE_API_KEY is not set');
      return { conversations: 0, messages: 0, leads: 0, revenue: 0 };
    }

    const response = await axios.get(BASE_URL, {
      headers: { Authorization: `Bearer ${apiKey}` }
    });

    const fields = response.data.records?.[0]?.fields || {};
=======
<<<<<<< HEAD
import axios from "axios";

import { COMMAND_CENTER_BASE_ID, TABLE_NAMES, getAirtableApiKey } from "./shared/airtableConfig";
import { AIRTABLE_BASES } from "./server/modules/airtable/airtableConfig";

const AIRTABLE_API_KEY = getAirtableApiKey();
const BASE_ID = AIRTABLE_BASES?.COMMAND_CENTER?.baseId || COMMAND_CENTER_BASE_ID;
const TABLE_NAME = AIRTABLE_BASES?.COMMAND_CENTER?.tables?.METRICS_TRACKER || TABLE_NAMES.METRICS_TRACKER;

if (!AIRTABLE_API_KEY || !BASE_ID || !TABLE_NAME) {
  console.error("❌ Airtable configuration missing: Check API key, Base ID, and Table Name");
  process.exit(1);
}

const BASE_URL = `https://api.airtable.com/v0/${BASE_ID}/${encodeURIComponent(TABLE_NAME)}`;
const headers = {
  Authorization: `Bearer ${AIRTABLE_API_KEY}`,
};

export async function fetchMetrics() {
  try {
    const response = await axios.get(BASE_URL, { headers });
    const records = response.data.records;
    const latest = records?.[0]?.fields || {};
>>>>>>> dev

    return {
      conversations: fields['fldcA7pxYCafK3DUw'] || 0,
      messages: fields['fldfPk5WrGABynlHl'] || 0,
      leads: fields['fldiGhisCfsshtBnP'] || 0,
      revenue: fields['fldwvwGDKQ2c8E7Hx'] || 0
    };
  } catch (error) {
<<<<<<< HEAD
    console.error('Failed to fetch Airtable metrics:', error);
    return { conversations: 0, messages: 0, leads: 0, revenue: 0 };
=======
    console.error("❌ Failed to fetch Airtable metrics:", error);
    return {
      conversations: 0,
      messages: 0,
      leads: 0,
      revenue: 0,
    };
>>>>>>> dev
  }
}


<<<<<<< HEAD
=======
const BASE_URL = `https://api.airtable.com/v0/${BASE_ID}/${encodeURIComponent(TABLE_NAME)}`;
const headers = {
  Authorization: `Bearer ${AIRTABLE_API_KEY}`,
};

export async function fetchMetrics() {
  try {
    const response = await axios.get(BASE_URL, { headers });
    const records = response.data.records;
    const latest = records?.[0]?.fields || {};

    return {
      conversations: latest['fldcA7pxYCafK3DUw'] || 0,
      messages: latest['fldfPk5WrGABynlHl'] || 0,
      leads: latest['fldiGhisCfsshtBnP'] || 0,
      revenue: latest['fldwvwGDKQ2c8E7Hx'] || 0,
    };
  } catch (error) {
    console.error('Failed to fetch Airtable metrics:', error);
    return {
      conversations: 0,
      messages: 0,
      leads: 0,
      revenue: 0,
    };
  }
}

=======
import axios from "axios";
const AIRTABLE_API_KEY = process.env.AIRTABLE_API_KEY || "";
const BASE_ID = "appRt8V3tH4g5Z51f";
const TABLE_NAME = "Command Center - Metrics Tracker Table";
import {
  COMMAND_CENTER_BASE_ID,
  TABLE_NAMES,
  getAirtableApiKey,
} from "./shared/airtableConfig";
import { AIRTABLE_BASES } from "./server/modules/airtable/airtableConfig";
const AIRTABLE_API_KEY = getAirtableApiKey();
const BASE_ID = AIRTABLE_BASES?.COMMAND_CENTER?.baseId || COMMAND_CENTER_BASE_ID;
const TABLE_NAME = AIRTABLE_BASES?.COMMAND_CENTER?.tables?.METRICS_TRACKER || TABLE_NAMES.METRICS_TRACKER;

if (!AIRTABLE_API_KEY || !BASE_ID || !TABLE_NAME) {
  console.error("❌ Airtable configuration missing: Check API key, Base ID, and Table Name");
  process.exit(1);
}

const BASE_URL = `https://api.airtable.com/v0/${BASE_ID}/${encodeURIComponent(TABLE_NAME)}`;
const headers = {
  Authorization: `Bearer ${AIRTABLE_API_KEY}`,
};

export async function fetchMetrics() {
  try {
    const response = await axios.get(BASE_URL, { headers });
    const records = response.data.records;
    const latest = records?.[0]?.fields || {};

    return {
      conversations: latest["fldcA7pxYCafK3DUw"] || 0,
      messages: latest["fldfPk5WrGABynlHl"] || 0,
      leads: latest["fldiGhisCfsshtBnP"] || 0,
      revenue: latest["fldwvwGDKQ2c8E7Hx"] || 0,
    };
  } catch (error) {
    console.error("❌ Failed to fetch Airtable metrics:", error);
    return {
      conversations: 0,
      messages: 0,
      leads: 0,
      revenue: 0,
    };
  }
}
consolidate-imports-and-declare-constants


>>>>>>> da32b76d3c1295fa2c94fcea167c355f4efdebba
>>>>>>> dev
