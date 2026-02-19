/**
 * ╔═══════════════════════════════════════════════════════════════════════════╗
 * ║                         LOTUS DEBUGGER PLUGIN                             ║
 * ║                   Browser Storage & Memory Inspector                      ║
 * ╠═══════════════════════════════════════════════════════════════════════════╣
 * ║  Usage:                                                                   ║
 * ║                                                                           ║
 * ║  // Option 1: Floating debugger only (add to root layout)                 ║
 * ║  import { LotusDebugger } from './lotus-debugger';                        ║
 * ║  <LotusDebugger position="bottom-right" theme="indigo" />                 ║
 * ║                                                                           ║
 * ║  // Option 2: Widget + FAB - Both can open the debugger                   ║
 * ║  import { LotusDebugger, LotusDebuggerWidget } from './lotus-debugger';   ║
 * ║  const [open, setOpen] = useState(false);                                 ║
 * ║                                                                           ║
 * ║  <LotusDebuggerWidget onOpen={() => setOpen(true)} />                     ║
 * ║  <LotusDebugger                                                           ║
 * ║    isOpen={open}                                                          ║
 * ║    onOpen={() => setOpen(true)}   // FAB click                            ║
 * ║    onClose={() => setOpen(false)} // Close button                         ║
 * ║    showFloatingButton={true}      // Show FAB when closed                 ║
 * ║  />                                                                       ║
 * ║                                                                           ║
 * ╚═══════════════════════════════════════════════════════════════════════════╝
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import './lotus-debugger.scss';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

interface StorageData {
  [key: string]: string;
}

interface MemoryInfo {
  jsHeapSizeLimit: number;
  totalJSHeapSize: number;
  usedJSHeapSize: number;
}

interface StorageItemProps {
  itemKey: string;
  value: string;
  onDelete: (key: string) => void;
  type: 'local' | 'session';
}

interface LotusDebuggerProps {
  /** Position of the floating button when closed */
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  /** Color theme */
  theme?: 'indigo' | 'emerald' | 'rose' | 'amber' | 'cyan';
  /** Controlled open state */
  isOpen?: boolean;
  /** Initial open state (uncontrolled mode) */
  defaultOpen?: boolean;
  /** Custom z-index */
  zIndex?: number;
  /** Callback when debugger is closed */
  onClose?: () => void;
  /** Callback when debugger is opened */
  onOpen?: () => void;
  /** Auto-refresh interval in milliseconds (default: 2000) */
  refreshInterval?: number;
  /** Show the floating toggle button */
  showFloatingButton?: boolean;
}

interface LotusDebuggerWidgetProps {
  /** Color theme */
  theme?: 'indigo' | 'emerald' | 'rose' | 'amber' | 'cyan';
  /** Callback to open the main debugger */
  onOpen?: () => void;
  /** Widget title */
  title?: string;
  /** Auto-refresh interval in milliseconds */
  refreshInterval?: number;
  /** Compact mode - smaller widget */
  compact?: boolean;
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

const tryParseJSON = (jsonString: string): object | string => {
  try {
    const parsed = JSON.parse(jsonString);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch (e) {
    // Not valid JSON
  }
  return jsonString;
};

const formatBytes = (bytes: number, decimals: number = 2): string => {
  if (!+bytes) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

const getStorageSize = (storage: Storage): number => {
  let size = 0;
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key) {
      size += new Blob([key + (storage.getItem(key) || '')]).size;
    }
  }
  return size;
};

// ============================================================================
// ICONS
// ============================================================================

const Icons = {
  Lotus: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2C12 2 8 6 8 10C8 12.5 9.5 14.5 12 16C14.5 14.5 16 12.5 16 10C16 6 12 2 12 2Z" />
      <path d="M12 16C12 16 6 14 4 18C4 18 8 20 12 20C16 20 20 18 20 18C18 14 12 16 12 16Z" />
      <path d="M12 16V22" />
      <path d="M5 10C3 8 2 6 3 4C5 5 6 7 6 9" />
      <path d="M19 10C21 8 22 6 21 4C19 5 18 7 18 9" />
    </svg>
  ),
  Database: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
      <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
    </svg>
  ),
  Memory: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <rect x="9" y="9" width="6" height="6" />
      <path d="M9 2v2" /><path d="M15 2v2" />
      <path d="M9 20v2" /><path d="M15 20v2" />
      <path d="M2 9h2" /><path d="M2 15h2" />
      <path d="M20 9h2" /><path d="M20 15h2" />
    </svg>
  ),
  Refresh: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 4v6h-6" /><path d="M1 20v-6h6" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  ),
  Trash: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  ),
  Close: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Copy: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  ),
  Check: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  ChevronDown: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
  External: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  ),
};

