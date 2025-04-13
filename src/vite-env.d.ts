/// <reference types="vite/client" />

// Fix for the import_react3 issue
declare module 'react' {
  // Ensure jsx runtime exports are available
  export * from 'react/jsx-runtime';
  
  // Add standard React exports
  export const useState: any;
  export const useEffect: any;
  export const useRef: any;
  export const useContext: any;
  export const createContext: any;
  export const useCallback: any;
  export const useMemo: any;
  export const useReducer: any;
  export const useLayoutEffect: any;
  
  // React component types
  export const Fragment: any;
  export const Suspense: any;
  export const lazy: any;
  export const memo: any;
  export const forwardRef: any;
  
  // Add React.Component explicitly
  export class Component<P = {}, S = {}> {
    constructor(props: P);
    props: Readonly<P>;
    state: S;
    setState(state: S | ((prevState: S, props: P) => S)): void;
    forceUpdate(): void;
    render(): React.ReactNode;
  }
  
  // React types
  export type ReactNode = any;
  export type ReactElement = any;
  export type FC<P = {}> = (props: P) => ReactElement | null;
}

// Add react-router-dom declarations
declare module 'react-router-dom' {
  export const BrowserRouter: any;
  export const Routes: any;
  export const Route: any;
  export const Navigate: any;
  export const useNavigate: any;
  export const useLocation: any;
  export const Link: any;
  export const Outlet: any;
  export const useParams: any;
}

declare module '@emotion/react' {
  export const CacheProvider: any;
  export const ThemeProvider: any;
  export const css: any;
  export default CacheProvider;
}

declare module '@emotion/styled' {
  export default function styled(tag: any): any;
}

// Fix for MUI DatePicker
declare module '@mui/x-date-pickers/DatePicker' {
  export const DatePicker: any;
  export default DatePicker;
}

// Add dayjs declaration
declare module 'dayjs' {
  const dayjs: any;
  export default dayjs;
}
