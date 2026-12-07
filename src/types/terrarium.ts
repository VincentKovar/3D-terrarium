export type WeatherType = 'clear' | 'mist' | 'rain' | 'storm';

export type CameraPreset = 'overview' | 'astrolabe' | 'flora' | 'canopy';

export interface TerrariumSettings {
  timeOfDay: number; // 0.0 to 24.0 hours
  autoCycle: boolean;
  weather: WeatherType;
  windIntensity: number; // 0.0 to 1.0
  astrolabeSpeed: number; // 0.0 to 2.0
  glassVisible: boolean;
  cameraPreset: CameraPreset;
  soundEnabled: boolean;
}

export interface SpecimenFocus {
  id: string;
  name: string;
  subtitle: string;
}

export interface TerrariumCallbacks {
  onTimeUpdate?: (time: number) => void;
  onFocusChange?: (focus: SpecimenFocus | null) => void;
  onCameraPresetCleared?: () => void;
  onWebGLUnavailable?: () => void;
}
