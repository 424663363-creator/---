import React from 'react';
import { AuditResult, Severity, RiskLevel } from '../types';
import { AlertTriangle, CheckCircle, AlertOctagon, Info, ChevronRight, Activity, ShieldAlert, Sparkles, Type, Quote, Wand2, PenTool } from 'lucide-react';
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from 'recharts';

interface AuditResultsProps {
  result: AuditResult;
}

const ScoreGauge: React.FC<{ score: number }> = ({ score }) => {
  const color = score > 80 ? '#22c55e' : score > 50 ? '#eab308' : '#ef4444';
  const data = [{ name: 'Score', value: score, fill: color }];
  
  return (
    <div className="h-48 w-48 relative">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart innerRadius="75%" outerRadius="100%" barSize={8} data={data} startAngle={90} endAngle={-270}>
          <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
          <RadialBar background={{ fill: '#1e293b' }} dataKey="value" cornerRadius={4} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-4xl font-bold text-slate-100 tracking-tighter drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]" style={{ color }}>{score}</span>
        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Safety Index</span>
      </div>
    </div>
  );
};

export const AuditResults: React.FC<AuditResultsProps> = ({ result }) => {
  const getRiskStyles = (level: RiskLevel) => {
    switch (level) {
      case RiskLevel.LOW: return {
        badge: 'bg-green-500/10 text-green-400 border-green-500/30 shadow-[0_0_10px_rgba(74,222,128,0.1)]',
        border: 'border-l-green-500'
      };
      case RiskLevel.MEDIUM: return {
        badge: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30 shadow-[0_0_10px_rgba(250,204,21,0.1)]',
        border: 'border-l-yellow-500'
      };
      case RiskLevel.HIGH: return {
        badge: 'bg-red-500/10 text-red-400 border-red-500/30 shadow-[0_0_10px_rgba(248,113,113,0.1)]',
        border: 'border-l-red-500'
      };
      default: return { badge: 'bg-slate-800 text-slate-400', border: 'border-l-slate-500' };
    }
  };

  const getSeverityIcon = (severity: Severity) => {
    switch (severity) {
      case Severity.CRITICAL: return <AlertOctagon className="w-5 h-5 text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]" />;
      case Severity.WARNING: return <AlertTriangle className="w-5 h-5 text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.5)]" />;
      case Severity.INFO: return <Info className="w-5 h-5 text-cyan-500 drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]" />;
    }
  };

  const translateRisk = (level: RiskLevel) => {
    switch (level) {
      case RiskLevel.LOW: return '低风险 (SECURE)';
      case RiskLevel.MEDIUM: return '中风险 (WARNING)';
      case RiskLevel.HIGH: return '高风险 (CRITICAL)';
      default: return level;
    }
  };

  const styles = getRiskStyles(result.riskLevel);
  const hasOptimization = (result.optimizationSuggestions && result.optimizationSuggestions.length > 0) || 
                          (result.textAnalysis && (result.textAnalysis.typos?.length > 0 || result.textAnalysis.punctuation?.length > 0 || result.textAnalysis.betterPhrasing?.length > 0));

  return (
    <div className="w-full space-y-6">
      
      {/* Top Summary Card */}
      <div className="bg-slate-900/60 backdrop-blur-md rounded-2xl p-8 border border-slate-800 shadow-xl relative overflow-hidden flex flex-col md:flex-row items-center gap-10">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-50"></div>
        
        <div className="flex-shrink-0 relative">
          <div className="absolute inset-0 bg-cyan-500/5 blur-2xl rounded-full"></div>
          <ScoreGauge score={result.overallScore} />
        </div>
        
        <div className="flex-1 space-y-5 text-center md:text-left z-10">
          <div>
            <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-sm text-xs font-bold uppercase tracking-wider border mb-3 ${styles.badge}`}>
              <ShieldAlert className="w-3.5 h-3.5" />
              {translateRisk(result.riskLevel)}
            </div>
            <h2 className="text-3xl font-bold text-white tracking-tight">审核分析完成</h2>
            <p className="text-slate-400 mt-2 leading-relaxed font-light border-l-2 border-slate-700 pl-4">
              {result.summary}
            </p>
          </div>
          
          <div className="grid grid-cols-3 gap-6 pt-2">
            <div className="text-center md:text-left p-3 bg-slate-950/50 rounded-lg border border-slate-800/50">
              <span className="block text-2xl font-mono font-bold text-red-400">{result.issues.filter(i => i.severity === Severity.CRITICAL).length}</span>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">CRITICAL</span>
            </div>
            <div className="text-center md:text-left p-3 bg-slate-950/50 rounded-lg border border-slate-800/50">
              <span className="block text-2xl font-mono font-bold text-yellow-400">{result.issues.filter(i => i.severity === Severity.WARNING).length}</span>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">WARNING</span>
            </div>
            <div className="text-center md:text-left p-3 bg-slate-950/50 rounded-lg border border-slate-800/50">
              <span className="block text-2xl font-mono font-bold text-cyan-400">{result.issues.filter(i => i.severity === Severity.INFO).length}</span>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">INFO</span>
            </div>
          </div>
        </div>
      </div>

      {/* Optimization & Diagnostics Panel */}
      {hasOptimization && (
        <div className="bg-slate-900/60 backdrop-blur-md rounded-2xl border border-slate-800 shadow-xl overflow-hidden relative">
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 blur-[50px] pointer-events-none"></div>
          <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/30">
            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              智能优化诊断 (DIAGNOSTICS & OPTIMIZATION)
            </h3>
          </div>
          
          <div className="p-6 grid gap-6 md:grid-cols-2">
            {/* Text Analysis Section */}
            {result.textAnalysis && (
               <div className="space-y-4">
                  {(result.textAnalysis.typos?.length > 0 || result.textAnalysis.punctuation?.length > 0) && (
                    <div className="bg-slate-950/50 p-4 rounded-lg border border-slate-800">
                      <h4 className="text-xs font-bold text-red-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                        <Type className="w-3 h-3" /> 校对建议 (Corrections)
                      </h4>
                      <ul className="space-y-2">
                        {result.textAnalysis.typos?.map((t, i) => (
                           <li key={`typo-${i}`} className="text-sm text-slate-300 flex items-start gap-2">
                             <span className="text-red-500 font-mono">●</span> {t}
                           </li>
                        ))}
                        {result.textAnalysis.punctuation?.map((p, i) => (
                           <li key={`punc-${i}`} className="text-sm text-slate-300 flex items-start gap-2">
                             <span className="text-yellow-500 font-mono">●</span> {p}
                           </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.textAnalysis.betterPhrasing?.length > 0 && (
                     <div className="bg-slate-950/50 p-4 rounded-lg border border-slate-800">
                       <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                         <Quote className="w-3 h-3" /> 句式优化 (Phrasing)
                       </h4>
                       <ul className="space-y-2">
                         {result.textAnalysis.betterPhrasing.map((s, i) => (
                            <li key={`phrasing-${i}`} className="text-sm text-slate-300 flex items-start gap-2">
                              <span className="text-cyan-500 font-mono">→</span> {s}
                            </li>
                         ))}
                       </ul>
                     </div>
                  )}
               </div>
            )}

            {/* General/Image Optimization Section */}
            {result.optimizationSuggestions && result.optimizationSuggestions.length > 0 && (
               <div className={`${result.textAnalysis ? '' : 'md:col-span-2'}`}>
                  <div className="bg-slate-950/50 p-4 rounded-lg border border-slate-800 h-full">
                     <h4 className="text-xs font-bold text-purple-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                       {result.textAnalysis ? <PenTool className="w-3 h-3" /> : <Wand2 className="w-3 h-3" />}
                       专业优化建议 (Pro Suggestions)
                     </h4>
                     <ul className="space-y-3">
                       {result.optimizationSuggestions.map((s, i) => (
                          <li key={`opt-${i}`} className="text-sm text-slate-300 flex items-start gap-3 p-2 hover:bg-slate-900/50 rounded transition-colors">
                            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-purple-500/10 text-purple-400 flex items-center justify-center text-xs border border-purple-500/20 font-mono">{i+1}</span>
                            <span className="leading-relaxed">{s}</span>
                          </li>
                       ))}
                     </ul>
                  </div>
               </div>
            )}
          </div>
        </div>
      )}

      {/* Issues List */}
      <div className="bg-slate-900/60 backdrop-blur-md rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/30">
          <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-500" />
            合规风险报告 (COMPLIANCE ISSUES)
          </h3>
          <span className="text-xs font-mono text-slate-500 bg-slate-900 px-2 py-1 rounded border border-slate-800">
             ISSUES: {result.issues.length}
          </span>
        </div>
        
        <div className="divide-y divide-slate-800/50">
          {result.issues.length === 0 ? (
            <div className="p-16 text-center">
              <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-green-500/20 shadow-[0_0_20px_rgba(34,197,94,0.1)]">
                <CheckCircle className="w-10 h-10 text-green-500" />
              </div>
              <h4 className="text-slate-200 font-medium text-lg">系统检测正常</h4>
              <p className="text-slate-500 text-sm mt-1">All compliance checks passed successfully.</p>
            </div>
          ) : (
            result.issues.map((issue, idx) => (
              <div key={idx} className="p-6 hover:bg-slate-800/30 transition-colors group border-l-2 border-transparent hover:border-cyan-500/50">
                <div className="flex items-start gap-5">
                  <div className="flex-shrink-0 mt-1 p-2 bg-slate-950 rounded-lg border border-slate-800 shadow-sm">
                    {getSeverityIcon(issue.severity)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold text-cyan-300 uppercase tracking-widest bg-cyan-950/30 px-2 py-0.5 rounded border border-cyan-900/50">
                        {issue.category}
                      </span>
                      <div className="flex items-center gap-3">
                         <span className="text-[10px] text-slate-500 font-mono">CONFIDENCE: {issue.probability}%</span>
                         <div className="w-20 h-1 bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full shadow-[0_0_5px_currentColor] ${issue.probability > 80 ? 'bg-cyan-400 text-cyan-400' : 'bg-slate-500 text-slate-500'}`} 
                              style={{ width: `${issue.probability}%` }}
                            ></div>
                         </div>
                      </div>
                    </div>
                    <h4 className="text-slate-200 font-medium leading-relaxed text-base">{issue.description}</h4>
                    {issue.ruleReference && (
                      <p className="text-xs text-slate-500 mt-3 flex items-center gap-1.5 font-mono opacity-70 group-hover:opacity-100 transition-opacity">
                        <ChevronRight className="w-3 h-3 text-cyan-500" />
                        REF: {issue.ruleReference}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};