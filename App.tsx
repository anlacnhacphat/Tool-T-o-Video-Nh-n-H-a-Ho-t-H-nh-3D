import React, { useState } from 'react';
import { PromptSettings, GenerationState } from './types';
import { DEFAULT_SETTINGS } from './constants';
import { generateVeoPrompts, generatePromptsFromVideo } from './services/geminiService';
import { InputSection } from './components/InputSection';
import ResultCard from './components/ResultCard';
import { Download, AlertTriangle, RotateCcw, ExternalLink } from 'lucide-react';

const App: React.FC = () => {
  const [settings, setSettings] = useState<PromptSettings>(DEFAULT_SETTINGS);
  const [state, setState] = useState<GenerationState>({
    isLoading: false,
    error: null,
    prompts: []
  });

  const handleGenerate = async (file?: File) => {
    setState(prev => ({ ...prev, isLoading: true, error: null, prompts: [] }));
    try {
      let prompts;
      if (settings.mode === 'video' && file) {
          prompts = await generatePromptsFromVideo(file, settings);
      } else {
          prompts = await generateVeoPrompts(settings);
      }
      
      setState(prev => ({ ...prev, prompts, isLoading: false }));
    } catch (err: any) {
      console.error(err);
      setState(prev => ({ 
        ...prev, 
        isLoading: false, 
        error: err.message || "Có lỗi xảy ra khi gọi Gemini API. Vui lòng kiểm tra API Key." 
      }));
    }
  };

  const handleDownload = () => {
    const text = state.prompts.map(p => p.content).join('\n\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Veo3_Prompts_${new Date().getTime()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleReset = () => {
    setState({
      isLoading: false,
      error: null,
      prompts: []
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src="https://yt3.googleusercontent.com/Gug5UDLjPMRBto68HqZvJCSryebEkqiI2_9qV_8y16ZKIVLgxYBFx_PyUYZStcTzSc3v7TLq=s900-c-k-c0x00ffffff-no-rj" 
              alt="Logo" 
              className="w-10 h-10 rounded-full shadow-lg border border-slate-100 object-cover"
            />
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-800 to-slate-600">
              Tool Tạo Video Nhân Hóa Hoạt Hình 3D
            </h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Input */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Download Veo 3 Section - UPDATED STYLE */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
              <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                <span className="bg-green-500 w-1 h-4 rounded-full"></span>
                Công cụ tạo Video
              </h2>
              <a 
                href="https://veo3go.com/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 text-white text-sm font-bold bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 px-4 py-2 rounded-full shadow-sm transition-all hover:scale-105 active:scale-95"
              >
                <ExternalLink size={16} />
                Tải Veo 3
              </a>
            </div>

            <InputSection
              settings={settings}
              setSettings={setSettings}
              onGenerate={handleGenerate}
              isLoading={state.isLoading}
            />
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                Kết quả 
                {state.prompts.length > 0 && <span className="bg-slate-200 text-slate-600 text-sm px-2 py-0.5 rounded-full">{state.prompts.length}</span>}
              </h2>
              
              {state.prompts.length > 0 && (
                <div className="flex gap-2">
                  <button
                    onClick={handleReset}
                    className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium hover:bg-slate-50 transition text-sm shadow-sm"
                  >
                    <RotateCcw size={16} />
                    Tạo mới
                  </button>
                  <button
                    onClick={handleDownload}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-lg font-medium hover:bg-slate-900 transition text-sm shadow-lg shadow-slate-500/20"
                  >
                    <Download size={16} />
                    Tải .txt
                  </button>
                </div>
              )}
            </div>

            {state.error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm mb-6 flex items-start gap-3">
                 <AlertTriangle className="shrink-0 mt-0.5" size={18} />
                 {state.error}
              </div>
            )}

            {state.isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm animate-pulse">
                    <div className="h-4 bg-slate-200 rounded w-1/4 mb-4"></div>
                    <div className="h-20 bg-slate-100 rounded w-full mb-2"></div>
                    <div className="h-20 bg-slate-100 rounded w-3/4"></div>
                  </div>
                ))}
              </div>
            ) : state.prompts.length > 0 ? (
              <div className="space-y-4">
                {state.prompts.map((prompt, idx) => (
                  <ResultCard key={prompt.id} prompt={prompt} index={idx} />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 border-dashed p-12 text-center text-slate-400">
                <div className="mx-auto w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                  <span className="text-2xl">✨</span>
                </div>
                <p>Chưa có prompt nào. Hãy nhấn "Tạo Prompt" hoặc "Phân tích Video" để bắt đầu.</p>
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
};

export default App;