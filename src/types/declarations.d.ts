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
  
  // Additional missing React types
  interface ReactElement<P = any, T extends string | JSXElementConstructor<any> = string | JSXElementConstructor<any>> {
    type: T;
    props: P;
    key: Key | null;
  }
  
  type ComponentProps<T extends keyof JSX.IntrinsicElements | JSXElementConstructor<any>> = 
    T extends JSXElementConstructor<infer P> ? P : 
    T extends keyof JSX.IntrinsicElements ? JSX.IntrinsicElements[T] : never;
  
  type HTMLAttributes<T> = DetailedHTMLProps<React.HTMLAttributes<T>, T>;
  type ButtonHTMLAttributes<T> = DetailedHTMLProps<React.ButtonHTMLAttributes<T>, T>;
  type TextareaHTMLAttributes<T> = DetailedHTMLProps<React.TextareaHTMLAttributes<T>, T>;
  type ThHTMLAttributes<T> = DetailedHTMLProps<React.ThHTMLAttributes<T>, T>;
  type TdHTMLAttributes<T> = DetailedHTMLProps<React.TdHTMLAttributes<T>, T>;
  
  interface CSSProperties extends CSS.Properties<string | number> {}
  
  interface ChangeEvent<T = Element> extends SyntheticEvent<T> {
    target: EventTarget & T;
  }
  
  interface DragEvent<T = Element> extends MouseEvent<T> {
    dataTransfer: DataTransfer;
  }
  
  interface MouseEvent<T = Element> extends SyntheticEvent<T> {
    altKey: boolean;
    button: number;
    buttons: number;
    clientX: number;
    clientY: number;
    ctrlKey: boolean;
    metaKey: boolean;
    movementX: number;
    movementY: number;
    pageX: number;
    pageY: number;
    relatedTarget: EventTarget | null;
    screenX: number;
    screenY: number;
    shiftKey: boolean;
  }
  
  interface FormEvent<T = Element> extends SyntheticEvent<T> {}
  
  interface KeyboardEvent<T = Element> extends SyntheticEvent<T> {
    altKey: boolean;
    charCode: number;
    ctrlKey: boolean;
    key: string;
    keyCode: number;
    locale: string;
    location: number;
    metaKey: boolean;
    repeat: boolean;
    shiftKey: boolean;
    which: number;
  }
  
  interface SyntheticEvent<T = Element, E = Event> {
    bubbles: boolean;
    cancelable: boolean;
    currentTarget: EventTarget & T;
    defaultPrevented: boolean;
    eventPhase: number;
    isTrusted: boolean;
    nativeEvent: E;
    preventDefault(): void;
    stopPropagation(): void;
    target: EventTarget & T;
    timeStamp: number;
    type: string;
  }
  
  interface SVGProps<T> extends SVGAttributes<T> {}
  interface SVGAttributes<T> extends HTMLAttributes<T> {}
  
  type RefObject<T> = { current: T | null };
  
  // Add useId for newer React features
  function useId(): string;
  
  // Adding StrictMode for main.tsx
  const StrictMode: React.FC<{children: React.ReactNode}>;
  
  // Create missing factory methods
  function createElement(type: any, props?: any, ...children: any[]): any;
  function cloneElement(element: any, props?: any, ...children: any[]): any;
  function isValidElement(object: any): boolean;
  function createFactory(type: any): any;
} 

// Create a merged type for certain files that expect React namespaces
declare module "react" {
  export = React;
} 