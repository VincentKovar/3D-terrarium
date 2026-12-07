import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { ControlDock } from './components/ControlDock';
import { TerrariumEngine } from './scene/TerrariumEngine';
import { SpecimenFocus, TerrariumSettings } from './types/terrarium';

const INITIAL_SETTINGS: TerrariumSettings = {
  timeOfDay: 14.5,
  autoCycle: false,
  weather: 'clear',
  windIntensity: 0.32,
  astrolabeSpeed: 0.85,
  glassVisible: true,
  cameraPreset: 'overview',
  soundEnabled: false,
};

function getPhaseLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5 && h < 8) return 'Dawn';
  if (h >= 8 && h < 17) return 'Daylight';
  if (h >= 17 && h < 20) return 'Twilight';
  return 'Nocturne';
}

function getWeatherLabel(weather: TerrariumSettings['weather']): string {
  switch (weather) {
    case 'clear':
      return 'Clear Sky';
    case 'mist':
      return 'Botanical Mist';
    case 'rain':
      return 'Steady Rain';
    case 'storm':
      return 'Tempest';
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TerrariumEngine | null>(null);

  const [settings, setSettings] = useState<TerrariumSettings>(INITIAL_SETTINGS);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [focus, setFocus] = useState<SpecimenFocus | null>(null);
  const [webglError, setWebglError] = useState(false);

  const handleSettingsChange = useCallback((patch: Partial<TerrariumSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      engineRef.current?.updateSettings(patch);
      return next;
    });
  }, []);

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const engine = new TerrariumEngine(mountEl, INITIAL_SETTINGS, {
      onTimeUpdate: (time) => {
        setSettings((prev) => ({ ...prev, timeOfDay: time }));
      },
      onFocusChange: (nextFocus) => {
        setFocus(nextFocus);
      },
      onWebGLUnavailable: () => {
        setWebglError(true);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Keyboard shortcut 'H' to toggle HUD / Cinema mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        if (
          document.activeElement instanceof HTMLInputElement ||
          document.activeElement instanceof HTMLTextAreaElement
        ) {
          return;
        }
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b1014]">
      {/* Dedicated WebGL Mount Container (never unmounted on React UI updates) */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Interactive 3D Glass Terrarium Viewport"
      />

      {/* Graceful WebGL Fallback */}
      {webglError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0d1419] p-8 text-center">
          <div className="max-w-md space-y-3 border border-white/10 rounded-xl bg-[#131c22] p-6">
            <h1 className="font-display text-2xl font-semibold text-[#eef2f0]">
              Astrolabe Terrarium
            </h1>
            <p className="text-sm text-[#aeb8b4]">
              WebGL rendering is unavailable in this browser context. Please enable hardware acceleration or open in a WebGL2-capable browser.
            </p>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Editorial Title (Zero Pill Clutter, Zero Occlusion) */}
      <header className="fixed top-5 left-6 z-10 pointer-events-none max-w-sm">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#f3f6f4] leading-none">
          Astrolabe Terrarium
        </h1>
        <div className="mt-1.5 flex items-center gap-2 text-xs text-[#b7c2bd]">
          <span>{getPhaseLabel(settings.timeOfDay)}</span>
          <span aria-hidden="true">·</span>
          <span>{getWeatherLabel(settings.weather)}</span>
          <span aria-hidden="true">·</span>
          <span>Drag to orbit, click to inspect</span>
        </div>

        {focus && (
          <div className="mt-3 pointer-events-auto inline-flex items-start gap-3 rounded-lg bg-[#0e1418]/92 border border-white/12 px-3.5 py-2.5 text-left">
            <div>
              <div className="text-xs font-semibold text-[#ecc77f]">{focus.name}</div>
              <div className="text-[11px] text-[#b7c2bd] mt-0.5">{focus.subtitle}</div>
            </div>
            <button
              type="button"
              onClick={() => setFocus(null)}
              aria-label="Dismiss specimen caption"
              className="text-[#95a29d] hover:text-white p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </header>

      {/* Collapsible Unified Bottom Control Dock */}
      {!webglError && (
        <ControlDock
          settings={settings}
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
          onChange={handleSettingsChange}
        />
      )}
    </div>
  );
}
