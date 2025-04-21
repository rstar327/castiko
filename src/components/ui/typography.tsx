import * as React from "react";
import { cn } from "@/lib/utils";

interface TypographyProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
  as?: React.ElementType;
}

const Heading = {
  h1: React.forwardRef<HTMLHeadingElement, TypographyProps>(
    ({ className, children, as: Component = "h1", ...props }, ref) => (
      <Component
        ref={ref}
        className={cn(
          "scroll-m-20 text-4xl font-bold tracking-tight font-vollkorn lg:text-5xl",
          className
        )}
        {...props}
      >
        {children}
      </Component>
    )
  ),
  h2: React.forwardRef<HTMLHeadingElement, TypographyProps>(
    ({ className, children, as: Component = "h2", ...props }, ref) => (
      <Component
        ref={ref}
        className={cn(
          "scroll-m-20 text-3xl font-semibold tracking-tight font-vollkorn transition-colors",
          className
        )}
        {...props}
      >
        {children}
      </Component>
    )
  ),
  h3: React.forwardRef<HTMLHeadingElement, TypographyProps>(
    ({ className, children, as: Component = "h3", ...props }, ref) => (
      <Component
        ref={ref}
        className={cn(
          "scroll-m-20 text-2xl font-semibold tracking-tight font-vollkorn",
          className
        )}
        {...props}
      >
        {children}
      </Component>
    )
  ),
  h4: React.forwardRef<HTMLHeadingElement, TypographyProps>(
    ({ className, children, as: Component = "h4", ...props }, ref) => (
      <Component
        ref={ref}
        className={cn(
          "scroll-m-20 text-xl font-semibold tracking-tight font-vollkorn",
          className
        )}
        {...props}
      >
        {children}
      </Component>
    )
  ),
};

const Text = {
  lead: React.forwardRef<HTMLParagraphElement, TypographyProps>(
    ({ className, children, as: Component = "p", ...props }, ref) => (
      <Component
        ref={ref}
        className={cn(
          "text-xl text-muted-foreground font-catamaran",
          className
        )}
        {...props}
      >
        {children}
      </Component>
    )
  ),
  large: React.forwardRef<HTMLParagraphElement, TypographyProps>(
    ({ className, children, as: Component = "p", ...props }, ref) => (
      <Component
        ref={ref}
        className={cn("text-lg font-semibold font-catamaran", className)}
        {...props}
      >
        {children}
      </Component>
    )
  ),
  default: React.forwardRef<HTMLParagraphElement, TypographyProps>(
    ({ className, children, as: Component = "p", ...props }, ref) => (
      <Component
        ref={ref}
        className={cn("leading-7 font-catamaran", className)}
        {...props}
      >
        {children}
      </Component>
    )
  ),
  small: React.forwardRef<HTMLParagraphElement, TypographyProps>(
    ({ className, children, as: Component = "small", ...props }, ref) => (
      <Component
        ref={ref}
        className={cn("text-sm font-medium leading-none font-catamaran", className)}
        {...props}
      >
        {children}
      </Component>
    )
  ),
  muted: React.forwardRef<HTMLParagraphElement, TypographyProps>(
    ({ className, children, as: Component = "p", ...props }, ref) => (
      <Component
        ref={ref}
        className={cn("text-sm text-muted-foreground font-catamaran", className)}
        {...props}
      >
        {children}
      </Component>
    )
  ),
};

// Add display names
Heading.h1.displayName = "Heading.h1";
Heading.h2.displayName = "Heading.h2";
Heading.h3.displayName = "Heading.h3";
Heading.h4.displayName = "Heading.h4";

Text.lead.displayName = "Text.lead";
Text.large.displayName = "Text.large";
Text.default.displayName = "Text.default";
Text.small.displayName = "Text.small";
Text.muted.displayName = "Text.muted";

export { Heading, Text }; 