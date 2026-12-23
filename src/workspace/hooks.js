import { useState, useCallback, useEffect } from 'react';
import { dateKey } from './model';

export function useToday() {
  const [today, setToday] = useState(() => dateKey(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setToday(dateKey(new Date())), 30000);
    return () => clearInterval(timer);
  }, []);
  return today;
}

export function useToast() {
  const [state, setState] = useState({ message: '', tick: 0 });
  const notify = useCallback((message) => setState((s) => ({ message, tick: s.tick + 1 })), []);
  return { ...state, notify };
}
