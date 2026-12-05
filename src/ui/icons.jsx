// One pixel icon set, used by the squad rail, the command panel and the info box.
// Icons are 9x9 grids drawn as crisp SVG in the current text colour.
//
// Colour follows meaning and severity (see the --sev-* colours in index.css):
//   critical (red)    danger, damage, death
//   severe (orange)   running out: low fuel, Drifted corruption, bombs
//   caution (purple)  the fog and its effects: fog, corruption, daze
//   protect (blue)    shields, the field, range
//   good (green)      available, healing, done
//   resource (gold)   ore and fuel
//   neutral (white)   movement of units: push, pull, swap, leap

const ICONS = {
  danger: ['....x....', '...xxx...', '...x.x...', '..xx.xx..', '..xx.xx..', '.xxxxxxx.', '.xxx.xxx.', 'xxxxxxxxx', '.........'],
  boot: ['..xxx....', '..xxx....', '..xxx....', '..xxx....', '..xxxxx..', '.xxxxxxx.', '.xxxxxxxx', '.xxxxxxxx', '.........'],
  bolt: ['....xxx..', '...xxx...', '..xxx....', '.xxxxxxx.', '....xxx..', '...xxx...', '..xx.....', '.x.......', '.........'],
  check: ['.........', '.......xx', '......xx.', '.....xx..', 'xx..xx...', '.xxxx....', '..xx.....', '.........', '.........'],
  shield: ['.xxxxxxx.', 'xxxxxxxxx', 'xxxxxxxxx', 'xxxxxxxxx', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '...xxx...', '....x....'],
  brace: ['.xxxxxxx.', 'xx.....xx', 'xx.xxx.xx', 'xx.xxx.xx', 'xx.....xx', '.xx...xx.', '..xx.xx..', '...xxx...', '....x....'],
  fog: ['.........', '.xxx..xxx', 'xx..xxx..', '.........', '.xxx..xxx', 'xx..xxx..', '.........', '.xxx..xxx', 'xx..xxx..'],
  diamond: ['....x....', '...xxx...', '..xxxxx..', '.xxx.xxx.', 'xxx...xxx', '.xxx.xxx.', '..xxxxx..', '...xxx...', '....x....'],
  fuel: ['....x....', '...xxx...', '...xxx...', '..xxxxx..', '.xxxxxxx.', '.xx.xxxx.', '.xx.xxxx.', '..xxxxx..', '...xxx...'],
  move: ['....x....', '...xxx...', '....x....', '.x..x..x.', 'xxxxxxxxx', '.x..x..x.', '....x....', '...xxx...', '....x....'],
  heart: ['.xx...xx.', 'xxxx.xxxx', 'xxxxxxxxx', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '...xxx...', '....x....', '.........'],
  sword: ['.......xx', '......xxx', '.....xxx.', '....xxx..', 'x..xxx...', '.xxxx....', '..xx.....', '.x.xx....', 'x...x....'],
  push: ['.........', '.....x...', '.....xx..', 'xxxxxxxx.', 'xxxxxxxxx', 'xxxxxxxx.', '.....xx..', '.....x...', '.........'],
  pull: ['.........', '...x.....', '..xx.....', '.xxxxxxxx', 'xxxxxxxxx', '.xxxxxxxx', '..xx.....', '...x.....', '.........'],
  range: ['..xxxxx..', '.x.....x.', 'x...x...x', 'x..xxx..x', 'x.xxxxx.x', 'x..xxx..x', 'x...x...x', '.x.....x.', '..xxxxx..'],
  line: ['.........', '.........', '......x..', '......xx.', 'xx.xx.xxx', '......xx.', '......x..', '.........', '.........'],
  heal: ['...xxx...', '...xxx...', '...xxx...', 'xxxxxxxxx', 'xxxxxxxxx', 'xxxxxxxxx', '...xxx...', '...xxx...', '...xxx...'],
  ore: ['..xxxxx..', '.xx.x.xx.', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '...xxx...', '....x....', '.........', '.........'],
  area: ['x...x...x', '.x..x..x.', '..x.x.x..', '...xxx...', 'xxxxxxxxx', '...xxx...', '..x.x.x..', '.x..x..x.', 'x...x...x'],
  daze: ['..xxxxx..', '.x.....x.', 'x..xxx..x', 'x.x...x.x', 'x.x.x.x.x', 'x.x..xx.x', 'x..x....x', '.x..xxxx.', '..x......'],
  pylon: ['....x....', '...xxx...', '..xxxxx..', '....x....', '....x....', '....x....', '....x....', '..xxxxx..', '.xxxxxxx.'],
  rock: ['.........', '...xxx...', '..xxxxx..', '.xxxxxxx.', '.xxxxxxxx', 'xxxxxxxxx', 'xxxxxxxxx', '.........', '.........'],
  bomb: ['......x..', '.....x.x.', '....x....', '..xxxx...', '.xxxxxx..', 'xxx.xxxx.', 'xxxxxxxx.', '.xxxxxx..', '..xxxx...'],
  leap: ['....x....', '...xxx...', '..xxxxx..', '.xxxxxxx.', '...xxx...', '...xxx...', '...xxx...', '.........', '.xxxxxxx.'],
  dash: ['x...x....', 'xx..xx...', '.xx..xx..', '..xx..xx.', '...xx..xx', '..xx..xx.', '.xx..xx..', 'xx..xx...', 'x...x....'],
  bounce: ['x.......x', '.x.....x.', '..x...x..', '...x.x...', '....x....', '.........', '.........', '.........', '.........'],
  swap: ['..x......', '.xxxxxxx.', '..x......', '.........', '.........', '......x..', '.xxxxxxx.', '......x..', '.........'],
  wrench: ['.x.....x.', '.xx...xx.', '..xxxxx..', '...xxx...', '....x....', '....x....', '....x....', '....x....', '....x....'],
  skull: ['..xxxxx..', '.xxxxxxx.', 'xxxxxxxxx', 'xx..x..xx', 'xx..x..xx', 'xxxxxxxxx', '.xxx.xxx.', '..x.x.x..', '.........'],
  turns: ['xxxxxxxxx', '.x.....x.', '..x...x..', '...x.x...', '....x....', '...x.x...', '..x...x..', '.x.....x.', 'xxxxxxxxx'],
  self: ['.........', '...xxx...', '..xxxxx..', '.xxxxxxx.', '.xxxxxxx.', '.xxxxxxx.', '..xxxxx..', '...xxx...', '.........'],
  spawn: ['...xxx...', '..xxxxx..', '.xxx.xxx.', '.xx.x.xx.', 'xxxxxxxxx', 'xxxxxxxxx', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..'],
  collapse: ['..x...x..', '...x.x...', '.xxxxxxx.', 'xx.....xx', 'x.......x', 'xx.....xx', '.xxxxxxx.', '...x.x...', '..x...x..'],
  upheaval: ['....x....', '...xxx...', '..x.x.x..', '....x....', '...xxx...', '..xxxxx..', '.xxxxxxx.', 'xxxxxxxxx', '.........'],
  corrode: ['....x....', '...xxx...', '..xxxxx..', '..xxxxx..', '.xxx.xxx.', '.xx...xx.', '.xxx.xxx.', '..xxxxx..', '...xxx...'],
  warp: ['..xxxx...', '.x....x..', 'x..xx..x.', 'x.x..x..x', 'x.x.xx..x', 'x..x...x.', '.x...xx..', '..xxx....', '.........'],
  mend: ['.........', '....x....', '....x....', '....x....', 'xxxxxxxxx', '....x....', '....x....', '....x....', '.........'],
  gear: ['...x.x...', '.x.xxx.x.', '..xxxxx..', 'xxxx.xxxx', '.xx...xx.', 'xxxx.xxxx', '..xxxxx..', '.x.xxx.x.', '...x.x...'],
  sound: ['....x....', '...xx..x.', 'xxxxx...x', 'xxxxx.x.x', 'xxxxx.x.x', 'xxxxx...x', '...xx..x.', '....x....', '.........'],
  mute: ['....x....', '...xx....', 'xxxxx.x.x', 'xxxxx..x.', 'xxxxx.x.x', 'xxxxx....', '...xx....', '....x....', '.........'],
  eye: ['.........', '...xxx...', '.xx...xx.', 'x..xxx..x', 'x.xx.xx.x', 'x..xxx..x', '.xx...xx.', '...xxx...', '.........'],
  root: ['x.......x', '.x.....x.', '.x..x..x.', '..x.x.x..', '...xxx...', '....x....', '...x.x...', '..x...x..', '.x.....x.'],
  poison: ['....x....', '...xxx...', '..xxxxx..', '.xxxxxxx.', '.xx.xxxx.', 'xx.xxxxxx', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..'],
  turret: ['....x....', '....x....', '..xxxxx..', '.xxxxxxx.', '.xxxxxxx.', '..xxxxx..', '...x.x...', '..x...x..', '.x.....x.'],
  grab: ['xxx......', 'x.x......', 'xxxxxxxxx', '......x.x', '......xxx', '.........', '.........', '.........', '.........'],
  log: ['.xxxxxxx.', '.x.....x.', '.x.xxx.x.', '.x.....x.', '.x.xxx.x.', '.x.....x.', '.x.xx..x.', '.x.....x.', '.xxxxxxx.'],
};

// The colour each icon gets when nothing more specific is said.
export const ICON_TONE = {
  root: 'caution',
  poison: 'severe',
  turret: 'protect',
  danger: 'critical',
  sword: 'critical',
  skull: 'critical',
  spawn: 'critical',
  bomb: 'severe',
  collapse: 'severe',
  fog: 'caution',
  diamond: 'caution',
  daze: 'caution',
  corrode: 'caution',
  shield: 'protect',
  brace: 'protect',
  range: 'protect',
  line: 'protect',
  pylon: 'protect',
  warp: 'protect',
  heal: 'good',
  check: 'good',
  mend: 'good',
  ore: 'resource',
  fuel: 'resource',
  wrench: 'resource',
  move: 'resource',
  rock: 'earth',
  upheaval: 'earth',
};

export function Icon({ name, size = 12, className = '', title }) {
  const rows = ICONS[name];
  if (!rows) return null;
  const rects = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => ch === 'x' && rects.push(<rect key={`${x},${y}`} x={x} y={y} width="1" height="1" />)));
  return (
    <svg className={`icon ${className}`} viewBox="0 0 9 9" width={size} height={size} shapeRendering="crispEdges" fill="currentColor" aria-hidden={title ? undefined : true} role={title ? 'img' : undefined}>
      {title && <title>{title}</title>}
      {rects}
    </svg>
  );
}

// A status badge: a dark icon on a solid block of its severity colour.
// Badges are for states that need attention; plain icons are for routine information.
export function Badge({ icon, tone, value, blink, size = 10, title }) {
  return (
    <span className={`badge sev-bg-${tone ?? ICON_TONE[icon] ?? 'neutral'} ${blink ? 'is-blinking' : ''}`} title={title}>
      <Icon name={icon} size={size} />
      {value !== undefined && value !== null && <span>{value}</span>}
    </span>
  );
}

// Health as segments that turn yellow, then red, as they run out.
// vertical: a column that fills from the bottom.
export function Pips({ value, max, tone, size = 'md', vertical = false }) {
  const ratio = max ? value / max : 0;
  const colour = tone ?? (ratio > 0.6 ? 'var(--sev-good)' : ratio > 0.3 ? 'var(--sev-resource)' : 'var(--sev-critical)');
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
          <span key={i} className={`glyph sev-${g[2] ?? ICON_TONE[g[0]] ?? 'neutral'}`}>
            <Icon name={g[0]} size={12} />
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
