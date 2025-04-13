declare module 'react/jsx-runtime';
declare module 'react/jsx-dev-runtime';

// Fix for missing React types
declare namespace React {
  interface ErrorInfo {
    componentStack: string;
  }
  
  type ElementRef<T> = T extends React.RefForwardingComponent<infer R, any>
    ? R
    : T extends new (...args: any) => { current: infer C }
    ? C
    : T extends keyof JSX.IntrinsicElements
    ? JSX.IntrinsicElements[T] extends React.DetailedHTMLProps<React.HTMLAttributes<infer R>, any>
      ? R
      : never
    : never;
    
  type ComponentPropsWithoutRef<T> = T extends React.ComponentType<infer P>
    ? P extends { ref?: infer R }
      ? Omit<P, 'ref'>
      : P
    : T extends keyof JSX.IntrinsicElements
    ? JSX.IntrinsicElements[T] extends React.DetailedHTMLProps<React.HTMLAttributes<any>, any>
      ? Omit<JSX.IntrinsicElements[T], 'ref'>
      : never
    : never;
} 