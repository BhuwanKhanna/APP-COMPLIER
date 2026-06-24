import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Settings, 
  HelpCircle, 
  Cpu, 
  Clock, 
  Coins, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  TrendingUp, 
  RefreshCw,
  Gauge,
  Sparkles,
  BarChart2
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  ScatterChart,
  Scatter
} from 'recharts';
import { EvalPrompt, EvalRunResult } from '../types';

export const EvaluationDashboard: React.FC = () => {
  const [dataset, setDataset] = useState<EvalPrompt[]>([]);
  const [isLoadingDataset, setIsLoadingDataset] = useState(false);
  
  // Benchmark run states
  const [runResults, setRunResults] = useState<Record<string, EvalRunResult>>({});
  const [isRunningSuite, setIsRunningSuite] = useState(false);
  const [currentRunningId, setCurrentRunningId] = useState<string | null>(null);

  useEffect(() => {
    fetchDataset();
  }, []);

  const fetchDataset = async () => {
    setIsLoadingDataset(true);
    try {
      const res = await fetch('/api/evaluation/dataset');
      if (res.ok) {
        const data = await res.json();
        setDataset(data);
      }
    } catch (err) {
      console.error('Failed to load evaluation dataset', err);
    } finally {
      setIsLoadingDataset(false);
    }
  };

  const runSinglePrompt = async (promptId: string): Promise<EvalRunResult | null> => {
    try {
      const res = await fetch('/api/evaluation/run-single', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promptId })
      });
      if (res.ok) {
        const data = await res.json();
        return data.runResult;
      }
    } catch (err) {
      console.error(`Error running single evaluation prompt ${promptId}:`, err);
    }
    return null;
  };

  const handleRunSuite = async () => {
    if (isRunningSuite) return;
    setIsRunningSuite(true);
    setRunResults({}); // Clear old runs

    // Process dataset prompts sequentially to avoid server timeouts and resource limits
    for (const item of dataset) {
      setCurrentRunningId(item.id);
      const result = await runSinglePrompt(item.id);
      if (result) {
        setRunResults(prev => ({
          ...prev,
          [item.id]: result
        }));
      } else {
        // Fallback error result
        setRunResults(prev => ({
          ...prev,
          [item.id]: {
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
          }
        }));
      }
    }

    setCurrentRunningId(null);
    setIsRunningSuite(false);
  };

  // Trigger individual prompt run
  const handleRunSingle = async (promptId: string) => {
    if (isRunningSuite || currentRunningId) return;
    setCurrentRunningId(promptId);
    const result = await runSinglePrompt(promptId);
    if (result) {
      setRunResults(prev => ({
        ...prev,
        [promptId]: result
      }));
    }
    setCurrentRunningId(null);
  };

  // Metric Computations
  const resultsArray = Object.values(runResults) as EvalRunResult[];
  const totalPromptsRun = resultsArray.length;
  
  const successfulRuns = resultsArray.filter(r => r.success).length;
  const successRate = totalPromptsRun > 0 ? (successfulRuns / totalPromptsRun) * 100 : 0;

  const averageLatencySec = totalPromptsRun > 0 
    ? (resultsArray.reduce((acc, r) => acc + r.latencyMs, 0) / totalPromptsRun) / 1000 
    : 0;

  const totalCost = resultsArray.reduce((acc, r) => acc + (r.cost || 0), 0);

  // Self repair rate: runs that required repair attempts, had issues found, and succeeded eventually!
  const repairedRuns = resultsArray.filter(r => r.repairAttempts > 0 && r.issuesRemaining === 0 && r.success).length;
  const runsWithIssues = resultsArray.filter(r => r.issuesFound > 0).length;
  const selfRepairRate = runsWithIssues > 0 ? (repairedRuns / runsWithIssues) * 100 : 0;

  // Chart preparation
  const latencyChartData = dataset.map(item => {
    const run = runResults[item.id];
    return {
      name: item.tag,
      type: item.type === 'product' ? 'Product' : 'Edge-Case',
      latency: run ? Number((run.latencyMs / 1000).toFixed(2)) : 0,
      success: run ? (run.success ? 1 : 0) : 0
    };
  }).filter(d => d.latency > 0);

  const pieChartData = [
    { name: 'Succeeded', value: successfulRuns, color: '#10b981' },
    { name: 'Failed / Blocker Error', value: totalPromptsRun - successfulRuns, color: '#f43f5e' }
  ].filter(d => d.value > 0);

  const scatterChartData = resultsArray.map(r => {
    const item = dataset.find(d => d.id === r.promptId);
    return {
      name: item?.tag || 'App',
      cost: Number(r.cost.toFixed(5)),
      latency: Number((r.latencyMs / 1000).toFixed(2)),
      repairAttempts: r.repairAttempts,
      success: r.success ? 'Success' : 'Fail'
    };
  });

  return (
    <div className="space-y-6" id="evaluation-dashboard">
      {/* Overview Block */}
      <div className="bg-zinc-900 border border-zinc-850 rounded-xl p-5 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-100 tracking-tight flex items-center space-x-2">
            <Gauge className="w-5 h-5 text-indigo-400" />
            <span>Automated Verification & Evaluation Framework</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-1 max-w-2xl">
            Execute stress tests on the compiler suite. This panel evaluates the generator against 10 real-world functional product specs and 10 edge cases designed with ambiguity, conflicting access, or missing specifications.
          </p>
        </div>

        <button
          onClick={handleRunSuite}
          disabled={isRunningSuite || dataset.length === 0}
          className="flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider py-3 px-5 rounded-lg shadow-lg shrink-0 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
        >
          {isRunningSuite ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>RUNNING BENCHMARKS ({resultsArray.length}/{dataset.length})...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              <span>EXECUTE FULL BENCHMARK SUITE</span>
            </>
          )}
        </button>
      </div>

      {/* Metrics Grid */}
      {totalPromptsRun > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-zinc-900 border border-zinc-850 rounded-xl p-4 flex flex-col justify-between">
            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Pipeline Success Rate</span>
            <div className="flex items-baseline space-x-2 mt-2">
              <span className="text-3xl font-extrabold font-mono text-zinc-100">{successRate.toFixed(1)}%</span>
            </div>
            <p className="text-[10px] text-zinc-400 mt-2 font-mono">
              {successfulRuns} / {totalPromptsRun} prompts passed programmatic validation
            </p>
          </div>

          <div className="bg-zinc-900 border border-zinc-850 rounded-xl p-4 flex flex-col justify-between">
            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Self-Repair Efficiency</span>
            <div className="flex items-baseline space-x-2 mt-2">
              <span className="text-3xl font-extrabold font-mono text-indigo-400">{selfRepairRate.toFixed(1)}%</span>
            </div>
            <p className="text-[10px] text-zinc-400 mt-2 font-mono">
              {repairedRuns} apps recovered via Stage 4B Targeted Repair loops
            </p>
          </div>

          <div className="bg-zinc-900 border border-zinc-850 rounded-xl p-4 flex flex-col justify-between">
            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Avg Compilation Latency</span>
            <div className="flex items-baseline space-x-2 mt-2">
              <span className="text-3xl font-extrabold font-mono text-zinc-200">{averageLatencySec.toFixed(2)}s</span>
            </div>
            <p className="text-[10px] text-zinc-400 mt-2 font-mono">
              Average total execution time per prompt
            </p>
          </div>

          <div className="bg-zinc-900 border border-zinc-850 rounded-xl p-4 flex flex-col justify-between">
            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Cumulative Benchmark Cost</span>
            <div className="flex items-baseline space-x-2 mt-2">
              <span className="text-3xl font-extrabold font-mono text-emerald-400">${totalCost.toFixed(4)}</span>
            </div>
            <p className="text-[10px] text-zinc-400 mt-2 font-mono">
              Estimated Gemini 3.5 API token expense
            </p>
          </div>
        </div>
      )}

      {/* Charts Visualization Section */}
      {totalPromptsRun > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Latency Distribution */}
          <div className="lg:col-span-8 bg-zinc-900 border border-zinc-850 rounded-xl p-5 shadow">
            <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-4 flex items-center space-x-2">
              <BarChart2 className="w-4 h-4 text-indigo-400" />
              <span>Compilation Latency Distribution (Seconds)</span>
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={latencyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="name" stroke="#71717a" fontSize={8} tickLine={false} interval={0} angle={-30} textAnchor="end" height={60} />
                  <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '6px' }}
                    labelStyle={{ color: '#e4e4e7', fontSize: '11px', fontFamily: 'monospace' }}
                    itemStyle={{ fontSize: '11px', fontFamily: 'monospace' }}
                  />
                  <Bar dataKey="latency" fill="#6366f1" radius={[4, 4, 0, 0]} name="Latency (sec)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Success Distribution */}
          <div className="lg:col-span-4 bg-zinc-900 border border-zinc-850 rounded-xl p-5 shadow">
            <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-4">Pipeline Outcome Shares</h3>
            <div className="h-64 w-full flex flex-col justify-between">
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={65}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {pieChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '6px' }}
                      itemStyle={{ color: '#e4e4e7', fontSize: '11px', fontFamily: 'monospace' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Pie Legends */}
              <div className="space-y-1 text-xs">
                {pieChartData.map(entry => (
                  <div key={entry.name} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                      <span className="text-zinc-400 font-sans">{entry.name}</span>
                    </div>
                    <span className="font-mono font-bold text-zinc-200">{entry.value} ({((entry.value / totalPromptsRun) * 100).toFixed(0)}%)</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Scatter cost vs latency analysis */}
          <div className="lg:col-span-12 bg-zinc-900 border border-zinc-850 rounded-xl p-5 shadow">
            <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-2 flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>Cost vs. Quality Tradeoff Matrix</span>
            </h3>
            <p className="text-[10px] text-zinc-500 mb-4 font-mono">
              Compares prompt processing cost against compilation latency and self-repair loops. Stable compilers aim to resolve ambiguities with minimal repair calls.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse font-mono">
                <thead>
                  <tr className="bg-zinc-950 border-b border-zinc-850 text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                    <th className="p-3">Prompt Spec Tag</th>
                    <th className="p-3">Cost (USD)</th>
                    <th className="p-3">Build Latency</th>
                    <th className="p-3">Self-Repairs</th>
                    <th className="p-3">Initial Issues</th>
                    <th className="p-3">Remaining Blocker</th>
                    <th className="p-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850 text-zinc-400">
                  {resultsArray.map(r => {
                    const item = dataset.find(d => d.id === r.promptId);
                    return (
                      <tr key={r.id} className="hover:bg-zinc-850/20">
                        <td className="p-3 text-zinc-200 font-sans font-medium">{item?.tag || r.promptText}</td>
                        <td className="p-3 text-emerald-400">${r.cost.toFixed(5)}</td>
                        <td className="p-3">{ (r.latencyMs / 1000).toFixed(2) }s</td>
                        <td className="p-3 text-center">{r.repairAttempts}</td>
                        <td className="p-3 text-center text-amber-500">{r.issuesFound}</td>
                        <td className="p-3 text-center text-rose-500">{r.issuesRemaining}</td>
                        <td className="p-3 text-right">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            r.success ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                          }`}>
                            {r.success ? 'SUCCESS' : 'FAILED'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Dataset Benchmark Registry List */}
      <div className="bg-zinc-900 border border-zinc-850 rounded-xl p-5 shadow-xl">
        <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-4 flex items-center space-x-2">
          <Settings className="w-4 h-4" />
          <span>Benchmark Specifications Registry ({dataset.length} cases)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-1">
          {isLoadingDataset ? (
            <div className="col-span-2 text-center py-10 font-mono text-xs text-zinc-650 animate-pulse">
              Retrieving dataset entries from database...
            </div>
          ) : (
            dataset.map(item => {
              const run = runResults[item.id];
              const isRunning = currentRunningId === item.id;

              return (
                <div 
                  key={item.id} 
                  className={`border rounded-lg p-4 flex flex-col justify-between transition-all ${
                    isRunning 
                      ? 'bg-indigo-950/10 border-indigo-500/40' 
                      : run 
                        ? run.success 
                          ? 'bg-zinc-900/60 border-zinc-850' 
                          : 'bg-zinc-900/60 border-rose-950/50'
                        : 'bg-zinc-900/30 border-zinc-850'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold font-mono tracking-wider uppercase text-zinc-500">
                        {item.id} • {item.type === 'product' ? 'Production Spec' : 'Edge Case Strain'}
                      </span>
                      
                      {/* Interactive compiler indicators */}
                      {isRunning ? (
                        <span className="flex items-center text-[10px] font-bold text-indigo-400 animate-pulse">
                          <RefreshCw className="w-3 h-3 animate-spin mr-1" />
                          COMPILING...
                        </span>
                      ) : run ? (
                        run.success ? (
                          <span className="flex items-center text-[10px] font-bold text-emerald-400">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            VERIFIED
                          </span>
                        ) : (
                          <span className="flex items-center text-[10px] font-bold text-rose-400">
                            <XCircle className="w-3 h-3 mr-1" />
                            ERRORS RAISED
                          </span>
                        )
                      ) : (
                        <span className="text-[10px] font-mono text-zinc-600">STANDBY</span>
                      )}
                    </div>

                    <h4 className="text-xs font-semibold text-zinc-200 tracking-tight font-sans mb-1.5">{item.tag}</h4>
                    <p className="text-[11px] text-zinc-400 leading-relaxed font-mono bg-black/40 p-2 rounded border border-zinc-850/50">
                      "{item.prompt}"
                    </p>
                  </div>

                  {run && (
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-zinc-850/50 text-[10px] text-zinc-500 font-mono">
                      <span>Latency: { (run.latencyMs / 1000).toFixed(2) }s</span>
                      <span>Cost: ${ run.cost.toFixed(5) }</span>
                      <span>Repairs: { run.repairAttempts }</span>
                    </div>
                  )}

                  {!run && !isRunning && (
                    <button
                      onClick={() => handleRunSingle(item.id)}
                      disabled={isRunningSuite || !!currentRunningId}
                      className="mt-3 text-[10px] font-bold text-indigo-400 hover:text-indigo-300 hover:underline flex items-center space-x-1 uppercase tracking-wider self-start cursor-pointer disabled:opacity-40"
                    >
                      <span>Trigger Compile Isolation</span>
                      <Play className="w-2.5 h-2.5 fill-current" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
