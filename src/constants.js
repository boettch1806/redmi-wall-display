export const COLOR_PRESETS = [
  { name: 'Warmweiß', rgb: [255, 198, 130], hex: '#ffc682' },
  { name: 'Tageslicht', rgb: [255, 244, 229], hex: '#fff4e5' },
  { name: 'Bernstein', rgb: [255, 140, 40], hex: '#ff8c28' },
  { name: 'Sonnenuntergang', rgb: [255, 82, 119], hex: '#ff5277' },
  { name: 'Ozean', rgb: [56, 189, 248], hex: '#38bdf8' },
  { name: 'Lavendel', rgb: [168, 85, 247], hex: '#a855f7' },
];

export const QUICK_SCENE_LIMIT = 6;

export function readStoredConfig() {
  try {
    return {
      url: (localStorage.getItem('ha_url') || '').trim(),
      token: (localStorage.getItem('ha_token') || '').trim(),
    };
  } catch {
    return { url: '', token: '' };
  }
}
