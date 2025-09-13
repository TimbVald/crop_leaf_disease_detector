import { analyzePlantImage } from './geminiService';
import { analyzeWithBackend, checkBackendHealth, getModelInfo } from './backendService';
import type { PredictionData, AnalysisRecord, EnvironmentalData, AnalysisService, ServiceConfig } from '../types';

// Configuration par défaut
const defaultConfig: ServiceConfig = {
    selectedService: 'gemini',
    backendUrl: 'http://localhost:8000',
    isBackendAvailable: false
};

// État global de la configuration
let currentConfig: ServiceConfig = { ...defaultConfig };

// Fonction pour initialiser et vérifier la disponibilité des services
export async function initializeServices(): Promise<ServiceConfig> {
    try {
        // Vérifier la disponibilité de l'API backend
        const isBackendAvailable = await checkBackendHealth();
        currentConfig.isBackendAvailable = isBackendAvailable;
        
        // Si le backend n'est pas disponible et qu'il était sélectionné, basculer vers Gemini
        if (!isBackendAvailable && currentConfig.selectedService === 'backend') {
            currentConfig.selectedService = 'gemini';
            console.warn('Backend API not available, switching to Gemini service');
        }
        
        return { ...currentConfig };
    } catch (error) {
        console.error('Error initializing services:', error);
        currentConfig.isBackendAvailable = false;
        currentConfig.selectedService = 'gemini';
        return { ...currentConfig };
    }
}

// Fonction pour changer le service d'analyse
export async function setAnalysisService(service: AnalysisService): Promise<boolean> {
    if (service === 'backend') {
        // Vérifier que le backend est disponible
        const isAvailable = await checkBackendHealth();
        if (!isAvailable) {
            console.error('Cannot switch to backend service: API not available');
            return false;
        }
        currentConfig.isBackendAvailable = true;
    }
    
    currentConfig.selectedService = service;
    return true;
}

// Fonction pour obtenir la configuration actuelle
export function getCurrentConfig(): ServiceConfig {
    return { ...currentConfig };
}

// Fonction principale d'analyse qui utilise le service sélectionné
export async function* analyzeImage(
    imageFile: File, 
    environmentalData?: EnvironmentalData, 
    previousAnalysis?: AnalysisRecord
): AsyncGenerator<string, void, unknown> {
    try {
        if (currentConfig.selectedService === 'backend' && currentConfig.isBackendAvailable) {
            // Utiliser l'API backend
            yield* analyzeWithBackend(imageFile, environmentalData, previousAnalysis);
        } else {
            // Utiliser l'API Gemini (par défaut)
            yield* analyzePlantImage(imageFile, environmentalData, previousAnalysis);
        }
    } catch (error) {
        console.error(`Error with ${currentConfig.selectedService} service:`, error);
        
        // Si l'erreur vient du backend, essayer de basculer vers Gemini
        if (currentConfig.selectedService === 'backend') {
            console.warn('Backend service failed, attempting to use Gemini service as fallback');
            currentConfig.selectedService = 'gemini';
            yield* analyzePlantImage(imageFile, environmentalData, previousAnalysis);
        } else {
            throw error;
        }
    }
}

// Fonction pour obtenir les informations sur le service actuel
export async function getServiceInfo(): Promise<any> {
    if (currentConfig.selectedService === 'backend' && currentConfig.isBackendAvailable) {
        try {
            const modelInfo = await getModelInfo();
            return {
                service: 'backend',
                ...modelInfo,
                url: currentConfig.backendUrl
            };
        } catch (error) {
            console.error('Error getting backend info:', error);
            return {
                service: 'backend',
                status: 'error',
                error: 'Unable to get backend information'
            };
        }
    } else {
        return {
            service: 'gemini',
            model_name: 'gemini-2.5-flash',
            status: 'available',
            description: 'Direct Gemini API integration'
        };
    }
}

// Fonction utilitaire pour rafraîchir le statut du backend
export async function refreshBackendStatus(): Promise<boolean> {
    try {
        const isAvailable = await checkBackendHealth();
        currentConfig.isBackendAvailable = isAvailable;
        return isAvailable;
    } catch {
        currentConfig.isBackendAvailable = false;
        return false;
    }
}