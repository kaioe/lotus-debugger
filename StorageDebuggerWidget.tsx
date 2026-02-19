import React, { useState, useEffect, useCallback } from 'react';

// --- Type Definitions ---
interface StorageData {
  [key: string]: string;
}

interface MemoryInfo {
  jsHeapSizeLimit: number;
  totalJSHeapSize: number;
  usedJSHeapSize: number;
}

interface DataItemProps {
  itemKey: string;
  value: string;
  onDelete: (key: string) => void;
  accentColor: string;
}

interface StorageDebuggerWidgetProps {
  /** Position of the floating button */
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  /** Initial open state (can be controlled externally) */
  defaultOpen?: boolean;
  /** Custom z-index for the widget */
  zIndex?: number;
  /** Accent color theme */
  theme?: 'indigo' | 'emerald' | 'rose' | 'amber';
  /** Callback when the widget is closed */
  onClose?: () => void;
}

// --- Utility Functions ---
const tryParseJSON = (jsonString: string): object | string => {
  try {
    const parsed = JSON.parse(jsonString);
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
  } catch (e) {
    // Not valid JSON, return as string
  }
  return jsonString;
};

const formatBytes = (bytes: number, decimals: number = 2): string => {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

const getPositionClasses = (position: string): string => {
  const positions: Record<string, string> = {
    'bottom-right': 'bottom-6 right-6',
    'bottom-left': 'bottom-6 left-6',
    'top-right': 'top-6 right-6',
    'top-left': 'top-6 left-6',
  };
  return positions[position] || positions['bottom-right'];
};

const themeColors: Record<string, { primary: string; hover: string; ring: string; tab: string }> = {
  indigo: { primary: 'bg-indigo-600', hover: 'hover:bg-indigo-700', ring: 'focus:ring-indigo-300', tab: 'text-indigo-400 border-indigo-500' },
  emerald: { primary: 'bg-emerald-600', hover: 'hover:bg-emerald-700', ring: 'focus:ring-emerald-300', tab: 'text-emerald-400 border-emerald-500' },
  rose: { primary: 'bg-rose-600', hover: 'hover:bg-rose-700', ring: 'focus:ring-rose-300', tab: 'text-rose-400 border-rose-500' },
  amber: { primary: 'bg-amber-600', hover: 'hover:bg-amber-700', ring: 'focus:ring-amber-300', tab: 'text-amber-400 border-amber-500' },
};

// --- Icons ---
const Icons = {
  Bug: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m8 2 1.88 1.88" /><path d="M14.12 3.88 16 2" /><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1" />
      <path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6" />
      <path d="M12 20v-9" /><path d="M6.53 9C4.6 8.8 3 7.1 3 5" /><path d="M6 13H2" /><path d="M3 21c0-2.1 1.7-3.9 3.8-4" />
      <path d="M20.97 5c0 2.1-1.6 3.8-3.5 4" /><path d="M22 13h-4" /><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4" />
    </svg>
  ),
  Database: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" /><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
    </svg>
  ),
  Activity: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  ),
  Refresh: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 4v6h-6" /><path d="M1 20v-6h6" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  ),
  Trash: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  ),
  X: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Copy: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  ),
};

