import Airtable from "airtable";

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface Prediction {
  id: string;
  modelType: ModelType;
  inputData: any;
  prediction: any;
  confidence: number; // 0-1
  metadata?: Record<string, any>;
  createdAt: string;
}

export type ModelType =
  | 'revenue_forecast'
  | 'churn_prediction'
  | 'lead_scoring'
  | 'sentiment_analysis'
  | 'anomaly_detection'
  | 'recommendation'
  | 'classification'
  | 'time_series';

export interface Recommendation {
  id: string;
  userId: string;
  type: RecommendationType;
  itemId: string;
  itemType: string;
  score: number; // 0-1
  reason: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export type RecommendationType =
  | 'product'
  | 'content'
  | 'connection'
  | 'action'
  | 'automation';

export interface SentimentResult {
  text: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  score: number; // -1 to 1
  emotions?: {
    joy?: number;
    sadness?: number;
    anger?: number;
    fear?: number;
    surprise?: number;
  };
  keywords?: string[];
}

export interface AnomalyDetection {
  id: string;
  dataSource: string;
  anomalies: Anomaly[];
  threshold: number;
  detectedAt: string;
}

export interface Anomaly {
  timestamp: string;
  value: number;
  expectedValue: number;
  deviation: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
}

export interface MLModel {
  id: string;
  name: string;
  type: ModelType;
  version: string;
  status: 'training' | 'ready' | 'deprecated';
  accuracy?: number;
  trainingData?: {
    datasetSize: number;
    features: string[];
    trainedAt: string;
  };
  config: Record<string, any>;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface TextAnalysis {
  text: string;
  sentiment: SentimentResult;
  entities: Entity[];
  keywords: string[];
  topics: string[];
  language: string;
  readability?: number; // 0-100
  summary?: string;
}

export interface Entity {
  text: string;
  type: EntityType;
  confidence: number;
  metadata?: Record<string, any>;
}

export type EntityType =
  | 'person'
  | 'organization'
  | 'location'
  | 'date'
  | 'email'
  | 'phone'
  | 'url'
  | 'product';

export interface Forecast {
  id: string;
  metric: string;
  timeRange: {
    start: string;
    end: string;
  };
  predictions: ForecastPoint[];
  confidence: number;
  methodology: string;
  createdAt: string;
}

export interface ForecastPoint {
  timestamp: string;
  value: number;
  lowerBound: number;
  upperBound: number;
  confidence: number;
}

export interface ClusteringResult {
  id: string;
  dataSource: string;
  clusters: Cluster[];
  algorithm: 'kmeans' | 'dbscan' | 'hierarchical';
  createdAt: string;
}

export interface Cluster {
  id: string;
  centroid: number[];
  members: string[];
  size: number;
  characteristics: Record<string, any>;
}

export interface ImageAnalysis {
  imageUrl: string;
  labels: Array<{ label: string; confidence: number }>;
  objects: Array<{ name: string; boundingBox: any; confidence: number }>;
  faces?: Array<{ emotions: any; age?: number; gender?: string }>;
  text?: string;
  metadata?: Record<string, any>;
}

export interface AutoMLJob {
  id: string;
  name: string;
  type: ModelType;
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress: number; // 0-100
  datasetId: string;
  config: Record<string, any>;
  results?: {
    accuracy: number;
    bestModel: string;
    metrics: Record<string, number>;
  };
  error?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
}

// ============================================================================
// Service Implementation
// ============================================================================

class AIService {
  private base: Airtable.Base;
  private modelsCache: Map<string, { data: MLModel[]; timestamp: number }> = new Map();
  private CACHE_TTL = 10 * 60 * 1000; // 10 minutes

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error("Airtable credentials not configured");
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(
      process.env.AIRTABLE_BASE_ID
    );
  }

  // ============================================================================
  // Predictions
  // ============================================================================

  async predict(modelType: ModelType, inputData: any): Promise<Prediction> {
    const now = new Date().toISOString();

    // Simulate AI prediction (in production, call actual ML model)
    let prediction: any;
    let confidence: number;

    switch (modelType) {
      case 'revenue_forecast':
        prediction = { revenue: Math.random() * 100000 + 50000 };
        confidence = 0.75 + Math.random() * 0.2;
        break;
      case 'churn_prediction':
        prediction = { willChurn: Math.random() > 0.7, churnProbability: Math.random() };
        confidence = 0.8 + Math.random() * 0.15;
        break;
      case 'lead_scoring':
        prediction = { score: Math.floor(Math.random() * 100), tier: 'hot' };
        confidence = 0.7 + Math.random() * 0.25;
        break;
      default:
        prediction = { result: 'unknown' };
        confidence = 0.5;
    }

    const record = await this.base("Predictions").create({
      modelType,
      inputData: JSON.stringify(inputData),
      prediction: JSON.stringify(prediction),
      confidence,
      metadata: JSON.stringify({}),
      createdAt: now
    });

    return this.mapRecordToPrediction(record);
  }

