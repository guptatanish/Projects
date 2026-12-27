import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useRef,
  useEffect,
} from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../utils/cn';

const isCssColorValue = (value?: string) => {
  if (!value) return false;
  const trimmed = value.trim();
  return (
    trimmed.startsWith('#') ||
    trimmed.startsWith('rgb(') ||
    trimmed.startsWith('rgba(') ||
    trimmed.startsWith('hsl(') ||
    trimmed.startsWith('hsla(') ||
    trimmed.startsWith('oklch(')
  );
};

// --- Context & Types ---
type AccordionType = 'single' | 'multiple';
type AccordionVariant = 'default' | 'separated' | 'flush';

interface AccordionContextValue {
  type: AccordionType;
  variant: AccordionVariant;
  value: string[];
  onItemOpen: (itemValue: string) => void;
  onItemClose: (itemValue: string) => void;
  collapsible: boolean;
  isDark: boolean;
}

const AccordionContext = createContext<AccordionContextValue | undefined>(undefined);

const useAccordionContext = () => {
  const context = useContext(AccordionContext);
  if (!context) {
    throw new Error('Accordion components must be used within an <Accordion> provider');
  }
  return context;
};

interface AccordionItemContextValue {
  value: string;
  isOpen: boolean;
  isDisabled: boolean;
}

const AccordionItemContext = createContext<AccordionItemContextValue | undefined>(undefined);

const useAccordionItemContext = () => {
  const context = useContext(AccordionItemContext);
  if (!context) {
    throw new Error('AccordionItem components must be used within an <AccordionItem> provider');
  }
  return context;
};

