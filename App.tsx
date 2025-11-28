
import React, { useState, useEffect } from 'react';
import { AnalysisItem } from './types';
import { analyzeImageWithGemini, analyzeTextWithGemini } from './services/geminiService';
import { ImageUploader } from './components/ImageUploader';
import { AuditResults } from './components/AuditResults';
import { MOCK_LOADING_STEPS, AUDIT_RULES } from './constants';
import { ShieldCheck, Loader2, FileText, AlertCircle, FileImage, CheckCircle2, XCircle, Settings, RotateCcw, X, Play, Cpu, Zap, Activity, Key, Eye, EyeOff } from 'lucide-react';

const App: React.FC = () => {
  const [items, setItems] = useState<AnalysisItem[]>([]);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [inputMode, setInputMode] = useState<'image' | 'text'>('image');
  
  // State for settings (Rules + API Key)
  const [customRules, setCustomRules] = useState<string>(AUDIT_RULES);
  const [userApiKey, setUserApiKey] = useState<string>('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [isRulesModified, setIsRulesModified] = useState(false);
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);
  
  // State for text input
  const [textInput, setTextInput] = useState('');
  
  const [loadingStep, setLoadingStep] = useState(0);

  // Load settings from localStorage on mount
  useEffect(() => {
    const storedKey = localStorage.getItem('zebra_api_key');
    if (storedKey) setUserApiKey(storedKey);
    
    const storedRules = localStorage.getItem('zebra_audit_rules');
    if (storedRules) {
      setCustomRules(storedRules);
      setIsRulesModified(storedRules !== AUDIT_RULES);
    }
  }, []);

  // Helper to generate IDs
  const generateId = () => Math.random().toString(36).substr(2, 9);

  // Queue Processing Effect
  useEffect(() => {
    const processQueue = async () => {
      // Find the first pending item
      const pendingItem = items.find(item => item.status === 'pending');
      if (!pendingItem) return;

      // Check if we are already analyzing something
      const isAnalyzing = items.some(item => item.status === 'analyzing');
      if (isAnalyzing) return;

      // Start analyzing pendingItem
      setItems(prev => prev.map(item => 
        item.id === pendingItem.id ? { ...item, status: 'analyzing' } : item
      ));

      try {
        let result;
        // Pass userApiKey to the service functions
        if (pendingItem.type === 'image' && pendingItem.file) {
           result = await analyzeImageWithGemini(pendingItem.file, customRules, userApiKey);
        } else if (pendingItem.type === 'text' && pendingItem.textContent) {
           result = await analyzeTextWithGemini(pendingItem.textContent, customRules, userApiKey);
        } else {
           throw new Error("Invalid item data");
        }

        setItems(prev => prev.map(item => 
          item.id === pendingItem.id ? { ...item, status: 'complete', result } : item
        ));
      } catch (err: any) {
        setItems(prev => prev.map(item => 
          item.id === pendingItem.id ? { ...item, status: 'error', error: err.message || "分析失败" } : item
        ));
      }
    };

    processQueue();
  }, [items, customRules, userApiKey]);

  // Loading animation for active item
  const activeItem = items.find(i => i.id === activeItemId);
  
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (activeItem?.status === 'analyzing') {
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev + 1) % MOCK_LOADING_STEPS.length);
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [activeItem?.status]);

  const handleImageSelect = (files: File[]) => {
    const newItems: AnalysisItem[] = files.map(file => ({
      id: generateId(),
      type: 'image',
      title: file.name,
      file,
      previewUrl: URL.createObjectURL(file),
      status: 'pending',
      result: null,
      error: null
    }));

    setItems(prev => [...prev, ...newItems]);
    
    // Automatically select the first new item if nothing is selected
    if (!activeItemId && newItems.length > 0) {
      setActiveItemId(newItems[0].id);
    }
  };

  const handleTextSubmit = () => {
    if (!textInput.trim()) return;
    
    const newItem: AnalysisItem = {
      id: generateId(),
      type: 'text',
      title: `文本数据: ${textInput.slice(0, 8)}${textInput.length > 8 ? '...' : ''}`,
      textContent: textInput,
      status: 'pending',
      result: null,
      error: null
    };

    setItems(prev => [...prev, newItem]);
    if (!activeItemId) setActiveItemId(newItem.id);
    setTextInput(''); // Clear input
  };

  const handleReset = () => {
    items.forEach(item => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    setItems([]);
    setActiveItemId(null);
  };

  const handleRuleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCustomRules(e.target.value);
    setIsRulesModified(e.target.value !== AUDIT_RULES);
  };

  const handleSaveSettings = () => {
    localStorage.setItem('zebra_api_key', userApiKey);
    localStorage.setItem('zebra_audit_rules', customRules);
    setIsRulesModalOpen(false);
  };

  const resetRules = () => {
    setCustomRules(AUDIT_RULES);
    setIsRulesModified(false);
  };

  // Status Icon Component for Sidebar
  const StatusIcon = ({ status, score }: { status: string, score?: number }) => {
    if (status === 'pending') return <div className="w-4 h-4 rounded-full border-2 border-slate-600 border-t-cyan-500 animate-spin"></div>;
    if (status === 'analyzing') return <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />;
    if (status === 'error') return <XCircle className="w-4 h-4 text-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />;
    if (status === 'complete') {
      const color = (score || 0) > 80 ? 'text-green-400' : (score || 0) > 50 ? 'text-yellow-400' : 'text-red-400';
      return <CheckCircle2 className={`w-4 h-4 ${color} drop-shadow-[0_0_5px_currentColor]`} />;
    }
    return <div className="w-4 h-4 rounded-full bg-slate-700" />;
  };

  return (
    <div className="h-screen bg-[#020617] text-slate-100 flex flex-col overflow-hidden relative selection:bg-cyan-500/30 selection:text-cyan-200 font-inter">
      
      {/* Background Ambience */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-indigo-900/20 rounded-full blur-[100px] animate-pulse-slow"></div>
        <div className="absolute top-[40%] -right-[10%] w-[40%] h-[40%] bg-cyan-900/10 rounded-full blur-[120px] animate-pulse-slow delay-1000"></div>
      </div>

      {/* Navbar */}
      <nav className="relative bg-slate-900/80 backdrop-blur-lg border-b border-slate-800 h-16 flex-shrink-0 z-40 shadow-lg">
        <div className="w-full px-6 flex items-center justify-between h-full">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute inset-0 bg-cyan-500 blur rounded-lg opacity-50"></div>
              <div className="relative bg-slate-950 p-1.5 rounded-lg border border-slate-700">
                <Cpu className="w-6 h-6 text-cyan-400" />
              </div>
            </div>
            <div>
              <span className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                斑马AI学
                <span className="text-cyan-500 font-light opacity-50">|</span> 
                <span className="text-base font-normal text-slate-300">智能内容审查</span>
              </span>
            </div>
          </div>
          
          <button 
            onClick={() => setIsRulesModalOpen(true)}
            className={`group flex items-center gap-2 px-3 py-1.5 text-sm font-medium transition-all border rounded-lg
              ${(!userApiKey && !process.env.API_KEY) 
                ? 'bg-red-500/10 text-red-400 border-red-500/50 hover:bg-red-500/20 animate-pulse' 
                : 'bg-slate-800/50 text-slate-300 border-slate-700 hover:bg-slate-800 hover:text-cyan-400 hover:border-cyan-500/50'
              }`}
          >
            <Settings className={`w-4 h-4 transition-transform duration-500 ${isRulesModalOpen ? 'rotate-90' : 'group-hover:rotate-90'}`} />
            <span>核心配置 & API</span>
            {isRulesModified && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_5px_#22d3ee]"></span>}
          </button>
        </div>
      </nav>

      {/* Settings Modal (API Key + Rules) */}
      {isRulesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-slate-900 rounded-xl border border-slate-700 shadow-2xl w-full max-w-3xl h-[85vh] flex flex-col overflow-hidden animate-slide-up relative">
             <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-cyan-500 to-indigo-500 opacity-80"></div>
            
            {/* Header */}
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
              <h3 className="font-semibold text-slate-100 flex items-center gap-2">
                <Settings className="w-5 h-5 text-cyan-500" />
                系统配置 (System Config)
              </h3>
              <button onClick={() => setIsRulesModalOpen(false)} className="text-slate-400 hover:text-white p-1 hover:bg-slate-800 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6 bg-[#0B1120]">
              
              {/* API Key Section */}
              <div className="bg-slate-800/30 border border-slate-700/50 rounded-lg p-5">
                 <label className="text-xs font-bold text-cyan-500 uppercase tracking-widest flex items-center gap-2 mb-3">
                   <Key className="w-4 h-4" /> Gemini API Access Token
                 </label>
                 <div className="relative">
                   <input 
                      type={showApiKey ? "text" : "password"}
                      value={userApiKey}
                      onChange={(e) => setUserApiKey(e.target.value)}
                      placeholder="Paste your Google Gemini API Key here (starts with AIza...)"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/50 transition-all placeholder:text-slate-600 font-mono"
                   />
                   <button 
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                   >
                     {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                   </button>
                 </div>
                 <p className="text-[10px] text-slate-500 mt-2">
                   * Leave blank to use default system key (if configured). Key is stored locally in your browser.
                 </p>
              </div>

              {/* Rules Section */}
              <div className="flex flex-col h-[400px]">
                <div className="flex items-center justify-between mb-2">
                   <label className="text-xs font-bold text-cyan-500 uppercase tracking-widest flex items-center gap-2">
                     <FileText className="w-4 h-4" /> 系统指令集 (System Prompt)
                   </label>
                   {isRulesModified && (
                    <button onClick={resetRules} className="text-xs flex items-center gap-1 text-slate-400 hover:text-cyan-400 px-3 py-1 rounded bg-slate-800 border border-slate-700 hover:border-cyan-500/50 transition-all">
                      <RotateCcw className="w-3 h-3" /> 重置默认
                    </button>
                   )}
                </div>
                <div className="flex-1 bg-slate-950 border border-slate-700 rounded-lg overflow-hidden focus-within:border-cyan-500/50 transition-colors">
                  <textarea
                    value={customRules}
                    onChange={handleRuleChange}
                    className="w-full h-full p-4 resize-none focus:outline-none text-sm text-slate-300 font-mono leading-relaxed bg-transparent custom-scrollbar selection:bg-cyan-900 selection:text-cyan-100"
                    placeholder="在此处输入详细的审核规则..."
                  />
                </div>
              </div>

            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-800 bg-slate-900 flex justify-end">
              <button 
                onClick={handleSaveSettings}
                className="px-6 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-bold tracking-wide rounded-lg transition-colors shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:shadow-[0_0_20px_rgba(6,182,212,0.5)] flex items-center gap-2"
              >
                保存配置 (SAVE CONFIG)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden relative z-10">
        
        {/* Empty State / Input Area (When list is empty) */}
        {items.length === 0 ? (
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="max-w-4xl mx-auto px-6 py-16 flex flex-col items-center min-h-full justify-center">
              
              <div className="text-center space-y-6 mb-12 relative">
                <div className="absolute -inset-10 bg-cyan-500/10 blur-[50px] rounded-full pointer-events-none"></div>
                <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-slate-400 tracking-tight relative z-10 drop-shadow-sm">
                  ZEBRA AI SECURITY
                </h1>
                <p className="text-slate-400 max-w-lg mx-auto text-lg font-light leading-relaxed">
                  新一代智能内容风控引擎 <br/>
                  <span className="text-cyan-500/70 text-sm font-mono mt-2 block">v3.0.1 SYSTEM READY</span>
                </p>
              </div>

              {/* Mode Switcher */}
              <div className="flex p-1 bg-slate-900 border border-slate-800 rounded-xl mb-10 shadow-lg relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent skew-x-12 opacity-20"></div>
                <button 
                  onClick={() => setInputMode('image')}
                  className={`flex items-center gap-2 px-8 py-3 rounded-lg text-sm font-bold transition-all relative z-10 ${
                    inputMode === 'image' 
                    ? 'bg-slate-800 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.1)] border border-cyan-500/20' 
                    : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <FileImage className="w-4 h-4" />
                  图像分析
                </button>
                <button 
                  onClick={() => setInputMode('text')}
                  className={`flex items-center gap-2 px-8 py-3 rounded-lg text-sm font-bold transition-all relative z-10 ${
                    inputMode === 'text' 
                    ? 'bg-slate-800 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.1)] border border-cyan-500/20' 
                    : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  文本审查
                </button>
              </div>

              {/* Input Area */}
              <div className="w-full animate-fade-in-up">
                {inputMode === 'image' ? (
                  <ImageUploader onImageSelect={handleImageSelect} />
                ) : (
                  <div className="w-full max-w-2xl mx-auto relative group">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl opacity-20 group-hover:opacity-50 blur transition duration-500"></div>
                    <div className="relative w-full bg-slate-900 rounded-xl border border-slate-700 shadow-2xl overflow-hidden">
                      <div className="bg-slate-800/50 px-4 py-2 border-b border-slate-700 flex items-center justify-between">
                         <span className="text-xs font-mono text-cyan-500">INPUT_STREAM :: TEXT</span>
                         <div className="flex gap-1.5">
                            <div className="w-2 h-2 rounded-full bg-slate-600"></div>
                            <div className="w-2 h-2 rounded-full bg-slate-600"></div>
                            <div className="w-2 h-2 rounded-full bg-slate-600"></div>
                         </div>
                      </div>
                      <textarea 
                        value={textInput}
                        onChange={(e) => setTextInput(e.target.value)}
                        placeholder="在此处输入教学文案、对话脚本或故事内容以进行风险评估..."
                        className="w-full h-48 p-6 resize-none outline-none bg-slate-900/50 text-slate-300 placeholder:text-slate-600 font-mono text-sm leading-relaxed"
                      />
                      <div className="bg-slate-800/30 px-4 py-3 border-t border-slate-800 flex justify-end">
                        <button 
                          onClick={handleTextSubmit}
                          disabled={!textInput.trim()}
                          className="flex items-center gap-2 px-6 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-600 disabled:cursor-not-allowed text-white text-sm font-bold uppercase tracking-wider rounded-lg transition-all shadow-[0_0_10px_rgba(6,182,212,0.2)] hover:shadow-[0_0_20px_rgba(6,182,212,0.4)]"
                        >
                          <Zap className="w-4 h-4" />
                          执行扫描
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>
        ) : (
          /* Dashboard Layout */
          <div className="flex w-full h-full">
            
            {/* Sidebar List */}
            <div className="w-80 bg-slate-900/80 backdrop-blur-md border-r border-slate-800 flex flex-col h-full flex-shrink-0 z-20">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
                <h3 className="font-bold text-slate-300 text-xs uppercase tracking-widest flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5 text-cyan-500" />
                  Task Queue ({items.length})
                </h3>
                <button onClick={handleReset} className="text-[10px] text-slate-500 hover:text-red-400 font-bold px-2 py-1 rounded hover:bg-red-500/10 transition-colors uppercase tracking-wider border border-transparent hover:border-red-500/20">
                  Clear All
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                 {items.map((item) => (
                   <div 
                     key={item.id}
                     onClick={() => setActiveItemId(item.id)}
                     className={`relative group flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all border ${
                       activeItemId === item.id 
                         ? 'bg-slate-800/80 border-cyan-500/30 shadow-[0_0_10px_rgba(0,0,0,0.2)]' 
                         : 'bg-transparent border-transparent hover:bg-slate-800/40 hover:border-slate-700'
                     }`}
                   >
                     {activeItemId === item.id && <div className="absolute left-0 top-2 bottom-2 w-1 bg-cyan-500 rounded-full shadow-[0_0_8px_rgba(6,182,212,0.8)]"></div>}
                     
                     {/* Thumbnail */}
                     <div className="w-12 h-12 rounded bg-slate-800 overflow-hidden flex-shrink-0 flex items-center justify-center border border-slate-700 group-hover:border-slate-600 transition-colors">
                        {item.type === 'image' ? (
                          <img src={item.previewUrl} alt="thumb" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                        ) : (
                          <FileText className="w-6 h-6 text-slate-500" />
                        )}
                     </div>
                     
                     <div className="flex-1 min-w-0">
                       <p className={`text-sm font-medium truncate ${activeItemId === item.id ? 'text-cyan-100' : 'text-slate-400 group-hover:text-slate-200'}`} title={item.title}>{item.title}</p>
                       <div className="flex items-center gap-2 mt-1">
                          <span className="text-[9px] px-1.5 py-0.5 bg-slate-950 border border-slate-700 text-slate-500 rounded uppercase font-mono tracking-wider">
                            {item.type === 'image' ? 'IMG' : 'TXT'}
                          </span>
                          <p className="text-xs text-slate-500 truncate flex-1 font-mono">
                              {item.status === 'analyzing' && <span className="text-cyan-400 animate-pulse">Scanning...</span>}
                              {item.status === 'pending' && <span>Queued</span>}
                              {item.status === 'complete' && <span className={item.result?.riskLevel === 'LOW' ? 'text-green-500' : 'text-orange-400'}>{item.result?.riskLevel === 'LOW' ? 'SECURE' : 'FLAGGED'} {item.result?.overallScore}</span>}
                              {item.status === 'error' && <span className="text-red-500">ERROR</span>}
                          </p>
                       </div>
                     </div>
                     <StatusIcon status={item.status} score={item.result?.overallScore} />
                   </div>
                 ))}

                 {/* Mini Uploader in Sidebar */}
                 <div className="pt-6 px-1 pb-4 space-y-3 mt-4 border-t border-slate-800/50">
                   <p className="text-[10px] font-bold text-slate-600 pl-1 uppercase tracking-widest">Quick Actions</p>
                   <div className="grid grid-cols-2 gap-2">
                      <label className="flex flex-col items-center justify-center gap-1.5 p-3 border border-dashed border-slate-700 bg-slate-900/30 rounded-lg cursor-pointer hover:bg-slate-800 hover:border-cyan-500/50 hover:text-cyan-400 transition-all text-slate-500 group">
                         <FileImage className="w-4 h-4 group-hover:scale-110 transition-transform" />
                         <span className="text-[10px] font-bold">ADD IMAGE</span>
                         <input type="file" multiple accept="image/*" onChange={(e) => {
                           if(e.target.files && e.target.files.length > 0) handleImageSelect(Array.from(e.target.files));
                         }} className="hidden" />
                      </label>
                      <button 
                        onClick={() => {
                          const text = prompt("请输入要审核的文本片段：");
                          if (text) {
                            setTextInput(text);
                            const newItem: AnalysisItem = {
                              id: generateId(),
                              type: 'text',
                              title: `文本: ${text.slice(0, 8)}...`,
                              textContent: text,
                              status: 'pending',
                              result: null,
                              error: null
                            };
                            setItems(prev => [...prev, newItem]);
                            setActiveItemId(newItem.id);
                          }
                        }}
                        className="flex flex-col items-center justify-center gap-1.5 p-3 border border-dashed border-slate-700 bg-slate-900/30 rounded-lg cursor-pointer hover:bg-slate-800 hover:border-cyan-500/50 hover:text-cyan-400 transition-all text-slate-500 group"
                      >
                         <FileText className="w-4 h-4 group-hover:scale-110 transition-transform" />
                         <span className="text-[10px] font-bold">ADD TEXT</span>
                      </button>
                   </div>
                 </div>
              </div>
            </div>

            {/* Detail View */}
            <div className="flex-1 h-full overflow-y-auto bg-slate-950 p-8 custom-scrollbar relative">
              {/* Background Grid */}
              <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
                   style={{ 
                     backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', 
                     backgroundSize: '30px 30px' 
                   }}>
              </div>

              {activeItem ? (
                <div className="max-w-5xl mx-auto space-y-8 pb-20 relative z-10">
                  
                  {/* Content Preview Card */}
                  <div className="bg-slate-900/50 backdrop-blur-sm rounded-xl border border-slate-800 shadow-xl overflow-hidden group">
                    <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
                        <h3 className="font-mono text-cyan-400 flex items-center gap-2 text-xs uppercase tracking-wider">
                          {activeItem.type === 'image' ? <FileImage className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                          SOURCE_ID: {activeItem.id}
                        </h3>
                        <div className="flex gap-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-700"></div>
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-700"></div>
                        </div>
                    </div>
                    
                    <div className="relative min-h-[300px] flex items-center justify-center bg-slate-950/50 p-6">
                      {activeItem.type === 'image' ? (
                        <div className="w-full flex justify-center relative">
                           {/* Tech corners */}
                           <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-500/50"></div>
                           <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-500/50"></div>
                           <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-500/50"></div>
                           <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyan-500/50"></div>
                           
                           <img 
                            src={activeItem.previewUrl} 
                            alt="Preview" 
                            className="max-w-full max-h-[600px] object-contain shadow-[0_0_30px_rgba(0,0,0,0.5)] rounded-sm"
                          />
                        </div>
                      ) : (
                        <div className="w-full p-8 bg-slate-900 rounded border border-slate-800 text-slate-300 text-lg leading-loose whitespace-pre-wrap font-serif border-l-4 border-l-cyan-900">
                          {activeItem.textContent}
                        </div>
                      )}

                      {/* Loading Overlay */}
                      {activeItem.status === 'analyzing' && (
                        <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center z-20">
                          <div className="relative mb-8">
                            <div className="absolute inset-0 bg-cyan-500/20 rounded-full animate-ping opacity-20"></div>
                            <div className="relative bg-slate-900 p-6 rounded-full border border-cyan-500/30 shadow-[0_0_30px_rgba(6,182,212,0.2)]">
                               <Loader2 className="w-10 h-10 text-cyan-400 animate-spin" />
                            </div>
                          </div>
                          <div className="text-center space-y-2">
                             <p className="text-cyan-400 font-mono text-sm tracking-widest uppercase animate-pulse">
                               System Processing
                             </p>
                             <p className="text-slate-400 text-xs font-light">
                               {MOCK_LOADING_STEPS[loadingStep]}
                             </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Results Area */}
                  {activeItem.status === 'error' && (
                    <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-8 text-center animate-fade-in">
                      <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4 drop-shadow-[0_0_10px_rgba(239,68,68,0.5)]" />
                      <h3 className="font-bold text-red-400 mb-2 text-lg">SYSTEM FAILURE</h3>
                      <p className="text-sm text-red-300/70 font-mono">{activeItem.error}</p>
                    </div>
                  )}

                  {activeItem.status === 'complete' && activeItem.result && (
                    <div className="animate-fade-in">
                      <AuditResults result={activeItem.result} />
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-500">
                  <div className="w-32 h-32 bg-slate-900/50 rounded-full border border-slate-800 flex items-center justify-center mb-6 opacity-50 relative">
                     <div className="absolute inset-0 border border-dashed border-slate-700 rounded-full animate-spin-slow"></div>
                     <ShieldCheck className="w-12 h-12 text-slate-600" />
                  </div>
                  <h3 className="text-xl font-light text-slate-400 mb-2">AWAITING SELECTION</h3>
                  <p className="text-sm text-slate-600 font-mono">Select an item from the data stream to analyze.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
          height: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #0f172a;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #334155;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: #475569;
        }
        @keyframes slide-up {
            from { transform: translateY(20px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
        }
        .animate-slide-up {
            animation: slide-up 0.3s ease-out forwards;
        }
        .animate-pulse-slow {
            animation: pulse 8s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        .animate-spin-slow {
            animation: spin 10s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default App;
