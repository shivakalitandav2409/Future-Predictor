import React, { createContext, useContext, useMemo, useState } from 'react';
import { calculateKundli } from '@astrology/index';
import type {
  AyanamshaType,
  BirthProfileInput,
  ChartResult,
  HouseSystemType,
} from '@shared/types';

const SESSION_KEY = 'astraveda_session_birth';
const REMEMBER_KEY = 'astraveda_remember_birth';

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  source?: 'workers_ai' | 'rule_based_fallback';
  model?: string;
  notice?: string;
}

interface BirthContextValue {
  profile: BirthProfileInput | null;
  ayanamsha: AyanamshaType;
  houseSystem: HouseSystemType;
  rememberOnDevice: boolean;
  chart: ChartResult | null;
  chatHistory: ChatMessageItem[];
  setProfile: (profile: BirthProfileInput, remember?: boolean) => void;
  setAyanamsha: (a: AyanamshaType) => void;
  setHouseSystem: (h: HouseSystemType) => void;
  setRememberOnDevice: (remember: boolean) => void;
  setChatHistory: React.Dispatch<React.SetStateAction<ChatMessageItem[]>>;
  clearAllData: () => void;
}

const BirthContext = createContext<BirthContextValue | null>(null);

function loadInitialProfile(): { profile: BirthProfileInput | null; remembered: boolean } {
  try {
    const rememberedRaw = localStorage.getItem(REMEMBER_KEY);
    if (rememberedRaw) {
      return { profile: JSON.parse(rememberedRaw), remembered: true };
    }
    const sessionRaw = sessionStorage.getItem(SESSION_KEY);
    if (sessionRaw) {
      return { profile: JSON.parse(sessionRaw), remembered: false };
    }
  } catch {
    // Ignore storage parse errors
  }
  return { profile: null, remembered: false };
}

export function BirthProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadInitialProfile(), []);
  const [profile, setProfileState] = useState<BirthProfileInput | null>(initial.profile);
  const [rememberOnDevice, setRememberState] = useState<boolean>(initial.remembered);
  const [ayanamsha, setAyanamsha] = useState<AyanamshaType>('lahiri');
  const [houseSystem, setHouseSystem] = useState<HouseSystemType>('whole_sign');
  const [chatHistory, setChatHistory] = useState<ChatMessageItem[]>([]);

  const chart = useMemo(() => {
    if (!profile) return null;
    return calculateKundli(profile, { ayanamsha, houseSystem });
  }, [profile, ayanamsha, houseSystem]);

  const setProfile = (next: BirthProfileInput, remember = rememberOnDevice) => {
    setProfileState(next);
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
      if (remember) {
        localStorage.setItem(REMEMBER_KEY, JSON.stringify(next));
      } else {
        localStorage.removeItem(REMEMBER_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  };

  const setRememberOnDevice = (remember: boolean) => {
    setRememberState(remember);
    try {
      if (remember && profile) {
        localStorage.setItem(REMEMBER_KEY, JSON.stringify(profile));
      } else {
        localStorage.removeItem(REMEMBER_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const clearAllData = () => {
    setProfileState(null);
    setRememberState(false);
    setChatHistory([]);
    try {
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(REMEMBER_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <BirthContext.Provider
      value={{
        profile,
        ayanamsha,
        houseSystem,
        rememberOnDevice,
        chart,
        chatHistory,
        setProfile,
        setAyanamsha,
        setHouseSystem,
        setRememberOnDevice,
        setChatHistory,
        clearAllData,
      }}
    >
      {children}
    </BirthContext.Provider>
  );
}

export function useBirth() {
  const ctx = useContext(BirthContext);
  if (!ctx) throw new Error('useBirth must be used inside BirthProvider');
  return ctx;
}
