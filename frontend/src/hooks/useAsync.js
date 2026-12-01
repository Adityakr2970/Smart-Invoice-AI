import { useCallback, useEffect, useState } from 'react';
import { errMsg } from '../api/client.js';

// Runs an async function on mount / when deps change. Returns { data, loading, error, reload }.
export default function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    return fn()
      .then((data) => setState({ data, loading: false, error: '' }))
      .catch((e) => setState({ data: null, loading: false, error: errMsg(e) }));
  }, deps);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}
