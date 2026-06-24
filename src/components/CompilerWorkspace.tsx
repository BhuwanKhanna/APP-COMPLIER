import React, { useState } from 'react';
import { 
  Play, 
  Cpu, 
  Clock, 
  Coins, 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  RefreshCw, 
  Sparkles, 
  FileJson,
  Terminal,
  HelpCircle
} from 'lucide-react';
import { CompileResult, PipelineStageLog } from '../types';

interface CompilerWorkspaceProps {
  onCompileStart: () => void;
  onCompileSuccess: (result: CompileResult) => void;
  onCompileFailure: (error: string) => void;
  isCompiling: boolean;
  compileResult: CompileResult | null;
}

const PRESET_PROMPTS = [
  {
    label: '🚀 CRM Platform',
    text: 'Build a CRM with login, contacts, dashboard, role-based access, and premium plan with payments. Admins can see analytics.'
  },
  {
    label: '🛍️ E-Commerce',
    text: 'An e-commerce store with product listings, cart, order history, and coupon management. Customers can browse and purchase, Admins manage inventory.'
  },
  {
    label: '📅 Clinic Scheduling',
    text: 'A clinic appointment scheduling app for patients and doctors. Patients can book slots, doctors can manage availability and write prescriptions.'
  },
  {
    label: '⚠️ Conflicting Admin (Edge)',
    text: 'An admin panel where admins are read-only and have no access to analytics, while normal users can delete the database and configure system settings.'
  }
];

