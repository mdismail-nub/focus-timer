import React, { useEffect, useState } from 'react';
import { Check, Code2, Copy, Smartphone, X } from 'lucide-react';
import type { NativeCodeFile } from '../types';

interface NativeCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NativeCodeModal: React.FC<NativeCodeModalProps> = ({ isOpen, onClose }) => {
  const [files, setFiles] = useState<NativeCodeFile[]>([]);
  const [platform, setPlatform] = useState<'ios' | 'android'>('ios');
  const [selectedId, setSelectedId] = useState<string>('ios-app');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || files.length > 0) return;
    setLoading(true);
    fetch('/api/native-code')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.files)) {
          setFiles(data.files);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isOpen, files.length]);

  if (!isOpen) return null;

  const platformFiles = files.filter((f) => f.platform === platform);
  const activeFile = platformFiles.find((f) => f.id === selectedId) || platformFiles[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="native-code-title"
    >
      <div className="w-full max-w-4xl max-h-[90vh] rounded-t-[32px] sm:rounded-[32px] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#BCE2FA] text-[#17191C] flex items-center justify-center">
              <Code2 className="w-4 h-4" />
            </div>
            <div>
              <h2 id="native-code-title" className="text-base font-display font-bold text-slate-900 dark:text-zinc-50">
                Native Swift &amp; Kotlin Modules
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                OS-level app blocking, home-screen widgets, background timer, and native notifications
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close native modules viewer"
            className="w-11 h-11 rounded-full bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-700 dark:text-zinc-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-slate-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-full bg-slate-100 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => {
                setPlatform('ios');
                setSelectedId('ios-app');
              }}
              className={`min-h-[36px] px-4 rounded-full text-xs font-semibold transition cursor-pointer ${
                platform === 'ios'
                  ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400'
              }`}
            >
              iOS · Swift
            </button>
            <button
              type="button"
              onClick={() => {
                setPlatform('android');
                setSelectedId('android-nav');
              }}
              className={`min-h-[36px] px-4 rounded-full text-xs font-semibold transition cursor-pointer ${
                platform === 'android'
                  ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400'
              }`}
            >
              Android · Kotlin
            </button>
          </div>

          {activeFile && (
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="min-h-[38px] px-4 rounded-full bg-[#17191C] dark:bg-white text-white dark:text-[#17191C] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Code'}</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading ? (
            <p className="text-sm text-slate-500">Loading Swift and Kotlin modules...</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {platformFiles.map((file) => (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => setSelectedId(file.id)}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border transition cursor-pointer ${
                      activeFile?.id === file.id
                        ? 'bg-[#BCE2FA]/50 border-sky-400 text-slate-900 dark:bg-sky-900/40 dark:border-sky-500 dark:text-white'
                        : 'bg-slate-50 dark:bg-zinc-800 border-transparent text-slate-600 dark:text-zinc-300'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>{file.filename.split('/')[1]}</span>
                  </button>
                ))}
              </div>

              {activeFile && (
                <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 dark:bg-zinc-800/70 border-b border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                      {activeFile.framework}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-zinc-400">
                      {activeFile.purpose}
                    </span>
                  </div>
                  <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto bg-slate-950 text-slate-100 max-h-[46vh]">
                    <code>{activeFile.code}</code>
                  </pre>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
