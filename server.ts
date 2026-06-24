import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { compileSoftware } from './server/pipeline';
import { EVAL_DATASET } from './server/dataset';
import { EvalRunResult } from './src/types';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Use body-parser middleware for JSON requests
  app.use(express.json({ limit: '10mb' }));

  // API Endpoint: Health Check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // API Endpoint: Software Compilation Pipeline
  app.post('/api/pipeline/compile', async (req, res) => {
    const { prompt } = req.body;
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Prompt is required and must be a string' });
    }

    try {
      console.log(`Starting compilation pipeline for: "${prompt.slice(0, 60)}..."`);
      const result = await compileSoftware(prompt);
      res.json(result);
    } catch (error: any) {
      console.error('Compilation endpoint failed:', error);
      res.status(500).json({ 
        error: 'Internal compilation failure', 
        details: error?.message || 'Unknown error' 
      });
    }
  });

  // API Endpoint: Get Evaluation Dataset
  app.get('/api/evaluation/dataset', (req, res) => {
    res.json(EVAL_DATASET);
  });

  // API Endpoint: Run Single Evaluation Prompt
  app.post('/api/evaluation/run-single', async (req, res) => {
    const { promptId } = req.body;
    if (!promptId) {
      return res.status(400).json({ error: 'promptId is required' });
    }

    const item = EVAL_DATASET.find(p => p.id === promptId);
    if (!item) {
      return res.status(404).json({ error: `Prompt ID "${promptId}" not found in dataset` });
    }

    try {
      console.log(`Evaluating prompt [${item.id}]: "${item.prompt.slice(0, 60)}..."`);
      const startTime = Date.now();
      const result = await compileSoftware(item.prompt);
      const latencyMs = Date.now() - startTime;

      const errorsCount = result.validationIssues.filter(i => i.severity === 'error').length;
      const warningsCount = result.validationIssues.filter(i => i.severity === 'warning').length;

      const runResult: EvalRunResult = {
        id: Math.random().toString(36).substr(2, 9),
        promptId: item.id,
        promptText: item.prompt,
        success: result.success,
        stagesCompleted: result.stages.filter(s => s.status === 'completed' || s.status === 'repaired').length,
        latencyMs,
        cost: result.metrics.totalCost,
        repairAttempts: result.metrics.repairAttempts,
        issuesFound: (result.rawSchema ? 1 : 0) ? (errorsCount + warningsCount) : 10, // if raw schema generation fails, assume heavy issues
        issuesRemaining: errorsCount
      };

      res.json({
        runResult,
        compileResult: result
      });
    } catch (error: any) {
      console.error(`Evaluation failed for prompt ${promptId}:`, error);
      res.json({
        runResult: {
          id: Math.random().toString(36).substr(2, 9),
          promptId: item.id,
          promptText: item.prompt,
          success: false,
          stagesCompleted: 0,
          latencyMs: 0,
          cost: 0,
          repairAttempts: 0,
          issuesFound: 1,
          issuesRemaining: 1
        },
        error: error?.message || 'Execution error'
      });
    }
  });

  // Vite Middleware Setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Vite development server mounted as middleware.');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('Production static asset serving mounted.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
