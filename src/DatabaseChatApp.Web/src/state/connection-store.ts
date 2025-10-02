import { create } from "zustand";

interface ConnectionState {
  connectionString: string;
  setConnectionString: (value: string) => void;
}

export const useConnectionStore = create<ConnectionState>((set) => ({
  connectionString: "",
  setConnectionString: (value) => set({ connectionString: value })
}));
