import { useCallback, useEffect, useMemo, useState } from 'react';
import { feeService } from '../services/feeService';

export function useFeePeriods() {
  const [periods, setPeriods] = useState([]);

  const reloadPeriods = useCallback(async () => {
    try {
      const list = await feeService.listFeePeriods();
      const uniqueById = [];
      const seen = new Set();
      (list || []).forEach((item) => {
        if (item && !seen.has(item.id)) {
          seen.add(item.id);
          uniqueById.push(item);
        }
      });
      setPeriods(uniqueById);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    reloadPeriods();
    const handler = () => reloadPeriods();
    window.addEventListener('bluemoon:periods-changed', handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener('bluemoon:periods-changed', handler);
      window.removeEventListener('storage', handler);
    };
  }, [reloadPeriods]);

  const periodOptions = useMemo(() => {
    const months = [];
    const seen = new Set();
    periods.forEach((p) => {
      const val = p.name || p.month;
      if (val && !seen.has(val)) {
        seen.add(val);
        months.push(val);
      }
    });
    return months;
  }, [periods]);

  return { periods, periodOptions, reloadPeriods };
}
