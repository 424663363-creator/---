import React, { useCallback } from 'react';
import { UploadCloud, FileUp } from 'lucide-react';

interface ImageUploaderProps {
  onImageSelect: (files: File[]) => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageSelect }) => {
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        onImageSelect(Array.from(e.dataTransfer.files));
      }
    },
    [onImageSelect]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onImageSelect(Array.from(e.target.files));
    }
  };

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      className="w-full max-w-xl mx-auto relative group"
    >
      <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl opacity-30 group-hover:opacity-70 blur transition duration-1000 group-hover:duration-200"></div>
      <div className="relative w-full bg-slate-900 border border-slate-800 rounded-xl p-10 flex flex-col items-center justify-center text-center gap-6 overflow-hidden">
        
        {/* Animated Grid Background */}
        <div className="absolute inset-0 opacity-[0.05] pointer-events-none" 
             style={{ 
               backgroundImage: 'linear-gradient(#00f2fe 1px, transparent 1px), linear-gradient(90deg, #00f2fe 1px, transparent 1px)', 
               backgroundSize: '40px 40px' 
             }}>
        </div>

        <div className="relative bg-slate-800/50 p-5 rounded-full ring-1 ring-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.15)] group-hover:scale-110 transition-transform duration-300">
          <UploadCloud className="w-10 h-10 text-cyan-400" />
        </div>
        
        <div className="space-y-2 z-10">
          <h3 className="text-xl font-bold text-slate-100 tracking-wide">上传插图数据流</h3>
          <p className="text-slate-400 text-sm">点击终端或拖拽文件载入 (支持批量)</p>
          <div className="flex items-center justify-center gap-2 text-xs text-slate-500 font-mono">
            <span className="bg-slate-800 px-2 py-1 rounded border border-slate-700">JPG</span>
            <span className="bg-slate-800 px-2 py-1 rounded border border-slate-700">PNG</span>
            <span className="bg-slate-800 px-2 py-1 rounded border border-slate-700">WEBP</span>
          </div>
        </div>

        <input
          type="file"
          accept="image/*"
          multiple
          onChange={handleChange}
          className="hidden"
          id="file-upload"
        />
        <label
          htmlFor="file-upload"
          className="relative mt-2 px-8 py-3 bg-cyan-600/10 hover:bg-cyan-600/20 text-cyan-400 text-sm font-bold tracking-wider uppercase rounded-lg border border-cyan-500/50 hover:border-cyan-400 transition-all shadow-[0_0_10px_rgba(6,182,212,0.1)] hover:shadow-[0_0_20px_rgba(6,182,212,0.3)] cursor-pointer backdrop-blur-sm z-10 flex items-center gap-2"
        >
          <FileUp className="w-4 h-4" />
          初始化上传序列
        </label>
      </div>
    </div>
  );
};