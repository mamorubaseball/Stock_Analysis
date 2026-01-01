
import React, { useState } from 'react';
import { AnalysisResult, PortfolioItem, ProductType } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';

interface Props {
  analysis: AnalysisResult | null;
  portfolio: PortfolioItem[];
}

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const Dashboard: React.FC<Props> = ({ analysis, portfolio }) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'table' | 'risk'>(analysis ? 'summary' : 'table');
  const [sortKey, setSortKey] = useState<keyof PortfolioItem>('marketValue');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterType, setFilterType] = useState<string>('all');

  const handleSort = (key: keyof PortfolioItem) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('desc');
    }
  };

  const filteredPortfolio = portfolio
    .filter(item => filterType === 'all' || item.type === filterType)
    .sort((a, b) => {
      let valA: any = a[sortKey] ?? (sortOrder === 'desc' ? -Infinity : Infinity);
      let valB: any = b[sortKey] ?? (sortOrder === 'desc' ? -Infinity : Infinity);

      if (typeof valA === 'string') {
        return sortOrder === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB);
      }
      return sortOrder === 'desc' ? (valB > valA ? 1 : -1) : (valA > valB ? 1 : -1);
    });

  const totalValue = portfolio.reduce((sum, item) => sum + item.marketValue, 0);
  const totalProfit = portfolio.reduce((sum, item) => sum + item.profitLoss, 0);

  const pieData = analysis ? [
    { name: '現物(日本)', value: analysis.summary.spotJp.value },
    { name: '現物(米国)', value: analysis.summary.spotUs.value },
    { name: '信用日本', value: analysis.summary.marginJp.value },
    { name: '信用米国', value: analysis.summary.marginUs.value }
  ] : [];

  const getPerWarning = (per?: number) => per && per > 40 ? 'text-amber-600 font-bold bg-amber-50 rounded px-1' : '';
  const getCapWarning = (item: PortfolioItem) => {
    if (item.market === '日本' && item.marketCap && item.marketCap < 1000) return 'text-amber-500 font-bold';
    if (item.market === '米国' && item.marketCap && item.marketCap < 1000) return 'text-amber-500 font-bold';
    return '';
  };

  const getKabutanUrl = (market: string, ticker: string) => {
    if (market === '日本') return `https://kabutan.jp/stock/chart?code=${ticker}`;
    return `https://us.kabutan.jp/stocks/${ticker}`;
  };

  const SortIcon = ({ currentKey }: { currentKey: keyof PortfolioItem }) => {
    if (sortKey !== currentKey) return <span className="ml-1 opacity-20 text-[10px]">⇅</span>;
    return <span className="ml-1 text-indigo-600 text-[10px]">{sortOrder === 'desc' ? '▼' : '▲'}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-xl border shadow-sm">
          <div className="text-xs font-bold text-gray-500 uppercase mb-1">総資産 (評価額)</div>
          <div className="text-2xl font-black text-indigo-600">¥{totalValue.toLocaleString()}</div>
        </div>
        <div className="bg-white p-6 rounded-xl border shadow-sm">
          <div className="text-xs font-bold text-gray-500 uppercase mb-1">評価損益合計</div>
          <div className={`text-2xl font-black ${totalProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
            ¥{totalProfit.toLocaleString()}
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl border shadow-sm">
          <div className="text-xs font-bold text-gray-500 uppercase mb-1">平均PER</div>
          <div className="text-2xl font-black text-gray-800">
            {analysis?.summary.averagePer.toFixed(1) || '---'} <span className="text-xs font-normal text-gray-400">倍</span>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl border shadow-sm">
          <div className="text-xs font-bold text-gray-500 uppercase mb-1">平均PBR</div>
          <div className="text-2xl font-black text-gray-800">
            {analysis?.summary.averagePbr.toFixed(1) || '---'} <span className="text-xs font-normal text-gray-400">倍</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-gray-200 p-1 rounded-xl w-fit">
        <button onClick={() => setActiveTab('table')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'table' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-600 hover:bg-gray-300'}`}>銘柄一覧 & 指標</button>
        {analysis && (
          <>
            <button onClick={() => setActiveTab('summary')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'summary' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-600 hover:bg-gray-300'}`}>分析サマリー</button>
            <button onClick={() => setActiveTab('risk')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'risk' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-600 hover:bg-gray-300'}`}>AI再構築提案</button>
          </>
        )}
      </div>

      {/* Content Area */}
      <div className="bg-white rounded-xl shadow-sm border p-6 min-h-[500px]">
        {activeTab === 'table' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 items-center justify-between">
              <div className="flex gap-4 items-center">
                <select 
                  className="border rounded-lg px-3 py-1 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                >
                  <option value="all">すべての商品を表示</option>
                  <option value={ProductType.SPOT}>現物のみ</option>
                  <option value={ProductType.MARGIN_JP}>信用日本のみ</option>
                  <option value={ProductType.MARGIN_US}>信用米国のみ</option>
                </select>
                <div className="flex items-center space-x-2 text-[10px] text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-100">
                   <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse"></span>
                   <span>黄色背景はリスク銘柄（高PER・中小型）</span>
                </div>
              </div>
              <div className="text-xs text-gray-400">※ティッカー別に合算表示中（銘柄別合計）</div>
            </div>
            <div className="overflow-x-auto rounded-lg border border-gray-100">
              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-gray-50 text-gray-500 font-bold border-b">
                  <tr>
                    <th className="px-4 py-4 cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap" onClick={() => handleSort('name')}>
                      銘柄 <SortIcon currentKey="name" />
                    </th>
                    <th className="px-4 py-4 cursor-pointer hover:bg-gray-100 transition-colors text-right whitespace-nowrap" onClick={() => handleSort('per')}>
                      PER <SortIcon currentKey="per" />
                    </th>
                    <th className="px-4 py-4 cursor-pointer hover:bg-gray-100 transition-colors text-right whitespace-nowrap" onClick={() => handleSort('pbr')}>
                      PBR <SortIcon currentKey="pbr" />
                    </th>
                    <th className="px-4 py-4 cursor-pointer hover:bg-gray-100 transition-colors text-right whitespace-nowrap" onClick={() => handleSort('marketCap')}>
                      時価総額 <SortIcon currentKey="marketCap" />
                    </th>
                    <th className="px-4 py-4 cursor-pointer hover:bg-gray-100 transition-colors text-right whitespace-nowrap" onClick={() => handleSort('marketValue')}>
                      評価額 <SortIcon currentKey="marketValue" />
                    </th>
                    <th className="px-4 py-4 cursor-pointer hover:bg-gray-100 transition-colors text-right whitespace-nowrap" onClick={() => handleSort('profitLoss')}>
                      評価損益 <SortIcon currentKey="profitLoss" />
                    </th>
                    <th className="px-4 py-4 cursor-pointer hover:bg-gray-100 transition-colors text-center whitespace-nowrap" onClick={() => handleSort('sector')}>
                      業種 <SortIcon currentKey="sector" />
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredPortfolio.map((item) => (
                    <tr key={item.id} className="hover:bg-indigo-50/30 transition-colors group">
                      <td className="px-4 py-3">
                        <div className="flex items-center space-x-1">
                          <div className="font-bold text-gray-800 truncate max-w-[140px] group-hover:text-indigo-600">{item.name}</div>
                          <a 
                            href={getKabutanUrl(item.market, item.ticker)} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-gray-300 hover:text-indigo-400 transition-colors"
                            title="カブタンで詳細を見る"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                          </a>
                        </div>
                        <div className="text-[10px] text-gray-400 font-mono flex items-center">
                          <span className="bg-gray-100 px-1 rounded mr-1 font-sans">{item.market}</span>
                          {item.ticker}
                        </div>
                      </td>
                      <td className={`px-4 py-3 text-right font-mono ${getPerWarning(item.per)}`}>
                        {item.per ? `${item.per.toFixed(1)}x` : (item.isEnriched ? 'N/A' : <span className="text-gray-300 animate-pulse">...</span>)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-gray-600">
                        {item.pbr ? `${item.pbr.toFixed(1)}x` : (item.isEnriched ? 'N/A' : '---')}
                      </td>
                      <td className={`px-4 py-3 text-right font-mono text-xs ${getCapWarning(item)}`}>
                        {item.marketCapDisplay || (item.isEnriched ? '不明' : '---')}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold">
                        ¥{Math.round(item.marketValue).toLocaleString()}
                      </td>
                      <td className={`px-4 py-3 text-right font-mono font-bold ${item.profitLoss >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        {item.profitLoss >= 0 ? '+' : ''}{Math.round(item.profitLoss).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="text-[10px] bg-indigo-50 text-indigo-600 font-bold px-2 py-1 rounded-full whitespace-nowrap">
                          {item.sector || (item.isEnriched ? 'その他' : '---')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {analysis && activeTab === 'summary' && (
          <div className="space-y-8 animate-in fade-in">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="h-[300px]">
                <h3 className="text-sm font-bold text-gray-500 mb-4 flex items-center">
                  <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2"></span> 資産配分
                </h3>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                      {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(value: number) => `¥${value.toLocaleString()}`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="h-[300px]">
                <h3 className="text-sm font-bold text-gray-500 mb-4 flex items-center">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full mr-2"></span> セクター別比率
                </h3>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analysis.sectorAnalysis} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.3} />
                    <XAxis type="number" hide />
                    <YAxis dataKey="name" type="category" width={80} style={{fontSize: '10px'}} />
                    <Tooltip />
                    <Bar dataKey="ratio" fill="#4f46e5" name="保有比率(%)" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="marginRatio" fill="#f59e0b" name="内 信用比率(%)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="border-t pt-8">
              <h3 className="text-lg font-bold mb-4 flex items-center text-gray-800">
                <span className="mr-2">🔍</span> AIマーケット・リスク診断
              </h3>
              {/* Instagram-like 3D Card */}
              <div className="relative group perspective-1000">
                <div className="absolute inset-0 bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 rounded-3xl blur opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
                <div className="relative p-1 rounded-3xl bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600">
                  <div className="bg-white/95 backdrop-blur-xl p-8 rounded-[20px] h-full shadow-2xl transition-transform transform group-hover:scale-[1.005]">
                    <div className="flex items-center gap-3 mb-4">
                       <div className="p-0.5 bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 rounded-full">
                         <div className="bg-white p-1.5 rounded-full">
                           <span className="text-xl">✨</span>
                         </div>
                       </div>
                       <h4 className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-600 text-lg">
                         AI Diagnosis
                       </h4>
                    </div>
                    <div className="prose prose-sm max-w-none text-gray-800 leading-relaxed whitespace-pre-wrap font-medium">
                      {analysis.riskAnalysis}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {analysis && activeTab === 'risk' && (
           <div className="space-y-8 animate-in slide-in-from-bottom-4">
              <div>
                <h2 className="text-2xl font-black text-gray-900 flex items-center mb-8 tracking-tight">
                  <span className="mr-3 p-3 bg-indigo-600 text-white rounded-2xl shadow-lg rotate-3">✨</span> 
                  AIポートフォリオ再構築案
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div className="bg-emerald-50/50 border border-emerald-100 p-8 rounded-3xl">
                    <h4 className="text-emerald-800 font-black mb-4 flex items-center text-lg">
                      <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      現在の強み
                    </h4>
                    <ul className="space-y-3">
                      {analysis.reconstructionPlan.currentEvaluation.positives.map((p, i) => (
                        <li key={i} className="text-sm text-emerald-800 font-medium flex items-start">
                          <span className="mr-2 text-emerald-500 mt-1">▶</span> {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-rose-50/50 border border-rose-100 p-8 rounded-3xl">
                    <h4 className="text-rose-800 font-black mb-4 flex items-center text-lg">
                      <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                      重点改善リスク
                    </h4>
                    <ul className="space-y-3">
                      {analysis.reconstructionPlan.currentEvaluation.risks.map((r, i) => (
                        <li key={i} className="text-sm text-rose-800 font-medium flex items-start">
                          <span className="mr-2 text-rose-500 mt-1">⚠</span> {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="bg-white border-2 border-indigo-50 p-8 rounded-3xl shadow-xl mb-8">
                  <h4 className="text-lg font-black text-gray-800 mb-8 border-b-2 border-indigo-500 w-fit pb-1">戦略的アライメント</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-8">
                      <div>
                        <div className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-2 px-2 py-0.5 bg-indigo-50 w-fit rounded">指標・レバレッジ管理</div>
                        <p className="text-sm text-gray-700 leading-relaxed font-medium">{analysis.reconstructionPlan.strategy.leverageStrategy}</p>
                      </div>
                      <div>
                        <div className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-2 px-2 py-0.5 bg-indigo-50 w-fit rounded">セクター・業種分散</div>
                        <p className="text-sm text-gray-700 leading-relaxed font-medium">{analysis.reconstructionPlan.strategy.sectorStrategy}</p>
                      </div>
                    </div>
                    <div className="space-y-8">
                      <div>
                        <div className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-2 px-2 py-0.5 bg-indigo-50 w-fit rounded">地域別アロケーション</div>
                        <p className="text-sm text-gray-700 leading-relaxed font-medium">{analysis.reconstructionPlan.strategy.allocationStrategy}</p>
                      </div>
                      <div>
                        <div className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-2 px-2 py-0.5 bg-indigo-50 w-fit rounded">時間軸の最適化</div>
                        <p className="text-sm text-gray-700 leading-relaxed font-medium">{analysis.reconstructionPlan.strategy.timeframeStrategy}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 text-white p-10 rounded-3xl shadow-2xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32"></div>
                  <h4 className="text-xl font-black mb-8 flex items-center relative z-10">
                    <svg className="w-8 h-8 mr-3 text-indigo-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    推奨アクション・ステップ
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
                    {analysis.reconstructionPlan.improvementImage.map((img, i) => (
                      <div key={i} className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 hover:scale-105 transition-transform cursor-default">
                        <div className="text-indigo-200 text-xs font-black mb-2 uppercase tracking-tighter">Step {i+1}</div>
                        <p className="text-sm font-bold leading-relaxed">{img}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
           </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