// --- Root Component ---
const accordionVariants = cva('w-full min-w-0', {
  variants: {
    variant: {
      default: 'rounded-xl border overflow-hidden',
      separated: 'flex flex-col gap-3',
      flush: 'divide-y',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export interface AccordionProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'value' | 'defaultValue' | 'onChange'> {
  type?: AccordionType;
  variant?: AccordionVariant;
  value?: string | string[];
  defaultValue?: string | string[];
  onValueChange?: (value: any) => void;
  collapsible?: boolean;
}

export const Accordion = React.forwardRef<HTMLDivElement, AccordionProps>(
  (
    {
      className,
      type = 'single',
      variant = 'default',
      value: controlledValue,
      defaultValue,
      onValueChange,
      collapsible = false,
      style,
      children,
      ...props
    },
    ref
  ) => {
    const rootRef = useRef<HTMLDivElement | null>(null);
    const [isDark, setIsDark] = useState(false);

    useEffect(() => {
      const checkDark = () => {
        const el = rootRef.current;
        if (!el) return;
        setIsDark(Boolean(el.closest('.dark')));
      };
      checkDark();

      const el = rootRef.current;
      if (!el || typeof MutationObserver === 'undefined') return;
      const observer = new MutationObserver(checkDark);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      const darkAncestor = el.closest('.dark');
      if (darkAncestor && darkAncestor !== document.documentElement) {
        observer.observe(darkAncestor, { attributes: true, attributeFilter: ['class'] });
      }
      return () => observer.disconnect();
    }, []);

    const toArray = (val?: string | string[]) => (Array.isArray(val) ? val : val ? [val] : []);

    const [uncontrolledValue, setUncontrolledValue] = useState<string[]>(toArray(defaultValue));
    const isControlled = controlledValue !== undefined;
    const activeValues = isControlled ? toArray(controlledValue) : uncontrolledValue;

    const handleItemOpen = useCallback(
      (itemValue: string) => {
        const newValues = type === 'single' ? [itemValue] : [...activeValues, itemValue];
        if (!isControlled) setUncontrolledValue(newValues);
        onValueChange?.(type === 'single' ? newValues[0] : newValues);
      },
      [type, activeValues, isControlled, onValueChange]
    );

    const handleItemClose = useCallback(
      (itemValue: string) => {
        if (type === 'single' && !collapsible) return;
        const newValues = activeValues.filter((v) => v !== itemValue);
        if (!isControlled) setUncontrolledValue(newValues);
        onValueChange?.(
          type === 'single' ? (newValues.length ? newValues[0] : undefined) : newValues
        );
      },
      [type, collapsible, activeValues, isControlled, onValueChange]
    );

    const contextValue = useMemo(
      () => ({
        type,
        variant,
        value: activeValues,
        onItemOpen: handleItemOpen,
        onItemClose: handleItemClose,
        collapsible,
        isDark,
      }),
      [type, variant, activeValues, handleItemOpen, handleItemClose, collapsible, isDark]
    );

    const rootSurfaceStyle: React.CSSProperties =
      variant === 'default'
        ? {
            backgroundColor: isDark ? '#111113' : '#ffffff',
            borderColor: isDark ? '#27272a' : '#e4e4e7',
            boxShadow: isDark
              ? '0 4px 20px -4px rgba(0, 0, 0, 0.45), inset 0 1px 0 0 rgba(255, 255, 255, 0.04)'
              : '0 4px 16px -4px rgba(15, 23, 42, 0.07), 0 1px 3px 0 rgba(15, 23, 42, 0.04)',
          }
        : variant === 'flush'
          ? {
              borderColor: isDark ? '#27272a' : '#e4e4e7',
            }
          : {};

    return (
      <AccordionContext.Provider value={contextValue}>
        <div
          ref={(node) => {
            rootRef.current = node;
            if (typeof ref === 'function') {
              ref(node);
            } else if (ref) {
              (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
            }
          }}
          data-accordion-root=""
          style={{ ...rootSurfaceStyle, ...style }}
          className={cn(accordionVariants({ variant }), className)}
          {...props}
        >
          {children}
        </div>
      </AccordionContext.Provider>
    );
  }
);
Accordion.displayName = 'Accordion';

// --- Accordion Item ---
const itemVariants = cva('transition-all duration-200', {
  variants: {
    variant: {
      default: 'border-b last:border-b-0',
      separated: 'rounded-xl border overflow-hidden',
      flush: 'border-b last:border-b-0',
    },
  },
});

export interface AccordionItemProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
  disabled?: boolean;
}

export const AccordionItem = React.forwardRef<HTMLDivElement, AccordionItemProps>(
  ({ className, value, disabled = false, style, children, ...props }, ref) => {
    const { value: activeValues, variant, isDark } = useAccordionContext();
    const isOpen = activeValues.includes(value);
    const [isItemHovered, setIsItemHovered] = useState(false);

    const contextValue = useMemo(
      () => ({ value, isOpen, isDisabled: disabled }),
      [value, isOpen, disabled]
    );

    const borderHex = isDark
      ? variant === 'separated' && (isOpen || isItemHovered)
        ? '#3f3f46'
        : '#27272a'
      : variant === 'separated' && (isOpen || isItemHovered)
        ? '#a1a1aa'
        : '#e4e4e7';

    const itemSurfaceStyle: React.CSSProperties =
      variant === 'separated'
        ? {
            backgroundColor: isDark ? '#111113' : '#ffffff',
            borderColor: borderHex,
            boxShadow: isOpen
              ? isDark
                ? '0 8px 24px -6px rgba(0, 0, 0, 0.55), inset 0 1px 0 0 rgba(255, 255, 255, 0.05)'
                : '0 8px 20px -6px rgba(15, 23, 42, 0.1), 0 2px 4px -2px rgba(15, 23, 42, 0.05)'
              : isDark
                ? '0 1px 2px 0 rgba(0, 0, 0, 0.35)'
                : '0 1px 2px 0 rgba(15, 23, 42, 0.04)',
          }
        : {
            borderBottomColor: borderHex,
          };

    return (
      <AccordionItemContext.Provider value={contextValue}>
        <div
          ref={ref}
          data-state={isOpen ? 'open' : 'closed'}
          data-disabled={disabled ? '' : undefined}
          onMouseEnter={() => !disabled && setIsItemHovered(true)}
          onMouseLeave={() => setIsItemHovered(false)}
          style={{ ...itemSurfaceStyle, ...style }}
          className={cn(
            itemVariants({ variant }),
            disabled && 'opacity-45 pointer-events-none select-none',
            className
          )}
          {...props}
        >
          {children}
        </div>
      </AccordionItemContext.Provider>
    );
  }
);
AccordionItem.displayName = 'AccordionItem';

// --- Accordion Trigger ---
export interface AccordionTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  hideIcon?: boolean;
  icon?: React.ReactNode;
  leadingIcon?: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  triggerBg?: string;
}

export const AccordionTrigger = React.forwardRef<HTMLButtonElement, AccordionTriggerProps>(
  (
    {
      className,
      hideIcon = false,
      icon,
      leadingIcon,
      subtitle,
      badge,
      triggerBg,
      style,
      onKeyDown,
      children,
      ...props
    },
    ref
  ) => {
    const { onItemOpen, onItemClose, variant, isDark } = useAccordionContext();
    const { value, isOpen, isDisabled } = useAccordionItemContext();
    const [isHovered, setIsHovered] = useState(false);

    const isCustomCssBg = isCssColorValue(triggerBg);
    const hasCustomTailwindBg = Boolean(triggerBg && !isCustomCssBg);
    const useDarkHover = !isCustomCssBg && !hasCustomTailwindBg && isHovered;

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      onKeyDown?.(e);
      if (e.defaultPrevented) return;

      const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
      if (!keys.includes(e.key)) return;

      const root = e.currentTarget.closest('[data-accordion-root]');
      if (!root) return;

      const triggers = Array.from(
        root.querySelectorAll<HTMLButtonElement>('[data-accordion-trigger]:not(:disabled)')
      );
      const currentIdx = triggers.indexOf(e.currentTarget);
      if (currentIdx === -1 || triggers.length === 0) return;

      e.preventDefault();
      let nextIdx = currentIdx;
      if (e.key === 'ArrowDown') nextIdx = (currentIdx + 1) % triggers.length;
      else if (e.key === 'ArrowUp') nextIdx = (currentIdx - 1 + triggers.length) % triggers.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = triggers.length - 1;

      triggers[nextIdx]?.focus();
    };

    const defaultBg = useDarkHover
      ? isDark
        ? '#27272a'
        : '#18181b'
      : variant === 'flush'
        ? 'transparent'
        : isOpen
          ? isDark
            ? '#16161a'
            : '#ffffff'
          : 'transparent';

    const defaultTextColor = useDarkHover
      ? '#ffffff'
      : isDark
        ? '#fafafa'
        : '#09090b';

    const subtitleColor = useDarkHover
      ? '#a1a1aa'
      : isDark
        ? '#a1a1aa'
        : '#71717a';

    const customStyle: React.CSSProperties = {
      padding: variant === 'flush' ? '16px 8px' : '16px 20px',
      borderRadius: variant === 'flush' && useDarkHover ? '8px' : undefined,
      ...(isCustomCssBg
        ? { backgroundColor: triggerBg }
        : !hasCustomTailwindBg
          ? {
              backgroundColor: defaultBg,
              color: defaultTextColor,
            }
          : {}),
      ...style,
    };

    const chevronPillStyle: React.CSSProperties = {
      width: '28px',
      height: '28px',
      backgroundColor: useDarkHover
        ? isDark
          ? '#3f3f46'
          : '#27272a'
        : isOpen
          ? isDark
            ? '#27272a'
            : '#f1f5f9'
          : 'transparent',
      color: useDarkHover
        ? '#ffffff'
        : isOpen
          ? isDark
            ? '#fafafa'
            : '#09090b'
          : isDark
            ? '#a1a1aa'
            : '#71717a',
      transition: 'background-color 180ms ease, color 180ms ease',
    };

    const leadingIconStyle: React.CSSProperties = {
      backgroundColor: useDarkHover
        ? isDark
          ? '#3f3f46'
          : '#27272a'
        : isDark
          ? '#1c1c21'
          : '#f4f4f5',
      borderColor: useDarkHover
        ? isDark
          ? '#52525b'
          : '#3f3f46'
        : isDark
          ? '#27272a'
          : '#e4e4e7',
      color: useDarkHover
        ? '#ffffff'
        : isOpen
          ? isDark
            ? '#fafafa'
            : '#09090b'
          : isDark
            ? '#a1a1aa'
            : '#52525b',
    };

    return (
      <h3 className="flex m-0">
        <button
          ref={ref}
          type="button"
          data-accordion-trigger=""
          aria-expanded={isOpen}
          aria-controls={`accordion-content-${value}`}
          id={`accordion-trigger-${value}`}
          disabled={isDisabled}
          onMouseEnter={() => !isDisabled && setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onClick={() => (isOpen ? onItemClose(value) : onItemOpen(value))}
          onKeyDown={handleKeyDown}
          style={customStyle}
          className={cn(
            'group flex flex-1 items-center justify-between gap-4 text-left transition-colors duration-150 cursor-pointer border-0 outline-none',
            'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-500',
            hasCustomTailwindBg && triggerBg,
            className
          )}
          {...props}
        >
          <span className="flex items-center gap-3.5 min-w-0 flex-1">
            {leadingIcon && (
              <span
                style={leadingIconStyle}
                className="shrink-0 w-9 h-9 rounded-lg border inline-flex items-center justify-center transition-colors duration-150"
              >
                {leadingIcon}
              </span>
            )}
            <span className="flex flex-col min-w-0 flex-1 gap-0.5">
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="text-[15px] font-medium tracking-[-0.01em] leading-snug truncate">
                  {children}
                </span>
                {badge && <span className="shrink-0">{badge}</span>}
              </span>
              {subtitle && (
                <span
                  style={{ color: subtitleColor }}
                  className="text-xs font-normal leading-relaxed truncate transition-colors duration-150"
                >
                  {subtitle}
                </span>
              )}
            </span>
          </span>

          {!hideIcon && (
            <span
              style={chevronPillStyle}
              className="shrink-0 rounded-full inline-flex items-center justify-center"
            >
              <span
                style={{
                  display: 'inline-flex',
                  transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {icon ? (
                  icon
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                )}
              </span>
            </span>
          )}
        </button>
      </h3>
    );
  }
);
AccordionTrigger.displayName = 'AccordionTrigger';

// --- Accordion Content ---
export interface AccordionContentProps extends React.HTMLAttributes<HTMLDivElement> {
  contentBg?: string;
}

export const AccordionContent = React.forwardRef<HTMLDivElement, AccordionContentProps>(
  ({ className, contentBg, style, children, ...props }, ref) => {
    const { isDark, variant } = useAccordionContext();
    const { isOpen, value } = useAccordionItemContext();
    const isCustomCssBg = isCssColorValue(contentBg);
    const hasCustomTailwindBg = Boolean(contentBg && !isCustomCssBg);

    const innerStyle: React.CSSProperties = {
      padding: variant === 'flush' ? '8px 8px 22px 8px' : '16px 20px 24px 20px',
      borderTop:
        variant === 'flush'
          ? undefined
          : `1px solid ${isDark ? '#27272a' : '#f1f5f9'}`,
      ...(isCustomCssBg
        ? { backgroundColor: contentBg }
        : !hasCustomTailwindBg
          ? {
              backgroundColor:
                variant === 'flush' ? 'transparent' : isDark ? '#141418' : '#f8fafc',
              color: isDark ? '#a1a1aa' : '#52525b',
            }
          : {}),
      opacity: isOpen ? 1 : 0,
      transform: isOpen ? 'translateY(0)' : 'translateY(-4px)',
      transition: 'opacity 220ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
    };

    return (
      <div
        ref={ref}
        id={`accordion-content-${value}`}
        role="region"
        aria-labelledby={`accordion-trigger-${value}`}
        data-state={isOpen ? 'open' : 'closed'}
        style={{
          display: 'grid',
          gridTemplateRows: isOpen ? '1fr' : '0fr',
          transition: 'grid-template-rows 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          ...style,
        }}
        {...props}
      >
        <div className="overflow-hidden min-h-0">
          <div
            style={innerStyle}
            className={cn(
              'text-sm leading-relaxed',
              hasCustomTailwindBg && contentBg,
              className
            )}
          >
            {children}
          </div>
        </div>
      </div>
    );
  }
);
AccordionContent.displayName = 'AccordionContent';
