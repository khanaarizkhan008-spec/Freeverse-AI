'use client';

import { useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import type { AIModel } from '@/lib/models';

interface TopModelSelectorProps {
  currentModelId: string;
  currentModelName: string;
  models: AIModel[];
  onModelChange: (modelId: string, modelName: string) => void;
}

const TOP_MODEL_IDS = [
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'google/gemma-4-31b-it:free',
  'nvidia/nemotron-3-super-120b-a12b:free',
  'google/gemma-4-26b-a4b-it:free',
  'openai/gpt-oss-20b:free',
];

export default function TopModelSelector({
  currentModelId,
  currentModelName,
  models,
  onModelChange,
}: TopModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isChanging, setIsChanging] = useState(false);

  const topModels = models.filter((m) => TOP_MODEL_IDS.includes(m.id));
  const allModels = models;

  const handleSelect = async (model: AIModel) => {
    if (model.id === currentModelId || isChanging) return;
    setIsChanging(true);
    setIsOpen(false);

    try {
      const res = await fetch('/api/model', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modelId: model.id }),
      });
      if (res.ok) {
        onModelChange(model.id, model.name);
      }
    } catch (err) {
      console.error('Failed to change model', err);
    } finally {
      setIsChanging(false);
    }
  };

  return (
    <div className="relative" data-model-selector>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs tracking-wider uppercase font-mono font-semibold text-white/90 hover:bg-white/10 hover:border-white/20 transition-all"
      >
        <span className={`w-1.5 h-1.5 rounded-full ${isChanging ? 'bg-yellow-500 animate-pulse' : 'bg-emerald-500 animate-pulse'}`}></span>
        <span>{currentModelName}</span>
        <ChevronDown className={`w-3 h-3 opacity-60 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-72 max-h-80 overflow-y-auto bg-[#0d0e12] border border-white/10 rounded-xl shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="px-3 py-2 border-b border-white/5 text-[10px] uppercase tracking-wider text-white/40 font-semibold">
            Top Models
          </div>
          <ul className="py-1">
            {topModels.map((model) => {
              const isSelected = model.id === currentModelId;
              return (
                <li key={model.id}>
                  <button
                    onClick={() => handleSelect(model)}
                    disabled={isChanging}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                      isSelected ? 'bg-white/5' : 'hover:bg-white/5'
                    } ${isChanging ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <div className="flex-shrink-0">
                      {isSelected ? (
                        <Check className="w-4 h-4 text-violet-400" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-white/20" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white truncate">
                          {model.name}
                        </span>
                        {model.badge && (
                          <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded bg-violet-500/20 text-violet-300 border border-violet-500/30">
                            {model.badge}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-white/40 font-mono">
                          {model.provider}
                        </span>
                        <span className="text-[10px] text-white/30">A·</span>
                        <span className="text-[10px] text-white/30">
                          {model.context} ctx
                        </span>
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-white/5">
            <div className="px-3 py-2 text-[10px] uppercase tracking-wider text-white/40 font-semibold">
              All Models
            </div>
            <ul className="py-1">
              {allModels
                .filter((m) => !TOP_MODEL_IDS.includes(m.id))
                .map((model) => {
                  const isSelected = model.id === currentModelId;
                  return (
                    <li key={model.id}>
                      <button
                        onClick={() => handleSelect(model)}
                        disabled={isChanging}
                        className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                          isSelected ? 'bg-white/5' : 'hover:bg-white/5'
                        } ${isChanging ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <div className="flex-shrink-0">
                          {isSelected ? (
                            <Check className="w-4 h-4 text-violet-400" />
                          ) : (
                            <div className="w-4 h-4 rounded-full border border-white/20" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="text-sm font-medium text-white truncate block">
                            {model.name}
                          </span>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[11px] text-white/40 font-mono">
                              {model.provider}
                            </span>
                            <span className="text-[10px] text-white/30">A·</span>
                            <span className="text-[10px] text-white/30">
                              {model.context} ctx
                            </span>
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
            </ul>
          </div>
          <div className="px-3 py-2 border-t border-white/5 text-[10px] text-white/30 font-mono">
            {allModels.length} models available
          </div>
        </div>
      )}
    </div>
  );
}