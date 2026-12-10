/**
 * Vietnamese currency formatting helpers (Tỷ đồng / Triệu đồng / VNĐ)
 * Never uses confusing "Trđ" abbreviations.
 */

export function formatVndCompact(
  amount: number,
  options?: { billionDecimals?: number; millionDecimals?: number }
): string {
  if (!Number.isFinite(amount)) return "0 VNĐ";
  const abs = Math.abs(amount);
  const billionDecimals = options?.billionDecimals ?? 2;
  const millionDecimals = options?.millionDecimals ?? 1;

  if (abs >= 1_000_000_000) {
    const val = amount / 1_000_000_000;
    return `${val.toLocaleString("vi-VN", {
      minimumFractionDigits: billionDecimals,
      maximumFractionDigits: billionDecimals,
    })} Tỷ đồng`;
  }

  if (abs >= 1_000_000) {
    const val = amount / 1_000_000;
    return `${val.toLocaleString("vi-VN", {
      minimumFractionDigits: 0,
      maximumFractionDigits: millionDecimals,
    })} Triệu đồng`;
  }

  return `${Math.round(amount).toLocaleString("vi-VN")} VNĐ`;
}

export function formatVndFull(amount: number): string {
  if (!Number.isFinite(amount)) return "0 VNĐ";
  return `${Math.round(amount).toLocaleString("vi-VN")} VNĐ`;
}

export function formatVndPerKwpCompact(amountPerKwp: number): string {
  if (!Number.isFinite(amountPerKwp)) return "0 VNĐ/kWp";
  const abs = Math.abs(amountPerKwp);
  if (abs >= 1_000_000) {
    const val = amountPerKwp / 1_000_000;
    return `${val.toLocaleString("vi-VN", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })} Triệu đồng/kWp`;
  }
  return `${Math.round(amountPerKwp).toLocaleString("vi-VN")} VNĐ/kWp`;
}
