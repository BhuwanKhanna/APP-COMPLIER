import { useState } from 'react';
import { 
  Cpu, 
  Gauge, 
  Layers, 
  Terminal, 
  Activity, 
  Sparkles,
  Zap,
  Play
} from 'lucide-react';
import { CompilerWorkspace } from './components/CompilerWorkspace';
import { RuntimePreview } from './components/RuntimePreview';
import { EvaluationDashboard } from './components/EvaluationDashboard';
import { SchemaInspector } from './components/SchemaInspector';
import { CompileResult } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'workspace' | 'benchmark' | 'inspector'>('workspace');
  
  // Compilation States
  const [isCompiling, setIsCompiling] = useState(false);
  const [compileResult, setCompileResult] = useState<CompileResult | null>(null);

  const handleCompileStart = () => {
    setIsCompiling(true);
    setCompileResult(null);
  };

  const handleCompileSuccess = (result: CompileResult) => {
    setIsCompiling(false);
    setCompileResult(result);
  };

  const handleCompileFailure = (error: string) => {
    setIsCompiling(false);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans" id="master-container">
      {/* Dynamic Cosmic Upper Header Banner */}
      <header className="bg-zinc-900 border-b border-zinc-850 px-6 py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <div className="bg-indigo-600/15 border border-indigo-500/30 p-1.5 rounded-lg">
              <Cpu className="w-5 h-5 text-indigo-400" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-100">
              AI Software Compiler & Generator
            </h1>
          </div>
          <p className="text-xs text-zinc-400 mt-1 max-w-3xl leading-relaxed">
            A deterministic compiler pipeline that translates natural language requests into structured, verified, and executable application configurations with automated self-healing repair loops.
          </p>
        </div>

        {/* Brand Indicators */}
        <div className="flex items-center space-x-2 bg-zinc-950 border border-zinc-800 px-3 py-1.5 rounded-lg text-xs font-mono text-zinc-400">
          <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span>Local Engine Active</span>
        </div>
      </header>

      {/* Main Tabs bar */}
      <div className="bg-zinc-900/60 border-b border-zinc-850 px-6 py-2 flex flex-wrap gap-2">
        <button
          onClick={() => setActiveTab('workspace')}
          className={`flex items-center space-x-1.5 text-xs font-semibold py-2 px-4 rounded-lg border transition-all ${
            activeTab === 'workspace'
              ? 'bg-indigo-600/20 border-indigo-500/40 text-indigo-300'
              : 'bg-transparent border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Compiler Workspace</span>
        </button>

        <button
          onClick={() => setActiveTab('benchmark')}
          className={`flex items-center space-x-1.5 text-xs font-semibold py-2 px-4 rounded-lg border transition-all ${
            activeTab === 'benchmark'
              ? 'bg-indigo-600/20 border-indigo-500/40 text-indigo-300'
              : 'bg-transparent border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Gauge className="w-3.5 h-3.5" />
          <span>Evaluation Benchmark Suite</span>
        </button>

        <button
          onClick={() => setActiveTab('inspector')}
          className={`flex items-center space-x-1.5 text-xs font-semibold py-2 px-4 rounded-lg border transition-all ${
            activeTab === 'inspector'
              ? 'bg-indigo-600/20 border-indigo-500/40 text-indigo-300'
              : 'bg-transparent border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>IR Schema Inspector</span>
        </button>
      </div>

      {/* Viewport content router */}
      <main className="flex-1 p-6 overflow-y-auto">
        {activeTab === 'workspace' && (
          <div className="space-y-6">
            {/* Compiler workspace section */}
            <CompilerWorkspace
              onCompileStart={handleCompileStart}
              onCompileSuccess={handleCompileSuccess}
              onCompileFailure={handleCompileFailure}
              isCompiling={isCompiling}
              compileResult={compileResult}
            />

            {/* Simulated Live preview frame (Renders once compiled successfully) */}
            {compileResult && compileResult.refinedSchema && (
              <div className="mt-8 border-t border-zinc-900 pt-8">
                <div className="flex items-center space-x-2 mb-4">
                  <Play className="w-4 h-4 fill-indigo-400 text-indigo-400" />
                  <h2 className="text-base font-bold text-zinc-200 tracking-tight">Active Executed Sandbox Frame</h2>
                </div>
                <RuntimePreview schema={compileResult.refinedSchema} />
              </div>
            )}
          </div>
        )}

        {activeTab === 'benchmark' && (
          <EvaluationDashboard />
        )}

        {activeTab === 'inspector' && (
          <SchemaInspector schema={compileResult ? compileResult.refinedSchema : null} />
        )}
      </main>

      {/* Humble Footer */}
      <footer className="bg-zinc-950 border-t border-zinc-900 px-6 py-3 text-center text-[10px] text-zinc-600 font-mono">
        <span>AI Software Compiler v1.0.0 • Verified Sandbox Environment</span>
      </footer>
    </div>
  );
}
