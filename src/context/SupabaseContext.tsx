import { createContext, useContext } from "react";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

interface SupabaseContextType {
  supabase: SupabaseClient;
  isConfigError: boolean;
}

const SupabaseContext = createContext<SupabaseContextType | undefined>(undefined);

export function SupabaseProvider({ children }: { children: React.ReactNode }) {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  // Check for configuration issues
  const isConfigError = !supabaseUrl || 
                        !supabaseAnonKey || 
                        supabaseUrl.includes('your-project-id') || 
                        supabaseUrl.includes('project-id') ||
                        supabaseAnonKey.includes('your_supabase_anon_key');

  // Use demo mode if environment variables are not set
  const supabase = createClient(
    supabaseUrl || 'https://demo.supabase.co',
    supabaseAnonKey || 'demo-key'
  );

  // Log warning in development mode
  if (import.meta.env.DEV && isConfigError) {
    console.error(
      '❌ INVALID SUPABASE CONFIGURATION. Update your .env file with proper Supabase credentials.\n' +
      '   Example: VITE_SUPABASE_URL=https://your-actual-project-id.supabase.co'
    );
  }

  return (
    <SupabaseContext.Provider value={{ supabase, isConfigError }}>
      {isConfigError && import.meta.env.DEV && (
        <div className="fixed top-0 left-0 right-0 bg-red-100 text-red-800 p-4 text-center z-50">
          ⚠️ Supabase configuration error! Please update your .env file with proper Supabase credentials.
        </div>
      )}
      {children}
    </SupabaseContext.Provider>
  );
}

export function useSupabase() {
  const context = useContext(SupabaseContext);
  if (context === undefined) {
    throw new Error("useSupabase must be used within a SupabaseProvider");
  }
  return context;
} 