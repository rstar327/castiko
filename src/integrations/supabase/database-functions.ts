import { Database } from './types';

// Define the types for our custom database functions
export interface DatabaseFunctions {
  update_profile_social: {
    Args: {
      p_id: string;
      p_social: Record<string, any>;
    };
    Returns: boolean;
  };
  update_profile_field: {
    Args: {
      p_id: string;
      p_field: string;
      p_value: string;
    };
    Returns: boolean;
  };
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
  args: DatabaseFunctions[T]['Args']
): Promise<{ data: DatabaseFunctions[T]['Returns'] | null; error: any }> => {
  try {
    const result = await supabase.rpc(functionName, args);
    return result;
  } catch (error) {
    console.error(`Error calling database function ${functionName}:`, error);
    return { data: null, error };
  }
}; 