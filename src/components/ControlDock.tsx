import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CloudFog,
  CloudLightning,
  CloudRain,
  Compass,
  Eye,
  EyeOff,
  Pause,
  Play,
  Sun,
  Sunset,
  Sunrise,
  Moon,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { CameraPreset, TerrariumSettings, WeatherType } from '../types/terrarium';

interface ControlDockProps {
  settings: TerrariumSettings;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onChange: (patch: Partial<TerrariumSettings>) => void;
}

type DockTab = 'lighting' | 'weather' | 'view';

function formatHour(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.floor((normalized - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  settings,
  collapsed,
  onToggleCollapse,
  onChange,
}) => {
  const [activeTab, setActiveTab] = useState<DockTab>('lighting');

  const timePresets: Array<{ label: string; hour: number; icon: React.ReactNode }> = [
    { label: 'Dawn', hour: 6.3, icon: <Sunrise className="w-3.5 h-3.5" /> },
    { label: 'Day', hour: 12.5, icon: <Sun className="w-3.5 h-3.5" /> },
    { label: 'Dusk', hour: 18.2, icon: <Sunset className="w-3.5 h-3.5" /> },
    { label: 'Night', hour: 23.0, icon: <Moon className="w-3.5 h-3.5" /> },
  ];

  const weatherOptions: Array<{
    id: WeatherType;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'clear', label: 'Clear', icon: <Sun className="w-3.5 h-3.5" /> },
    { id: 'mist', label: 'Mist', icon: <CloudFog className="w-3.5 h-3.5" /> },
    { id: 'rain', label: 'Rain', icon: <CloudRain className="w-3.5 h-3.5" /> },
    { id: 'storm', label: 'Storm', icon: <CloudLightning className="w-3.5 h-3.5" /> },
  ];

  const cameraOptions: Array<{ id: CameraPreset; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'astrolabe', label: 'Astrolabe' },
    { id: 'flora', label: 'Flora' },
    { id: 'canopy', label: 'Canopy' },
  ];

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none"
      style={{ width: 'min(820px, 94vw)' }}
    >
      {/* Collapse / Expand Toggle Handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium text-[#d8e0dc] bg-[#0e1418] border border-white/15 hover:border-[#d9b166]/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d9b166]"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5 text-[#d9b166]" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5 text-[#d9b166]" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {/* Main Dock Surface */}
      <div
        className={`pointer-events-auto w-full rounded-xl bg-[#0e1418]/95 border border-white/12 shadow-2xl transition-all duration-300 ease-out ${
          collapsed
            ? 'opacity-0 translate-y-24 pointer-events-none h-0 overflow-hidden border-0'
            : 'opacity-100 translate-y-0 px-4 py-3'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* Category Segmented Tabs */}
          <div
            role="tablist"
            aria-label="Terrarium controls"
            className="flex items-center gap-1 p-1 rounded-lg bg-[#161f25] border border-white/8 shrink-0"
          >
            {(
              [
                { id: 'lighting', label: 'Day & Night' },
                { id: 'weather', label: 'Weather' },
                { id: 'view', label: 'View & Orrery' },
              ] as Array<{ id: DockTab; label: string }>
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d9b166] ${
                    active
                      ? 'bg-[#d9b166] text-[#111619]'
                      : 'text-[#aeb8b4] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Active Tab Controls */}
          {activeTab === 'lighting' && (
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 flex-1 justify-end">
              <div className="flex items-center gap-1 bg-[#161f25] p-1 rounded-lg border border-white/8">
                {timePresets.map((p) => {
                  const isNear = Math.abs(settings.timeOfDay - p.hour) < 1.2 && !settings.autoCycle;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => onChange({ timeOfDay: p.hour, autoCycle: false })}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isNear
                          ? 'bg-[#25323b] text-[#ecc77f]'
                          : 'text-[#aeb8b4] hover:text-white'
                      }`}
                    >
                      {p.icon}
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5 flex-1 min-w-[160px] max-w-[230px]">
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={0.05}
                  aria-label="Solar hour"
                  value={settings.timeOfDay}
                  onChange={(e) =>
                    onChange({ timeOfDay: parseFloat(e.target.value), autoCycle: false })
                  }
                  className="terrarium-slider w-full"
                />
                <span className="font-mono-tabular text-xs text-[#e6ece9] w-11 text-right shrink-0">
                  {formatHour(settings.timeOfDay)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onChange({ autoCycle: !settings.autoCycle })}
                aria-pressed={settings.autoCycle}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.autoCycle
                    ? 'bg-[#22302a] border-[#5f9e75]/50 text-[#a5dfb8]'
                    : 'bg-[#161f25] border-white/10 text-[#c8d0cc] hover:text-white'
                }`}
              >
                {settings.autoCycle ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>Cycle</span>
              </button>
            </div>
          )}

          {activeTab === 'weather' && (
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 flex-1 justify-end">
              <div className="flex items-center gap-1 bg-[#161f25] p-1 rounded-lg border border-white/8">
                {weatherOptions.map((w) => {
                  const active = settings.weather === w.id;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => onChange({ weather: w.id })}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#25323b] text-[#ecc77f]'
                          : 'text-[#aeb8b4] hover:text-white'
                      }`}
                    >
                      {w.icon}
                      <span>{w.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 flex-1 min-w-[150px] max-w-[220px]">
                <Wind className="w-3.5 h-3.5 text-[#9eb0aa] shrink-0" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  aria-label="Breeze intensity"
                  value={settings.windIntensity}
                  onChange={(e) => onChange({ windIntensity: parseFloat(e.target.value) })}
                  className="terrarium-slider w-full"
                />
                <span className="font-mono-tabular text-xs text-[#e6ece9] w-9 text-right shrink-0">
                  {Math.round(settings.windIntensity * 100)}%
                </span>
              </div>
            </div>
          )}

          {activeTab === 'view' && (
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 flex-1 justify-end">
              <div className="flex items-center gap-1 bg-[#161f25] p-1 rounded-lg border border-white/8">
                {cameraOptions.map((cam) => {
                  const active = settings.cameraPreset === cam.id;
                  return (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => onChange({ cameraPreset: cam.id })}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#25323b] text-[#ecc77f]'
                          : 'text-[#aeb8b4] hover:text-white'
                      }`}
                    >
                      {cam.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 min-w-[115px] max-w-[150px]">
                <Compass className="w-3.5 h-3.5 text-[#d9b166] shrink-0" />
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  aria-label="Astrolabe speed"
                  value={settings.astrolabeSpeed}
                  onChange={(e) => onChange({ astrolabeSpeed: parseFloat(e.target.value) })}
                  className="terrarium-slider w-full"
                />
              </div>

              <button
                type="button"
                onClick={() => onChange({ glassVisible: !settings.glassVisible })}
                aria-pressed={settings.glassVisible}
                title="Toggle glass dome enclosure"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.glassVisible
                    ? 'bg-[#161f25] border-white/10 text-[#dce4e0] hover:text-white'
                    : 'bg-[#25323b] border-[#d9b166]/45 text-[#ecc77f]'
                }`}
              >
                {settings.glassVisible ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
                <span>Dome</span>
              </button>

              <button
                type="button"
                onClick={() => onChange({ soundEnabled: !settings.soundEnabled })}
                aria-pressed={settings.soundEnabled}
                title="Toggle ambient rain & wind audio"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.soundEnabled
                    ? 'bg-[#22302a] border-[#5f9e75]/50 text-[#a5dfb8]'
                    : 'bg-[#161f25] border-white/10 text-[#aeb8b4] hover:text-white'
                }`}
              >
                {settings.soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
