# 🪷 Lotus Debugger

**A beautiful, lightweight browser storage and memory inspector plugin for React & Next.js applications.**

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![React](https://img.shields.io/badge/React-18+-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-3178c6)
![License](https://img.shields.io/badge/license-MIT-green)

---

## 📖 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Installation](#installation)
- [Usage](#usage)
  - [Basic Usage (Floating Button)](#basic-usage-floating-button)
  - [Dashboard Widget Integration](#dashboard-widget-integration)
  - [Compact Widget Mode](#compact-widget-mode)
  - [Fully Controlled Mode](#fully-controlled-mode)
- [API Reference](#api-reference)
  - [LotusDebugger Props](#lotusdebugger-props)
  - [LotusDebuggerWidget Props](#lotusdebuggerwidget-props)
- [Theming](#theming)
- [Architecture](#architecture)
- [Technical Details](#technical-details)
- [Browser Compatibility](#browser-compatibility)
- [Performance Considerations](#performance-considerations)
- [Future Improvements](#future-improvements)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

Lotus Debugger is a developer tool designed to provide real-time visibility into browser storage mechanisms (LocalStorage and SessionStorage) and JavaScript memory usage. It features an elegant dark-themed UI that floats above your application, allowing developers to inspect, copy, and delete storage items without leaving the browser.

### Why Lotus Debugger?

- **Zero Configuration**: Drop it into any React/Next.js project and it works immediately
- **Non-Intrusive**: Floating panel that doesn't interfere with your application
- **Real-Time Updates**: Auto-refreshes to catch storage changes as they happen
- **Beautiful UI**: Dark theme with syntax highlighting and smooth animations
- **Type-Safe**: Full TypeScript support with comprehensive type definitions

---

## Features

### 🗄️ LocalStorage Inspector
- View all LocalStorage key-value pairs
- Automatic JSON detection and pretty-printing
- Copy values to clipboard with one click
- Delete individual items
- Clear all LocalStorage data
- Display byte size for each item

### 📦 SessionStorage Inspector
- Same features as LocalStorage inspector
- Separate tab for clear organization
- Color-coded to distinguish from LocalStorage (pink vs blue)

### 🧠 Memory Monitor
- JavaScript Heap memory usage visualization
- Real-time usage percentage with color-coded status:
  - 🟢 Green: < 50% usage (healthy)
  - 🟡 Yellow: 50-80% usage (moderate)
  - 🔴 Red: > 80% usage (critical)
- Displays:
  - Used Heap Size
  - Total Heap Size
  - Heap Size Limit
  - Usage Percentage

### 🎨 UI/UX Features
- **5 Color Themes**: Indigo, Emerald, Rose, Amber, Cyan
- **4 Position Options**: Bottom-right, Bottom-left, Top-right, Top-left
- **Collapsible Items**: Click to expand/collapse storage values
- **Smooth Animations**: Fade-in, pulse, and transition effects
- **Custom Scrollbars**: Styled scrollbars matching the dark theme
- **Badge Counter**: Shows total storage items on floating button
- **Live Status Indicator**: Pulsing dot showing active monitoring

### 🔌 Integration Options
- **Floating Button Mode**: Self-contained FAB that toggles the panel
- **Dashboard Widget**: Embeddable card for admin dashboards
- **Compact Widget**: Small pill-style button for toolbars
- **Fully Controlled**: Complete control over open/close state

---

## Installation

### 1. Copy Files to Your Project

```bash
your-project/
├── src/
│   ├── components/
│   │   ├── lotus-debugger.tsx    # Main component
│   │   └── lotus-debugger.scss   # Styles
```

### 2. Install Dependencies (if not already present)

```bash
npm install react react-dom
npm install -D typescript @types/react @types/react-dom sass
```

### 3. Import Styles

The SCSS file must be imported. This happens automatically when you import the component if your bundler supports it:

```tsx
// In lotus-debugger.tsx (already included)
import './lotus-debugger.scss';
```

Or import manually in your global styles:

```scss
// In your global.scss or app.scss
@import './components/lotus-debugger.scss';
```

---

## Usage

### Basic Usage (Floating Button)

The simplest way to use Lotus Debugger. A floating button appears in the corner, clicking it opens the panel.

```tsx
import { LotusDebugger } from '@/components/lotus-debugger';

function App() {
  return (
    <div>
      <YourAppContent />
      
      {/* Add at the root level */}
      <LotusDebugger 
        position="bottom-right" 
        theme="indigo" 
      />
    </div>
  );
}
```

### Dashboard Widget Integration

Embed a widget card in your admin dashboard that shows live stats and opens the full debugger.

```tsx
import { LotusDebugger, LotusDebuggerWidget } from '@/components/lotus-debugger';

function Dashboard() {
  const [debuggerOpen, setDebuggerOpen] = useState(false);

  return (
    <div className="dashboard">
      {/* Widget in your dashboard grid */}
      <div className="dashboard-widgets">
        <LotusDebuggerWidget 
          theme="indigo"
          title="Storage Monitor"
          onOpen={() => setDebuggerOpen(true)} 
        />
      </div>

      {/* Debugger panel - opens via widget OR floating button */}
      <LotusDebugger
        position="bottom-right"
        theme="indigo"
        isOpen={debuggerOpen}
        onClose={() => setDebuggerOpen(false)}
        onOpen={() => setDebuggerOpen(true)}
        showFloatingButton={!debuggerOpen}
      />
    </div>
  );
}
```

### Compact Widget Mode

A small pill-style button perfect for toolbars or headers.

```tsx
import { LotusDebuggerWidget } from '@/components/lotus-debugger';

function Header() {
  return (
    <header>
      <nav>...</nav>
      <LotusDebuggerWidget 
        compact 
        theme="indigo"
        onOpen={() => openDebugger()} 
      />
    </header>
  );
}
```

### Fully Controlled Mode

Complete control over the debugger state, no floating button.

```tsx
import { LotusDebugger } from '@/components/lotus-debugger';

function DevTools() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button onClick={() => setIsOpen(true)}>
        Open Storage Debugger
      </button>

      <LotusDebugger
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        showFloatingButton={false}
      />
    </>
  );
}
```

---

## API Reference

### LotusDebugger Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `position` | `'bottom-right' \| 'bottom-left' \| 'top-right' \| 'top-left'` | `'bottom-right'` | Position of the floating button and panel |
| `theme` | `'indigo' \| 'emerald' \| 'rose' \| 'amber' \| 'cyan'` | `'indigo'` | Color theme |
| `isOpen` | `boolean` | `undefined` | Controlled open state |
| `defaultOpen` | `boolean` | `false` | Initial open state (uncontrolled mode) |
| `zIndex` | `number` | `9999` | CSS z-index for the panel |
| `onClose` | `() => void` | `undefined` | Callback when panel is closed |
| `onOpen` | `() => void` | `undefined` | Callback when panel is opened |
| `refreshInterval` | `number` | `2000` | Auto-refresh interval in milliseconds |
| `showFloatingButton` | `boolean` | `true` | Show/hide the floating toggle button |

### LotusDebuggerWidget Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `theme` | `'indigo' \| 'emerald' \| 'rose' \| 'amber' \| 'cyan'` | `'indigo'` | Color theme |
| `onOpen` | `() => void` | `undefined` | Callback to open the main debugger |
| `title` | `string` | `'Storage Debugger'` | Widget title |
| `refreshInterval` | `number` | `2000` | Auto-refresh interval in milliseconds |
| `compact` | `boolean` | `false` | Use compact pill-style button |

---

## Theming

### Available Themes

| Theme | Primary Color | Use Case |
|-------|--------------|----------|
| `indigo` | ![#6366f1](https://via.placeholder.com/15/6366f1/6366f1.png) `#6366f1` | Default, professional |
| `emerald` | ![#10b981](https://via.placeholder.com/15/10b981/10b981.png) `#10b981` | Success-oriented dashboards |
| `rose` | ![#f43f5e](https://via.placeholder.com/15/f43f5e/f43f5e.png) `#f43f5e` | Bold, attention-grabbing |
| `amber` | ![#f59e0b](https://via.placeholder.com/15/f59e0b/f59e0b.png) `#f59e0b` | Warning/caution contexts |
| `cyan` | ![#06b6d4](https://via.placeholder.com/15/06b6d4/06b6d4.png) `#06b6d4` | Tech/modern feel |

### Customizing Colors

Modify the SCSS variables to create custom themes:

```scss
// In lotus-debugger.scss
$themes: (
  // Add your custom theme
  purple: (
    primary: #8b5cf6,
    primary-dark: #7c3aed,
    primary-light: #a78bfa,
    glow: rgba(139, 92, 246, 0.3),
  ),
);
```

---

## Architecture

### Component Structure

```
lotus-debugger.tsx
├── Type Definitions
│   ├── StorageData
│   ├── MemoryInfo
│   ├── StorageItemProps
│   ├── LotusDebuggerProps
│   └── LotusDebuggerWidgetProps
│
├── Utility Functions
│   ├── tryParseJSON()
│   ├── formatBytes()
│   └── getStorageSize()
│
├── Icons (SVG Components)
│   ├── Lotus, Database, Memory
│   ├── Refresh, Trash, Close
│   ├── Copy, Check, ChevronDown
│   └── External
│
├── Custom Hook
│   └── useStorageData()
│       ├── State: localStorage, sessionStorage, memory
│       ├── Methods: refresh, deleteItem, clearStorage
│       └── Computed: stats
│
├── Sub-Components
│   └── StorageItem
│
└── Main Components
    ├── LotusDebugger
    └── LotusDebuggerWidget
```

### State Flow

```
┌─────────────────────────────────────────────────────────────┐
│                        Parent App                           │
│  ┌─────────────────┐          ┌─────────────────────────┐  │
│  │ LotusDebugger   │◄────────►│ LotusDebuggerWidget     │  │
│  │ Widget          │  isOpen  │                         │  │
│  └────────┬────────┘          └────────────┬────────────┘  │
│           │                                │               │
│           ▼                                ▼               │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              useStorageData() Hook                  │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────────────┐    │   │
│  │  │ localStorage │ sessionStorage │ performance.memory │   │
│  │  └──────────┘ └──────────┘ └──────────────────┘    │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## Technical Details

### Storage Reading

The plugin reads storage data using the standard Web Storage API:

```typescript
// LocalStorage
for (let i = 0; i < localStorage.length; i++) {
  const key = localStorage.key(i);
  if (key) data[key] = localStorage.getItem(key) || '';
}

// SessionStorage
for (let i = 0; i < sessionStorage.length; i++) {
  const key = sessionStorage.key(i);
  if (key) data[key] = sessionStorage.getItem(key) || '';
}
```

### Memory API

Memory information is accessed via the non-standard `performance.memory` API:

```typescript
interface MemoryInfo {
  jsHeapSizeLimit: number;   // Maximum heap size
  totalJSHeapSize: number;   // Total allocated heap
  usedJSHeapSize: number;    // Currently used heap
}

// Only available in Chromium browsers
const memory = (performance as any).memory;
```

### Size Calculation

Item sizes are calculated using the Blob API for accurate byte counting:

```typescript
const sizeBytes = new Blob([value]).size;
```

### Event Handling

The plugin listens for storage events to catch cross-tab changes:

```typescript
window.addEventListener('storage', handleStorageChange);
```

For same-tab changes, a polling interval is used (default: 2000ms).

---

## Browser Compatibility

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| LocalStorage | ✅ | ✅ | ✅ | ✅ |
| SessionStorage | ✅ | ✅ | ✅ | ✅ |
| Memory API | ✅ | ❌ | ❌ | ✅ |
| Storage Events | ✅ | ✅ | ✅ | ✅ |

> **Note**: The Memory API (`performance.memory`) is only available in Chromium-based browsers (Chrome, Edge, Opera). In other browsers, the Memory tab will show a fallback message.

---

## Performance Considerations

### Bundle Size
- **TypeScript/TSX**: ~15KB (unminified)
- **SCSS**: ~12KB (unminified)
- **Compiled CSS**: ~8KB (minified)
- **Total**: ~20-25KB minified + gzipped

### Runtime Performance
- **Polling Interval**: Default 2000ms (configurable)
- **DOM Updates**: Only when data changes (React diffing)
- **Memory Footprint**: Minimal, stores only current state

### Recommendations
1. **Production Builds**: Consider conditionally loading only in development:
   ```tsx
   {process.env.NODE_ENV === 'development' && <LotusDebugger />}
   ```

2. **Increase Refresh Interval**: For less CPU usage:
   ```tsx
   <LotusDebugger refreshInterval={5000} />
   ```

3. **Lazy Loading**: Use React.lazy for code splitting:
   ```tsx
   const LotusDebugger = React.lazy(() => import('./lotus-debugger'));
   ```

---

## Future Improvements

### High Priority 🔴

1. **Cookie Inspector**
   - Add a third tab for viewing/managing cookies
   - Support for HttpOnly flag display
   - Expiration date tracking

2. **IndexedDB Support**
   - Browse IndexedDB databases
   - View object stores and indexes
   - CRUD operations on records

3. **Search & Filter**
   - Search across all storage keys
   - Filter by value type (JSON/string)
   - Regex search support

4. **Export/Import**
   - Export storage data as JSON
   - Import data from file
   - Backup/restore functionality

### Medium Priority 🟡

5. **Edit Values Inline**
   - Double-click to edit values
   - JSON editor with validation
   - Undo/redo support

6. **Storage Diff View**
   - Track changes over time
   - Highlight additions/deletions
   - Change history log

7. **Size Warnings**
   - Alert when approaching storage limits (~5MB)
   - Per-item size analysis
   - Cleanup suggestions

8. **Keyboard Shortcuts**
   - `Ctrl/Cmd + Shift + L` to toggle
   - `Escape` to close
   - Arrow keys for navigation

### Low Priority 🟢

9. **Themes & Customization**
   - Light mode theme
   - Custom color picker
   - Font size options

10. **Persistence**
    - Remember last active tab
    - Save panel position
    - User preferences

11. **Network Storage Sync**
    - View Chrome/Firefox sync storage
    - Compare local vs synced data

12. **Performance Metrics**
    - Storage operation timing
    - Read/write frequency tracking
    - Performance recommendations

### Technical Debt 🔧

13. **Testing**
    - Unit tests with Jest/Vitest
    - Component tests with React Testing Library
    - E2E tests with Playwright

14. **Accessibility**
    - Full keyboard navigation
    - Screen reader support
    - ARIA labels and roles

15. **Documentation**
    - Storybook integration
    - Interactive examples
    - Video tutorials

---

## Contributing

We welcome contributions! Here's how to get started:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes
4. Run tests: `npm test`
5. Commit: `git commit -m 'Add amazing feature'`
6. Push: `git push origin feature/amazing-feature`
7. Open a Pull Request

### Development Setup

```bash
git clone https://github.com/your-org/lotus-debugger.git
cd lotus-debugger
npm install
npm run dev
```

---

## License

MIT License - feel free to use in personal and commercial projects.

---

## Credits

- **Lotus Icon**: Inspired by the lotus flower, symbolizing purity and debugging clarity
- **Color Palette**: Based on Tailwind CSS color system
- **Typography**: Inter font family

---

<p align="center">
  Made with 🪷 by the Lotus Team
</p>
