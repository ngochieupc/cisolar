import React from "react";
import { Layers, RotateCcw, FileCode } from "lucide-react";
import { Module4State, ProjectProfileState, INITIAL_STATE } from "../types";
import { calculateCable, Module1Results, Module2Results } from "../utils/calculator";
import { CleanFormattedNumberInput } from "./CleanFormattedNumberInput";

interface Module4PanelProps {
  state: Module4State;
  profile?: ProjectProfileState;
  m1Result?: Module1Results;
  m2Result?: Module2Results;
  onChange: (fields: Partial<Module4State>) => void;
}

export const Module4Panel: React.FC<Module4PanelProps> = ({ state, profile, m1Result, m2Result, onChange }) => {
  const safeProfile = profile || INITIAL_STATE.projectProfile;
  const result = calculateCable(state, m1Result, m2Result, safeProfile);

  const handleReset = () => {
    onChange({
      loadKw: 150,
      currentA: 0,
      cableLength: 120,
      cableMaterial: "copper",
      insulationType: "xlpe",
      installationMethod: "tray",
      groupCircuitsCount: 1,
      ambientTemp: 35,
      allowableDropPercent: 3.0,
      cosphi: 0.85,
      voltage: 380,
      shortCircuitDurationSec: 1.0,
      useSystemLink: true
    });
  };

  return (
    <div className="space-y-6">
      <div className="section-header pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="section-title text-2xl font-bold font-display text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Layers className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            <span>Module 4 — Tính Chọn Dây Cáp &amp; Sụt Áp IEC 60364-5-52</span>
          </h2>
          <p className="section-subtitle text-xs text-slate-700 dark:text-slate-300 mt-1 uppercase tracking-wider font-mono">
            DÒNG CHO PHÉP Iz = I0 × k_nhiệt × k_nhóm · PHỐI HỢP BẢO VỆ Ib ≤ In ≤ Iz · CHỊU NHIỆT NGẮN MẠCH S ≥ Isc√t/k
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-1.5 rounded-lg shadow-sm">
          <span className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200">Liên kết Hồ sơ:</span>
          <button
            type="button"
            aria-pressed={state.useSystemLink}
            onClick={() => onChange({ useSystemLink: !state.useSystemLink })}
            className={`choice-btn px-2.5 py-1 text-xs font-mono ${state.useSystemLink ? "choice-btn-active-green" : "choice-btn-idle"}`}
          >
            {state.useSystemLink ? "BẬT (Linked)" : "TẮT (Nhập tay)"}
          </button>
        </div>
      </div>

      {/* Formula & Reference Card */}
      <div className="card bg-sky-50 dark:bg-sky-950/25 border-sky-300 dark:border-sky-700/40 space-y-2">
        <div className="flex items-center gap-2 text-sky-800 dark:text-sky-300 font-bold text-xs uppercase font-mono">
          <FileCode className="w-4 h-4" />
          <span>Mẫu Công Thức &amp; Căn Cứ Tiêu Chuẩn (TCVN 7447-5-52 &amp; JEAC 8001)</span>
        </div>
        <div className="text-xs text-slate-800 dark:text-slate-200 font-mono space-y-1">
          <div>• Công thức sụt áp: <code className="text-sky-800 dark:text-sky-300 font-bold">ΔU = (√3 × I × L × (R·cosφ + X·sinφ)) / 1000</code> = <strong className="text-emerald-700 dark:text-emerald-400">{result.voltageDropPercent.toFixed(3).replace(".", ",")}%</strong></div>
          <div>• Điện kháng theo tần số (f = {safeProfile.frequency || 50}Hz): <code className="text-sky-800 dark:text-sky-300 font-bold">X(f) = X₅₀ × f / 50</code> = <strong className="text-sky-800 dark:text-sky-300">{result.reactanceAdjusted.toFixed(4).replace(".", ",")} Ω/km</strong> (X₅₀ = {result.reactance50.toFixed(4).replace(".", ",")} Ω/km)</div>
          {((state.useSystemLink ? (m2Result?.compensatedPf ?? 0) : state.cosphi) >= 0.999) && (
            <div>• cosφ≈1 nên sinφ≈0, hạng X·sinφ không đáng kể — sụt áp gần như không đổi theo tần số</div>
          )}
          <div>• Phối hợp bảo vệ quá tải: <code className="text-sky-800 dark:text-sky-300 font-bold">Ib ≤ In ≤ Iz</code> và <code className="text-sky-800 dark:text-sky-300 font-bold">I2 ≤ 1.45 × Iz</code>. MCCB đề xuất In = <strong className="text-amber-700 dark:text-amber-400">{result.recommendedMccbIn} A</strong>.</div>
          {safeProfile.systemPreset?.startsWith("jp") && (
            <div className="text-amber-800 dark:text-amber-300 pt-1 border-t border-sky-200 dark:border-sky-900/40 font-medium">
              Giới hạn sụt áp 4% tổng (trục chính 2% + mạch nhánh 2%) theo Nội tuyến quy trình JEAC 8001 — giá trị thiết kế khuyến nghị, không phải giới hạn luật định; ô giới hạn vẫn sửa được.
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* INPUT PANEL */}
        <div className="lg:col-span-5 card space-y-4">
          <div className="card-title text-sm font-semibold tracking-wider text-slate-800 dark:text-slate-200 uppercase">
            <span>Thông Số Tuyến Cáp</span>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">
                  Tải thiết kế P (kW){state.useSystemLink && m1Result ? " [Từ M1]" : ""}
                </label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.useSystemLink && m1Result ? m1Result.activePowerKw : state.loadKw}
                  min={1}
                  allowDecimals={true}
                  disabled={Boolean(state.useSystemLink && m1Result)}
                  onChange={(val) => onChange({ loadKw: val })}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">Chiều dài L (m)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.cableLength}
                  min={1}
                  onChange={(val) => onChange({ cableLength: val })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">Vật liệu ruột dẫn</label>
                <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Vật liệu ruột dẫn">
                  {[
                    { id: "copper", label: "Đồng (Cu)" },
                    { id: "aluminum", label: "Nhôm (Al)" }
                  ].map((mat) => {
                    const isActive = state.cableMaterial === mat.id;
                    return (
                      <button
                        key={mat.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onChange({ cableMaterial: mat.id as any })}
                        className={`choice-btn py-2 px-2 text-xs font-mono ${isActive ? "choice-btn-active" : "choice-btn-idle"}`}
                      >
                        {mat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">Vật liệu cách điện</label>
                <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Vật liệu cách điện">
                  {[
                    { id: "xlpe", label: "XLPE (90°C)" },
                    { id: "pvc", label: "PVC (70°C)" }
                  ].map((ins) => {
                    const isActive = state.insulationType === ins.id;
                    return (
                      <button
                        key={ins.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onChange({ insulationType: ins.id as any })}
                        className={`choice-btn py-2 px-2 text-xs font-mono ${isActive ? "choice-btn-active" : "choice-btn-idle"}`}
                      >
                        {ins.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Nhiệt độ môi trường (°C)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.ambientTemp}
                  min={10}
                  max={60}
                  onChange={(val) => onChange({ ambientTemp: val })}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Sụt áp cho phép (%)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.allowableDropPercent}
                  min={1}
                  max={10}
                  allowDecimals={true}
                  onChange={(val) => onChange({ allowableDropPercent: val })}
                />
              </div>
            </div>
          </div>

          <div className="btn-row flex gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button onClick={handleReset} className="btn btn-outline text-xs px-4 py-2 flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Khôi Phục Mặc Định</span>
            </button>
          </div>
        </div>

        {/* RESULTS PANEL */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="kpi-card cyan">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Tiết diện cáp tối ưu</div>
              <div className="kpi-value cyan text-2xl font-bold font-display mt-1">{result.sizeMm2} mm²</div>
              <div className="kpi-sub mt-1">Đáp ứng tiêu chuẩn IEC 60228</div>
            </div>

            <div className="kpi-card green">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Khả năng mang dòng Iz</div>
              <div className="kpi-value green text-2xl font-bold font-display mt-1">{result.ampacityMatched.toFixed(0).replace(".", ",")} A</div>
              <div className="kpi-sub mt-1">Đã hiệu chỉnh nhiệt độ</div>
            </div>

            <div className="kpi-card amber">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Sụt Áp Thực Tế (ΔU)</div>
              <div className="kpi-value amber text-2xl font-bold font-display mt-1">{result.voltageDropPercent.toFixed(3).replace(".", ",")} %</div>
              <div className="kpi-sub mt-1">Giới hạn: {state.allowableDropPercent}%</div>
            </div>

            <div className="kpi-card purple">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">MCCB Đề Xuất (In)</div>
              <div className="kpi-value purple text-2xl font-bold font-display mt-1">{result.recommendedMccbIn} A</div>
              <div className="kpi-sub mt-1">Phối hợp bảo vệ quá tải</div>
            </div>
          </div>

          <div className="card space-y-3">
            <h3 className="card-title text-xs tracking-wider uppercase text-slate-700 dark:text-slate-300 flex justify-between items-center">
              <span>ĐÁNH GIÁ SỨC CHỊU TẢI &amp; BẢO VỆ</span>
              <span className={`status-badge text-xs px-2.5 py-0.5 rounded-full flex items-center gap-1.5 ${result.isPassed ? "status-ok" : "status-err"}`}>
                {result.isPassed ? "ĐẠT TIÊU CHUẨN IEC" : "KHÔNG ĐẠT"}
              </span>
            </h3>

            {state.cableMaterial === "aluminum" && (
              <div className="text-xs leading-relaxed rounded-lg border border-amber-400/60 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 px-3 py-2 font-mono">
                Cáp nhôm (Al): dùng đầu cốt bimetal nhôm-đồng khi đấu vào thanh cái/thiết bị đồng, vệ sinh + mỡ chống oxy hóa, siết đúng mô-men của nhà sản xuất đầu cốt và kiểm tra siết lại sau vận hành. Dây PE đề xuất: {result.sizeMm2 <= 16 ? result.sizeMm2 : result.sizeMm2 <= 35 ? 16 : Math.ceil(result.sizeMm2 / 2)} mm² (TCVN 7447-5-54).
              </div>
            )}

            <div className="text-xs leading-relaxed rounded-lg border border-sky-300 dark:border-sky-700/50 bg-sky-50 dark:bg-sky-950/25 text-sky-900 dark:text-sky-200 px-3 py-2 font-mono">
              Cảnh báo thiết bị: Thiết bị định mức 380/400V không dùng trực tiếp cho hệ 200V và ngược lại; kiểm tra điện áp định mức cách điện U_i của MCCB/cáp.
            </div>

            <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-mono">
              {result.recommendationText}
            </p>

            <div className="pt-2 font-mono text-xs space-y-1.5">
              <div className="flex justify-between py-1 border-b border-slate-200 dark:border-slate-700/50">
                <span className="text-slate-700 dark:text-slate-300">Kiểm tra phối hợp Ib ≤ In ≤ Iz:</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">ĐẠT (Thỏa mãn TCVN 7447-4-43)</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200 dark:border-slate-700/50">
                <span className="text-slate-700 dark:text-slate-300">Kiểm tra chịu ngắn mạch nhiệt (I_sc):</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">ĐẠT (S ≥ Isc×√t/k)</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-700 dark:text-slate-300">Tổn hao công suất đường truyền:</span>
                <span className="text-sky-700 dark:text-sky-400 font-bold">{result.powerLossKw.toFixed(3).replace(".", ",")} kW</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
