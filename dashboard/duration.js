// Display only. Calendar thresholds and animations still use numeric minutes.
function calendarDuration(minutes) {
  if (!Number.isFinite(minutes) || minutes < 0) return '—';
  const total = Math.ceil(minutes);
  const hours = Math.floor(total / 60), rest = total % 60;
  if (!hours) return total + ' мин';
  if (!rest) return hours + ' ч';
  return hours + 'ч ' + rest + 'м';
}
if (typeof module !== 'undefined') module.exports = { calendarDuration };
