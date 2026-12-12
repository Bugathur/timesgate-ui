const { day } = require('./common');

// One timer per controller, using its local timezone (TZ in Compose).
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
function today() { return day(Date.now(),zone); }

function schedule(shared, themes, save, notify, log) {
  let timer;
  function tick() {
    const now = new Date(Date.now());
    const date = day(now, zone);
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()+1);
    let delay = midnight - now;
    try {
      if (shared.rotationDate !== date) {
        const choices = Object.keys(themes).filter(name=>name!==shared.theme);
        const theme = choices[Math.floor(Math.random()*choices.length)];
        const next = {...shared, theme, rotationDate:date};
        save(next);
        Object.assign(shared,next);
        notify();
      }
    } catch (error) {
      log('Не удалось сменить тему', error.message);
      delay = 60000;
    }
    timer = setTimeout(tick,delay);
    timer.unref();
  }
  tick();
  return () => clearTimeout(timer);
}
module.exports = { schedule, today, zone };