  // ============================================================================
  // Recommendations
  // ============================================================================

  async getRecommendations(
    userId: string,
    type: RecommendationType,
    limit = 10
  ): Promise<Recommendation[]> {
    // Simulate recommendation generation
    const recommendations: Recommendation[] = [];

    for (let i = 0; i < limit; i++) {
      recommendations.push({
        id: `rec_${Date.now()}_${i}`,
        userId,
        type,
        itemId: `item_${Math.floor(Math.random() * 1000)}`,
        itemType: type,
        score: Math.random(),
        reason: `Based on your ${type} preferences`,
        createdAt: new Date().toISOString()
      });
    }

    return recommendations.sort((a, b) => b.score - a.score);
  }

  // ============================================================================
  // Sentiment Analysis
  // ============================================================================

  async analyzeSentiment(text: string): Promise<SentimentResult> {
    // Simulate sentiment analysis
    const sentiments = ['positive', 'negative', 'neutral'] as const;
    const sentiment = sentiments[Math.floor(Math.random() * sentiments.length)];

    const score = sentiment === 'positive'
      ? 0.3 + Math.random() * 0.7
      : sentiment === 'negative'
      ? -0.3 - Math.random() * 0.7
      : -0.2 + Math.random() * 0.4;

    return {
      text,
      sentiment,
      score,
      emotions: {
        joy: Math.random(),
        sadness: Math.random(),
        anger: Math.random(),
        fear: Math.random(),
        surprise: Math.random()
      },
      keywords: this.extractKeywords(text)
    };
  }

  // ============================================================================
  // Text Analysis
  // ============================================================================

  async analyzeText(text: string): Promise<TextAnalysis> {
    const sentiment = await this.analyzeSentiment(text);
    const entities = this.extractEntities(text);
    const keywords = this.extractKeywords(text);
    const topics = this.extractTopics(text);

    return {
      text,
      sentiment,
      entities,
      keywords,
      topics,
      language: 'en',
      readability: 50 + Math.random() * 50,
      summary: text.substring(0, 100) + '...'
    };
  }

  // ============================================================================
  // Anomaly Detection
  // ============================================================================

  async detectAnomalies(
    dataSource: string,
    data: Array<{ timestamp: string; value: number }>,
    threshold = 2.0
  ): Promise<AnomalyDetection> {
    const anomalies: Anomaly[] = [];

    // Simple anomaly detection using z-score
    const values = data.map(d => d.value);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const stdDev = Math.sqrt(
      values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length
    );

    data.forEach(point => {
      const zScore = Math.abs((point.value - mean) / stdDev);
      if (zScore > threshold) {
        let severity: 'low' | 'medium' | 'high' | 'critical';
        if (zScore > 4) severity = 'critical';
        else if (zScore > 3) severity = 'high';
        else if (zScore > 2.5) severity = 'medium';
        else severity = 'low';

        anomalies.push({
          timestamp: point.timestamp,
          value: point.value,
          expectedValue: mean,
          deviation: zScore,
          severity,
          description: `Value ${point.value} is ${zScore.toFixed(2)} standard deviations from mean`
        });
      }
    });

    return {
      id: `anomaly_${Date.now()}`,
      dataSource,
      anomalies,
      threshold,
      detectedAt: new Date().toISOString()
    };
  }

  // ============================================================================
  // Forecasting
  // ============================================================================

  async forecast(
    metric: string,
    historicalData: Array<{ timestamp: string; value: number }>,
    periodsAhead: number
  ): Promise<Forecast> {
    const predictions: ForecastPoint[] = [];

    // Simple linear regression forecast
    const n = historicalData.length;
    const lastValue = historicalData[n - 1].value;
    const trend = (historicalData[n - 1].value - historicalData[0].value) / n;

    for (let i = 1; i <= periodsAhead; i++) {
      const predictedValue = lastValue + (trend * i);
      const uncertainty = i * 0.1; // Uncertainty increases with time

      predictions.push({
        timestamp: new Date(Date.now() + i * 24 * 60 * 60 * 1000).toISOString(),
        value: predictedValue,
        lowerBound: predictedValue * (1 - uncertainty),
        upperBound: predictedValue * (1 + uncertainty),
        confidence: Math.max(0.5, 1 - (i * 0.05))
      });
    }

    return {
      id: `forecast_${Date.now()}`,
      metric,
      timeRange: {
        start: new Date().toISOString(),
        end: predictions[predictions.length - 1].timestamp
      },
      predictions,
      confidence: 0.75,
      methodology: 'linear_regression',
      createdAt: new Date().toISOString()
    };
  }

  // ============================================================================
  // Clustering
  // ============================================================================

