/**
 * Blokken waar de zwevende WhatsApp-knop niet overheen mag liggen: formulieren, prijskaarten en
 * de laatste links van de pagina. Een blok meldt zich aan met `ref={keepFloatClear}` en meldt
 * zich af zodra het van de pagina verdwijnt. Zo klopt het ook na een klik naar een andere pagina
 * en bij blokken die pas later laden of openklappen.
 */
const blocks = new Set<Element>();
const listeners = new Set<() => void>();
const none: readonly Element[] = [];
let snapshot = none;

function changed() {
  snapshot = [...blocks];
  for (const listener of listeners) listener();
}

export function keepFloatClear(node: Element | null) {
  if (!node) return;
  blocks.add(node);
  changed();
  return () => {
    blocks.delete(node);
    changed();
  };
}

export function subscribeFloatClear(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getFloatClearBlocks = () => snapshot;
export const getFloatClearBlocksServer = () => none;
