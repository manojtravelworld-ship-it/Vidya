import React, { useState, useEffect } from 'react';
import { pipeline } from '@xenova/transformers';

interface StudentSettingsProps {
  currentView: string;
  onViewChange: (view: string) => void;
  selectedSubject: string;
  setSelectedSubject: (subject: string) => void;
}

export const StudentSettings: React.FC<StudentSettingsProps> = ({ currentView, onViewChange, selectedSubject, setSelectedSubject }) => {
  const subjects = ['Mathematics', 'Physics', 'Computer Science', 'Chemistry', 'Biology', 'Geography'];
  const [modelStatus, setModelStatus] = useState<Record<string, string>>({});
  const [modelProgress, setModelProgress] = useState<Record<string, number>>({});

  const getActiveAIModel = (subject: string) => {
    if (['Mathematics', 'Physics', 'Computer Science'].includes(subject)) {
      return 'Gemma 4 E2B';
    }
    if (['Chemistry', 'Biology', 'Geography'].includes(subject)) {
      return 'Qwen';
    }
    return 'Gemini 3.5 Flash';
  };

  const activeModel = getActiveAIModel(selectedSubject);

  const loadModel = async (modelName: string) => {
    setModelStatus(prev => ({ ...prev, [modelName]: 'Loading...' }));
    setModelProgress(prev => ({ ...prev, [modelName]: 0 }));
    
    try {
      let modelId = '';
      if (modelName === 'Qwen') modelId = 'Kichu123/Qwen3.5-2B-ONNX-bucket';
      else if (modelName === 'Gemma 4 E2B') modelId = 'Kichu123/gemma-4-E2B-it-qat-mobile-ONNX-bucket';
      else throw new Error('Unknown model');

      await pipeline('text-generation', modelId, {
        progress_callback: (data: any) => {
          if (data.status === 'progress') {
            setModelProgress(prev => ({ ...prev, [modelName]: Math.round(data.progress * 100) }));
          }
        }
      }); 
      
      setModelStatus(prev => ({ ...prev, [modelName]: 'Loaded locally!' }));
    } catch (error) {
      console.error('Error loading model:', error);
      setModelStatus(prev => ({ ...prev, [modelName]: `Error: ${error instanceof Error ? error.message : String(error)}` }));
    }
  };

  return (
    <div className="grid grid-cols-2 gap-8 p-6 text-white">
      {/* Left Half: Subjects */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-2xl font-bold mb-6 text-indigo-400">Student Settings</h2>
        <h3 className="text-lg font-semibold mb-4">Subjects you are studying:</h3>
        <ul className="space-y-3">
          {subjects.map((subject) => {
            const modelForSubject = getActiveAIModel(subject);
            const isLoaded = modelStatus[modelForSubject] === 'Loaded locally!';
            return (
              <li 
                key={subject} 
                onClick={() => setSelectedSubject(subject)}
                className={`p-3 rounded-lg border cursor-pointer flex items-center justify-between ${
                  selectedSubject === subject 
                    ? 'bg-indigo-900 border-indigo-500' 
                    : isLoaded 
                      ? 'bg-green-900/30 border-green-700'
                      : 'bg-slate-800 border-slate-700 hover:bg-slate-700'
                }`}
              >
                <span>{subject}</span>
                {selectedSubject === subject && <span className="text-xs bg-indigo-500 text-white px-2 py-1 rounded">Active</span>}
                {isLoaded && selectedSubject !== subject && <span className="text-xs bg-green-700 text-white px-2 py-1 rounded">active</span>}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Right Half: Other Details & AI */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col items-center">
        <h3 className="text-xl font-bold text-slate-400 mb-6">AI Configuration</h3>
        <div className="w-full bg-slate-800 p-4 rounded-xl mb-6">
          <p className="text-slate-300">Selected Subject: <span className="font-bold text-white">{selectedSubject}</span></p>
          <p className="text-indigo-400 font-semibold mt-2">Active AI Model: {activeModel}</p>
          <p className="text-sm mt-1 text-slate-400">Status: {modelStatus[activeModel] || 'Not loaded'}</p>
        </div>
        
        <h4 className="text-lg font-semibold mb-4">Download & Load Local AI</h4>
        <div className="grid grid-cols-1 gap-3 w-full">
          {['Gemma 4 E2B', 'Qwen'].map((model) => (
            <button 
              key={model} 
              onClick={() => loadModel(model)}
              disabled={modelStatus[model] === 'Loading...'}
              className="w-full bg-slate-700 hover:bg-slate-600 text-white p-3 rounded-lg border border-slate-600 text-sm text-center disabled:opacity-50"
            >
              {modelStatus[model] === 'Loading...' ? `Loading ${model}... ${modelProgress[model] || 0}%` : `Load ${model}`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
