import React, { useState, useRef } from 'react';
import { PromptSettings, StyleType, AspectRatio, VoiceType, VoiceLanguage } from '../types';
import { generateContextSuggestions, generateCharacterSuggestions } from '../services/geminiService';
import { Sparkles, X, Loader2, UploadCloud, Video, Type, List, CheckCircle, UserPlus, Globe } from 'lucide-react';
import { SUGGESTED_TOPICS_BY_CATEGORY } from '../constants';

interface InputSectionProps {
  settings: PromptSettings;
  setSettings: React.Dispatch<React.SetStateAction<PromptSettings>>;
  onGenerate: (file?: File) => void;
  isLoading: boolean;
}

export const InputSection: React.FC<InputSectionProps> = ({ settings, setSettings, onGenerate, isLoading }) => {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [isSuggestingChar, setIsSuggestingChar] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showTopicModal, setShowTopicModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const handleChange = (field: keyof PromptSettings, value: any) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleSuggestContext = async () => {
    if (!settings.topic.trim()) {
        alert("Vui lòng nhập Chủ đề trước khi lấy gợi ý!");
        return;
    }
    setIsSuggesting(true);
    setSuggestions([]);
    try {
        const results = await generateContextSuggestions(settings.topic, settings.customItems);
        setSuggestions(results);
    } catch (error) {
        console.error(error);
    } finally {
        setIsSuggesting(false);
    }
  };

  const handleSuggestCharacters = async () => {
    if (!settings.topic.trim()) {
        alert("Vui lòng nhập Chủ đề để AI gợi ý nhân vật!");
        return;
    }
    setIsSuggestingChar(true);
    try {
        const result = await generateCharacterSuggestions(settings.topic, settings.count);
        if (result) {
            handleChange('customItems', result);
        }
    } catch (error) {
        console.error(error);
    } finally {
        setIsSuggestingChar(false);
    }
  };

  const handleSelectSuggestion = (suggestion: string) => {
      handleChange('context', suggestion);
      setSuggestions([]); 
  };

  const handleSelectTopicFromModal = (topic: string) => {
      handleChange('topic', topic);
      setShowTopicModal(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          // Simple validation
          if (!file.type.startsWith('video/')) {
              alert("Vui lòng chỉ chọn file Video!");
              return;
          }
          if (file.size > 50 * 1024 * 1024) { // Increased to 50MB
               alert("File quá lớn! Vui lòng chọn video dưới 50MB.");
               return;
          }
          setSelectedFile(file);
      }
  };

  const triggerGenerate = () => {
      if (settings.mode === 'video') {
          onGenerate(selectedFile || undefined);
      } else {
          onGenerate();
      }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-fit relative">
      <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
        <span className="bg-blue-600 w-1.5 h-6 rounded-full"></span>
        Cấu hình Video
      </h2>

      {/* Mode Tabs */}
      <div className="flex bg-slate-100 p-1 rounded-lg mb-6">
          <button 
            onClick={() => handleChange('mode', 'text')}
            className={`flex-1 py-2 text-sm font-semibold rounded-md flex items-center justify-center gap-2 transition-all ${
                settings.mode === 'text' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Type size={16} /> Từ Chủ Đề
          </button>
          <button 
            onClick={() => handleChange('mode', 'video')}
            className={`flex-1 py-2 text-sm font-semibold rounded-md flex items-center justify-center gap-2 transition-all ${
                settings.mode === 'video' ? 'bg-white text-purple-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Video size={16} /> Phân tích Video
          </button>
      </div>

      <div className="space-y-5">
        
        {settings.mode === 'text' ? (
            /* Topic Input */
            <div>
                <div className="flex justify-between items-end mb-1">
                    <label className="block text-sm font-medium text-slate-700">Chủ đề Video <span className="text-red-500">*</span></label>
                    <button 
                        onClick={() => setShowTopicModal(true)}
                        className="text-xs flex items-center gap-1 text-white font-bold bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 px-3 py-1.5 rounded-full shadow-md transition-all hover:scale-105 active:scale-95"
                    >
                        <List size={14} /> Chọn chủ đề mẫu
                    </button>
                </div>
                <input
                    type="text"
                    value={settings.topic}
                    onChange={(e) => handleChange('topic', e.target.value)}
                    placeholder="Ví dụ: Nỗi khổ đi làm ngày mưa"
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition bg-white text-slate-900"
                />
            </div>
        ) : (
            /* Video Upload Area */
            <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Upload Video Mẫu <span className="text-red-500">*</span></label>
                <div 
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                        selectedFile ? 'border-purple-300 bg-purple-50' : 'border-slate-300 hover:border-purple-400 hover:bg-slate-50'
                    }`}
                >
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileChange} 
                        accept="video/*" 
                        className="hidden" 
                    />
                    
                    {selectedFile ? (
                        <div className="flex flex-col items-center">
                            <Video size={32} className="text-purple-600 mb-2" />
                            <p className="text-sm font-bold text-slate-800 break-all">{selectedFile.name}</p>
                            <p className="text-xs text-slate-500 mt-1">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                            <button 
                                onClick={(e) => { e.stopPropagation(); setSelectedFile(null); }}
                                className="mt-3 text-xs text-red-500 hover:underline"
                            >
                                Xóa file
                            </button>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center">
                            <UploadCloud size={32} className="text-slate-400 mb-2" />
                            <p className="text-sm font-medium text-slate-700">Click để tải video lên</p>
                            <p className="text-xs text-slate-500 mt-1">Hỗ trợ MP4, MOV (Max 50MB)</p>
                        </div>
                    )}
                </div>
                <p className="text-xs text-slate-500 mt-2 italic">
                    * AI sẽ giữ nguyên hình ảnh từ video nhưng tạo Voice/Script mới theo cấu hình dưới đây.
                </p>
            </div>
        )}

        {/* Style & Count */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Phong cách (Voice)</label>
            <select
              value={settings.style}
              onChange={(e) => handleChange('style', e.target.value as StyleType)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-900"
            >
              {Object.values(StyleType).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Số lượng</label>
            <input
              type="number"
              min={1}
              max={30}
              value={settings.count}
              onChange={(e) => handleChange('count', parseInt(e.target.value))}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-slate-900 bg-white"
            />
          </div>
        </div>

        {/* Ratio & Duration */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tỉ lệ khung hình</label>
            <select
              value={settings.ratio}
              onChange={(e) => handleChange('ratio', e.target.value as AspectRatio)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-900"
            >
              {Object.values(AspectRatio).map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Độ dài (cố định)</label>
            <input
              type="text"
              value={settings.duration}
              disabled
              className="w-full px-4 py-2 border border-slate-200 bg-slate-100 text-slate-500 rounded-lg cursor-not-allowed"
            />
          </div>
        </div>

        {/* Custom Items */}
        {settings.mode === 'text' && (
             <div>
             <div className="flex justify-between items-end mb-1">
                 <label className="block text-sm font-medium text-slate-700">Nhân vật/Đồ vật cụ thể (Không bắt buộc)</label>
                 <button 
                    onClick={handleSuggestCharacters}
                    disabled={isSuggestingChar}
                    className="text-xs flex items-center gap-1 text-white font-bold bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 px-3 py-1 rounded-full shadow-sm transition-all hover:scale-105 active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
                 >
                    {isSuggestingChar ? <Loader2 size={12} className="animate-spin" /> : <UserPlus size={12} />}
                    Gợi ý nhân vật
                 </button>
             </div>
             <input
                 type="text"
                 value={settings.customItems}
                 onChange={(e) => handleChange('customItems', e.target.value)}
                 placeholder="Ví dụ: Cái chổi, Con mèo (ngăn cách bằng dấu phẩy)"
                 className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition bg-white text-slate-900"
             />
             </div>
        )}

        {/* Voice Config Grid */}
        <div className="grid grid-cols-2 gap-4">
            <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Giọng đọc</label>
            <select
                value={settings.voice}
                onChange={(e) => handleChange('voice', e.target.value as VoiceType)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-900"
            >
                {Object.values(VoiceType).map(v => <option key={v} value={v}>{v}</option>)}
            </select>
            </div>
            
            <div>
            <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1">
                 <Globe size={14} className="text-slate-400"/> Ngôn ngữ Voice
            </label>
            <select
                value={settings.voiceLanguage}
                onChange={(e) => handleChange('voiceLanguage', e.target.value as VoiceLanguage)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-900"
            >
                {Object.values(VoiceLanguage).map(v => <option key={v} value={v}>{v}</option>)}
            </select>
            </div>
        </div>

        {settings.mode === 'text' && (
            /* Humor Slider */
            <div>
            <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-slate-700">Mức độ hài hước</label>
                <span className="text-sm font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">{settings.humorLevel}/5</span>
            </div>
            <input
                type="range"
                min="1"
                max="5"
                step="1"
                value={settings.humorLevel}
                onChange={(e) => handleChange('humorLevel', parseInt(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            </div>
        )}

        {/* Context with Suggestions - Only Text Mode */}
        {settings.mode === 'text' && (
            <div>
            <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-slate-700">
                    Bối cảnh ưu tiên <span className="text-slate-400 font-normal italic ml-1">(Không bắt buộc)</span>
                </label>
                <button 
                    onClick={handleSuggestContext}
                    disabled={isSuggesting}
                    className="flex items-center gap-2 text-sm font-bold text-white bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 px-4 py-1.5 rounded-full shadow-md transition-all hover:scale-105 active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                    {isSuggesting ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                    Gợi ý Bối cảnh AI
                </button>
            </div>
            <input
                type="text"
                value={settings.context}
                onChange={(e) => handleChange('context', e.target.value)}
                placeholder="Ví dụ: Trong phòng trọ, quán cafe..."
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-900"
            />
            
            {/* Suggestions List */}
            {suggestions.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="w-full flex justify-between items-center mb-1">
                        <span className="text-xs font-semibold text-purple-600 flex items-center gap-1">
                            <Sparkles size={12}/> Gợi ý phù hợp nhất:
                        </span>
                        <button onClick={() => setSuggestions([])} className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100"><X size={14} /></button>
                    </div>
                    {suggestions.map((s, idx) => (
                        <button
                            key={idx}
                            onClick={() => handleSelectSuggestion(s)}
                            className="text-sm bg-white hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200 hover:border-purple-300 px-3 py-2 rounded-lg transition text-left shadow-sm hover:shadow"
                        >
                            {s}
                        </button>
                    ))}
                </div>
            )}
            </div>
        )}
        
        {settings.mode === 'text' && (
            <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nội dung cấm (Negative)</label>
            <input
                type="text"
                value={settings.forbidden}
                onChange={(e) => handleChange('forbidden', e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-red-600"
            />
            </div>
        )}

        <div className="pt-4 flex flex-col gap-3">
          <button
            onClick={triggerGenerate}
            disabled={isLoading || (settings.mode === 'text' && !settings.topic.trim()) || (settings.mode === 'video' && !selectedFile)}
            className={`w-full py-3 text-white font-bold rounded-lg shadow-lg transition transform active:scale-[0.98] ${
                isLoading || (settings.mode === 'text' && !settings.topic.trim()) || (settings.mode === 'video' && !selectedFile)
                ? 'bg-slate-400 cursor-not-allowed shadow-none' 
                : settings.mode === 'video' 
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 shadow-purple-500/30'
                    : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-blue-500/30'
            }`}
          >
            {isLoading ? 'Đang xử lý...' : settings.mode === 'video' ? 'Phân tích & Tạo Prompt' : 'Tạo Prompt Ngay'}
          </button>
        </div>

        {/* Modal Topic List - Updated to support Categories */}
        {showTopicModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                <div className="bg-white w-full max-w-5xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                    <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                            <List className="text-purple-600" size={20} />
                            Danh sách Chủ đề mẫu
                        </h3>
                        <button 
                            onClick={() => setShowTopicModal(false)}
                            className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition"
                        >
                            <X size={20} />
                        </button>
                    </div>
                    
                    <div className="p-6 overflow-y-auto bg-slate-50/50">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {SUGGESTED_TOPICS_BY_CATEGORY.map((cat, catIdx) => (
                                <div key={catIdx} className="space-y-3">
                                    <h4 className="font-bold text-slate-800 text-md border-b-2 border-purple-100 pb-1 mb-2">
                                        {cat.category}
                                    </h4>
                                    <div className="space-y-2">
                                        {cat.topics.map((topic, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => handleSelectTopicFromModal(topic)}
                                                className="w-full text-left px-3 py-2 bg-white border border-slate-200 hover:border-purple-400 hover:bg-purple-50 rounded-lg text-sm text-slate-700 hover:text-purple-700 transition-all shadow-sm flex items-start gap-2 group"
                                            >
                                                <span className="mt-0.5 text-slate-300 group-hover:text-purple-400 font-mono text-xs w-5">
                                                    {(idx + 1).toString().padStart(2, '0')}
                                                </span>
                                                <span className="font-medium">{topic}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="p-4 border-t border-slate-100 bg-white text-right">
                         <button 
                            onClick={() => setShowTopicModal(false)}
                            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition"
                        >
                            Đóng
                        </button>
                    </div>
                </div>
            </div>
        )}
    </div>
