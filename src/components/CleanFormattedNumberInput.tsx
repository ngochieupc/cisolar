import React, { useState, useEffect, useRef } from "react";

interface CleanFormattedNumberInputProps {
  value: number;
  onChange: (val: number) => void;
  className?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  allowDecimals?: boolean;
  disabled?: boolean;
}

export const CleanFormattedNumberInput: React.FC<CleanFormattedNumberInputProps> = ({
  value,
  onChange,
  className = "inp",
  placeholder = "",
  min,
  max,
  allowDecimals = false,
  disabled = false,
}) => {
  const [typedValue, setTypedValue] = useState<string>("");
  const isFocusedRef = useRef<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const formatToStr = (num: number): string => {
    if (num === null || num === undefined || isNaN(num)) return "";
    return num.toLocaleString("vi-VN", {
      maximumFractionDigits: allowDecimals ? 4 : 0,
    });
  };

  const parseNumber = (str: string): number => {
    if (!str || str === "-" || str === ",") return 0;
    const cleaned = str.replace(/\./g, "").replace(/,/g, ".");
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : parsed;
  };

  const formatLiveString = (rawInput: string): { formatted: string; numeric: number } => {
    if (!allowDecimals) {
      const isNegative = rawInput.startsWith("-");
      const digitsOnly = rawInput.replace(/[^0-9]/g, "");
      if (!digitsOnly) {
        return { formatted: isNegative ? "-" : "", numeric: 0 };
      }
      const num = parseInt(digitsOnly, 10) * (isNegative ? -1 : 1);
      return {
        formatted: num.toLocaleString("vi-VN"),
        numeric: num,
      };
    }

    // Decimal mode: format integer part with dots, keep comma decimal part intact
    let sanitized = rawInput.replace(/[^0-9.,-]/g, "");
    const isNegative = sanitized.startsWith("-");
    sanitized = sanitized.replace(/-/g, "");

    // Convert single trailing/typing dot when user intends decimal separator if no comma yet
    const hasComma = sanitized.includes(",");
    let intPartRaw = sanitized;
    let decPartRaw: string | null = null;

    if (hasComma) {
      const firstComma = sanitized.indexOf(",");
      intPartRaw = sanitized.slice(0, firstComma).replace(/\./g, "");
      decPartRaw = sanitized.slice(firstComma + 1).replace(/[.,]/g, "");
    } else {
      // If user just typed a trailing dot (e.g. "12."), treat it as decimal comma unless there are multiple dots
      const dotMatches = sanitized.match(/\./g);
      if (dotMatches && dotMatches.length === 1 && sanitized.endsWith(".")) {
        intPartRaw = sanitized.slice(0, -1);
        decPartRaw = "";
      } else {
        intPartRaw = sanitized.replace(/\./g, "");
      }
    }

    const intDigits = intPartRaw.replace(/[^0-9]/g, "");
    const formattedInt = intDigits
      ? (isNegative ? "-" : "") + Number(intDigits).toLocaleString("vi-VN")
      : isNegative
        ? "-"
        : "";

    const formatted = decPartRaw !== null ? `${formattedInt || "0"},${decPartRaw}` : formattedInt;
    const numeric = parseNumber(formatted);
    return { formatted, numeric };
  };

  useEffect(() => {
    if (!isFocusedRef.current) {
      setTypedValue(formatToStr(value));
    }
  }, [value, allowDecimals]);

  const setCaretByDigitCount = (targetFormatted: string, digitsBeforeCursor: number) => {
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el || document.activeElement !== el) return;
      let count = 0;
      let pos = 0;
      for (let i = 0; i < targetFormatted.length; i++) {
        if (count >= digitsBeforeCursor) break;
        if (/[0-9,]/.test(targetFormatted[i])) {
          count++;
        }
        pos = i + 1;
      }
      el.setSelectionRange(pos, pos);
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled || allowDecimals) return;
    if (e.key === "Backspace" && inputRef.current) {
      const start = inputRef.current.selectionStart ?? 0;
      const end = inputRef.current.selectionEnd ?? 0;
      if (start === end && start > 0 && typedValue[start - 1] === ".") {
        // Delete the digit just before the thousand separator dot
        e.preventDefault();
        const nextRaw = typedValue.slice(0, start - 2) + typedValue.slice(start);
        const digitsBefore = typedValue.slice(0, Math.max(0, start - 2)).replace(/[^0-9]/g, "").length;
        const { formatted, numeric } = formatLiveString(nextRaw);
        setTypedValue(formatted);
        onChange(max !== undefined && numeric > max ? max : numeric);
        setCaretByDigitCount(formatted, digitsBefore);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const raw = e.target.value;
    const caretPos = e.target.selectionStart ?? raw.length;
    const digitsBeforeCursor = raw.slice(0, caretPos).replace(/[^0-9,]/g, "").length;

    if (raw === "" || raw === "-") {
      setTypedValue(raw);
      onChange(0);
      return;
    }

    const { formatted, numeric } = formatLiveString(raw);
    let finalVal = numeric;
    let finalFormatted = formatted;

    // Only clamp max while typing; clamp min on blur so large numbers like 13500000 can be typed freely!
    if (max !== undefined && finalVal > max) {
      finalVal = max;
      finalFormatted = formatToStr(max);
    }

    setTypedValue(finalFormatted);
    onChange(finalVal);
    setCaretByDigitCount(finalFormatted, digitsBeforeCursor);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    if (disabled) return;
    isFocusedRef.current = true;
    if (value === 0) {
      setTypedValue("");
    } else {
      const formatted = formatToStr(value);
      setTypedValue(formatted);
      requestAnimationFrame(() => e.target.select());
    }
  };

  const handleBlur = () => {
    isFocusedRef.current = false;
    if (disabled) return;
    if (typedValue === "" || typedValue === "-") {
      const fallback = min !== undefined && 0 < min ? min : 0;
      setTypedValue(formatToStr(fallback));
      onChange(fallback);
    } else {
      let parsed = parseNumber(typedValue);
      if (max !== undefined && parsed > max) parsed = max;
      if (min !== undefined && parsed < min) parsed = min;
      setTypedValue(formatToStr(parsed));
      onChange(parsed);
    }
  };

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode={allowDecimals ? "decimal" : "numeric"}
      className={className}
      value={typedValue}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      onBlur={handleBlur}
      placeholder={placeholder}
      disabled={disabled}
    />
  );
};
