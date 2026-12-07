export function weatherIconKind(state) {
  if (!state) return 'sun';
  const value = String(state).toLowerCase();
  if (value === 'clear-night' || value.endsWith('-night') || value.includes('night')) {
    return 'clear-night';
  }
  if (value.includes('snow')) return 'snow';
  if (
    value.includes('rain') ||
    value.includes('pour') ||
    value.includes('hail') ||
    value === 'lightning'
  ) {
    return 'rain';
  }
  if (value.includes('cloud') || value.includes('fog') || value === 'exceptional') return 'cloud';
  return 'sun';
}

const LABELS = {
  'clear-night': 'Klare Nacht',
  sunny: 'Sonnig',
  partlycloudy: 'Teils bewölkt',
  cloudy: 'Bewölkt',
  fog: 'Nebel',
  rainy: 'Regen',
  pouring: 'Starkregen',
  snowy: 'Schnee',
  'snowy-rainy': 'Schneeregen',
  lightning: 'Gewitter',
  'lightning-rainy': 'Gewitter mit Regen',
  hail: 'Hagel',
  windy: 'Windig',
  'windy-variant': 'Windig',
  exceptional: 'Ungewöhnlich',
  unavailable: 'Nicht verfügbar',
  unknown: 'Unbekannt',
};

export function weatherLabel(state) {
  if (!state) return 'Keine Wetter-Entität';
  const key = String(state).toLowerCase();
  return LABELS[key] || String(state);
}
