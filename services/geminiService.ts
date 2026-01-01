
import { GoogleGenAI, Type } from '@google/genai';
import { UserProfile, PortfolioItem, AnalysisResult } from '../types';

/**
 * 銘柄の指標データ（PER, PBR, 時価総額, セクター）をAIで取得/補完する
 */
export const enrichPortfolioData = async (items: PortfolioItem[], modelName: string = 'gemini-3-pro-preview'): Promise<PortfolioItem[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  // 銘柄リストを作成（市場、ティッカー、銘柄名を明示してAIが検索しやすくする）
  const tickers = items.map(i => `${i.market}:${i.ticker} (${i.name})`).join(', ');
  
  const prompt = `
以下の銘柄リストについて、Yahoo Financeなどの最新データを検索し、最新の財務指標（PER, PBR, 時価総額, セクター）を特定してください。
銘柄リスト: ${tickers}

各銘柄について、以下の形式のJSON配列で回答してください：
- ticker: 元のティッカー名
- per: 予想PER（数値。データがない場合は15などの市場平均ではなくnull）
- pbr: 実績PBR（数値。データがない場合はnull）
- marketCap: 時価総額の数値（日本株は億円単位、米国株は百万ドル単位）
- marketCapDisplay: 時価総額の読みやすい表記（例: "2.5兆円", "150B USD"）
- sector: 業種名（例: "半導体", "情報通信", "ヘルスケア"）

※「Google検索ツール」を使用して、最新の株価指標を確認してください。
`;

  const responseSchema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        ticker: { type: Type.STRING },
        per: { type: Type.NUMBER },
        pbr: { type: Type.NUMBER },
        marketCap: { type: Type.NUMBER },
        marketCapDisplay: { type: Type.STRING },
        sector: { type: Type.STRING },
      },
      required: ["ticker"]
    }
  };

  try {
    const response = await ai.models.generateContent({
      model: modelName, 
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        tools: [{ googleSearch: {} }] 
      },
    });

    const enrichedList = JSON.parse(response.text || '[]') as any[];
    
    return items.map(item => {
      // ティッカーが部分一致、または完全一致するものを探す
      const info = enrichedList.find(e => 
        e.ticker === item.ticker || 
        item.ticker.includes(e.ticker) || 
        e.ticker.includes(item.ticker)
      );
      
      return {
        ...item,
        per: info?.per || undefined,
        pbr: info?.pbr || undefined,
        marketCap: info?.marketCap || undefined,
        marketCapDisplay: info?.marketCapDisplay || '---',
        sector: info?.sector || item.sector || '不明',
        isEnriched: true
      };
    });
  } catch (err) {
    console.error("指標データ補完エラー:", err);
    return items; 
  }
};

export const analyzePortfolio = async (
  portfolio: PortfolioItem[],
  profile: UserProfile,
  modelName: string = 'gemini-3-pro-preview'
): Promise<AnalysisResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

  const portfolioSummaryText = portfolio.map(item => 
    `Market: ${item.market}, Ticker: ${item.ticker}, Name: ${item.name}, Type: ${item.type}, Value: ${item.marketValue}, Profit: ${item.profitLoss}, PER: ${item.per || '不明'}, PBR: ${item.pbr || '不明'}, MarketCap: ${item.marketCapDisplay || '不明'}, Sector: ${item.sector || '不明'}`
  ).join('\n');

  const prompt = `
あなたはプロの日本株・米国株投資アナリストです。
ユーザーのプロフィールと、保有する現物・信用取引を含むポートフォリオ全体を分析し、JSONで回答してください。

【分析要件】
1. 資産集計: Summary内で、現物を日本株(spotJp)と米国株(spotUs)に分けて集計してください。
2. PER/PBR/時価総額のリスク判定: PERが40倍を超える高PER銘柄や、時価総額が低い中小型株の信用取引リスクを重点的にチェック。
3. セクター集中度の評価。
4. ユーザーの目的（${profile.purpose}）と現在のスタイルの乖離。
5. 具体的な銘柄の入れ替えや、信用残高の調整案。

【ユーザープロフィール】
${JSON.stringify(profile, null, 2)}

【ポートフォリオデータ】
${portfolioSummaryText}
`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      summary: {
        type: Type.OBJECT,
        properties: {
          spotJp: { type: Type.OBJECT, properties: { investment: { type: Type.NUMBER }, value: { type: Type.NUMBER }, profit: { type: Type.NUMBER }, ratio: { type: Type.NUMBER } }, required: ["investment", "value", "profit", "ratio"] },
          spotUs: { type: Type.OBJECT, properties: { investment: { type: Type.NUMBER }, value: { type: Type.NUMBER }, profit: { type: Type.NUMBER }, ratio: { type: Type.NUMBER } }, required: ["investment", "value", "profit", "ratio"] },
          marginJp: { type: Type.OBJECT, properties: { investment: { type: Type.NUMBER }, value: { type: Type.NUMBER }, profit: { type: Type.NUMBER }, ratio: { type: Type.NUMBER } }, required: ["investment", "value", "profit", "ratio"] },
          marginUs: { type: Type.OBJECT, properties: { investment: { type: Type.NUMBER }, value: { type: Type.NUMBER }, profit: { type: Type.NUMBER }, ratio: { type: Type.NUMBER } }, required: ["investment", "value", "profit", "ratio"] },
          averagePer: { type: Type.NUMBER },
          averagePbr: { type: Type.NUMBER }
        },
        required: ["spotJp", "spotUs", "marginJp", "marginUs", "averagePer", "averagePbr"]
      },
      sectorAnalysis: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            count: { type: Type.NUMBER },
            ratio: { type: Type.NUMBER },
            marginRatio: { type: Type.NUMBER }
          },
          required: ["name", "count", "ratio", "marginRatio"]
        }
      },
      riskAnalysis: { type: Type.STRING },
      reconstructionPlan: {
        type: Type.OBJECT,
        properties: {
          currentEvaluation: {
            type: Type.OBJECT,
            properties: {
              positives: { type: Type.ARRAY, items: { type: Type.STRING } },
              risks: { type: Type.ARRAY, items: { type: Type.STRING } },
              missedPoints: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["positives", "risks", "missedPoints"]
          },
          strategy: {
            type: Type.OBJECT,
            properties: {
              leverageStrategy: { type: Type.STRING },
              sectorStrategy: { type: Type.STRING },
              allocationStrategy: { type: Type.STRING },
              timeframeStrategy: { type: Type.STRING }
            },
            required: ["leverageStrategy", "sectorStrategy", "allocationStrategy", "timeframeStrategy"]
          },
          improvementImage: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["currentEvaluation", "strategy", "improvementImage"]
      }
    },
    required: ["summary", "sectorAnalysis", "riskAnalysis", "reconstructionPlan"]
  };

  const response = await ai.models.generateContent({
    model: modelName,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: responseSchema,
      thinkingConfig: { thinkingBudget: 4000 }
    },
  });

  return JSON.parse(response.text || '{}') as AnalysisResult;
};
