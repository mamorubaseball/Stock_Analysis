
import React, { useState } from 'react';
import Header from './components/Header';
import Login from './components/Login';
import ProfileForm from './components/ProfileForm';
import FileUpload from './components/FileUpload';
import Dashboard from './components/Dashboard';
import { UserProfile, PortfolioItem, ExperienceLevel, InvestmentStyle, InvestmentPurpose, AnalysisResult, GoogleUser } from './types';
import { analyzePortfolio, enrichPortfolioData } from './services/geminiService';

const MODEL_OPTIONS = [
  { id: 'gemini-3-pro-preview', name: 'Gemini 3.0 Pro (推奨 - 高精度)' },
  { id: 'gemini-3-flash-preview', name: 'Gemini 3.0 Flash (高速)' },
  { id: 'gemini-flash-latest', name: 'Gemini 2.5 Flash' },
];

const DEFAULT_PROFILE: UserProfile = {
  age: '30',
  income: '500',
  experience: ExperienceLevel.BEGINNER,
  style: InvestmentStyle.BALANCED,
  purpose: InvestmentPurpose.GROWTH
};

const App: React.FC = () => {
  const [user, setUser] = useState<GoogleUser | null>(null);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);

  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [selectedModel, setSelectedModel] = useState<string>(MODEL_OPTIONS[0].id);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  // Load data from localStorage on login, or reset if logout
  React.useEffect(() => {
    if (user?.email) {
      const savedData = localStorage.getItem(`portfolio_data_${user.email}`);
      if (savedData) {
        try {
          const parsed = JSON.parse(savedData);
          if (parsed.profile) setProfile(parsed.profile);
          if (parsed.portfolio) setPortfolio(parsed.portfolio);
          if (parsed.analysisResult) setAnalysisResult(parsed.analysisResult);
          if (parsed.selectedModel) setSelectedModel(parsed.selectedModel);
        } catch (e) {
          console.error("Failed to parse saved data", e);
        }
      } else {
        // New user or no data saved yet: ensure defaults
        setProfile(DEFAULT_PROFILE);
        setPortfolio([]);
        setAnalysisResult(null);
        setSelectedModel(MODEL_OPTIONS[0].id);
      }
    } else {
      // Logout: Reset to defaults
      setProfile(DEFAULT_PROFILE);
      setPortfolio([]);
      setAnalysisResult(null);
      setSelectedModel(MODEL_OPTIONS[0].id);
    }
  }, [user]);

  // Save data to localStorage on change
  React.useEffect(() => {
    if (user?.email) {
      const dataToSave = {
        profile,
        portfolio,
        analysisResult,
        selectedModel
      };
      localStorage.setItem(`portfolio_data_${user.email}`, JSON.stringify(dataToSave));
    }
  }, [user, profile, portfolio, analysisResult, selectedModel]);

  // 銘柄（ティッカー）ごとにデータを統合する関数
  const mergePortfolioItems = (items: PortfolioItem[]): PortfolioItem[] => {
    const merged = new Map<string, PortfolioItem>();

    items.forEach(item => {
      const key = `${item.market}:${item.ticker}`;
      if (merged.has(key)) {
        const existing = merged.get(key)!;
        merged.set(key, {
          ...existing,
          quantity: existing.quantity + item.quantity,
          marketValue: existing.marketValue + item.marketValue,
          profitLoss: existing.profitLoss + item.profitLoss,
          entryPrice: existing.entryPrice, // 代表値として保持
        });
      } else {
        merged.set(key, { ...item });
      }
    });

    return Array.from(merged.values());
  };

  const handleDataLoaded = (newItems: PortfolioItem[]) => {
    setPortfolio(prev => mergePortfolioItems([...prev, ...newItems]));
  };

  const handleStartAnalysis = async () => {
    if (portfolio.length === 0) {
      alert('分析を開始するには、CSVファイルをアップロードしてください。');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      setStatusMessage('最新の財務指標（PER/PBR/時価総額）を収集中...');
      // 選択されたモデルを渡す
      const enrichedPortfolio = await enrichPortfolioData(portfolio, selectedModel);
      setPortfolio(enrichedPortfolio);

      setStatusMessage('AIによるリスク分析・戦略構築を実行中...');
      // 選択されたモデルを渡す
      const result = await analyzePortfolio(enrichedPortfolio, profile, selectedModel);
      setAnalysisResult(result);
    } catch (err) {
      console.error(err);
      setError('分析中にエラーが発生しました。APIキーまたは接続を確認してください。');
    } finally {
      setIsLoading(false);
      setStatusMessage('');
    }
  };

  // ログインしていない場合はログイン画面を表示
  if (!user) {
    return <Login onLogin={setUser} />;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col relative">
      <Header user={user} onLogout={() => setUser(null)} />

      {/* Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 backdrop-blur-sm transition-opacity">
          <div className="bg-white p-8 rounded-2xl shadow-2xl flex flex-col items-center max-w-sm w-full mx-4 animate-bounce-in">
            <div className="relative w-20 h-20 mb-6">
              <div className="absolute top-0 left-0 w-full h-full border-4 border-indigo-200 rounded-full opacity-25"></div>
              <div className="absolute top-0 left-0 w-full h-full border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-2xl">🧠</span>
              </div>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">AI分析中...</h3>
            <p className="text-gray-600 text-center text-sm animate-pulse">{statusMessage}</p>
          </div>
        </div>
      )}

      <main className="flex-grow container mx-auto px-4 py-8 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <h2 className="text-lg font-bold mb-4 flex items-center">
                <span className="mr-2">👤</span> プロフィール
              </h2>
              <ProfileForm profile={profile} onChange={setProfile} />
            </div>

            <div className="bg-white rounded-xl shadow-sm border p-6">
              <h2 className="text-lg font-bold mb-4 flex items-center">
                <span className="mr-2">📂</span> CSVアップロード
              </h2>
              <FileUpload onDataLoaded={handleDataLoaded} onClear={() => { setPortfolio([]); setAnalysisResult(null); }} itemCount={portfolio.length} />
            </div>

            <div className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
              <h2 className="text-lg font-bold flex items-center">
                <span className="mr-2">🤖</span> 分析モデル選択
              </h2>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full border rounded-lg p-2 text-sm bg-gray-50 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                {MODEL_OPTIONS.map(option => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
              <button
                onClick={handleStartAnalysis}
                disabled={isLoading || portfolio.length === 0}
                className={`w-full py-4 rounded-xl font-bold text-white transition-all shadow-md flex flex-col items-center justify-center ${isLoading || portfolio.length === 0
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700 active:transform active:scale-95'
                  }`}
              >
                <span className="text-lg">AI分析を開始する</span>
                <span className="text-[10px] opacity-80 mt-1">財務指標の自動取得を含みます</span>
              </button>
            </div>

            {error && (
              <div className="bg-red-50 text-red-700 p-4 rounded-lg border border-red-200 text-sm">
                {error}
              </div>
            )}
          </div>

          <div className="lg:col-span-3">
            {portfolio.length > 0 || analysisResult ? (
              <Dashboard analysis={analysisResult} portfolio={portfolio} />
            ) : (
              <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
                <div className="text-6xl mb-6">📉</div>
                <h2 className="text-2xl font-bold text-gray-800 mb-4">ポートフォリオ分析</h2>
                <p className="text-gray-600 max-w-lg mx-auto leading-relaxed">
                  CSVをアップロードすると、AIが自動でPERや時価総額などの財務指標を補完し、あなた専用のリスク分析と再構築案を作成します。
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
