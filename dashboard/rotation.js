const { day } = require('./common');

// One timer per controller, using its local timezone (TZ in Compose).
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
function today() { return day(Date.now(),zone); }

function shuffle(items) {
  for (let i=items.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
}

// Five different offsets into one shuffled deck guarantee distinct themes
// within a row and a complete pass through the deck in every column.
function advance(shared, themes, now) {
  const names=Object.keys(themes);
  let {deck, offsets, row = -1}=shared.round || {};
  row++;
  if (!deck || deck.length!==names.length || !deck.every(name=>Object.hasOwn(themes,name)) || row>=names.length) {
    const additions=deck && names.filter(name=>!deck.includes(name));
    deck=shuffle(names);
    row=0;
    // When expanding a saved round, show the first five additions once.
    // These are offsets into the shuffled deck, so each column still sees
    // every theme exactly once, including the introductory set.
    const available=shuffle(deck.map((_,i)=>i));
    offsets=Array.from({length:5},(_,i)=>{
      if(additions?.length>=5)return deck.indexOf(additions[i]);
      const previous=shared.screenThemes?.[i] || shared.theme;
      return available.splice(available.findIndex(k=>deck[k]!==previous),1)[0];
    });
  }
  const screenThemes=offsets.map(offset=>deck[(row+offset)%deck.length]);
  return {...shared,round:{deck,offsets,row},screenThemes,nextThemeAt:now+shared.themeMinutes*60000};
}

function schedule(shared, themes, save, notify, log) {
  let timer;
  function tick() {
    const now = new Date(Date.now());
    const date = day(now, zone);
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()+1);
    let delay = midnight - now;
    try {
      let next;
      if (shared.randomScreens) {
        if (!shared.nextThemeAt || shared.nextThemeAt<=+now ||
            (shared.round?.deck && shared.round.deck.length!==Object.keys(themes).length) ||
            !shared.screenThemes?.every(name=>Object.hasOwn(themes,name))) {
          next=advance(shared,themes,+now);
        }
        delay=(next || shared).nextThemeAt-now;
      } else if (shared.rotationDate !== date) {
        const choices = Object.keys(themes).filter(name=>name!==shared.theme);
        const theme = choices[Math.floor(Math.random()*choices.length)];
        next = {...shared, theme, rotationDate:date};
      }
      if (next) {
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
module.exports = { schedule, today, zone, advance };
