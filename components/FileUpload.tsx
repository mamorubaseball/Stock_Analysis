
import React, { useRef } from 'react';
import { PortfolioItem, ProductType } from '../types';

interface Props {
  onDataLoaded: (items: PortfolioItem[]) => void;
  onClear: () => void;
  itemCount: number;
}

const FileUpload: React.FC<Props> = ({ onDataLoaded, onClear, itemCount }) => {
  const parseCSV = (text: string, type: ProductType): PortfolioItem[] => {
    const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter(line => line.trim() !== '');
    if (lines.length < 1) return [];

    let headerIdx = -1;
    // ヘッダーキーワードの探索
    const headerKeywords = ["口座区分", "銘柄名", "ティッカー", "証券コード"];
    
    for (let i = 0; i < lines.length; i++) {
      if (headerKeywords.some(keyword => lines[i].includes(keyword))) {
        headerIdx = i;
        break;
      }
    }

    if (headerIdx === -1) {
      console.warn("ヘッダーが見つかりませんでした。");
      headerIdx = 0;
    }

    const parseCSVLine = (line: string) => {
      const result = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') inQuotes = !inQuotes;
        else if (char === ',' && !inQuotes) {
          result.push(current.trim());
          current = '';
        } else current += char;
      }
      result.push(current.trim());
      return result.map(v => v.replace(/^"|"$/g, ''));
    };

    const headers = parseCSVLine(lines[headerIdx]);
    const results: PortfolioItem[] = [];

    // ヘッダー検索（完全一致または部分一致）
    const getIdx = (candidates: string[]) => headers.findIndex(h => candidates.some(c => h === c || h.includes(c)));

    for (let i = headerIdx + 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]);
      if (values.length < headers.length * 0.6) continue;

      try {
        if (type === ProductType.SPOT) {
          const nameIdx = getIdx(["銘柄名", "銘柄"]);
          const codeIdx = getIdx(["ティッカー", "証券コード", "コード"]);
          const marketIdx = getIdx(["市場", "取引所"]);
          const qtyIdx = getIdx(["保有株数", "現在数量", "数量"]);
          const priceIdx = getIdx(["取得単価", "平均取得単価"]);
          const currIdx = getIdx(["現在値", "現在価格"]);
          const valIdx = getIdx(["時価評価額", "評価額"]);

          const qty = parseFloat(values[qtyIdx]?.replace(/,/g, '')) || 0;
          const price = parseFloat(values[priceIdx]?.replace(/,/g, '')) || 0;
          const current = parseFloat(values[currIdx]?.replace(/,/g, '')) || 0;
          const value = parseFloat(values[valIdx]?.replace(/,/g, '')) || (qty * current);

          results.push({
            id: Math.random().toString(36).substr(2, 9),
            name: values[nameIdx] || 'Unknown',
            ticker: values[codeIdx] || '???',
            market: (values[marketIdx]?.includes('米国') || isNaN(Number(values[codeIdx]))) ? '米国' : '日本',
            type,
            quantity: qty,
            entryPrice: price,
            currentPrice: current,
            marketValue: value,
            profitLoss: (current - price) * qty,
          });
        } 
        else if (type === ProductType.MARGIN_JP) {
          const nameIdx = getIdx(["銘柄名"]);
          const codeIdx = getIdx(["証券コード", "コード"]);
          const sideIdx = getIdx(["建区分", "売買"]);
          const qtyIdx = getIdx(["建玉数量", "数量", "建株数"]);
          const entryIdx = getIdx(["建単価", "建値"]);
          const currIdx = getIdx(["現在値"]);
          const profitIdx = getIdx(["評価損益", "評価損益額"]);

          results.push({
            id: Math.random().toString(36).substr(2, 9),
            name: values[nameIdx] || 'Unknown',
            ticker: values[codeIdx] || '???',
            market: '日本',
            type,
            quantity: parseFloat(values[qtyIdx]?.replace(/,/g, '')) || 0,
            entryPrice: parseFloat(values[entryIdx]?.replace(/,/g, '')) || 0,
            currentPrice: parseFloat(values[currIdx]?.replace(/,/g, '')) || 0,
            marketValue: (parseFloat(values[currIdx]?.replace(/,/g, '')) || 0) * (parseFloat(values[qtyIdx]?.replace(/,/g, '')) || 0),
            profitLoss: parseFloat(values[profitIdx]?.replace(/,/g, '')) || 0,
            marginType: values[sideIdx] as any,
          });
        } 
        else if (type === ProductType.MARGIN_US) {
          // ユーザー提供データに基づいた正確な列名マッピング
          const tickerIdx = getIdx(["ティッカー"]);
          const nameIdx = getIdx(["銘柄名"]);
          const sideIdx = getIdx(["売買"]);
          const qtyIdx = getIdx(["建玉数量［株］"]);
          const valIdx = getIdx(["時価評価額［USドル］"]);
          const profitIdx = getIdx(["評価損益額［USドル］"]);

          const value = parseFloat(values[valIdx]?.replace(/,/g, '')) || 0;
          const profit = parseFloat(values[profitIdx]?.replace(/,/g, '')) || 0;
          const qty = parseFloat(values[qtyIdx]?.replace(/,/g, '')) || 1;

          results.push({
            id: Math.random().toString(36).substr(2, 9),
            name: values[nameIdx] || 'Unknown',
            ticker: values[tickerIdx] || '???',
            market: '米国',
            type,
            quantity: qty,
            entryPrice: (value - profit) / qty,
            currentPrice: value / qty,
            marketValue: value,
            profitLoss: profit,
            marginType: values[sideIdx] as any,
          });
        }
      } catch (err) {
        console.error("行パースエラー:", err);
      }
    }
    // 最後に'Unknown'の銘柄を除外して返す
    return results.filter(item => item.name !== 'Unknown');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: ProductType) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const items = parseCSV(text, type);
      if (items.length === 0) {
        alert("有効なデータを読み取れませんでした。");
      } else {
        onDataLoaded(items);
      }
    };
    reader.readAsText(file, 'shift-jis');
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">現物 (日本/米国)</label>
        <input 
          type="file" 
          accept=".csv"
          onChange={(e) => handleFileChange(e, ProductType.SPOT)}
          className="block w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[10px] file:font-bold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100 cursor-pointer"
        />
      </div>
      
      <div className="space-y-2">
        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">信用日本</label>
        <input 
          type="file" 
          accept=".csv"
          onChange={(e) => handleFileChange(e, ProductType.MARGIN_JP)}
          className="block w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[10px] file:font-bold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100 cursor-pointer"
        />
      </div>

      <div className="space-y-2">
        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">信用米国</label>
        <input 
          type="file" 
          accept=".csv"
          onChange={(e) => handleFileChange(e, ProductType.MARGIN_US)}
          className="block w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[10px] file:font-bold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100 cursor-pointer"
        />
      </div>

      <div className="pt-2 flex justify-between items-center border-t border-gray-100">
        <span className="text-xs text-gray-500">読み込み銘柄: <span className="font-bold text-indigo-600">{itemCount}</span></span>
        <button onClick={onClear} className="text-[10px] font-bold text-red-500 hover:text-red-700 uppercase">Clear All</button>
      </div>
    </div>
  );
};

export default FileUpload;
