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

  useEffect(() => {
    if (!isFocusedRef.current) {
      setTypedValue(formatToStr(value));
    }
  }, [value, allowDecimals]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const raw = e.target.value;
    setTypedValue(raw);

    if (raw === "" || raw === "-") {
      onChange(0);
      return;
    }

    if (allowDecimals) {
      let cleaned = raw.replace(/[^0-9.,-]/g, "");
      if (cleaned.endsWith(".")) {
        cleaned = cleaned.slice(0, -1) + ",";
      }
      const parsed = parseNumber(cleaned);
      let finalVal = parsed;
      if (max !== undefined && finalVal > max) finalVal = max;
      if (min !== undefined && finalVal < min) finalVal = min;
      onChange(finalVal);
    } else {
      const digits = raw.replace(/[^0-9-]/g, "");
      if (digits === "" || digits === "-") {
        onChange(0);
        return;
      }
      let finalVal = parseInt(digits, 10);
      if (max !== undefined && finalVal > max) finalVal = max;
      if (min !== undefined && finalVal < min) finalVal = min;
      onChange(finalVal);
    }
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    if (disabled) return;
    isFocusedRef.current = true;
    if (value === 0) {
      setTypedValue("");
    } else {
      e.target.select();
    }
  };

  const handleBlur = () => {
    isFocusedRef.current = false;
    if (disabled) return;
    if (typedValue === "" || typedValue === "-") {
      setTypedValue("0");
      onChange(0);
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
      type="text"
      className={className}
      value={typedValue}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      placeholder={placeholder}
      disabled={disabled}
    />
  );
};
