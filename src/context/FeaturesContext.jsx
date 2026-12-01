import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api';
import { DEFAULT_FEATURES } from '../config/features';

const FeaturesContext = createContext(DEFAULT_FEATURES);

export function FeaturesProvider({ children }) {
  const [state, setState] = useState(DEFAULT_FEATURES);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/features')
      .then((res) => {
        setState({
          phase: res.data.phase,
          flags: res.data.flags,
          phaseFlags: res.data.phaseFlags || DEFAULT_FEATURES.phaseFlags,
        });
      })
      .catch(() => {
        setState(DEFAULT_FEATURES);
      })
      .finally(() => setLoading(false));
  }, []);

  const isEnabled = useCallback(
    (flag) => Boolean(state.flags?.[flag]),
    [state.flags]
  );

  const value = useMemo(
    () => ({
      ...state,
      loading,
      isEnabled,
    }),
    [state, loading, isEnabled]
  );

  return <FeaturesContext.Provider value={value}>{children}</FeaturesContext.Provider>;
}

export function useFeatures() {
  return useContext(FeaturesContext);
}

export function Feature({ flag, children, fallback = null }) {
  const { isEnabled } = useFeatures();
  if (!isEnabled(flag)) return fallback;
  return children;
}
