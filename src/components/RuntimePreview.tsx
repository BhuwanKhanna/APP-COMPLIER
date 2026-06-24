import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, 
  Database, 
  Terminal, 
  UserCheck, 
  Plus, 
  Trash2, 
  ChevronRight, 
  Search, 
  AlertOctagon, 
  CheckCircle,
  TrendingUp,
  Info
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { AppSchema, UIComponent, Page } from '../types';

interface RuntimePreviewProps {
  schema: AppSchema | null;
}

interface TermLog {
  timestamp: string;
  type: 'info' | 'get' | 'post' | 'delete' | 'error' | 'success' | 'gate';
  message: string;
}

export const RuntimePreview: React.FC<RuntimePreviewProps> = ({ schema }) => {
  const [activeRole, setActiveRole] = useState<string>('');
  const [activePageId, setActivePageId] = useState<string>('');
  const [simulatedDb, setSimulatedDb] = useState<Record<string, any[]>>({});
  const [termLogs, setTermLogs] = useState<TermLog[]>([]);
  const [searchQueries, setSearchQueries] = useState<Record<string, string>>({});
  const [formInputs, setFormInputs] = useState<Record<string, Record<string, any>>>({});
  
  // Notification states
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const termEndRef = useRef<HTMLDivElement>(null);

  // Initialize DB and Roles
  useEffect(() => {
    if (!schema) return;

    // Define initial roles
    const availableRoles = schema.auth?.roles || ['Guest', 'User', 'Admin'];
    setActiveRole(availableRoles[0] || 'User');

    // Define initial active page
    const firstPage = schema.ui?.pages?.[0];
    if (firstPage) {
      setActivePageId(firstPage.id);
    }

    // Pre-populate db tables
    const db: Record<string, any[]> = {};
    (schema.database?.tables || []).forEach(table => {
      db[table.name] = getStarterData(table.name);
    });
    setSimulatedDb(db);

    // Initial Logs
    setTermLogs([
      { timestamp: getLocalTime(), type: 'info', message: 'Simulated runtime initialized.' },
      { timestamp: getLocalTime(), type: 'info', message: `Database schema constructed with ${schema.database?.tables?.length || 0} tables.` },
      { timestamp: getLocalTime(), type: 'info', message: `Auth RBAC loaded. Available roles: [${availableRoles.join(', ')}]` },
      { timestamp: getLocalTime(), type: 'success', message: `Application "${schema.ui?.pages?.[0]?.name ? 'Simulated Dashboard' : 'Ready'}" successfully mounted on live browser thread.` }
    ]);
  }, [schema]);

  // Scroll terminal logs
  useEffect(() => {
    termEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [termLogs]);

  if (!schema) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center text-zinc-500 h-full flex flex-col items-center justify-center space-y-3">
        <Database className="w-12 h-12 text-zinc-700 animate-pulse" />
        <h3 className="text-zinc-300 font-semibold">Execution Simulation Standby</h3>
        <p className="text-xs max-w-sm">No successfully compiled app config is active. Compile a software layout on the input workspace to boot this runtime emulator.</p>
      </div>
    );
  }

  const addLog = (type: TermLog['type'], message: string) => {
    setTermLogs(prev => [...prev, { timestamp: getLocalTime(), type, message }]);
  };

  const getLocalTime = () => {
    const d = new Date();
    return d.toTimeString().split(' ')[0] + '.' + String(d.getMilliseconds()).padStart(3, '0');
  };

  // Generates realistic prepopulated rows based on common database table naming conventions
  function getStarterData(tableName: string): any[] {
    const t = tableName.toLowerCase();
    if (t.includes('contact') || t.includes('customer') || t.includes('lead')) {
      return [
        { id: 1, name: 'Alice Vance', email: 'alice@vance.io', phone: '555-0199', company: 'Quantum Tech', status: 'Active' },
        { id: 2, name: 'Bartholomew K.', email: 'bk@shadow.org', phone: '555-0144', company: 'Vapor LLC', status: 'Lead' },
        { id: 3, name: 'Clara Oswald', email: 'clara@tardis.net', phone: '555-0177', company: 'Blue Box Corp', status: 'Inactive' }
      ];
    }
    if (t.includes('product') || t.includes('inventory') || t.includes('item')) {
      return [
        { id: 1, name: 'SaaS Enterprise Suite', price: 149.00, stock: 150, category: 'Software' },
        { id: 2, name: 'Cloud Integration API Proxy', price: 49.00, stock: 45, category: 'Developer Tools' },
        { id: 3, name: 'Consulting Hour Block', price: 200.00, stock: 10, category: 'Services' }
      ];
    }
    if (t.includes('task') || t.includes('todo') || t.includes('card') || t.includes('bug')) {
      return [
        { id: 1, title: 'Configure Database Schema', status: 'In Progress', assignee: 'Alice', priority: 'High' },
        { id: 2, title: 'Set Up Stripe Subscriptions', status: 'Backlog', assignee: 'Bartholomew', priority: 'Medium' },
        { id: 3, title: 'Fix CSS Border Padding', status: 'Completed', assignee: 'Clara', priority: 'Low' }
      ];
    }
    if (t.includes('booking') || t.includes('appointment') || t.includes('slot') || t.includes('meeting')) {
      return [
        { id: 1, patient_name: 'David Carter', doctor: 'Dr. John Watson', date: '2026-06-25', time: '10:00 AM', status: 'Confirmed' },
        { id: 2, patient_name: 'Elizabeth Swan', doctor: 'Dr. Jane Foster', date: '2026-06-26', time: '02:30 PM', status: 'Pending' }
      ];
    }
    if (t.includes('expense') || t.includes('receipt') || t.includes('bill')) {
      return [
        { id: 1, description: 'Hosting Server Subscription', amount: 450.00, department: 'DevOps', status: 'Approved' },
        { id: 2, description: 'Office Catered Luncheon', amount: 120.00, department: 'Operations', status: 'Pending' }
      ];
    }
    if (t.includes('course') || t.includes('lesson') || t.includes('grade')) {
      return [
        { id: 1, course_name: 'Introduction to System Compilers', teacher: 'Prof. Ada Lovelace', enrolled: 45 },
        { id: 2, course_name: 'Practical Logic Synthesis', teacher: 'Dr. George Boole', enrolled: 32 }
      ];
    }
    return [];
  }

  // Handle Dynamic Nav page clicks
  const handlePageChange = (page: Page) => {
    // Check page auth
    if (page.roles && page.roles.length > 0 && !page.roles.includes(activeRole)) {
      addLog('error', `AUTH BLOCKED: Role "${activeRole}" lacks read permission to page "${page.name}" (Authorized: [${page.roles.join(', ')}])`);
      setErrorMsg(`Access Denied: Page is reserved for [${page.roles.join(', ')}]`);
      setTimeout(() => setErrorMsg(null), 4000);
      return;
    }

    addLog('get', `GET ${page.path} - 200 OK (Switched view to ${page.name})`);
    setActivePageId(page.id);
  };

  // Evaluate Business Rule constraints before DB write
  const evaluateBusinessRules = (tableName: string): string | null => {
    const rules = schema.logic?.rules || [];
    const tableRows = simulatedDb[tableName] || [];

    for (const rule of rules) {
      try {
        // Safe condition resolver (handles expressions like "db.contacts.length >= 5 && activeRole === 'User'")
        // We compile a standard JS evaluation sandbox using rows and activeRole
        const condition = rule.condition;
        
        // Let's parse condition safely using token replacements
        let resolvedCondition = condition
          .replace(/db\.(\w+)\.length/g, (_, name) => {
            return String((simulatedDb[name] || []).length);
          })
          .replace(/activeRole\s*===\s*['"](\w+)['"]/g, (_, role) => {
            return String(activeRole === role);
          });

        // Run simplified eval
        const isTriggered = Function(`return (${resolvedCondition})`)();
        if (isTriggered) {
          return rule.action;
        }
      } catch (err) {
        // Default threshold checks if custom evaluation fails
        if (tableRows.length >= 5 && activeRole !== 'Admin') {
          return `SaaS Gate: Row threshold exceeded! Upgrading to Premium Plan is required.`;
        }
      }
    }
    return null;
  };

  // Handle dynamic Form component submittals
  const handleFormSubmit = (e: React.FormEvent, component: UIComponent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    const tableName = component.dataSource;
    const inputs = formInputs[component.id] || {};

    addLog('info', `Form "${component.title}" triggered action form submission...`);

    // Verify Auth roles on action endpoint
    const formAction = component.actions?.[0];
    if (formAction) {
      if (formAction.requiresRole && formAction.requiresRole !== 'All' && formAction.requiresRole !== activeRole && activeRole !== 'Admin') {
        addLog('error', `AUTH BLOCKED: Role "${activeRole}" is forbidden from POST to "${formAction.apiEndpoint}". Requires role: "${formAction.requiresRole}".`);
        setErrorMsg(`Forbidden: Action requires role "${formAction.requiresRole}"`);
        return;
      }
    }

    // Programmatic type and required field validation
    const missingFields: string[] = [];
    component.fields.forEach(f => {
      if (f.required && (inputs[f.name] === undefined || inputs[f.name] === '')) {
        missingFields.push(f.label);
      }
    });

    if (missingFields.length > 0) {
      addLog('error', `VALIDATION ERROR: Form inputs lack required fields: [${missingFields.join(', ')}]`);
      setErrorMsg(`Validation Failed: Please fill in [${missingFields.join(', ')}]`);
      return;
    }

    // Check Business Logic Rules
    const blockMessage = evaluateBusinessRules(tableName);
    if (blockMessage) {
      addLog('gate', `BUSINESS RULE TRIGGERED: Blocked action on Table "${tableName}" due to rule: "${blockMessage}"`);
      setErrorMsg(`Blocked by Business Rule: ${blockMessage}`);
      return;
    }

    // Simulate API call and DB insert
    const endpointPath = formAction?.apiEndpoint || `/api/${tableName}`;
    addLog('post', `POST ${endpointPath} - Payload: ${JSON.stringify(inputs)}`);

    const newRecord = {
      id: Math.max(...(simulatedDb[tableName] || []).map(r => r.id || 0), 0) + 1,
      ...inputs
    };

    setSimulatedDb(prev => ({
      ...prev,
      [tableName]: [...(prev[tableName] || []), newRecord]
    }));

    addLog('success', `DB INSERT: Row successfully committed to Table "${tableName}" with ID ${newRecord.id}.`);
    setSuccessMsg(`Record added successfully to database table "${tableName}"!`);
    
    // Clear form
    setFormInputs(prev => ({
      ...prev,
      [component.id]: {}
    }));

    setTimeout(() => setSuccessMsg(null), 4000);
  };

  // Handle dynamic Row removals
  const handleDeleteRow = (tableName: string, rowId: number) => {
    // Check Admin authorization
    if (activeRole !== 'Admin') {
      addLog('error', `AUTH BLOCKED: Role "${activeRole}" lacks DELETE authorization for table "${tableName}" row #${rowId}. (Requires: "Admin")`);
      setErrorMsg('Forbidden: Only Administrators can delete rows.');
      setTimeout(() => setErrorMsg(null), 3000);
      return;
    }

    addLog('delete', `DELETE /api/${tableName}/${rowId} - Pending DB write...`);
    setSimulatedDb(prev => ({
      ...prev,
      [tableName]: (prev[tableName] || []).filter(row => row.id !== rowId)
    }));
    addLog('success', `DB WRITE: Row #${rowId} removed successfully from Table "${tableName}".`);
    setSuccessMsg('Record removed successfully.');
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  // Generate statistics calculations dynamically for stats component
  const calculateStat = (component: UIComponent) => {
    const rows = simulatedDb[component.dataSource] || [];
    if (rows.length === 0) return '0';

    const firstField = component.fields[0];
    if (!firstField) return String(rows.length);

    // If first field is numeric, calculate average or sum
    if (firstField.type === 'number') {
      const sum = rows.reduce((acc, r) => acc + (Number(r[firstField.name]) || 0), 0);
      return String(Math.round(sum));
    }

    // Default to count
    return String(rows.length);
  };

  // Generate dynamic chart data based on simulated DB records
  const getChartData = (component: UIComponent) => {
    const rows = simulatedDb[component.dataSource] || [];
    if (rows.length === 0) return [];

    // Group rows by first text field or status
    const groupField = component.fields[0]?.name || 'status';
    const groups: Record<string, number> = {};

    rows.forEach(r => {
      const val = String(r[groupField] || 'Unassigned');
      groups[val] = (groups[val] || 0) + 1;
    });

    return Object.entries(groups).map(([name, count]) => ({
      name,
      count
    }));
  };

  // Active page configuration
  const activePage = schema.ui?.pages?.find(p => p.id === activePageId) || schema.ui?.pages?.[0];

  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

  return (
    <div className="bg-zinc-950 border border-zinc-900 rounded-xl overflow-hidden shadow-2xl flex flex-col h-full min-h-[600px]" id="runtime-preview">
      {/* Emulator Top Navigation Console */}
      <div className="bg-zinc-900 px-5 py-3 border-b border-zinc-850 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <div className="flex space-x-1.5 mr-2">
            <span className="w-3 h-3 rounded-full bg-rose-500" />
            <span className="w-3 h-3 rounded-full bg-amber-500" />
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
          </div>
          <span className="text-xs font-semibold text-zinc-300 font-sans">Active Sandbox Emulator Frame</span>
        </div>

        {/* Auth Role Select Gateway */}
        <div className="flex items-center space-x-2 self-start md:self-auto bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1">
          <UserCheck className="w-4 h-4 text-indigo-400" />
          <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Simulated Role:</label>
          <select
            value={activeRole}
            onChange={(e) => {
              const newRole = e.target.value;
              setActiveRole(newRole);
              addLog('info', `AUTH SWITCH: Session authenticated as Role "${newRole}"`);
            }}
            className="bg-transparent text-xs text-zinc-100 font-semibold focus:outline-none cursor-pointer pr-1"
          >
            {(schema.auth?.roles || ['User', 'Admin']).map(role => (
              <option key={role} value={role} className="bg-zinc-950 text-zinc-200">
                {role}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Simulator Inner viewport */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-y-auto">
        {/* Sidebar Nav */}
        <div className="md:col-span-3 bg-zinc-900/55 border-r border-zinc-900 p-4 flex flex-col space-y-2">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider pl-2 mb-2">Navigation Schema</span>
          {(schema.ui?.pages || []).map(page => {
            const hasRestrictedAccess = page.roles && page.roles.length > 0 && !page.roles.includes(activeRole);
            return (
              <button
                key={page.id}
                onClick={() => handlePageChange(page)}
                className={`w-full flex items-center justify-between text-left text-xs px-3 py-2 rounded-lg transition-all ${
                  activePageId === page.id
                    ? 'bg-indigo-600/10 border border-indigo-500/20 text-indigo-300 font-semibold'
                    : 'text-zinc-400 hover:bg-zinc-850 hover:text-zinc-200 border border-transparent'
                }`}
              >
                <span>{page.name}</span>
                {hasRestrictedAccess ? (
                  <Shield className="w-3.5 h-3.5 text-zinc-650" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
                )}
              </button>
            );
          })}
        </div>

        {/* Viewport Core Frame */}
        <div className="md:col-span-9 p-6 bg-zinc-950 flex flex-col space-y-6 overflow-y-auto max-h-[500px]">
          {/* Status Message Display */}
          {successMsg && (
            <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-lg p-3 text-emerald-300 flex items-center space-x-2 text-xs">
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="bg-rose-950/20 border border-rose-500/30 rounded-lg p-3 text-rose-300 flex items-center space-x-2 text-xs">
              <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {activePage ? (
            <div className="space-y-6">
              <div className="border-b border-zinc-900 pb-3">
                <h1 className="text-xl font-bold text-zinc-100 tracking-tight">{activePage.name}</h1>
                <p className="text-xs text-zinc-500 mt-1 font-mono">Mapped Route: {activePage.path}</p>
              </div>

              {/* Component Rendering Node */}
              <div className="grid grid-cols-1 gap-6">
                {(activePage.components || []).map((comp) => {
                  const dbRows = simulatedDb[comp.dataSource] || [];

                  // STATS RENDERING CARD
                  if (comp.type === 'stats') {
                    return (
                      <div key={comp.id} className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl shadow">
                        <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">{comp.title}</span>
                        <div className="flex items-baseline space-x-2 mt-2">
                          <span className="text-3xl font-extrabold font-mono text-zinc-200">{calculateStat(comp)}</span>
                          <span className="text-xs text-zinc-400 font-mono">records in DB</span>
                        </div>
                        <p className="text-[10px] text-zinc-500 mt-2 font-mono flex items-center space-x-1">
                          <Info className="w-3 h-3 text-indigo-400" />
                          <span>Calculated on source "{comp.dataSource}" table</span>
                        </p>
                      </div>
                    );
                  }

                  // FORM RENDERING
                  if (comp.type === 'form') {
                    return (
                      <div key={comp.id} className="bg-zinc-900 border border-zinc-850 p-5 rounded-xl shadow-lg">
                        <h3 className="text-sm font-bold text-zinc-200 mb-4 tracking-tight border-b border-zinc-850 pb-2">{comp.title}</h3>
                        <form onSubmit={(e) => handleFormSubmit(e, comp)} className="space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {comp.fields.map(field => (
                              <div key={field.name} className="flex flex-col space-y-1.5">
                                <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                                  {field.label} {field.required && <span className="text-rose-500">*</span>}
                                </label>
                                {field.type === 'select' ? (
                                  <select
                                    value={formInputs[comp.id]?.[field.name] || ''}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setFormInputs(prev => ({
                                        ...prev,
                                        [comp.id]: { ...(prev[comp.id] || {}), [field.name]: val }
                                      }));
                                    }}
                                    required={field.required}
                                    className="bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500/50"
                                  >
                                    <option value="">Select option...</option>
                                    {(field.options || ['Active', 'Lead', 'Closed']).map(opt => (
                                      <option key={opt} value={opt}>{opt}</option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                                    value={formInputs[comp.id]?.[field.name] || ''}
                                    onChange={(e) => {
                                      const val = field.type === 'number' ? Number(e.target.value) : e.target.value;
                                      setFormInputs(prev => ({
                                        ...prev,
                                        [comp.id]: { ...(prev[comp.id] || {}), [field.name]: val }
                                      }));
                                    }}
                                    required={field.required}
                                    className="bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500/50"
                                  />
                                )}
                              </div>
                            ))}
                          </div>
                          <button
                            type="submit"
                            className="flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded text-xs text-white font-semibold transition-all mt-4"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add {comp.title.replace('Form', '')}</span>
                          </button>
                        </form>
                      </div>
                    );
                  }

                  // TABLE RENDERING
                  if (comp.type === 'table') {
                    const query = searchQueries[comp.id] || '';
                    const filteredRows = dbRows.filter(row => {
                      if (!query) return true;
                      return Object.values(row).some(v => 
                        String(v).toLowerCase().includes(query.toLowerCase())
                      );
                    });

                    return (
                      <div key={comp.id} className="bg-zinc-900 border border-zinc-850 rounded-xl overflow-hidden shadow-md flex flex-col">
                        <div className="p-4 bg-zinc-900/80 border-b border-zinc-850 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">{comp.title}</h3>
                          
                          {/* Table Search */}
                          <div className="flex items-center space-x-1.5 bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5">
                            <Search className="w-3.5 h-3.5 text-zinc-500" />
                            <input
                              type="text"
                              placeholder="Filter rows..."
                              value={query}
                              onChange={(e) => {
                                const val = e.target.value;
                                setSearchQueries(prev => ({ ...prev, [comp.id]: val }));
                              }}
                              className="bg-transparent text-xs text-zinc-300 focus:outline-none w-36 sm:w-44 placeholder-zinc-600 font-mono"
                            />
                          </div>
                        </div>

                        {/* Responsive Data Table */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-zinc-950 border-b border-zinc-850 text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                                <th className="p-3">ID</th>
                                {comp.fields.map(f => (
                                  <th key={f.name} className="p-3">{f.label}</th>
                                ))}
                                <th className="p-3 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-850 text-zinc-300">
                              {filteredRows.length === 0 ? (
                                <tr>
                                  <td colSpan={comp.fields.length + 2} className="p-4 text-center text-zinc-650 font-mono text-[11px]">
                                    No records found in local table "{comp.dataSource}".
                                  </td>
                                </tr>
                              ) : (
                                filteredRows.map(row => (
                                  <tr key={row.id} className="hover:bg-zinc-850/30 transition-colors">
                                    <td className="p-3 font-mono text-zinc-500">{row.id}</td>
                                    {comp.fields.map(f => (
                                      <td key={f.name} className="p-3">
                                        {typeof row[f.name] === 'boolean' ? (
                                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                                            row[f.name] ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                                          }`}>
                                            {row[f.name] ? 'TRUE' : 'FALSE'}
                                          </span>
                                        ) : f.type === 'number' && f.name.includes('price') || f.name.includes('amount') ? (
                                          `$${Number(row[f.name]).toFixed(2)}`
                                        ) : (
                                          String(row[f.name] !== undefined ? row[f.name] : '')
                                        )}
                                      </td>
                                    ))}
                                    <td className="p-3 text-right">
                                      <button
                                        onClick={() => handleDeleteRow(comp.dataSource, row.id)}
                                        className="text-zinc-500 hover:text-rose-400 transition-colors p-1"
                                        title="Delete Row (Requires Admin role)"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  }

                  // CHART RENDERING (Recharts)
                  if (comp.type === 'chart') {
                    const chartData = getChartData(comp);
                    return (
                      <div key={comp.id} className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl shadow-md">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">{comp.title}</h3>
                          <span className="text-[10px] font-mono text-zinc-500">Source: {comp.dataSource}</span>
                        </div>
                        
                        <div className="h-64 w-full">
                          {chartData.length === 0 ? (
                            <div className="h-full flex items-center justify-center text-xs text-zinc-600 font-mono">
                              Insufficient database records to compile chart.
                            </div>
                          ) : (
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                                <XAxis dataKey="name" stroke="#71717a" fontSize={10} tickLine={false} />
                                <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                                <Tooltip 
                                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '6px' }}
                                  labelStyle={{ color: '#e4e4e7', fontSize: '11px', fontFamily: 'monospace' }}
                                  itemStyle={{ color: '#a1a1aa', fontSize: '11px', fontFamily: 'monospace' }}
                                />
                                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]}>
                                  {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          )}
                        </div>
                      </div>
                    );
                  }

                  return null;
                })}
              </div>
            </div>
          ) : (
            <div className="text-center py-10 text-zinc-600 font-mono text-xs">
              No active components compiled for this page.
            </div>
          )}
        </div>
      </div>

      {/* Compiler Emulator API Debugger Console */}
      <div className="bg-zinc-900 border-t border-zinc-850 flex flex-col h-48">
        <div className="bg-zinc-950 px-4 py-2 border-b border-zinc-900 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Terminal className="w-4 h-4 text-indigo-400" />
            <span className="text-[10px] text-zinc-300 font-bold uppercase tracking-wider font-mono">Live Debugger Console (API & DB Operations)</span>
          </div>
          <button 
            onClick={() => setTermLogs([])}
            className="text-[9px] font-mono text-zinc-500 hover:text-zinc-300 hover:underline cursor-pointer"
          >
            Clear Console
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-1 bg-black font-mono text-xs text-zinc-400">
          {termLogs.length === 0 ? (
            <p className="text-zinc-650 text-[11px] text-center py-8">Console is idle. Trigger simulated CRUD operations in the preview frame.</p>
          ) : (
            termLogs.map((log, index) => {
              const typeColor = 
                log.type === 'get' ? 'text-sky-400' :
                log.type === 'post' ? 'text-amber-400' :
                log.type === 'delete' ? 'text-rose-400' :
                log.type === 'success' ? 'text-emerald-400' :
                log.type === 'error' ? 'text-rose-500 font-semibold' :
                log.type === 'gate' ? 'text-purple-400 font-semibold border-l-2 border-purple-500 pl-1' :
                'text-zinc-400';

              return (
                <div key={index} className="flex items-start space-x-2 leading-relaxed">
                  <span className="text-[10px] text-zinc-600 select-none shrink-0">{log.timestamp}</span>
                  <span className="text-zinc-500 shrink-0">[{log.type.toUpperCase()}]</span>
                  <span className={`${typeColor} break-all`}>{log.message}</span>
                </div>
              );
            })
          )}
          <div ref={termEndRef} />
        </div>
      </div>
    </div>
  );
};
