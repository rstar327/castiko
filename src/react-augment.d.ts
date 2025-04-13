// This file extends React types to support specific functions/properties needed by components
import 'react';

declare module 'react' {
  // Add missing element reference types
  export type ElementRef<T> = T extends React.RefForwardingComponent<infer R, any>
    ? R
    : T extends new (...args: any) => { current: infer C }
    ? C
    : T extends keyof JSX.IntrinsicElements
    ? JSX.IntrinsicElements[T] extends React.DetailedHTMLProps<React.HTMLAttributes<infer R>, any>
      ? R
      : never
    : never;
    
  // Add types for component props without ref
  export type ComponentPropsWithoutRef<T> = T extends React.ComponentType<infer P>
    ? P extends { ref?: infer R }
      ? Omit<P, 'ref'>
      : P
    : T extends keyof JSX.IntrinsicElements
    ? JSX.IntrinsicElements[T] extends React.DetailedHTMLProps<React.HTMLAttributes<any>, any>
      ? Omit<JSX.IntrinsicElements[T], 'ref'>
      : never
    : never;
  
  // Add types for component props
  export type ComponentProps<T extends keyof JSX.IntrinsicElements | React.JSXElementConstructor<any>> = 
    T extends React.JSXElementConstructor<infer P> ? P : 
    T extends keyof JSX.IntrinsicElements ? JSX.IntrinsicElements[T] : never;
  
  // Add HTML attributes types
  export type HTMLAttributes<T> = React.DetailedHTMLProps<React.HTMLAttributes<T>, T>;
  export type ButtonHTMLAttributes<T> = React.DetailedHTMLProps<React.ButtonHTMLAttributes<T>, T>;
  export type TextareaHTMLAttributes<T> = React.DetailedHTMLProps<React.TextareaHTMLAttributes<T>, T>;
  export type ThHTMLAttributes<T> = React.DetailedHTMLProps<React.ThHTMLAttributes<T>, T>;
  export type TdHTMLAttributes<T> = React.DetailedHTMLProps<React.TdHTMLAttributes<T>, T>;
  
  // Add SVG props
  export type SVGProps<T> = React.SVGAttributes<T>;
  
  // Add RefObject type
  export type RefObject<T> = { current: T | null };
  
  // Add event types
  export interface ChangeEvent<T = Element> extends React.SyntheticEvent<T> {
    target: EventTarget & T;
  }
  
  export interface DragEvent<T = Element> extends React.MouseEvent<T> {
    dataTransfer: DataTransfer;
  }
  
  export interface MouseEvent<T = Element> extends React.SyntheticEvent<T> {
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
  
  export interface FormEvent<T = Element> extends React.SyntheticEvent<T> {}
  
  export interface KeyboardEvent<T = Element> extends React.SyntheticEvent<T> {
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
} 