# Diagramme de séquence - Application de détection de maladies des plantes

Ce diagramme illustre le fonctionnement complet de l'application, depuis l'initialisation jusqu'à l'affichage des résultats d'analyse.

```plantuml
@startuml
!theme plain
title Flux d'analyse des maladies des plantes

actor Utilisateur as U
participant "App.tsx" as App
participant "ImageUploader" as Upload
participant "AnalysisService" as AS
participant "BackendService" as BS
participant "API Backend\n(FastAPI)" as API
participant "GeminiService" as GS
participant "Google Gemini\nAPI" as Gemini
participant "PredictionResult" as Result

== Initialisation ==
U -> App: Ouverture de l'application
activate App
App -> AS: Initialisation des services
activate AS
AS -> BS: checkBackendHealth()
activate BS
BS -> API: GET /health
activate API
API --> BS: {status: "healthy"}
deactivate API
BS --> AS: Backend disponible
deactivate BS
AS --> App: Configuration: Backend actif
deactivate AS
App --> U: Interface prête (vue PROFILER)
deactivate App

== Upload d'image ==
U -> Upload: Sélection d'une image
activate Upload
Upload -> Upload: Validation du fichier\n(type, taille)
Upload -> App: handleImageUpload(file)
activate App
App -> App: setImageFile(file)\nsetCurrentView(ANALYSIS)
App --> Upload: Image acceptée
deactivate Upload
App --> U: Transition vers vue ANALYSIS
deactivate App

== Saisie des données environnementales ==
U -> App: Saisie données environnementales\n(température, humidité, localisation)
activate App
App -> App: setEnvironmentalData(data)
App --> U: Données enregistrées
deactivate App

== Lancement de l'analyse ==
U -> App: Clic sur "Analyser"
activate App
App -> AS: analyzeImage(imageFile, environmentalData, previousAnalyses)
activate AS
AS -> AS: getCurrentConfig()\n→ Backend sélectionné

alt Backend disponible
    AS -> BS: analyzeWithBackend(imageFile, environmentalData, previousAnalyses)
    activate BS
    BS -> BS: Préparation FormData\n- image: File\n- environmental_data: JSON\n- previous_analyses: JSON
    BS -> API: POST /analyze (FormData)
    activate API
    API -> API: Validation des données
    API -> API: Conversion image → PIL
    API -> API: Classification avec modèle ViT
    API -> API: parse_label() → culture et maladie
    API -> API: Génération recommandations\navec Gemini
    
    loop Streaming de la réponse
        API --> BS: Chunk de données JSON
        BS -> BS: Parsing du chunk
        BS -> AS: Données partielles
        AS -> App: Mise à jour progressive
        App -> Result: Affichage partiel
        Result --> U: Résultats en temps réel
    end
    
    API --> BS: Réponse complète
    deactivate API
    BS -> BS: Mapping vers format frontend
    BS --> AS: AnalysisResponse complète
    deactivate BS
    
else Backend indisponible
    AS -> GS: analyzePlantImage(imageFile, environmentalData, previousAnalyses)
    activate GS
    GS -> GS: fileToGenerativePart(imageFile)
    GS -> GS: buildPrompt(environmentalData, previousAnalyses)
    GS -> Gemini: generateContentStream(prompt + image)
    activate Gemini
    
    loop Streaming de la réponse
        Gemini --> GS: Chunk de texte
        GS -> GS: Parsing JSON progressif
        GS -> AS: Données partielles
        AS -> App: Mise à jour progressive
        App -> Result: Affichage partiel
        Result --> U: Résultats en temps réel
    end
    
    Gemini --> GS: Réponse complète
    deactivate Gemini
    GS -> GS: Validation du schéma de réponse
    GS --> AS: AnalysisResponse complète
    deactivate GS
end

AS --> App: Analyse terminée
deactivate AS
App -> App: setCurrentView(RESULT)\nsetPredictionData(response)
App --> U: Transition vers vue RESULT
deactivate App

== Affichage des résultats ==
U -> Result: Consultation des résultats
activate Result
Result -> Result: Affichage des informations:\n- Culture détectée\n- Maladie identifiée\n- Niveau de confiance\n- Recommandations de traitement\n- Informations sur les pests\n- Données nutritionnelles
Result --> U: Résultats complets affichés
deactivate Result

== Gestion d'erreur (optionnel) ==
note over AS, API: En cas d'erreur Backend
AS -> AS: Basculement automatique vers Gemini
AS -> GS: analyzePlantImage() [fallback]
activate GS
GS --> AS: Réponse Gemini
deactivate GS
AS --> App: Résultats via service de secours

@enduml
```

## Description des composants

### Frontend (React + TypeScript)
- **App.tsx** : Composant principal gérant les états et la navigation entre les vues
- **ImageUploader** : Composant de sélection et validation des images
- **AnalysisService** : Orchestrateur principal gérant le choix entre Backend et Gemini
- **BackendService** : Interface avec l'API FastAPI locale
- **GeminiService** : Interface avec l'API Google Gemini
- **PredictionResult** : Composant d'affichage des résultats d'analyse

### Backend (FastAPI + Python)
- **API Backend** : Serveur FastAPI avec endpoints `/health`, `/analyze`, `/classify`, `/treatment`
- **Modèle ViT** : Modèle de classification d'images pré-entraîné
- **Gemini Integration** : Utilisation de l'API Gemini pour les recommandations

## Flux principaux

1. **Initialisation** : Vérification de la disponibilité du backend au démarrage
2. **Upload** : Sélection et validation de l'image de la plante
3. **Configuration** : Saisie des données environnementales (optionnel)
4. **Analyse** : Traitement de l'image avec choix automatique du service
5. **Streaming** : Réception progressive des résultats pour une meilleure UX
6. **Affichage** : Présentation des résultats avec recommandations détaillées
7. **Fallback** : Basculement automatique vers Gemini en cas de problème backend

## Points clés

- **Architecture hybride** : Possibilité d'utiliser le backend local ou l'API Gemini
- **Streaming en temps réel** : Affichage progressif des résultats
- **Gestion robuste des erreurs** : Fallback automatique entre services
- **Interface responsive** : Navigation fluide entre les différentes vues
- **Données structurées** : Types TypeScript stricts pour la cohérence des données