import React, { useState } from 'react';
import { 
  FileJson, 
  Download, 
  Copy, 
  Check, 
  Eye, 
  Code,
  Layers,
  Database,
  Shield,
  Zap,
  Navigation
} from 'lucide-react';
import { AppSchema } from '../types';

interface SchemaInspectorProps {
  schema: AppSchema | null;
}

export const SchemaInspector: React.FC<SchemaInspectorProps> = ({ schema }) => {
  const [activeTab, setActiveTab] = useState<'all' | 'ui' | 'api' | 'db' | 'auth' | 'logic'>('all');
  const [copied, setCopied] = useState(false);

  if (!schema) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center text-zinc-500 h-full flex flex-col items-center justify-center space-y-3">
        <FileJson className="w-12 h-12 text-zinc-700 animate-pulse" />
        <h3 className="text-zinc-300 font-semibold">Schema Inspector Idle</h3>
        <p className="text-xs max-w-sm">No successfully compiled app configuration is active. Compile a software layout on the input workspace to view generated layers.</p>
      </div>
    );
  }

  const getFilteredJSON = () => {
    switch (activeTab) {
      case 'ui': return JSON.stringify(schema.ui, null, 2);
      case 'api': return JSON.stringify(schema.api, null, 2);
      case 'db': return JSON.stringify(schema.database, null, 2);
      case 'auth': return JSON.stringify(schema.auth, null, 2);
      case 'logic': return JSON.stringify(schema.logic, null, 2);
      default: return JSON.stringify(schema, null, 2);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getFilteredJSON());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(getFilteredJSON());
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `compiled_app_schema_${activeTab}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl flex flex-col h-full min-h-[500px]" id="schema-inspector">
      {/* Header bar */}
      <div className="bg-zinc-950 px-5 py-3 border-b border-zinc-850 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <FileJson className="w-5 h-5 text-indigo-400" />
          <h2 className="text-sm font-bold text-zinc-200 uppercase tracking-wider font-sans">Compiled Intermediate Representation (IR)</h2>
        </div>

        {/* Action controllers */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleCopy}
            className="flex items-center space-x-1.5 bg-zinc-900 hover:bg-zinc-800 text-xs text-zinc-300 px-3 py-1.5 rounded border border-zinc-800 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy JSON</span>
              </>
            )}
          </button>

          <button
            onClick={handleDownload}
            className="flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-500 text-xs text-white px-3 py-1.5 rounded font-semibold transition-colors shadow"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Schema</span>
          </button>
        </div>
      </div>

      {/* Layer selector tabs */}
      <div className="bg-zinc-900 px-4 py-2 border-b border-zinc-850 flex flex-wrap gap-1.5">
        <button
          onClick={() => setActiveTab('all')}
          className={`text-xs px-3 py-1.5 rounded transition-all font-sans font-medium ${
            activeTab === 'all' ? 'bg-indigo-600/10 text-indigo-300 border border-indigo-500/20' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <div className="flex items-center space-x-1">
            <Layers className="w-3.5 h-3.5" />
            <span>All Configs</span>
          </div>
        </button>

        <button
          onClick={() => setActiveTab('ui')}
          className={`text-xs px-3 py-1.5 rounded transition-all font-sans font-medium ${
            activeTab === 'ui' ? 'bg-indigo-600/10 text-indigo-300 border border-indigo-500/20' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <div className="flex items-center space-x-1">
            <Navigation className="w-3.5 h-3.5" />
            <span>UI Config</span>
          </div>
        </button>

        <button
          onClick={() => setActiveTab('api')}
          className={`text-xs px-3 py-1.5 rounded transition-all font-sans font-medium ${
            activeTab === 'api' ? 'bg-indigo-600/10 text-indigo-300 border border-indigo-500/20' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <div className="flex items-center space-x-1">
            <Code className="w-3.5 h-3.5" />
            <span>API Config</span>
          </div>
        </button>

        <button
          onClick={() => setActiveTab('db')}
          className={`text-xs px-3 py-1.5 rounded transition-all font-sans font-medium ${
            activeTab === 'db' ? 'bg-indigo-600/10 text-indigo-300 border border-indigo-500/20' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <div className="flex items-center space-x-1">
            <Database className="w-3.5 h-3.5" />
            <span>Database Schema</span>
          </div>
        </button>

        <button
          onClick={() => setActiveTab('auth')}
          className={`text-xs px-3 py-1.5 rounded transition-all font-sans font-medium ${
            activeTab === 'auth' ? 'bg-indigo-600/10 text-indigo-300 border border-indigo-500/20' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <div className="flex items-center space-x-1">
            <Shield className="w-3.5 h-3.5" />
            <span>Auth Rules</span>
          </div>
        </button>

        <button
          onClick={() => setActiveTab('logic')}
          className={`text-xs px-3 py-1.5 rounded transition-all font-sans font-medium ${
            activeTab === 'logic' ? 'bg-indigo-600/10 text-indigo-300 border border-indigo-500/20' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <div className="flex items-center space-x-1">
            <Zap className="w-3.5 h-3.5" />
            <span>Business Logic</span>
          </div>
        </button>
      </div>

      {/* JSON Viewer Container */}
      <div className="flex-1 p-4 bg-black overflow-auto font-mono text-xs text-indigo-300 leading-relaxed max-h-[500px]">
        <pre className="whitespace-pre-wrap">{getFilteredJSON()}</pre>
      </div>
    </div>
  );
};
