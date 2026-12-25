/** Runs `read` at most once a frame while the page scrolls. Answers a function that stops it. */
export function onScrollFrame(read: () => void): () => void {
  let request = 0;
  const onScroll = () => {
    if (request) return;
    request = requestAnimationFrame(() => {
      request = 0;
      read();
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    window.removeEventListener("scroll", onScroll);
    cancelAnimationFrame(request);
  };
}
