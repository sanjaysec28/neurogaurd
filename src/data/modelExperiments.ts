export type ModelDeploymentStatus = 'deployed' | 'research_only';

export interface HeldOutModelResult {
  id: 'logistic-regression' | 'random-forest' | 'neuroguard-mlp';
  name: string;
  role: string;
  deploymentStatus: ModelDeploymentStatus;
  deploymentLabel: string;
  isStrongestHeldOut: boolean;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  prAuc: number;
  notes: string;
}

export interface DatasetEvaluationMetadata {
  datasetName: string;
  totalRecords: number;
  trainingRecords: number;
  testingRecords: number;
  totalFailureRecords: number;
  totalNormalRecords: number;
  testFailureRecords: number;
  testNormalRecords: number;
  inputFeatureCount: number;
  decisionThreshold: number;
  inputFeatures: readonly string[];
}

export interface MlpArchitectureSpec {
  modelName: string;
  topology: string;
  layers: readonly { name: string; dimensions: string; detail: string }[];
  framework: string;
  hiddenActivations: string;
  outputStage: string;
  trainableParameters: number;
  lossFunction: string;
  optimizer: string;
  learningRate: number;
}

export const DATASET_EVALUATION_INFO: DatasetEvaluationMetadata = {
  datasetName: 'AI4I 2020 Predictive Maintenance Dataset',
  totalRecords: 10000,
  trainingRecords: 8000,
  testingRecords: 2000,
  totalFailureRecords: 339,
  totalNormalRecords: 9661,
  testFailureRecords: 68,
  testNormalRecords: 1932,
  inputFeatureCount: 5,
  decisionThreshold: 0.5,
  inputFeatures: [
    'Air temperature [K]',
    'Process temperature [K]',
    'Rotational speed [rpm]',
    'Torque [Nm]',
    'Tool wear [min]',
  ],
};

export const NEUROGUARD_MLP_ARCHITECTURE: MlpArchitectureSpec = {
  modelName: 'NeuroGuard MLP (PyTorch)',
  topology: '5 → 64 → 32 → 1',
  layers: [
    { name: 'Input Layer', dimensions: '5 features', detail: 'Standardized AI4I 2020 sensor vector' },
    { name: 'Hidden Layer 1', dimensions: '5 → 64', detail: 'Linear + ReLU activation' },
    { name: 'Hidden Layer 2', dimensions: '64 → 32', detail: 'Linear + ReLU activation' },
    { name: 'Output Layer', dimensions: '32 → 1', detail: 'Single logit (+ sigmoid at inference)' },
  ],
  framework: 'PyTorch',
  hiddenActivations: 'ReLU',
  outputStage: 'One logit followed by sigmoid during inference',
  trainableParameters: 2497,
  lossFunction: 'BCEWithLogitsLoss',
  optimizer: 'Adam',
  learningRate: 0.001,
};

export const HELD_OUT_MODEL_RESULTS: readonly HeldOutModelResult[] = [
  {
    id: 'logistic-regression',
    name: 'Logistic Regression',
    role: 'Research baseline',
    deploymentStatus: 'research_only',
    deploymentLabel: 'Research Only (Not Deployed)',
    isStrongestHeldOut: false,
    accuracy: 0.9685,
    precision: 0.692308,
    recall: 0.132353,
    f1Score: 0.222222,
    prAuc: 0.437472,
    notes: 'Linear baseline on the imbalanced AI4I 2020 test split; low failure recall (13.24%).',
  },
  {
    id: 'random-forest',
    name: 'Random Forest',
    role: 'Research comparison model',
    deploymentStatus: 'research_only',
    deploymentLabel: 'Research Only (Not Deployed)',
    isStrongestHeldOut: true,
    accuracy: 0.9845,
    precision: 0.862745,
    recall: 0.647059,
    f1Score: 0.739496,
    prAuc: 0.818154,
    notes: 'Strongest overall held-out test metrics across accuracy, precision, recall, F1, and PR-AUC.',
  },
  {
    id: 'neuroguard-mlp',
    name: 'NeuroGuard MLP (PyTorch)',
    role: 'Proposed PyTorch model & deployed inference model',
    deploymentStatus: 'deployed',
    deploymentLabel: 'Deployed in FastAPI',
    isStrongestHeldOut: false,
    accuracy: 0.979,
    precision: 0.724138,
    recall: 0.617647,
    f1Score: 0.666667,
    prAuc: 0.761253,
    notes: 'Only model currently served by the deployed FastAPI inference endpoint (threshold 0.5).',
  },
];