// --- Data Item Component ---
const DataItem: React.FC<DataItemProps> = ({ itemKey, value, onDelete, accentColor }) => {
  const [copied, setCopied] = useState(false);
  const parsedValue = tryParseJSON(value);
  const isObject = typeof parsedValue === 'object' && parsedValue !== null;
  const sizeBytes = new Blob([value]).size;
  const displaySize = formatBytes(sizeBytes);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="mb-3 bg-gray-800 rounded-lg overflow-hidden border border-gray-700 hover:border-gray-500 transition-all duration-200 group">
      <div className="flex items-center justify-between px-3 py-2 bg-gray-850 border-b border-gray-700">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className={`font-mono text-sm ${accentColor} font-semibold truncate`} title={itemKey}>
            {itemKey}
          </span>
          <span className="text-[10px] text-gray-500 bg-gray-900 px-1.5 py-0.5 rounded border border-gray-700 flex-shrink-0">
            {displaySize}
          </span>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0 ml-2">
          <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${isObject ? 'text-emerald-400 bg-emerald-900/30' : 'text-amber-400 bg-amber-900/30'}`}>
            {isObject ? 'JSON' : 'STR'}
          </span>
          <button
            onClick={handleCopy}
            className="text-gray-500 hover:text-blue-400 transition-colors p-1 opacity-0 group-hover:opacity-100"
            title="Copy value"
          >
            {copied ? <span className="text-[10px] text-green-400">✓</span> : <Icons.Copy />}
          </button>
          <button
            onClick={() => onDelete(itemKey)}
            className="text-gray-500 hover:text-red-400 transition-colors p-1 opacity-0 group-hover:opacity-100"
            title="Delete item"
          >
            <Icons.Trash />
          </button>
        </div>
      </div>
      <div className="p-3 text-xs font-mono text-gray-300 overflow-x-auto max-h-32 scrollbar-thin">
        {isObject ? (
          <pre className="text-emerald-300 whitespace-pre-wrap break-words">{JSON.stringify(parsedValue, null, 2)}</pre>
        ) : (
          <span className="text-amber-200 break-all">{value}</span>
        )}
      </div>
    </div>
  );
};

// --- Main Widget Component ---
export const StorageDebuggerWidget: React.FC<StorageDebuggerWidgetProps> = ({
  position = 'bottom-right',
  defaultOpen = false,
  zIndex = 9999,
  theme = 'indigo',
  onClose,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  // Sync with external control (e.g., dashboard button)
  useEffect(() => {
    setIsOpen(defaultOpen);
  }, [defaultOpen]);

  const handleClose = () => {
    setIsOpen(false);
    if (onClose) onClose();
  };
  const [activeTab, setActiveTab] = useState<'local' | 'session'>('local');
  const [localStorageData, setLocalStorageData] = useState<StorageData>({});
  const [sessionStorageData, setSessionStorageData] = useState<StorageData>({});
  const [memoryInfo, setMemoryInfo] = useState<MemoryInfo | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const colors = themeColors[theme];
  const positionClasses = getPositionClasses(position);

  const refreshData = useCallback(() => {
    // Read localStorage
    const local: StorageData = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) local[key] = localStorage.getItem(key) || '';
    }
    setLocalStorageData(local);

    // Read sessionStorage
    const session: StorageData = {};
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key) session[key] = sessionStorage.getItem(key) || '';
    }
    setSessionStorageData(session);

    // Read memory info (Chrome/Edge only)
    const perf = performance as Performance & { memory?: MemoryInfo };
    if (perf.memory) {
      setMemoryInfo({
        jsHeapSizeLimit: perf.memory.jsHeapSizeLimit,
        totalJSHeapSize: perf.memory.totalJSHeapSize,
        usedJSHeapSize: perf.memory.usedJSHeapSize,
      });
    }

    setLastUpdate(new Date());
  }, []);

  useEffect(() => {
    refreshData();

    const handleStorageChange = () => refreshData();
    window.addEventListener('storage', handleStorageChange);

    // Poll for changes within same window
    const interval = setInterval(refreshData, 2000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, [refreshData]);

  useEffect(() => {
    if (isOpen) refreshData();
  }, [isOpen, refreshData]);

  const deleteItem = (storageType: 'local' | 'session', key: string) => {
    if (storageType === 'local') {
      localStorage.removeItem(key);
    } else {
      sessionStorage.removeItem(key);
    }
    refreshData();
  };

  const clearAll = (storageType: 'local' | 'session') => {
    const confirmed = window.confirm(`Clear all ${storageType} storage? This cannot be undone.`);
    if (confirmed) {
      if (storageType === 'local') localStorage.clear();
      else sessionStorage.clear();
      refreshData();
    }
  };

  const memoryUsagePercent = memoryInfo
    ? Math.round((memoryInfo.usedJSHeapSize / memoryInfo.jsHeapSizeLimit) * 100)
    : 0;

  const totalLocalSize = Object.values(localStorageData).reduce((acc, val) => acc + new Blob([val]).size, 0);
  const totalSessionSize = Object.values(sessionStorageData).reduce((acc, val) => acc + new Blob([val]).size, 0);

  // --- Floating Button (Closed State) ---
  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        style={{ zIndex }}
        className={`fixed ${positionClasses} p-3.5 ${colors.primary} text-white rounded-full shadow-lg ${colors.hover} transition-all duration-200 hover:scale-110 focus:outline-none focus:ring-4 ${colors.ring} cursor-pointer group`}
        title="Open Storage Debugger"
        aria-label="Open Storage Debugger"
      >
        <Icons.Bug />
        <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] flex items-center justify-center font-bold animate-pulse">
          {Object.keys(localStorageData).length + Object.keys(sessionStorageData).length}
        </span>
      </button>
    );
  }

  // --- Main Panel (Open State) ---
  return (
    <div
      style={{ zIndex }}
      className={`fixed ${positionClasses} w-[420px] h-[620px] bg-gray-900 rounded-2xl shadow-2xl flex flex-col border border-gray-700 font-sans overflow-hidden`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gradient-to-r from-gray-900 to-gray-800">
        <div className="flex items-center gap-3">
          <div className={`p-2 ${colors.primary} rounded-lg`}>
            <Icons.Bug />
          </div>
          <div>
            <h2 className="text-white font-bold text-lg">Storage Inspector</h2>
            <p className="text-gray-500 text-[10px]">
              Last updated: {lastUpdate.toLocaleTimeString()}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={refreshData}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
            title="Refresh"
          >
            <Icons.Refresh />
          </button>
          <button
            onClick={handleClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-red-900/50 rounded-lg transition-colors"
            title="Close"
          >
            <Icons.X />
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-3 gap-2 p-3 bg-gray-850 border-b border-gray-800">
        <div className="bg-gray-800 rounded-lg p-2 text-center">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider">Local</p>
          <p className="text-sm font-bold text-blue-400">{Object.keys(localStorageData).length} keys</p>
          <p className="text-[10px] text-gray-600">{formatBytes(totalLocalSize)}</p>
        </div>
        <div className="bg-gray-800 rounded-lg p-2 text-center">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider">Session</p>
          <p className="text-sm font-bold text-pink-400">{Object.keys(sessionStorageData).length} keys</p>
          <p className="text-[10px] text-gray-600">{formatBytes(totalSessionSize)}</p>
        </div>
        <div className="bg-gray-800 rounded-lg p-2 text-center">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider">Heap</p>
          <p className={`text-sm font-bold ${memoryUsagePercent > 80 ? 'text-red-400' : memoryUsagePercent > 50 ? 'text-yellow-400' : 'text-green-400'}`}>
            {memoryInfo ? `${memoryUsagePercent}%` : 'N/A'}
          </p>
          <p className="text-[10px] text-gray-600">{memoryInfo ? formatBytes(memoryInfo.usedJSHeapSize) : '--'}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-800">
        <button
          onClick={() => setActiveTab('local')}
          className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
            activeTab === 'local'
              ? `${colors.tab} border-b-2 bg-gray-800/50`
              : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/30'
          }`}
        >
          <Icons.Database />
          Local Storage
        </button>
        <button
          onClick={() => setActiveTab('session')}
          className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
            activeTab === 'session'
              ? 'text-pink-400 border-b-2 border-pink-500 bg-gray-800/50'
              : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/30'
          }`}
        >
          <Icons.Activity />
          Session & Memory
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-4 scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-gray-900">
        {/* Local Storage Tab */}
        {activeTab === 'local' && (
          <div>
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xs uppercase tracking-wider text-gray-500 font-bold">
                LocalStorage Keys ({Object.keys(localStorageData).length})
              </h3>
              {Object.keys(localStorageData).length > 0 && (
                <button
                  onClick={() => clearAll('local')}
                  className="text-xs text-red-400 hover:text-red-300 hover:underline transition-colors"
                >
                  Clear All
                </button>
              )}
            </div>

            {Object.keys(localStorageData).length === 0 ? (
              <div className="text-center py-12 text-gray-600">
                <Icons.Database />
                <p className="mt-2 italic">No LocalStorage data found</p>
              </div>
            ) : (
              Object.entries(localStorageData).map(([key, value]) => (
                <DataItem
                  key={key}
                  itemKey={key}
                  value={value}
                  onDelete={(k) => deleteItem('local', k)}
                  accentColor="text-blue-400"
                />
              ))
            )}
          </div>
        )}

        {/* Session & Memory Tab */}
        {activeTab === 'session' && (
          <div className="space-y-6">
            {/* Memory Section */}
            <div className="bg-gradient-to-br from-gray-800 to-gray-850 rounded-xl p-4 border border-gray-700">
              <h3 className="text-xs uppercase tracking-wider text-gray-400 font-bold mb-3 flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${memoryUsagePercent > 80 ? 'bg-red-500' : memoryUsagePercent > 50 ? 'bg-yellow-500' : 'bg-green-500'} animate-pulse`}></span>
                JavaScript Heap Memory
              </h3>

              {memoryInfo ? (
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs mb-2 text-gray-300">
                      <span>Used: {formatBytes(memoryInfo.usedJSHeapSize)}</span>
                      <span>Limit: {formatBytes(memoryInfo.jsHeapSizeLimit)}</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          memoryUsagePercent > 80 ? 'bg-gradient-to-r from-red-600 to-red-400' :
                          memoryUsagePercent > 50 ? 'bg-gradient-to-r from-yellow-600 to-yellow-400' :
                          'bg-gradient-to-r from-green-600 to-green-400'
                        }`}
                        style={{ width: `${memoryUsagePercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gray-900 p-3 rounded-lg border border-gray-700">
                      <span className="text-gray-500 text-[10px] block uppercase">Total Heap</span>
                      <span className="text-gray-200 font-mono text-sm">{formatBytes(memoryInfo.totalJSHeapSize)}</span>
                    </div>
                    <div className="bg-gray-900 p-3 rounded-lg border border-gray-700">
                      <span className="text-gray-500 text-[10px] block uppercase">Heap Limit</span>
                      <span className="text-gray-200 font-mono text-sm">{formatBytes(memoryInfo.jsHeapSizeLimit)}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-gray-500 italic text-sm">
                  Memory API not available. Use Chrome or Edge for memory insights.
                </p>
              )}
            </div>

            {/* Session Storage Section */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-xs uppercase tracking-wider text-gray-500 font-bold">
                  SessionStorage Keys ({Object.keys(sessionStorageData).length})
                </h3>
                {Object.keys(sessionStorageData).length > 0 && (
                  <button
                    onClick={() => clearAll('session')}
                    className="text-xs text-red-400 hover:text-red-300 hover:underline transition-colors"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {Object.keys(sessionStorageData).length === 0 ? (
                <div className="text-center py-8 text-gray-600">
                  <p className="italic">No SessionStorage data found</p>
                </div>
              ) : (
                Object.entries(sessionStorageData).map(([key, value]) => (
                  <DataItem
                    key={key}
                    itemKey={key}
                    value={value}
                    onDelete={(k) => deleteItem('session', k)}
                    accentColor="text-pink-400"
                  />
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="bg-gray-900 px-4 py-2 border-t border-gray-800 flex items-center justify-between">
        <span className="text-[10px] text-gray-600">
          Auto-refresh: 2s
        </span>
        <span className="text-[10px] text-gray-600 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
          Active
        </span>
      </div>
    </div>
  );
};

// --- Export Default ---
export default StorageDebuggerWidget;
