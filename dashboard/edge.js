// Pick a stable accent, independent of status, animation phase and current slide.
// For light themes use saturated versions of the paper / petal / LCD background.
const accents = {
  'Neon Pulse': 4, Midnight: 4, 'Retro Arcade': 8, Terminal: 5, Minimal: 1,
  'Matrix Rain': 5, Cyberpunk: 1, 'Warhammer Gothic': 7, Outrun: 8,
  Blueprint: '#197bff', Sakura: '#ff91bf', 'Lunar Station': 4,
  'Deep Sea': 4, 'Amber CRT': 2, 'Game Pocket': '#99cc44',
  Orbital: 8, 'Metro Map': 4, 'Daily Press': '#ffdca3', 'Hive Mind': 7,
  'Night Shift': '#7554ff', Departures: 7, Sonar: 5, 'Pocket Garden': 5,
  'Pit Lane': 7, 'Lava Lab': 8,
};

function edgeColors(themes) {
  return Object.fromEntries(Object.entries(themes).map(([name,palette]) => {
    const accent = accents[name] ?? 4;
    return [name, typeof accent === 'number' ? palette[accent] : accent];
  }));
}
module.exports = { edgeColors };
