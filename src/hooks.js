import { useState, useCallback } from 'react';

export function useToast() {
  const [state, setState] = useState({ message: '', tick: 0 });
  const notify = useCallback((message) => setState((s) => ({ message, tick: s.tick + 1 })), []);
  return { ...state, notify };
}
