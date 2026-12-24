import { useState, useEffect } from 'react';
import { AppState } from 'react-native';
import { dateKey } from './model';

export function useToday() {
  const [today, setToday] = useState(() => dateKey(new Date()));
  useEffect(() => {
    let timer;
    function schedule() {
      clearTimeout(timer);
      const now = new Date();
      setToday(dateKey(now));
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(schedule, midnight.getTime() - now.getTime() + 50);
    }
    schedule();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') schedule();
      else clearTimeout(timer);
    });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, []);
  return today;
}
