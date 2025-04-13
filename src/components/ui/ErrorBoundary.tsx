import React, { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
  key: number; // Add a key to force remounting
  suppressFallback: boolean; // Flag to suppress fallback UI for DOM-related errors
}

class ErrorBoundaryClass extends Component<Props, State> {
  private mountedRef: boolean = true;
  private errorResetTimeoutId: NodeJS.Timeout | null = null;

  constructor(props: Props) {
    super(props);
    this.state = { 
      hasError: false, 
      error: null,
      errorInfo: null,
      key: 0,
      suppressFallback: false
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    // For DOM-related errors (like removeChild), we want to suppress the fallback UI
    // These are usually transient and related to React's internal reconciliation
    if (
      error.message?.includes('removeChild') || 
      error.message?.includes('The node to be removed is') ||
      error.message?.includes('The parent node is') ||
      error.message?.includes('Failed to execute') ||
      error.message?.includes('Node')
    ) {
      console.log('DOM-related error detected, suppressing fallback UI');
      return { 
        hasError: true, 
        error, 
        suppressFallback: true 
      };
    }
    
    // For other errors, show the fallback UI
    return { 
      hasError: true, 
      error,
      suppressFallback: false
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    // Log the error for debugging
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    
    // Update state with error info for display
    this.setState({
      hasError: true,
      error: error,
      errorInfo: errorInfo,
      suppressFallback: this.state.suppressFallback
    });

    // For DOM-related errors, we need special handling to recover without showing error UI
    if (
      error.message?.includes('removeChild') || 
      error.message?.includes('The node to be removed is') ||
      error.message?.includes('Failed to execute')
    ) {
      console.log('Preventing cascading DOM errors');
      
      // Schedule a reset to recover from error state
      this.scheduleErrorReset();
    }
  }

  // Schedule error reset after a brief delay
  scheduleErrorReset = () => {
    // Clear any existing timeout
    if (this.errorResetTimeoutId) {
      clearTimeout(this.errorResetTimeoutId);
    }
    
    // Set a new timeout to reset the error state
    this.errorResetTimeoutId = setTimeout(() => {
      if (this.mountedRef) {
        this.resetError();
      }
    }, 50); // Very short delay to let React finish current reconciliation
  };

  // Reset error state completely
  resetError = () => {
    if (!this.mountedRef) return;
    
    this.setState(state => ({
      hasError: false,
      error: null,
      errorInfo: null,
      suppressFallback: false,
      key: state.key + 1 // Increment key to force remounting
    }));
  };

  // Clean up on unmount
  componentWillUnmount() {
    this.mountedRef = false;
    if (this.errorResetTimeoutId) {
      clearTimeout(this.errorResetTimeoutId);
    }
  }

  // This helps with safely unmounting components
  shouldComponentUpdate(nextProps: Props, nextState: State) {
    // If we're suppressing the fallback UI, we should still allow updates that reset the error state
    if (this.state.suppressFallback && nextState.suppressFallback && !nextState.hasError) {
      return true;
    }
    
    // If we're suppressing fallback UI due to DOM errors, prevent unnecessary updates
    if (this.state.suppressFallback && nextState.suppressFallback) {
      return false;
    }
    
    // Allow updates when children or error state changes
    return (
      nextProps.children !== this.props.children ||
      nextState.hasError !== this.state.hasError ||
      nextState.error !== this.state.error ||
      nextState.key !== this.state.key ||
      nextState.suppressFallback !== this.state.suppressFallback
    );
  }

  // Reset error state when children change
  componentDidUpdate(prevProps: Props) {
    if (prevProps.children !== this.props.children && this.state.hasError) {
      this.resetError();
    }
  }

  render(): ReactNode {
    const { hasError, error, errorInfo, suppressFallback, key } = this.state;
    
    // For DOM-related errors, we want to render the children again without showing an error UI
    if (hasError && suppressFallback) {
      return (
        <React.Fragment key={key}>
          {this.props.children}
        </React.Fragment>
      );
    }
    
    if (hasError) {
      // Render fallback UI with error details
      return this.props.fallback || (
        <div className="flex flex-col items-center justify-center min-h-[50vh] p-4 bg-gray-50 rounded-lg">
          <div className="max-w-md p-6 bg-white rounded-lg shadow-lg">
            <h2 className="mb-4 text-xl font-bold text-red-600">Something went wrong</h2>
            <p className="mb-4 text-gray-700">
              We've encountered an error. Please try again or refresh the page.
            </p>
            <div className="p-3 mb-4 text-xs bg-gray-100 rounded overflow-auto max-h-40">
              <p>{error?.toString()}</p>
              {errorInfo && (
                <details className="mt-2">
                  <summary className="cursor-pointer font-medium">Component Stack</summary>
                  <pre className="mt-2 whitespace-pre-wrap">
                    {errorInfo.componentStack}
                  </pre>
                </details>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={this.resetError}
                className="px-4 py-2 text-white bg-blue-600 rounded hover:bg-blue-700"
              >
                Try Again
              </button>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-white bg-gray-600 rounded hover:bg-gray-700"
              >
                Refresh Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Use a key to force remounting when the component recovers from an error
    // Wrap in a div with a key instead of directly using Fragment with a key
    // to avoid any potential issues with props like data-lov-id being passed to Fragment
    return (
      <div style={{ display: 'contents' }} key={key}>
        {this.props.children}
      </div>
    );
  }
}

// Create a functional component wrapper to use as JSX element
const ErrorBoundary = (props: Props) => {
  return <ErrorBoundaryClass {...props} />;
};

export default ErrorBoundary; 