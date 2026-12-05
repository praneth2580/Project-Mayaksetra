// One small pixel icon set, used by the squad rail, the command panel and the info box.
// Icons are 7x7 grids drawn as crisp SVG in the current text colour.

const ICONS = {
  heart: ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...', '.......'],
  boot: ['..xxx..', '..xxx..', '..xxx..', '..xxxx.', '.xxxxxx', '.xxxxxx', '.......'],
  bolt: ['...xxx.', '..xxx..', '.xxx...', 'xxxxxx.', '...xxx.', '..xx...', '.x.....'],
  sword: ['......x', '.....xx', '....xx.', 'x..xx..', '.xxx...', '.xx....', 'x.x....'],
  push: ['...x...', '...xx..', 'xxxxxx.', 'xxxxxxx', 'xxxxxx.', '...xx..', '...x...'],
  pull: ['...x...', '..xx...', '.xxxxxx', 'xxxxxxx', '.xxxxxx', '..xx...', '...x...'],
  range: ['..xxx..', '.x...x.', 'x..x..x', 'x.xxx.x', 'x..x..x', '.x...x.', '..xxx..'],
  line: ['.......', '.....x.', '.....xx', 'xxxxxxx', '.....xx', '.....x.', '.......'],
  heal: ['..xxx..', '..xxx..', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', '..xxx..', '..xxx..'],
  shield: ['xxxxxxx', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'],
  fog: ['.......', '.xx..xx', 'x..xx..', '.......', '.xx..xx', 'x..xx..', '.......'],
  ore: ['.xxxxx.', 'xx.x.xx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...', '.......'],
  danger: ['..xxx..', '..xxx..', '..xxx..', '..xxx..', '.......', '..xxx..', '..xxx..'],
  check: ['.......', '......x', '.....xx', 'x...xx.', 'xx.xx..', '.xxx...', '..x....'],
  diamond: ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'],
  fuel: ['...x...', '..xxx..', '..xxx..', '.xxxxx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.'],
  move: ['...x...', '..xxx..', '.x.x.x.', 'xxxxxxx', '.x.x.x.', '..xxx..', '...x...'],
  swap: ['.x.....', 'xxxxxx.', '.x.....', '.......', '.....x.', '.xxxxxx', '.....x.'],
  area: ['x..x..x', '.x.x.x.', '..xxx..', 'xxxxxxx', '..xxx..', '.x.x.x.', 'x..x..x'],
  daze: ['.xxxx..', 'x....x.', 'x.xx..x', 'x.x.x.x', 'x..xx.x', '.x....x', '..xxxx.'],
  pylon: ['...x...', '..xxx..', '...x...', '...x...', '...x...', '..xxx..', '.xxxxx.'],
  rock: ['.......', '..xxx..', '.xxxxx.', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', '.......'],
  bomb: ['....x..', '...x...', '.xxxx..', 'xxxxxx.', 'xxxxxx.', 'xxxxxx.', '.xxxx..'],
  leap: ['...x...', '..xxx..', '.xxxxx.', '...x...', '...x...', '...x...', '.xxxxx.'],
  dash: ['x..x...', 'xx.xx..', '.xx.xx.', '..xx.xx', '.xx.xx.', 'xx.xx..', 'x..x...'],
  bounce: ['x.....x', '.x...x.', '..x.x..', '...x...', '.......', '.......', '.......'],
  wrench: ['.x...x.', '.xx.xx.', '..xxx..', '...x...', '...x...', '...x...', '...x...'],
  skull: ['..xxx..', '.xxxxx.', 'x.xxx.x', 'xxxxxxx', '.xx.xx.', '.x.x.x.', '.......'],
  turns: ['xxxxxxx', '.x...x.', '..x.x..', '...x...', '..x.x..', '.x...x.', 'xxxxxxx'],
  self: ['.......', '..xxx..', '.xxxxx.', '.xxxxx.', '.xxxxx.', '..xxx..', '.......'],
  spawn: ['..xxx..', '.xxxxx.', 'x.xxx.x', 'xxxxxxx', '.xx.xx.', '..x.x..', '.......'],
  collapse: ['..xxx..', '.x...x.', 'x.....x', 'x.....x', 'x.....x', '.x...x.', '..xxx..'],
  upheaval: ['...x...', '..xxx..', '.xxxxx.', '...x...', '...x...', '.xxxxx.', 'xxxxxxx'],
  corrode: ['...x...', '..xxx..', '..xxx..', '.xxxxx.', '.xx.xx.', '.xxxxx.', '..xxx..'],
  warp: ['.xxxx..', 'x....x.', 'x.xx..x', 'x.x.x.x', 'x..xx.x', '.x....x', '..xxxx.'],
  mend: ['.......', '...x...', '...x...', '.xxxxx.', '...x...', '...x...', '.......'],
};

export function Icon({ name, size = 12, className = '', title }) {
  const rows = ICONS[name];
  if (!rows) return null;
  const rects = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => ch === 'x' && rects.push(<rect key={`${x},${y}`} x={x} y={y} width="1" height="1" />)));
  return (
    <svg className={`icon ${className}`} viewBox="0 0 7 7" width={size} height={size} shapeRendering="crispEdges" fill="currentColor" aria-hidden={title ? undefined : true} role={title ? 'img' : undefined}>
      {title && <title>{title}</title>}
      {rects}
    </svg>
  );
}

// Health as segments that turn yellow, then red, as they run out.
// vertical: a column that fills from the bottom.
export function Pips({ value, max, tone, size = 'md', vertical = false }) {
  const ratio = max ? value / max : 0;
  const colour = tone ?? (ratio > 0.6 ? 'var(--ok)' : ratio > 0.3 ? 'var(--gold)' : 'var(--danger)');
  return (
    <span className={`pips pips--${size} ${vertical ? 'pips--vertical' : ''}`} style={{ '--pip': colour }} aria-label={`${value} of ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <i key={i} className={i < value ? 'on' : ''} />
      ))}
    </span>
  );
}

// A row of symbol chips: [icon, value?, tone?] or { t: 'short text' }.
export function Glyphs({ items }) {
  return (
    <span className="glyphs">
      {items.map((g, i) =>
        Array.isArray(g) ? (
          <span key={i} className={`glyph tone-${g[2] ?? 'plain'}`}>
            <Icon name={g[0]} size={11} />
            {g[1] !== undefined && g[1] !== null && <span>{g[1]}</span>}
          </span>
        ) : (
          <span key={i} className="glyph glyph--text">
            {g.t}
          </span>
        ),
      )}
    </span>
  );
}
