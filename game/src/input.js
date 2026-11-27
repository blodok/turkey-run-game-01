// Keyboard and pointer input. Held keys give a slide state; jump presses are queued as
// one-shot edges and taken once by the loop, so a press between two frames is never lost
// and never counted twice. Confirm (start / restart) is a separate one-shot flag.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let slide = false;
  let actions = 0;
  let jumpQueued = false;

  window.addEventListener('keydown', (event) => {
    if (JUMP.has(event.code)) {
      if (!event.repeat) jumpQueued = true;
    } else if (SLIDE.has(event.code)) {
      slide = true;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (SLIDE.has(event.code)) slide = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    slide = false;
  });
  // A click / tap is a jump (and confirms on the title / end screens, like Space).
  target.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    jumpQueued = true;
    actions |= ACTION_CONFIRM;
  });

  return {
    /** True while the slide key is held. */
    sliding() {
      return slide;
    },
    /** True once per jump press, then consumed. */
    takeJump() {
      const taken = jumpQueued;
      jumpQueued = false;
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
