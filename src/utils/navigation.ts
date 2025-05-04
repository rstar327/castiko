/**
 * Navigation utility functions for routing in the application
 */

/**
 * Safely navigate to a specific route, using a small delay if needed
 * This helps prevent issues with event propagation that can sometimes
 * cancel navigation
 * 
 * @param path The path to navigate to
 * @param navigate The navigate function from useNavigate()
 * @param delay Optional delay in milliseconds
 */
export const safeNavigate = (
  path: string,
  navigate: (path: string) => void,
  delay = 50
) => {
  console.log(`Safely navigating to ${path}...`);
  
  if (delay > 0) {
    setTimeout(() => {
      navigate(path);
    }, delay);
  } else {
    navigate(path);
  }
};

/**
 * Opens a new route using window.location instead of React Router
 * Use this as a fallback when React Router navigation doesn't work
 * 
 * @param path The path to navigate to
 */
export const forceNavigate = (path: string) => {
  console.log(`Force navigating to ${path} using window.location...`);
  window.location.href = path.startsWith('/') 
    ? path 
    : `/${path}`;
};

/**
 * Handles a navigation click event, preventing default behavior
 * and navigating to the specified path
 * 
 * @param e The click event
 * @param path The path to navigate to
 * @param navigate The navigate function from useNavigate()
 */
export const handleNavigationClick = (
  e: React.MouseEvent,
  path: string,
  navigate: (path: string) => void
) => {
  e.preventDefault();
  safeNavigate(path, navigate);
}; 