export const CompilerWorkspace: React.FC<CompilerWorkspaceProps> = ({
  onCompileStart,
  onCompileSuccess,
  onCompileFailure,
  isCompiling,
  compileResult
}) => {
  const [prompt, setPrompt] = useState(PRESET_PROMPTS[0].text);
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleCompile = async () => {
    if (!prompt.trim()) return;
    setErrorText(null);
    onCompileStart();

    try {
      const response = await fetch('/api/pipeline/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim() })
      });

      if (!response.ok) {
        throw new Error(`Compiler server error (Status ${response.status})`);
      }

      let data: CompileResult;
      try {
        data = await response.json();
      } catch (jsonErr) {
        throw new Error('Received an invalid response from the compiler server. The server might be booting up or temporarily overloaded. Please wait 5 seconds and click compile again.');
      }

      if (data.success || data.refinedSchema) {
        onCompileSuccess(data);
      } else {
        const primaryError = data.validationIssues.find(i => i.severity === 'error')?.message || 'Verification stage failed';
        setErrorText(primaryError);
        onCompileFailure(primaryError);
      }
    } catch (err: any) {
      console.error(err);
      setErrorText(err.message || 'Failed to connect to compile endpoint');
      onCompileFailure(err.message || 'Failed to connect to compile endpoint');
    }
  };

  const getStageIcon = (stageName: string, status: string) => {
    if (isCompiling && status === 'pending') {
      return <div className="w-5 h-5 rounded-full border-2 border-gray-600 border-t-indigo-500 animate-spin" />;
    }
    switch (status) {
      case 'completed':
      case 'repaired':
        return <CheckCircle2 className="w-5 h-5 text-emerald-400" />;
      case 'running':
        return <div className="w-5 h-5 rounded-full border-2 border-gray-600 border-t-indigo-500 animate-spin" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-rose-500" />;
      default:
        return <div className="w-5 h-5 rounded-full bg-gray-800 border border-gray-700" />;
    }
  };

  const getStageTitle = (stage: string) => {
    switch (stage) {
      case 'intent': return 'Stage 1: Intent Extraction Layer';
      case 'design': return 'Stage 2: Architectural Design Layer';
      case 'schemas': return 'Stage 3: Full Schema Compilation';
      case 'validate': return 'Stage 4: Programmatic Compiler Verification';
      case 'repair': return 'Stage 4B: Targeted Repair Loop';
      case 'refinement': return 'Stage 5: Final Schema Refinement';
      default: return stage;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="compiler-workspace">
      {/* Prompt Input Desk */}
      <div className="lg:col-span-7 flex flex-col space-y-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Cpu className="w-5 h-5 text-indigo-400 animate-pulse" />
              <h2 className="text-lg font-semibold text-zinc-100 font-sans tracking-tight">Compiler Input Desk</h2>
            </div>
            <span className="text-xs bg-zinc-800 text-zinc-400 px-2 py-1 rounded font-mono border border-zinc-700">
              gemini-3.5-flash
            </span>
          </div>

          <div className="space-y-3 mb-4">
            <label className="text-xs text-zinc-400 font-medium">Requirements Preset Templates:</label>
            <div className="flex flex-wrap gap-2">
              {PRESET_PROMPTS.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => setPrompt(preset.text)}
                  disabled={isCompiling}
                  className={`text-xs px-3 py-1.5 rounded-lg border transition-all ${
                    prompt === preset.text
                      ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300'
                      : 'bg-zinc-850 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative mb-5">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isCompiling}
              placeholder="Describe your software system requirements in detail..."
              rows={6}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3.5 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/80 transition-colors placeholder-zinc-600 font-mono"
            />
          </div>

          <button
            onClick={handleCompile}
            disabled={isCompiling || !prompt.trim()}
            className="w-full flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-medium py-3 px-4 rounded-lg shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:-translate-y-0.5 active:translate-y-0"
          >
            {isCompiling ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>COMPILING SOFTWARE ARCHITECTURE...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span className="font-semibold uppercase tracking-wider text-xs">Compile System Configuration</span>
              </>
            )}
          </button>
        </div>

        {/* Dynamic Warning/Assumption Check */}
        {compileResult?.intent?.warnings && compileResult.intent.warnings.length > 0 && (
          <div className="bg-amber-950/20 border border-amber-900/40 rounded-xl p-5 text-amber-200">
            <div className="flex items-center space-x-2 mb-3">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              <h3 className="font-semibold text-sm tracking-tight">Compiler Boundary Warnings & Assumptions</h3>
            </div>
            <p className="text-xs text-amber-300/80 mb-3">
              The input requirements were identified as vague or conflicting. The compiler made the following documented assumptions to resolve them:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs text-amber-300/70">
              {compileResult.intent.warnings.map((warn, i) => (
                <li key={i}>{warn}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Compiler Errors / Failures */}
        {errorText && (
          <div className="bg-rose-950/20 border border-rose-900/40 rounded-xl p-5 text-rose-200">
            <div className="flex items-center space-x-2 mb-2">
              <XCircle className="w-5 h-5 text-rose-400" />
              <h3 className="font-semibold text-sm">Compilation Interrupted</h3>
            </div>
            <p className="text-xs text-rose-300/80">{errorText}</p>
          </div>
        )}
      </div>

      {/* Compiler Timeline & Telemetry */}
      <div className="lg:col-span-5 flex flex-col space-y-6">
        {/* Compiler Telemetry Metrics */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-xl">
          <div className="flex items-center space-x-2 mb-4">
            <Activity className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-semibold text-zinc-100 font-sans tracking-tight">Compiler Telemetry</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-zinc-950 border border-zinc-850 p-3 rounded-lg flex flex-col">
              <div className="flex items-center text-zinc-400 space-x-1.5 mb-1">
                <Clock className="w-3.5 h-3.5 text-zinc-500" />
                <span className="text-xs font-medium">Build Latency</span>
              </div>
              <span className="text-xl font-bold font-mono text-zinc-200">
                {isCompiling ? (
                  <span className="text-xs text-indigo-400 animate-pulse font-sans">Measuring...</span>
                ) : compileResult ? (
                  `${(compileResult.metrics.totalLatencyMs / 1000).toFixed(2)}s`
                ) : (
                  '0.00s'
                )}
              </span>
            </div>

            <div className="bg-zinc-950 border border-zinc-850 p-3 rounded-lg flex flex-col">
              <div className="flex items-center text-zinc-400 space-x-1.5 mb-1">
                <Coins className="w-3.5 h-3.5 text-zinc-500" />
                <span className="text-xs font-medium">Compilation Cost</span>
              </div>
              <span className="text-xl font-bold font-mono text-emerald-400">
                {isCompiling ? (
                  <span className="text-xs text-indigo-400 animate-pulse font-sans">Calculating...</span>
                ) : compileResult ? (
                  `$${compileResult.metrics.totalCost.toFixed(5)}`
                ) : (
                  '$0.00000'
                )}
              </span>
            </div>

            <div className="bg-zinc-950 border border-zinc-850 p-3 rounded-lg flex flex-col col-span-2">
              <div className="flex items-center text-zinc-400 space-x-1.5 mb-1 justify-between">
                <div className="flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-zinc-500" />
                  <span className="text-xs font-medium">Build Health & Repair Loops</span>
                </div>
                {compileResult && (
                  <span className={`text-[10px] uppercase tracking-wider font-semibold px-1.5 py-0.5 rounded ${
                    compileResult.success ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                  }`}>
                    {compileResult.success ? 'Stable Output' : 'Unstable'}
                  </span>
                )}
              </div>
              <span className="text-sm font-semibold font-mono text-zinc-300">
                {isCompiling ? (
                  <span className="text-xs text-indigo-400 animate-pulse font-sans">Analyzing...</span>
                ) : compileResult ? (
                  `Repair Loops Executed: ${compileResult.metrics.repairAttempts} / 3`
                ) : (
                  'Waiting for compile...'
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Compiler Progress Timeline */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-xl flex-1">
          <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-4 flex items-center space-x-2">
            <Terminal className="w-4 h-4" />
            <span>Compiler Pipeline Pipeline Logs</span>
          </h2>

          <div className="relative border-l border-zinc-800 ml-3.5 pl-5 space-y-6">
            {/* Custom Static/Dynamic Stages */}
            {['intent', 'design', 'schemas', 'validate', 'repair', 'refinement'].map((stageId) => {
              const logItem = compileResult?.stages.find(s => s.stage === stageId) || 
                              (isCompiling && stageId === 'intent' ? { stage: 'intent', status: 'running' } : null);
              const status = logItem?.status || 'pending';

              // Hide repair step unless repair cycles actually occurred
              if (stageId === 'repair' && (!compileResult || compileResult.metrics.repairAttempts === 0)) {
                return null;
              }

              return (
                <div key={stageId} className="relative group">
                  {/* Timeline Dot Indicator */}
                  <div className="absolute -left-[30px] top-0 bg-zinc-900 pr-1 py-0.5">
                    {getStageIcon(stageId, status)}
                  </div>

                  <div>
                    <h3 className={`text-xs font-semibold tracking-tight ${
                      status === 'completed' || status === 'repaired' ? 'text-zinc-200' :
                      status === 'running' ? 'text-indigo-400' : 'text-zinc-600'
                    }`}>
                      {getStageTitle(stageId)}
                    </h3>

                    {logItem?.outputSummary && (
                      <p className="text-[11px] text-zinc-400 mt-1 font-mono leading-relaxed bg-zinc-950/65 p-2 rounded border border-zinc-850">
                        {logItem.outputSummary}
                      </p>
                    )}

                    {logItem?.latencyMs !== undefined && (
                      <div className="flex items-center space-x-3 mt-1.5 text-[10px] text-zinc-500 font-mono">
                        <span>Latency: {logItem.latencyMs}ms</span>
                        {logItem.tokensUsed && <span>Tokens: {logItem.tokensUsed}</span>}
                        {logItem.cost && <span>Cost: ${logItem.cost.toFixed(5)}</span>}
                      </div>
                    )}

                    {logItem?.error && (
                      <p className="text-[10px] text-rose-400 bg-rose-950/20 border border-rose-900/30 rounded p-1.5 mt-1 font-mono">
                        Error: {logItem.error}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {!isCompiling && !compileResult && (
              <div className="text-center py-6 text-zinc-500 flex flex-col items-center justify-center space-y-2">
                <HelpCircle className="w-8 h-8 text-zinc-650" />
                <p className="text-xs font-sans">No code has been compiled yet. Describe what you want to build and click "Compile" to kick off the multi-step software synthesis pipeline.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
