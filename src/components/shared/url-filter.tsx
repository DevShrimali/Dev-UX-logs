"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search, SlidersHorizontal, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface SearchProps {
  paramName?: string;
  placeholder?: string;
  className?: string;
}

export function UrlSearchFilter({
  paramName = "q",
  placeholder = "Search…",
  className,
}: SearchProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const initialValue = searchParams.get(paramName) ?? "";
  const [value, setValue] = useState(initialValue);

  // Keep a ref so the debounce timer can read the latest searchParams
  // without it being a reactive dependency (which would cause an infinite loop).
  const searchParamsRef = useRef(searchParams);
  useEffect(() => {
    searchParamsRef.current = searchParams;
  });

  // Sync local state when the URL changes externally (e.g. browser back/forward).
  // We read from the ref here so this effect only re-runs when paramName changes.
  useEffect(() => {
    setValue(searchParamsRef.current.get(paramName) ?? "");
  }, [paramName]);

  // Debounced navigation — depends only on user-typed value, not searchParams.
  useEffect(() => {
    const timer = setTimeout(() => {
      const sp = searchParamsRef.current;
      if (value === (sp.get(paramName) ?? "")) return;

      const params = new URLSearchParams(sp.toString());
      if (value) {
        params.set(paramName, value);
      } else {
        params.delete(paramName);
      }

      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`);
      });
    }, 350);

    return () => clearTimeout(timer);
  }, [value, paramName, pathname, router]);

  return (
    <div className={`relative flex-1 min-w-[200px] max-w-sm ${className}`}>
      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className="pl-8 h-9 pr-8"
      />
      {isPending && (
        <Loader2 className="absolute right-2.5 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
      )}
    </div>
  );
}

interface SelectProps {
  paramName: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  placeholder?: string;
  className?: string;
  showIcon?: boolean;
}

export function UrlSelectFilter({
  paramName,
  options,
  defaultValue = "ALL",
  placeholder,
  className,
  showIcon = false,
}: SelectProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const currentValue = searchParams.get(paramName) || defaultValue;

  const handleValueChange = (val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (val === "ALL" || !val) {
      params.delete(paramName);
    } else {
      params.set(paramName, val);
    }
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  return (
    <div className="relative inline-flex items-center">
      <Select value={currentValue} onValueChange={handleValueChange}>
        <SelectTrigger className={`h-9 min-w-[120px] ${className}`}>
          {showIcon && <SlidersHorizontal className="h-3.5 w-3.5 mr-1.5 text-muted-foreground shrink-0" />}
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isPending && (
        <div className="absolute -right-6 flex items-center justify-center h-full w-4">
          <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
        </div>
      )}
    </div>
  );
}
