interface StreamTextBufferOptions {
  onChunk: (content: string) => void;
  interval?: number;
  charactersPerTick?: number;
}

export function createStreamTextBuffer({
  onChunk,
  interval = 25,
  charactersPerTick = 3,
}: StreamTextBufferOptions) {
  let buffer = "";
  let timer: ReturnType<typeof setInterval> | null = null;
  let stopped = false;

  let resolveDrain: (() => void) | null = null;

  const clearTimer = () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };

  const finishDrain = () => {
    resolveDrain?.();
    resolveDrain = null;
  };

  const tick = () => {
    if (stopped || !buffer.length) {
      clearTimer();
      finishDrain();
      return;
    }

    const size = Math.max(charactersPerTick, Math.ceil(buffer.length / 60));

    const characters = Array.from(buffer);
    const chunk = characters.slice(0, size).join("");

    buffer = characters.slice(size).join("");

    onChunk(chunk);

    if (!buffer.length) {
      clearTimer();
      finishDrain();
    }
  };

  const push = (content: string) => {
    if (stopped || !content) return;

    buffer += content;

    if (timer === null) {
      timer = setInterval(tick, interval);
    }
  };

  const drain = (): Promise<void> => {
    if (stopped || !buffer.length) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      resolveDrain = resolve;
    });
  };

  const stop = () => {
    stopped = true;
    buffer = "";

    clearTimer();
    finishDrain();
  };

  return {
    push,
    drain,
    stop,
  };
}
