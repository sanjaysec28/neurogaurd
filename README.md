# NeuroGuard

### Robust and Explainable Neural Networks for Predictive Maintenance Under Sensor Uncertainty

NeuroGuard is an AI-based predictive-maintenance prototype for CNC milling and machine-tool operations. It uses five machine parameters to estimate failure risk and explores how prediction performance changes when sensor readings are noisy or missing. A React dashboard communicates with a PyTorch model served through a FastAPI backend.

> **Project status:** Academic prototype. The current application accepts sensor values through its interface/API. Direct connection to a physical CNC machine, PLC, SCADA system, or industrial gateway has **not** been implemented.

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Objectives](#objectives)
- [Key Features](#key-features)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Dataset](#dataset)
- [Model Development](#model-development)
- [Model Evaluation](#model-evaluation)
- [Robustness Experiments](#robustness-experiments)
- [Explainability](#explainability)
- [Application Pages](#application-pages)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Frontend](#1-frontend)
  - [Backend](#2-backend)
- [API Reference](#api-reference)
- [Deployment Configuration](#deployment-configuration)
- [Limitations](#limitations)
- [Future Improvements](#future-improvements)
- [Team](#team)
- [Acknowledgements](#acknowledgements)

---

## Problem Statement

**How can we predict unexpected failures in CNC milling machines using sensor data and ensure reliable predictions even when sensor readings are noisy or missing?**

Unexpected machine failures can interrupt production, increase maintenance costs, and reduce productivity. NeuroGuard explores the use of machine-learning models to estimate failure risk from operating parameters and to study model reliability under imperfect sensor conditions.

## Objectives

1. Develop a predictive-maintenance model using relevant machine operating parameters.
2. Compare Logistic Regression, Random Forest, and a neural-network model.
3. Study the effect of class imbalance on failure detection.
4. Evaluate model behaviour under different levels of sensor noise and missing data.
5. Use feature-attribution techniques to make model behaviour easier to interpret.
6. Provide an interactive dashboard for entering machine values and viewing prediction results.

## Key Features

- **Failure-risk prediction:** Estimates the probability of failure from five machine parameters.
- **Interactive dashboard:** Provides a user interface for entering sensor readings and viewing the prediction.
- **Model comparison:** Presents evaluation results for Logistic Regression, Random Forest, and the NeuroGuard MLP.
- **Robustness analysis:** Includes experiments with sensor noise and missing-value conditions.
- **Explainability:** Displays global SHAP feature importance calculated for the Random Forest model.
- **Prediction history:** Stores prediction records in the user's browser for viewing and export.
- **CNC visualisation:** Includes an interactive 3D CNC machine model with illustrative parameter hotspots.
- **Backend health check:** Reads the health status of the FastAPI inference service.

## System Architecture

```text
                User / Maintenance Team
                           |
                           v
                React + TypeScript UI
                           |
                           | HTTP request
                           v
                    FastAPI Backend
                           |
             Input validation and scaling
                           |
                           v
                 PyTorch MLP Model
                           |
                           v
             Failure Probability / Result
                           |
                           v
                 React Results Dashboard
```

### Proposed industrial data flow

The following is a **future integration concept**, not a currently implemented connection:

```text
CNC Machine / Machine Controller
                |
                v
       PLC / Industrial Gateway
                |
                v
     Data Acquisition and Validation
                |
                v
       Preprocessing and Scaling
                |
                v
       NeuroGuard Prediction API
                |
                v
       Dashboard and Human Review
```

A real deployment could obtain available readings from a CNC controller or use suitable retrofit instrumentation where required. Protocols such as OPC UA or MQTT may be evaluated during a future integration phase. Maintenance decisions should remain under the control of qualified personnel.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS v4 |
| Backend API | Python, FastAPI, Uvicorn |
| Neural network | PyTorch |
| Data processing and ML experiments | Pandas, NumPy, scikit-learn |
| Explainability | SHAP |
| 3D visualisation | Three.js-based GLB model viewer |
| Backend hosting | Render |
| Frontend hosting target | Vercel |

## Dataset

NeuroGuard uses the **AI4I 2020 Predictive Maintenance Dataset**. It contains 10,000 synthetic records representing a predictive-maintenance scenario. It is not a live data feed from a physical CNC machine.

- **Records:** 10,000
- **Original columns:** 14
- **Normal records:** 9,661
- **Failure records:** 339
- **Failure proportion:** 3.39%

### Input features

The model uses the following five input features:

| Feature | Unit | Description |
|---|---:|---|
| Air temperature | K | Ambient air temperature |
| Process temperature | K | Machine process temperature |
| Rotational speed | rpm | Rotational speed |
| Torque | Nm | Applied torque |
| Tool wear | min | Tool usage time represented as wear duration |

Identifier and failure-mode columns are excluded from the five-feature model input to avoid using identifier information or target-related leakage.

**Dataset source:** [UCI Machine Learning Repository — AI4I 2020 Predictive Maintenance Dataset](https://archive.ics.uci.edu/dataset/601/ai4i+2020+predictive+maintenance+dataset)

## Model Development

Three models were developed and evaluated:

1. **Logistic Regression** — baseline classification model.
2. **Random Forest** — tree-based comparison model.
3. **NeuroGuard MLP** — PyTorch multilayer perceptron used by the deployed prediction API.

### NeuroGuard MLP architecture

```text
Input layer:       5 features
       |
       v
Hidden layer 1:    64 neurons + ReLU
       |
       v
Hidden layer 2:    32 neurons + ReLU
       |
       v
Output layer:      1 logit
       |
       v
Sigmoid probability at inference
```

- **Trainable parameters:** 2,497
- **Loss:** `BCEWithLogitsLoss`
- **Optimizer:** Adam
- **Learning rate:** 0.001
- **Batch size:** 64
- **Maximum epochs:** 100
- **Early stopping patience:** 12 epochs
- **Decision threshold:** 0.5
- **Data split:** Stratified 80:20 train/test split with `random_state=42`
- **Scaling:** `StandardScaler`, fitted on the training data only

The class distribution is imbalanced, so class-weighting and resampling approaches were also explored during experimentation. The reported model comparison below uses the held-out test results recorded for the project.

## Model Evaluation

The following results are from the project's held-out test evaluation.

| Model | Accuracy | Precision | Recall | F1-score | PR-AUC |
|---|---:|---:|---:|---:|---:|
| Logistic Regression | 96.85% | 69.23% | 13.24% | 22.22% | 0.4375 |
| Random Forest | **98.45%** | **86.27%** | **64.71%** | **73.95%** | **0.8182** |
| NeuroGuard MLP | 97.90% | 72.41% | 61.76% | 66.67% | 0.7613 |

Random Forest achieved the strongest results across the reported held-out test metrics. The PyTorch MLP is used by the live inference API as the project's neural-network implementation. Accuracy is shown alongside precision, recall, F1-score, and PR-AUC because the dataset contains substantially fewer failure records than normal records.

## Robustness Experiments

Experiments were conducted to examine how model performance changes when sensor input quality is degraded.

- **Sensor noise:** evaluated at 0%, 10%, 20%, and 30% noise levels.
- **Missing values:** evaluated at 0%, 10%, 20%, and 30% missingness levels.
- **Models/settings:** experiments include Random Forest and MLP configurations, with class-imbalance handling variants.
- **Evaluation:** accuracy, precision, recall, F1-score, and PR-AUC were monitored.

The experiments show that performance can change as sensor quality degrades. The results should be interpreted as controlled experiments on the AI4I 2020 dataset, not as a guarantee of performance on a physical CNC machine.

## Explainability

The project uses **SHAP TreeExplainer** to calculate global feature importance for the Random Forest model. The reported mean absolute SHAP values are:

| Feature | Mean absolute SHAP value |
|---|---:|
| Torque [Nm] | 0.033792 |
| Air temperature [K] | 0.027364 |
| Rotational speed [rpm] | 0.027066 |
| Tool wear [min] | 0.019554 |
| Process temperature [K] | 0.011643 |

These values describe each feature's average contribution magnitude to the Random Forest model output for the analysed samples. They do not establish a causal relationship. The SHAP results shown in the application are for the Random Forest model, not the deployed MLP.

## Application Pages

The frontend includes the following routes:

| Route | Purpose |
|---|---|
| `/dashboard` | Project overview, backend health, and latest prediction summary |
| `/predict` | Enter five machine parameters and request a prediction |
| `/explainability` | View global SHAP feature importance |
| `/robustness` | Explore noise and missing-value experiment results |
| `/models` | Compare model performance |
| `/history` | Review, search, sort, and export browser-stored predictions |
| `/settings` | View and manage application settings |

Prediction history is stored in browser `localStorage`; it is not a centralised multi-user database.

## Project Structure

The frontend and backend may be maintained as separate repositories. The following is the logical structure of the project components; frontend supporting files and configuration may vary by repository version.

```text
NeuroGuard/
|
|-- frontend/
|   |-- public/
|   |   `-- models/
|   |       `-- cnc-vertical-machining-centre4.glb
|   |
|   |-- src/
|   |   |-- services/
|   |   |   `-- predictionService.ts
|   |   `-- ... pages, components, and application code
|   |
|   |-- .env.example
|   |-- vercel.json
|   `-- package.json
|
`-- backend/
    |-- app.py
    |-- requirements.txt
    `-- models/
        |-- best_mlp.pth
        |-- scaler.pkl
        `-- metadata.json
```

The CNC asset path is intentionally kept as:

`public/models/cnc-vertical-machining-centre4.glb`

The frontend loads it from:

`/models/cnc-vertical-machining-centre4.glb`

## Getting Started

### 1. Frontend

**Prerequisites:** Node.js and npm.

1. Open the frontend project directory.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file in the frontend project root and configure the backend URL:

   ```env
   VITE_API_BASE_URL=http://localhost:8000
   ```

   For the hosted backend, use:

   ```env
   VITE_API_BASE_URL=https://neuroguard-backend-7vsz.onrender.com
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local URL printed by Vite in your browser.

To create and preview a production build:

```bash
npm run build
npm run preview
```

### 2. Backend

**Prerequisites:** Python and pip.

1. Open the backend project directory.
2. Create a virtual environment:

   ```bash
   python -m venv .venv
   ```

3. Activate it.

   **Windows PowerShell:**

   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```

   **macOS / Linux:**

   ```bash
   source .venv/bin/activate
   ```

4. Install the backend dependencies:

   ```bash
   pip install -r requirements.txt
   ```

5. Confirm that the trained model files are present:

   ```text
   models/best_mlp.pth
   models/scaler.pkl
   models/metadata.json
   ```

6. Start the API:

   ```bash
   uvicorn app:app --reload --host 0.0.0.0 --port 8000
   ```

The API will be available at `http://localhost:8000`.

Interactive API documentation is available at `http://localhost:8000/docs` when the backend is running.

## API Reference

The FastAPI backend exposes these endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Check backend and model/scaler loading status |
| `POST` | `/api/predict` | Generate a failure-risk prediction from the five input parameters |

### Health check example

```bash
curl http://localhost:8000/api/health
```

A healthy service reports its status and whether the PyTorch model and scaler are loaded. The exact response is generated by the running backend.

### Prediction endpoint

Send the five required machine parameters to `POST /api/predict`. Use the request schema displayed by the running API at `/docs` as the authoritative payload definition. The backend applies the saved preprocessing scaler and the trained MLP before returning the prediction result.

## Deployment Configuration

- **Backend hosting:** Render
- **Configured backend URL:** [https://neuroguard-backend-7vsz.onrender.com](https://neuroguard-backend-7vsz.onrender.com)
- **Frontend deployment target:** Vercel

For a Vercel frontend deployment, set the environment variable below in the project's deployment settings and trigger a new deployment after changing it:

```env
VITE_API_BASE_URL=https://neuroguard-backend-7vsz.onrender.com
```

The production frontend URL and its end-to-end deployment verification should be added here once confirmed.

## Limitations

- AI4I 2020 is a synthetic dataset; it does not represent a validated dataset collected from the target CNC machine.
- The current prototype uses manually entered values or application/API requests; it does not stream live sensor data from a CNC machine.
- PLC, SCADA, OPC UA, MQTT, and industrial gateway integration are proposed future work, not implemented features.
- Model performance on the dataset does not guarantee equivalent performance in a real manufacturing environment.
- SHAP values indicate model attribution, not causation.
- Prediction history is browser-local and is not shared across users or devices.
- The system is a decision-support prototype and must not be used as the sole basis for machine shutdown or safety-critical maintenance decisions.

## Future Improvements

- Validate the model using real operating data from a CNC machine.
- Integrate with supported CNC controller data interfaces or suitable retrofit sensors.
- Evaluate industrial communication options such as OPC UA or MQTT.
- Add timestamped live data ingestion, data-quality checks, and monitoring.
- Calibrate risk thresholds with machine-specific validation and maintenance feedback.
- Add secure user accounts and centralised prediction storage if multi-user deployment is required.
- Conduct field testing with maintenance engineers before any operational use.

## Team

Add the project team members, faculty guide, department, and institution details here before submitting or publishing the repository.

## Acknowledgements

- [UCI Machine Learning Repository](https://archive.ics.uci.edu/) for hosting the AI4I 2020 Predictive Maintenance Dataset.
- The developers and maintainers of [PyTorch](https://pytorch.org/), [FastAPI](https://fastapi.tiangolo.com/), [React](https://react.dev/), and the open-source libraries used in this project.

---

## Disclaimer

NeuroGuard is an academic research and demonstration prototype. Predictions are estimates produced by a model trained on a synthetic dataset. They are not guarantees of machine failure, and the application is not certified for industrial safety or autonomous machine control.
