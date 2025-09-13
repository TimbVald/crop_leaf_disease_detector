export interface PestInfo {
  name: string;
  description: string;
  remedy: string[];
}

export interface NutrientInfo {
  name: string;
  description: string;
  remedy: string[];
}

export interface EnvironmentalData {
  sunlight: string;
  watering: string;
  notes: string;
  organicPreference: boolean;
  location: {
    latitude: number;
    longitude: number;
  } | null;
}

export interface PredictionData {
  plantName: string;
  isHealthy: boolean;
  diseaseName: string;
  description: string;
  treatmentSuggestions: string[];
  benefits: string[];
  confidenceScore: number;
  preventativeCareTips: string[];
  progressAssessment: 'Improved' | 'Worsened' | 'Unchanged' | 'N/A';
  comparativeAnalysis: string;
  pestIdentification: PestInfo[];
  nutrientDeficiencies: NutrientInfo[];
}

export interface AnalysisRecord extends PredictionData {
  id: string; // unique ID for this analysis
  date: string; // ISO string date
  imageUrl: string; // data URL for the image
  environmentalData: EnvironmentalData;
}

export interface PlantProfile {
  id: string; // unique ID for the plant
  name: string;
  analysisHistory: AnalysisRecord[];
}

// Types pour l'API backend
export interface BackendHealthResponse {
  status: string;
  message: string;
}

export interface BackendModelInfo {
  model_name: string;
  model_version: string;
  api_version: string;
  status: string;
}

export interface BackendErrorResponse {
  detail: string;
}

// Type pour le sélecteur de service d'analyse
export type AnalysisService = 'gemini' | 'backend';

// Interface pour la configuration du service
export interface ServiceConfig {
  selectedService: AnalysisService;
  backendUrl: string;
  isBackendAvailable: boolean;
}