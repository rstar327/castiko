import { Database } from './types';

// Define the types for our custom database functions
export interface DatabaseFunctions {
  // Keeping this interface for type consistency but we're not using these functions
}

// Extend the Supabase database types to include our functions
export interface ExtendedDatabase extends Database {
  public: {
    Functions: DatabaseFunctions;
  } & Database['public'];
}

// Helper function to safely call database functions
export const callDatabaseFunction = async <
  T extends keyof DatabaseFunctions
>(
  supabase: any,
  functionName: T,
  args: any
): Promise<{ data: any | null; error: any }> => {
  try {
    const result = await supabase.rpc(functionName, args);
    return result;
  } catch (error) {
    console.error(`Error calling database function ${functionName}:`, error);
    return { data: null, error };
  }
}; 