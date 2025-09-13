import type { PredictionData, AnalysisRecord, EnvironmentalData } from '../types';

const API_BASE_URL = 'http://localhost:8000';

export async function* analyzeWithBackend(
    imageFile: File, 
    environmentalData?: EnvironmentalData, 
    previousAnalysis?: AnalysisRecord
): AsyncGenerator<string, void, unknown> {
    try {
        // Préparer les données du formulaire
        const formData = new FormData();
        formData.append('file', imageFile);
        
        // Ajouter les données environnementales si disponibles
        if (environmentalData) {
            formData.append('environmental_data', JSON.stringify(environmentalData));
        }
        
        // Ajouter l'analyse précédente si disponible
        if (previousAnalysis) {
            formData.append('previous_analysis', JSON.stringify(previousAnalysis));
        }

        // Faire l'appel à l'API backend
        const response = await fetch(`${API_BASE_URL}/analyze`, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ detail: 'Unknown error' }));
            throw new Error(`API Error: ${errorData.detail || response.statusText}`);
        }

        // Vérifier si la réponse est en streaming
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('text/plain')) {
            // Réponse en streaming
            const reader = response.body?.getReader();
            if (!reader) {
                throw new Error('Unable to read response stream');
            }

            const decoder = new TextDecoder();
            let buffer = '';

            try {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    buffer += decoder.decode(value, { stream: true });
                    
                    // Émettre chaque chunk reçu
                    const chunk = decoder.decode(value, { stream: true });
                    if (chunk) {
                        yield chunk;
                    }
                }
            } finally {
                reader.releaseLock();
            }
        } else {
            // Réponse JSON directe
            const data = await response.json();
            
            // Mapper les données du backend vers le format PredictionData attendu par le frontend
            const isHealthy = data.classification?.disease === 'Healthy' || 
                             data.classification?.disease === 'healthy' ||
                             data.classification?.disease?.toLowerCase().includes('healthy');
            
            // Combiner toutes les suggestions de traitement
            const allTreatments = [
                ...(data.treatment?.immediate_actions || []),
                ...(data.treatment?.treatment_options?.organic || []),
                ...(data.treatment?.treatment_options?.chemical || []),
                ...(data.treatment?.treatment_options?.cultural || [])
            ];
            
            const mappedData = {
                plantName: data.classification?.crop || 'Unknown Plant',
                isHealthy: isHealthy,
                diseaseName: data.classification?.disease || 'Unknown',
                description: data.classification?.disease_info || 'No description available',
                treatmentSuggestions: allTreatments,
                benefits: isHealthy ? ['Plant appears healthy', 'Continue current care routine'] : [],
                confidenceScore: data.classification?.confidence || 0,
                preventativeCareTips: data.treatment?.prevention_strategy || [],
                progressAssessment: 'N/A' as const,
                comparativeAnalysis: `${data.treatment?.expected_timeline || 'Timeline not available'}. Confidence: ${data.treatment?.confidence_level || 'Unknown'}`,
                pestIdentification: [], // Le backend ne fournit pas cette information structurée
                nutrientDeficiencies: [] // Le backend ne fournit pas cette information structurée
            };
            
            yield JSON.stringify(mappedData);
        }

    } catch (error) {
        console.error('Error analyzing image with backend API:', error);
        
        if (error instanceof TypeError && error.message.includes('fetch')) {
            throw new Error('Unable to connect to the backend API. Please ensure the server is running on http://localhost:8000');
        }
        
        if (error instanceof Error) {
            throw error;
        }
        
        throw new Error('An unexpected error occurred while communicating with the backend API.');
    }
}

// Fonction utilitaire pour vérifier si l'API backend est disponible
export async function checkBackendHealth(): Promise<boolean> {
    try {
        const response = await fetch(`${API_BASE_URL}/health`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
            },
        });
        return response.ok;
    } catch {
        return false;
    }
}

// Fonction pour obtenir les informations sur le modèle
export async function getModelInfo(): Promise<any> {
    try {
        const response = await fetch(`${API_BASE_URL}/model-info`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
            },
        });
        
        if (!response.ok) {
            throw new Error('Failed to get model info');
        }
        
        return await response.json();
    } catch (error) {
        console.error('Error getting model info:', error);
        throw error;
    }
}