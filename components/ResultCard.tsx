import React, { useState } from 'react';
import { GeneratedPrompt } from '../types';
import { Copy, Check, Info } from 'lucide-react';

interface ResultCardProps {
  prompt: GeneratedPrompt;
  index: number;
}

const ResultCard: React.FC<ResultCardProps> = ({ prompt, index }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(prompt.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`relative group p-5 rounded-xl border transition-all duration-200 ${
        prompt.isValid 
        ? 'bg-white border-slate-200 hover:shadow-md hover:border-blue-300' 
        : 'bg-orange-50/50 border-orange-200 hover:shadow-md'
    }`}>
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
          <span className="flex items-center justify-center w-6 h-6 rounded bg-slate-100 text-xs font-bold text-slate-600">
            {index + 1}
          </span>
          <span className="font-semibold text-slate-800 text-sm bg-blue-100 px-2 py-0.5 rounded-full">
            {prompt.item}
          </span>
        </div>
        <button
          onClick={handleCopy}
          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
          title="Copy prompt"
        >
          {copied ? <Check size={18} className="text-green-500" /> : <Copy size={18} />}
        </button>
      </div>

      <div className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap font-mono">
        {prompt.content}
      </div>
      
      {!prompt.isValid && prompt.issues && (
          <div className="mt-3 pt-3 border-t border-orange-100">
              <p className="text-xs font-semibold text-orange-700 mb-1 flex items-center gap-1">
                 <Info size={12}/> Lưu ý:
              </p>
              <ul className="list-disc list-inside text-xs text-orange-600/80">
                  {prompt.issues.map((issue, i) => (
                      <li key={i}>{issue}</li>
                  ))}
              </ul>
          </div>
      )}
    </div>
  );
};

export default ResultCard;