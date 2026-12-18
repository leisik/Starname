"use client";

// The game's own keyboard for touch screens. The phone's keyboard never opens,
// so the page cannot jump around.
import { useEffect, useRef, useState } from "react";

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

// How long a key's pop-up stays at least, so a quick tap still shows it.
const POP_MS = 120;

type Props = {
  onLetter: (letter: string) => void;
  onDelete: () => void;
  onSubmit: () => void;
  onGiveUp: () => void;
  onHint: () => void;
  submitLabel: string;
  hintLabel: string;
  nextHint: string;
  canSubmit: boolean;
  canGiveUp: boolean;
  canHint: boolean;
};

// Holding delete waits this long, then removes a letter at each interval.
const REPEAT_AFTER_MS = 400;
const REPEAT_EVERY_MS = 60;

// Acts on touch down, so quick two-thumb typing drops no letters. The click
// handler covers screen readers, whose clicks have no pointer (detail 0).
const press = (action: () => void) => ({
  onPointerDown: (e: React.PointerEvent) => {
    e.preventDefault();
    navigator.vibrate?.(12); // a tick on Android; iPhones ignore this
    action();
  },
  onClick: (e: React.MouseEvent) => e.detail === 0 && action(),
});

const KEY =
  "flex h-11 [@media(max-height:700px)]:h-10 [@media(max-height:600px)]:h-9 touch-manipulation select-none items-center justify-center rounded-lg text-lg font-medium transition-[scale,background-color] duration-75 active:scale-95 disabled:opacity-40";
const PLAIN = `${KEY} bg-neutral-800 active:bg-neutral-600`;

// Shows the letter above the finger while the key is held.
function LetterKey({ letter, onLetter }: { letter: string; onLetter: Props["onLetter"] }) {
  const [popped, setPopped] = useState(false);
  const since = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const handlers = press(() => onLetter(letter));

  function release() {
    clearTimeout(timer.current);
    const left = POP_MS - (performance.now() - since.current);
    timer.current = setTimeout(() => setPopped(false), Math.max(0, left));
  }

  return (
    <button
      type="button"
      className={`${PLAIN} relative min-w-0 flex-1 uppercase ${popped ? "z-30" : ""}`}
      onClick={handlers.onClick}
      onPointerDown={(e) => {
        clearTimeout(timer.current);
        since.current = performance.now();
        setPopped(true);
        handlers.onPointerDown(e);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
    >
      {letter}
      {popped && (
        <span aria-hidden className="pointer-events-none absolute bottom-[calc(100%+4px)] left-1/2 flex h-14 w-12 -translate-x-1/2 items-center justify-center rounded-xl bg-neutral-100 text-3xl font-semibold text-black shadow-xl">
          {letter}
        </span>
      )}
    </button>
  );
}

function DeleteKey({ onDelete }: { onDelete: Props["onDelete"] }) {
  const delay = useRef<ReturnType<typeof setTimeout>>(undefined);
  const repeat = useRef<ReturnType<typeof setInterval>>(undefined);
  const handlers = press(onDelete);

  function stop() {
    clearTimeout(delay.current);
    clearInterval(repeat.current);
  }
  useEffect(() => stop, []);

  return (
    <button
      type="button"
      aria-label="Delete"
      className={`${PLAIN} flex-[1.8]`}
      onClick={handlers.onClick}
      onPointerDown={(e) => {
        stop();
        handlers.onPointerDown(e);
        delay.current = setTimeout(() => {
          repeat.current = setInterval(onDelete, REPEAT_EVERY_MS);
        }, REPEAT_AFTER_MS);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      // A long press must not open the browser's menu.
      onContextMenu={(e) => e.preventDefault()}
    >
      ⌫
    </button>
  );
}

export default function Keyboard(props: Props) {
  const { onLetter, onDelete, onSubmit } = props;

  const letters = (row: string) =>
    Array.from(row, (letter) => <LetterKey key={letter} letter={letter} onLetter={onLetter} />);

  return (
    <div className="flex w-full touch-manipulation flex-col gap-1.5" onMouseDown={(e) => e.preventDefault()}>
      <div className="flex gap-1">{letters(ROWS[0])}</div>
      <div className="flex gap-1 px-[5%]">{letters(ROWS[1])}</div>
      <div className="flex gap-1 px-[5%]">
        {letters(ROWS[2])}
        <DeleteKey onDelete={onDelete} />
      </div>
      <div className="flex gap-1">
        <button type="button" disabled={!props.canGiveUp} className={`${PLAIN} flex-[2] !text-sm leading-tight`} {...press(props.onGiveUp)}>
          Don&apos;t know
        </button>
        {/* No hover on touch screens, so the key itself names the next hint. */}
        <button type="button" disabled={!props.canHint} className={`${PLAIN} flex-[2] flex-col !text-sm leading-tight`} {...press(props.onHint)}>
          {props.hintLabel}
          <span className="text-[10px] font-normal text-neutral-400">{props.nextHint}</span>
        </button>
        <button type="button" aria-label="Space" className={`${PLAIN} flex-[3] !text-xs text-neutral-400`} {...press(() => onLetter(" "))}>
          space
        </button>
        <button type="button" disabled={!props.canSubmit} className={`${KEY} flex-[2.2] bg-amber-400 !text-sm font-semibold text-black`} {...press(onSubmit)}>
          {props.submitLabel}
        </button>
      </div>
    </div>
  );
}
