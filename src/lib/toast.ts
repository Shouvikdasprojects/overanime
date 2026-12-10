export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'default' | 'cyan' | 'success';
}

type Listener = (toast: ToastMessage) => void;
const listeners = new Set<Listener>();
let nextId = 1;

export function showToast(text: string, tone: ToastMessage['tone'] = 'default') {
  const msg: ToastMessage = { id: nextId++, text, tone };
  listeners.forEach((fn) => fn(msg));
}

export function subscribeToast(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
