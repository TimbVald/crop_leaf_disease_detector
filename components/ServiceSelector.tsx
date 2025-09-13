import React, { useState, useEffect } from 'react';
import { initializeServices, setAnalysisService, getCurrentConfig, getServiceInfo, refreshBackendStatus } from '../services/analysisService';
import type { AnalysisService, ServiceConfig } from '../types';

interface ServiceSelectorProps {
  onServiceChange?: (service: AnalysisService) => void;
}

export function ServiceSelector({ onServiceChange }: ServiceSelectorProps): React.ReactNode {
  const [config, setConfig] = useState<ServiceConfig>(getCurrentConfig());
  const [serviceInfo, setServiceInfo] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Initialiser les services au montage du composant
  useEffect(() => {
    const initialize = async () => {
      setIsLoading(true);
      try {
        const newConfig = await initializeServices();
        setConfig(newConfig);
        const info = await getServiceInfo();
        setServiceInfo(info);
      } catch (error) {
        console.error('Error initializing services:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initialize();
  }, []);

  const handleServiceChange = async (service: AnalysisService) => {
    setIsLoading(true);
    try {
      const success = await setAnalysisService(service);
      if (success) {
        const newConfig = getCurrentConfig();
        setConfig(newConfig);
        const info = await getServiceInfo();
        setServiceInfo(info);
        onServiceChange?.(service);
      } else {
        alert('Impossible de basculer vers le service backend. Vérifiez que l\'API est en cours d\'exécution.');
      }
    } catch (error) {
      console.error('Error changing service:', error);
      alert('Erreur lors du changement de service.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefreshBackend = async () => {
    setIsRefreshing(true);
    try {
      const isAvailable = await refreshBackendStatus();
      const newConfig = getCurrentConfig();
      setConfig(newConfig);
      
      if (isAvailable) {
        const info = await getServiceInfo();
        setServiceInfo(info);
      }
    } catch (error) {
      console.error('Error refreshing backend status:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
        <div className="flex items-center gap-2">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-emerald-400"></div>
          <span className="text-slate-300">Initialisation des services...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
      <h3 className="text-lg font-semibold text-white mb-3">Service d'Analyse</h3>
      
      <div className="space-y-3">
        {/* Sélecteur de service */}
        <div className="flex gap-2">
          <button
            onClick={() => handleServiceChange('gemini')}
            disabled={isLoading}
            className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
              config.selectedService === 'gemini'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            API Gemini Directe
          </button>
          
          <button
            onClick={() => handleServiceChange('backend')}
            disabled={isLoading || !config.isBackendAvailable}
            className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
              config.selectedService === 'backend'
                ? 'bg-emerald-600 text-white'
                : config.isBackendAvailable
                ? 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                : 'bg-slate-700 text-slate-500 cursor-not-allowed'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            API Backend Locale
          </button>
        </div>

        {/* Statut du backend */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${
              config.isBackendAvailable ? 'bg-green-400' : 'bg-red-400'
            }`}></div>
            <span className="text-sm text-slate-300">
              Backend: {config.isBackendAvailable ? 'Disponible' : 'Indisponible'}
            </span>
          </div>
          
          <button
            onClick={handleRefreshBackend}
            disabled={isRefreshing}
            className="text-xs text-emerald-400 hover:text-emerald-300 disabled:opacity-50"
          >
            {isRefreshing ? 'Actualisation...' : 'Actualiser'}
          </button>
        </div>

        {/* Informations sur le service actuel */}
        <div className="bg-slate-900 rounded-md p-3 text-xs">
          <div className="text-slate-400 mb-1">Service actuel:</div>
          <div className="text-white font-medium">
            {config.selectedService === 'backend' ? 'API Backend Locale' : 'API Gemini Directe'}
          </div>
          
          {/* Affichage des informations du service */}
          {config.selectedService === 'backend' && config.isBackendAvailable ? (
            <>
              {serviceInfo?.model_name && (
                <div className="text-slate-300 mt-1">
                  Modèle: {serviceInfo.model_name}
                </div>
              )}
              {serviceInfo?.architecture && (
                <div className="text-slate-300 mt-1">
                  Architecture: {serviceInfo.architecture}
                </div>
              )}
              {serviceInfo?.dataset && (
                <div className="text-slate-300 mt-1">
                  Dataset: {serviceInfo.dataset}
                </div>
              )}
              {serviceInfo?.supported_crops && serviceInfo.supported_crops.length > 0 && (
                <div className="text-slate-300 mt-1">
                  Cultures supportées: {serviceInfo.supported_crops.join(', ')}
                </div>
              )}
              <div className="text-green-400 mt-1">
                Statut: {serviceInfo?.model_loaded ? 'Modèle chargé' : 'En cours de chargement'}
              </div>
            </>
          ) : config.selectedService === 'gemini' ? (
            <>
              <div className="text-slate-300 mt-1">
                Modèle: Gemini 2.5 Flash
              </div>
              <div className="text-green-400 mt-1">
                Statut: Disponible
              </div>
              <div className="text-slate-300 mt-1">
                Description: Intégration directe de l'API Gemini
              </div>
            </>
          ) : (
            <div className="text-red-400 mt-1">
              Service backend indisponible
            </div>
          )}
        </div>
      </div>
    </div>
  );
}