  async cluster(
    dataSource: string,
    data: any[],
    numClusters: number
  ): Promise<ClusteringResult> {
    // Simulate clustering (in production, use actual clustering algorithm)
    const clusters: Cluster[] = [];

    for (let i = 0; i < numClusters; i++) {
      const clusterSize = Math.floor(data.length / numClusters);
      const members = data.slice(i * clusterSize, (i + 1) * clusterSize).map((_, idx) => `item_${idx}`);

      clusters.push({
        id: `cluster_${i}`,
        centroid: [Math.random() * 100, Math.random() * 100],
        members,
        size: members.length,
        characteristics: {
          avgValue: Math.random() * 100,
          variance: Math.random() * 10
        }
      });
    }

    return {
      id: `clustering_${Date.now()}`,
      dataSource,
      clusters,
      algorithm: 'kmeans',
      createdAt: new Date().toISOString()
    };
  }

  // ============================================================================
  // Image Analysis
  // ============================================================================

  async analyzeImage(imageUrl: string): Promise<ImageAnalysis> {
    // Simulate image analysis
    return {
      imageUrl,
      labels: [
        { label: 'document', confidence: 0.95 },
        { label: 'text', confidence: 0.89 },
        { label: 'paper', confidence: 0.76 }
      ],
      objects: [],
      metadata: {
        dimensions: '1920x1080',
        format: 'jpeg'
      }
    };
  }

  // ============================================================================
  // AutoML
  // ============================================================================

  async createAutoMLJob(data: {
    name: string;
    type: ModelType;
    datasetId: string;
    config?: Record<string, any>;
  }): Promise<AutoMLJob> {
    const now = new Date().toISOString();
    const record = await this.base("AutoMLJobs").create({
      name: data.name,
      type: data.type,
      status: 'pending',
      progress: 0,
      datasetId: data.datasetId,
      config: JSON.stringify(data.config || {}),
      createdAt: now
    });

    // Simulate training process
    setTimeout(async () => {
      await this.base("AutoMLJobs").update(record.id, {
        status: 'running',
        progress: 50,
        startedAt: new Date().toISOString()
      });

      setTimeout(async () => {
        await this.base("AutoMLJobs").update(record.id, {
          status: 'completed',
          progress: 100,
          results: JSON.stringify({
            accuracy: 0.85 + Math.random() * 0.1,
            bestModel: 'gradient_boosting',
            metrics: {
              precision: 0.87,
              recall: 0.83,
              f1Score: 0.85
            }
          }),
          completedAt: new Date().toISOString()
        });
      }, 5000);
    }, 2000);

    return this.mapRecordToAutoMLJob(record);
  }

  async getAutoMLJob(jobId: string): Promise<AutoMLJob | null> {
    try {
      const record = await this.base("AutoMLJobs").find(jobId);
      return this.mapRecordToAutoMLJob(record);
    } catch (error) {
      return null;
    }
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  private extractKeywords(text: string): string[] {
    // Simple keyword extraction
    const words = text.toLowerCase().split(/\W+/).filter(w => w.length > 4);
    return [...new Set(words)].slice(0, 10);
  }

  private extractEntities(text: string): Entity[] {
    const entities: Entity[] = [];

    // Email detection
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
    const emails = text.match(emailRegex) || [];
    emails.forEach(email => {
      entities.push({ text: email, type: 'email', confidence: 0.95 });
    });

    // URL detection
    const urlRegex = /https?:\/\/[^\s]+/g;
    const urls = text.match(urlRegex) || [];
    urls.forEach(url => {
      entities.push({ text: url, type: 'url', confidence: 0.95 });
    });

    return entities;
  }

  private extractTopics(text: string): string[] {
    // Simple topic extraction
    const commonTopics = ['business', 'technology', 'finance', 'marketing', 'sales'];
    return commonTopics.filter(() => Math.random() > 0.7).slice(0, 3);
  }

  private mapRecordToPrediction(record: any): Prediction {
    return {
      id: record.id,
      modelType: record.fields.modelType,
      inputData: record.fields.inputData ? JSON.parse(record.fields.inputData) : {},
      prediction: record.fields.prediction ? JSON.parse(record.fields.prediction) : {},
      confidence: record.fields.confidence ?? 0,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt
    };
  }

  private mapRecordToAutoMLJob(record: any): AutoMLJob {
    return {
      id: record.id,
      name: record.fields.name,
      type: record.fields.type,
      status: record.fields.status,
      progress: record.fields.progress ?? 0,
      datasetId: record.fields.datasetId,
      config: record.fields.config ? JSON.parse(record.fields.config) : {},
      results: record.fields.results ? JSON.parse(record.fields.results) : undefined,
      error: record.fields.error,
      startedAt: record.fields.startedAt,
      completedAt: record.fields.completedAt,
      createdAt: record.fields.createdAt
    };
  }

  async clearCache(): Promise<void> {
    this.modelsCache.clear();
  }
}

export const aiService = new AIService();
