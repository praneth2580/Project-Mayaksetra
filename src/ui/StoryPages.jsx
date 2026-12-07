import { useEffect, useState } from 'react';
import { portrait, renderScene } from '../render/storyArt.js';

// A story beat as comic pages: the picture on one side, the caption on the other.
// Tap anywhere (or Next) to move through the lines and panels; Skip ends it.
export default function StoryPages({ story, onDone }) {
  const [panel, setPanel] = useState(0);
  const [line, setLine] = useState(0);
  const page = story.panels[panel];
  const [speaker, text] = page.lines[line];
  const lastLine = line === page.lines.length - 1;
  const last = panel === story.panels.length - 1 && lastLine;

  function next() {
    if (!lastLine) setLine(line + 1);
    else if (!last) {
      setPanel(panel + 1);
      setLine(0);
    } else onDone();
  }

  // Keyboard: Space / Enter / → for next, Escape to skip.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        next();
      } else if (e.key === 'Escape') onDone();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const below = speaker === 'Below';
  return (
    <div className={`screen story ${story.log ? 'story--log' : ''}`} onClick={next}>
      <div className="story__picture">
        <img key={panel} className="pixel" src={renderScene(page.scene)} alt="" />
      </div>
      <div className="story__side">
        <p className="story__title">{story.title}</p>
        <div key={`${panel}-${line}`} className={`panel story__caption ${below ? 'story__caption--below' : ''}`}>
          <div className="story__speaker">
            <img className="pixel story__portrait" src={portrait(speaker)} alt="" />
            <b>{speaker}</b>
          </div>
          <p>{text}</p>
        </div>
        <div className="story__actions">
          <span className="muted">
            {panel + 1}/{story.panels.length}
          </span>
          <button className="btn btn--small" onClick={(e) => (e.stopPropagation(), onDone())}>
            Skip
          </button>
          <button className="btn btn--primary" onClick={(e) => (e.stopPropagation(), next())}>
            {last ? 'Continue' : 'Next ▸'}
          </button>
        </div>
      </div>
    </div>
  );
}