// ============================================================================
// STORAGE ITEM COMPONENT
// ============================================================================

const StorageItem: React.FC<StorageItemProps> = ({ itemKey, value, onDelete, type }) => {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const parsedValue = useMemo(() => tryParseJSON(value), [value]);
  const isObject = typeof parsedValue === 'object' && parsedValue !== null;
  const sizeBytes = useMemo(() => new Blob([value]).size, [value]);
  const formattedValue = useMemo(
    () => (isObject ? JSON.stringify(parsedValue, null, 2) : value),
    [isObject, parsedValue, value]
  );

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(itemKey);
  };

  return (
    <div className={`lotus-storage-item lotus-storage-item--${type}`}>
      <div className="lotus-storage-item__header" onClick={() => setExpanded(!expanded)}>
        <div className="lotus-storage-item__key-group">
          <span className={`lotus-storage-item__expand ${expanded ? 'lotus-storage-item__expand--open' : ''}`}>
            <Icons.ChevronDown />
          </span>
          <span className="lotus-storage-item__key" title={itemKey}>{itemKey}</span>
          <span className={`lotus-storage-item__badge lotus-storage-item__badge--${isObject ? 'json' : 'string'}`}>
            {isObject ? 'JSON' : 'STR'}
          </span>
          <span className="lotus-storage-item__size">{formatBytes(sizeBytes)}</span>
        </div>
        <div className="lotus-storage-item__actions">
          <button onClick={handleCopy} className="lotus-storage-item__btn" title="Copy value">
            {copied ? <Icons.Check /> : <Icons.Copy />}
          </button>
          <button onClick={handleDelete} className="lotus-storage-item__btn lotus-storage-item__btn--delete" title="Delete">
            <Icons.Trash />
          </button>
        </div>
      </div>
      {expanded && (
        <div className="lotus-storage-item__content">
          <pre className={`lotus-storage-item__value ${isObject ? 'lotus-storage-item__value--json' : ''}`}>
            {formattedValue}
          </pre>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// CUSTOM HOOK: USE STORAGE DATA
// ============================================================================

const useStorageData = (refreshInterval: number = 2000) => {
  const [localStorageData, setLocalStorageData] = useState<StorageData>({});
  const [sessionStorageData, setSessionStorageData] = useState<StorageData>({});
  const [memoryInfo, setMemoryInfo] = useState<MemoryInfo | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const refresh = useCallback(() => {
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

    // Read memory (Chrome/Edge only)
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
    refresh();

    const handleStorageChange = () => refresh();
    window.addEventListener('storage', handleStorageChange);

    const interval = setInterval(refresh, refreshInterval);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, [refresh, refreshInterval]);

  const deleteItem = useCallback((type: 'local' | 'session', key: string) => {
    if (type === 'local') localStorage.removeItem(key);
    else sessionStorage.removeItem(key);
    refresh();
  }, [refresh]);

  const clearStorage = useCallback((type: 'local' | 'session') => {
    if (window.confirm(`Clear all ${type} storage? This cannot be undone.`)) {
      if (type === 'local') localStorage.clear();
      else sessionStorage.clear();
      refresh();
    }
  }, [refresh]);

  const stats = useMemo(() => ({
    localCount: Object.keys(localStorageData).length,
    sessionCount: Object.keys(sessionStorageData).length,
    localSize: getStorageSize(localStorage),
    sessionSize: getStorageSize(sessionStorage),
    memoryPercent: memoryInfo
      ? Math.round((memoryInfo.usedJSHeapSize / memoryInfo.jsHeapSizeLimit) * 100)
      : null,
  }), [localStorageData, sessionStorageData, memoryInfo]);

  return {
    localStorageData,
    sessionStorageData,
    memoryInfo,
    lastUpdate,
    stats,
    refresh,
    deleteItem,
    clearStorage,
  };
};

// ============================================================================
// MAIN DEBUGGER COMPONENT
// ============================================================================

export const LotusDebugger: React.FC<LotusDebuggerProps> = ({
  position = 'bottom-right',
  theme = 'indigo',
  isOpen: controlledIsOpen,
  defaultOpen = false,
  zIndex = 9999,
  onClose,
  onOpen,
  refreshInterval = 2000,
  showFloatingButton = true,
}) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [activeTab, setActiveTab] = useState<'local' | 'session' | 'memory'>('local');

  // Support both controlled and uncontrolled modes
  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalOpen;

  const {
    localStorageData,
    sessionStorageData,
    memoryInfo,
    lastUpdate,
    stats,
    refresh,
    deleteItem,
    clearStorage,
  } = useStorageData(refreshInterval);

  const handleOpen = () => {
    setInternalOpen(true);
    onOpen?.();
  };

  const handleClose = () => {
    setInternalOpen(false);
    onClose?.();
  };

  // Refresh when opened
  useEffect(() => {
    if (isOpen) refresh();
  }, [isOpen, refresh]);

  // Floating button (closed state)
  if (!isOpen && showFloatingButton) {
    return (
      <button
        onClick={handleOpen}
        style={{ zIndex }}
        className={`lotus-debugger-fab lotus-debugger-fab--${position} lotus-debugger-fab--${theme}`}
        title="Open Lotus Debugger"
        aria-label="Open Lotus Debugger"
      >
        <span className="lotus-debugger-fab__icon"><Icons.Lotus /></span>
        {stats.localCount + stats.sessionCount > 0 && (
          <span className="lotus-debugger-fab__badge">
            {stats.localCount + stats.sessionCount}
          </span>
        )}
      </button>
    );
  }

  if (!isOpen) return null;

  // Main panel (open state)
  return (
    <div
      style={{ zIndex }}
      className={`lotus-debugger lotus-debugger--${position} lotus-debugger--${theme}`}
    >
      {/* Header */}
      <header className="lotus-debugger__header">
        <div className="lotus-debugger__title-group">
          <div className={`lotus-debugger__logo lotus-debugger__logo--${theme}`}>
            <Icons.Lotus />
          </div>
          <div>
            <h2 className="lotus-debugger__title">Lotus Debugger</h2>
            <p className="lotus-debugger__subtitle">
              Updated: {lastUpdate.toLocaleTimeString()}
            </p>
          </div>
        </div>
        <div className="lotus-debugger__header-actions">
          <button onClick={refresh} className="lotus-debugger__header-btn" title="Refresh">
            <Icons.Refresh />
          </button>
          <button onClick={handleClose} className="lotus-debugger__header-btn lotus-debugger__header-btn--close" title="Close">
            <Icons.Close />
          </button>
        </div>
      </header>

      {/* Stats Bar */}
      <div className="lotus-debugger__stats">
        <div className="lotus-debugger__stat">
          <span className="lotus-debugger__stat-label">Local</span>
          <span className="lotus-debugger__stat-value lotus-debugger__stat-value--local">
            {stats.localCount}
          </span>
          <span className="lotus-debugger__stat-size">{formatBytes(stats.localSize)}</span>
        </div>
        <div className="lotus-debugger__stat">
          <span className="lotus-debugger__stat-label">Session</span>
          <span className="lotus-debugger__stat-value lotus-debugger__stat-value--session">
            {stats.sessionCount}
          </span>
          <span className="lotus-debugger__stat-size">{formatBytes(stats.sessionSize)}</span>
        </div>
        <div className="lotus-debugger__stat">
          <span className="lotus-debugger__stat-label">Heap</span>
          <span className={`lotus-debugger__stat-value ${
            stats.memoryPercent !== null
              ? stats.memoryPercent > 80
                ? 'lotus-debugger__stat-value--danger'
                : stats.memoryPercent > 50
                ? 'lotus-debugger__stat-value--warning'
                : 'lotus-debugger__stat-value--success'
              : ''
          }`}>
            {stats.memoryPercent !== null ? `${stats.memoryPercent}%` : 'N/A'}
          </span>
          <span className="lotus-debugger__stat-size">
            {memoryInfo ? formatBytes(memoryInfo.usedJSHeapSize) : '--'}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <nav className="lotus-debugger__tabs">
        <button
          onClick={() => setActiveTab('local')}
          className={`lotus-debugger__tab ${activeTab === 'local' ? 'lotus-debugger__tab--active' : ''}`}
        >
          <Icons.Database />
          <span>Local</span>
        </button>
        <button
          onClick={() => setActiveTab('session')}
          className={`lotus-debugger__tab ${activeTab === 'session' ? 'lotus-debugger__tab--active' : ''}`}
        >
          <Icons.Database />
          <span>Session</span>
        </button>
        <button
          onClick={() => setActiveTab('memory')}
          className={`lotus-debugger__tab ${activeTab === 'memory' ? 'lotus-debugger__tab--active' : ''}`}
        >
          <Icons.Memory />
          <span>Memory</span>
        </button>
      </nav>

      {/* Content */}
      <div className="lotus-debugger__content">
        {/* Local Storage Tab */}
        {activeTab === 'local' && (
          <div className="lotus-debugger__panel">
            <div className="lotus-debugger__panel-header">
              <h3>LocalStorage ({stats.localCount} items)</h3>
              {stats.localCount > 0 && (
                <button onClick={() => clearStorage('local')} className="lotus-debugger__clear-btn">
                  Clear All
                </button>
              )}
            </div>
            {stats.localCount === 0 ? (
              <div className="lotus-debugger__empty">
                <Icons.Database />
                <p>No LocalStorage data</p>
              </div>
            ) : (
              <div className="lotus-debugger__items">
                {Object.entries(localStorageData).map(([key, value]) => (
                  <StorageItem
                    key={key}
                    itemKey={key}
                    value={value}
                    onDelete={(k) => deleteItem('local', k)}
                    type="local"
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Session Storage Tab */}
        {activeTab === 'session' && (
          <div className="lotus-debugger__panel">
            <div className="lotus-debugger__panel-header">
              <h3>SessionStorage ({stats.sessionCount} items)</h3>
              {stats.sessionCount > 0 && (
                <button onClick={() => clearStorage('session')} className="lotus-debugger__clear-btn">
                  Clear All
                </button>
              )}
            </div>
            {stats.sessionCount === 0 ? (
              <div className="lotus-debugger__empty">
                <Icons.Database />
                <p>No SessionStorage data</p>
              </div>
            ) : (
              <div className="lotus-debugger__items">
                {Object.entries(sessionStorageData).map(([key, value]) => (
                  <StorageItem
                    key={key}
                    itemKey={key}
                    value={value}
                    onDelete={(k) => deleteItem('session', k)}
                    type="session"
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Memory Tab */}
        {activeTab === 'memory' && (
          <div className="lotus-debugger__panel">
            <div className="lotus-debugger__memory">
              <div className="lotus-debugger__memory-header">
                <span className={`lotus-debugger__memory-indicator ${
                  stats.memoryPercent !== null
                    ? stats.memoryPercent > 80
                      ? 'lotus-debugger__memory-indicator--danger'
                      : stats.memoryPercent > 50
                      ? 'lotus-debugger__memory-indicator--warning'
                      : 'lotus-debugger__memory-indicator--success'
                    : ''
                }`} />
                <h3>JavaScript Heap Memory</h3>
              </div>

              {memoryInfo ? (
                <>
                  <div className="lotus-debugger__memory-bar-container">
                    <div className="lotus-debugger__memory-bar-labels">
                      <span>{formatBytes(memoryInfo.usedJSHeapSize)}</span>
                      <span>{formatBytes(memoryInfo.jsHeapSizeLimit)}</span>
                    </div>
                    <div className="lotus-debugger__memory-bar">
                      <div
                        className={`lotus-debugger__memory-bar-fill ${
                          stats.memoryPercent !== null && stats.memoryPercent > 80
                            ? 'lotus-debugger__memory-bar-fill--danger'
                            : stats.memoryPercent !== null && stats.memoryPercent > 50
                            ? 'lotus-debugger__memory-bar-fill--warning'
                            : 'lotus-debugger__memory-bar-fill--success'
                        }`}
                        style={{ width: `${stats.memoryPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="lotus-debugger__memory-grid">
                    <div className="lotus-debugger__memory-card">
                      <span className="lotus-debugger__memory-card-label">Used Heap</span>
                      <span className="lotus-debugger__memory-card-value">
                        {formatBytes(memoryInfo.usedJSHeapSize)}
                      </span>
                    </div>
                    <div className="lotus-debugger__memory-card">
                      <span className="lotus-debugger__memory-card-label">Total Heap</span>
                      <span className="lotus-debugger__memory-card-value">
                        {formatBytes(memoryInfo.totalJSHeapSize)}
                      </span>
                    </div>
                    <div className="lotus-debugger__memory-card">
                      <span className="lotus-debugger__memory-card-label">Heap Limit</span>
                      <span className="lotus-debugger__memory-card-value">
                        {formatBytes(memoryInfo.jsHeapSizeLimit)}
                      </span>
                    </div>
                    <div className="lotus-debugger__memory-card">
                      <span className="lotus-debugger__memory-card-label">Usage</span>
                      <span className="lotus-debugger__memory-card-value">
                        {stats.memoryPercent}%
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="lotus-debugger__empty">
                  <Icons.Memory />
                  <p>Memory API not available</p>
                  <small>Use Chrome or Edge for memory insights</small>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="lotus-debugger__footer">
        <span>Auto-refresh: {refreshInterval / 1000}s</span>
        <span className="lotus-debugger__status">
          <span className="lotus-debugger__status-dot" />
          Active
        </span>
      </footer>
    </div>
  );
};

// ============================================================================
// WIDGET COMPONENT (For Dashboard Integration)
// ============================================================================

export const LotusDebuggerWidget: React.FC<LotusDebuggerWidgetProps> = ({
  theme = 'indigo',
  onOpen,
  title = 'Storage Debugger',
  refreshInterval = 2000,
  compact = false,
}) => {
  const { stats, memoryInfo } = useStorageData(refreshInterval);

  if (compact) {
    return (
      <button
        onClick={onOpen}
        className={`lotus-widget-compact lotus-widget-compact--${theme}`}
      >
        <span className="lotus-widget-compact__icon"><Icons.Lotus /></span>
        <span className="lotus-widget-compact__count">
          {stats.localCount + stats.sessionCount}
        </span>
      </button>
    );
  }

  return (
    <div className={`lotus-widget lotus-widget--${theme}`}>
      <div className="lotus-widget__header">
        <div className="lotus-widget__title-group">
          <div className="lotus-widget__logo">
            <Icons.Lotus />
          </div>
          <div>
            <h3 className="lotus-widget__title">{title}</h3>
            <p className="lotus-widget__subtitle">Monitor browser storage</p>
          </div>
        </div>
        <span className="lotus-widget__status">
          <span className="lotus-widget__status-dot" />
          Live
        </span>
      </div>

      <div className="lotus-widget__stats">
        <div className="lotus-widget__stat">
          <div className="lotus-widget__stat-icon lotus-widget__stat-icon--local">
            <Icons.Database />
          </div>
          <div className="lotus-widget__stat-info">
            <span className="lotus-widget__stat-label">LocalStorage</span>
            <span className="lotus-widget__stat-value">{stats.localCount}</span>
            <span className="lotus-widget__stat-size">{formatBytes(stats.localSize)}</span>
          </div>
        </div>
        <div className="lotus-widget__stat">
          <div className="lotus-widget__stat-icon lotus-widget__stat-icon--session">
            <Icons.Database />
          </div>
          <div className="lotus-widget__stat-info">
            <span className="lotus-widget__stat-label">SessionStorage</span>
            <span className="lotus-widget__stat-value">{stats.sessionCount}</span>
            <span className="lotus-widget__stat-size">{formatBytes(stats.sessionSize)}</span>
          </div>
        </div>
      </div>

      {memoryInfo && stats.memoryPercent !== null && (
        <div className="lotus-widget__memory">
          <div className="lotus-widget__memory-label">
            <span>Memory</span>
            <span>{stats.memoryPercent}%</span>
          </div>
          <div className="lotus-widget__memory-bar">
            <div
              className={`lotus-widget__memory-fill ${
                stats.memoryPercent > 80
                  ? 'lotus-widget__memory-fill--danger'
                  : stats.memoryPercent > 50
                  ? 'lotus-widget__memory-fill--warning'
                  : 'lotus-widget__memory-fill--success'
              }`}
              style={{ width: `${stats.memoryPercent}%` }}
            />
          </div>
        </div>
      )}

      <button onClick={onOpen} className={`lotus-widget__button lotus-widget__button--${theme}`}>
        <Icons.External />
        Open Debugger
      </button>
    </div>
  );
};

// ============================================================================
// EXPORTS
// ============================================================================

export default LotusDebugger;
