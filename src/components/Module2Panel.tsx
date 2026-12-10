import React from "react";
import { BatteryCharging, RotateCcw, AlertTriangle, CheckCircle2, FileCode } from "lucide-react";
import { Module2State, ProjectProfileState, INITIAL_STATE } from "../types";
import { calculateModule2, Module1Results } from "../utils/calculator";
import { Bar } from "react-chartjs-2";
import { CleanFormattedNumberInput } from "./CleanFormattedNumberInput";

interface Module2PanelProps {
  state: Module2State;
  profile?: ProjectProfileState;
  m1Result?: Module1Results;
  onChange: (fields: Partial<Module2State>) => void;
}

export const Module2Panel: React.FC<Module2PanelProps> = ({ state, profile, m1Result, onChange }) => {
  const safeProfile = profile || INITIAL_STATE.projectProfile;
  const result = calculateModule2(state, m1Result, safeProfile);

  const handleReset = () => {
    onChange({
      loadKw: 250,
      currentPf: 0.78,
      targetPf: 0.95,
      voltage: 380,
      capacitorVoltageRating: 400,
      minLoadKw: 50,
      thdPercent: 5.0,
      hasDetunedReactor: true,
      selectedStepSize: 25,
      ctRatioPrimary: 600,
      ctRatioSecondary: 5,
      useSystemLink: true
    });
  };

  const isDark = typeof document !== "undefined" ? document.documentElement.classList.contains("dark") : false;
  const labelColor = isDark ? "#7aa3c8" : "#475569";
  const gridLineColor = isDark ? "#23354e" : "#e2e8f0";

  const barChartData = {
    labels: ["Cosφ₁ Hiện Trạng", "Cosφ₂ Sau Bù Thực Tế", "Cosφ Mục Tiêu"],
    datasets: [
      {
        data: [result.underCompensatedPf, result.compensatedPf, state.useSystemLink ? profile.targetCosphi : state.targetPf],
        backgroundColor: ["rgba(255, 68, 68, 0.6)", "rgba(0, 212, 255, 0.7)", "rgba(0, 255, 136, 0.7)"],
        borderColor: ["#ff4444", "#00d4ff", "#00ff88"],
        borderWidth: 2,
        borderRadius: 4,
        barThickness: 45,
      }
    ]
  };

  const barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: {
        min: 0.4,
        max: 1.05,
        grid: { color: gridLineColor },
        ticks: { color: labelColor, font: { family: "JetBrains Mono", size: 10 } }
      },
      x: {
        grid: { display: false },
        ticks: { color: labelColor, font: { size: 11, weight: "bold" as const } }
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="section-header pb-4 border-b border-[#1e3248]/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="section-title text-2xl font-bold font-display text-slate-100 flex items-center gap-2">
            <BatteryCharging className="w-5 h-5 text-emerald-400" />
            <span>Module 2 — Tính Toán Tụ Bù Cosφ &amp; Điện Áp C/K Relay</span>
          </h2>
          <p className="section-subtitle text-xs text-slate-400 mt-1 uppercase tracking-wider font-mono">
            HIỆU CHỈNH ĐIỆN ÁP TỤ (U/U_đm)² · CHỐNG QUÁ BÙ KHI TẢI MIN · CUỘN KHÁNG CHỐNG HÀI 7%
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg">
          <span className="text-xs font-mono text-slate-400">Liên kết hệ thống:</span>
          <button
            onClick={() => onChange({ useSystemLink: !state.useSystemLink })}
            className={`px-2.5 py-1 rounded text-xs font-bold font-mono transition-colors cursor-pointer ${state.useSystemLink ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}`}
          >
            {state.useSystemLink ? "BẬT (Linked)" : "TẮT (Nhập tay)"}
          </button>
        </div>
      </div>

      {/* Formula & Reference Card */}
      <div className="card bg-emerald-950/20 border-emerald-600/30 space-y-2">
        <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase font-mono">
          <FileCode className="w-4 h-4" />
          <span>Mẫu Công Thức &amp; Căn Cứ Tiêu Chuẩn (Thông Tư 15/2014/TT-BCT)</span>
        </div>
        <div className="text-xs text-slate-300 font-mono space-y-1">
          <div>• Công thức dung lượng bù: <code className="text-emerald-300">Qb = P × (tanφ₁ − tanφ₂) / (U / U_đm)²</code> = <strong className="text-emerald-400">{result.requiredKvar.toFixed(1).replace(".", ",")} kVAr</strong></div>
          <div>• Hệ số C/K: <code className="text-emerald-300">C/K = I_c1 / (CT_primary / CT_secondary)</code> = <strong className="text-emerald-400">{result.ckRatio.toFixed(3).replace(".", ",")}</strong></div>
          <div>• Tiêu chuẩn phạt Cosφ: Bắt buộc duy trì Cosφ ≥ 0,90 để không vi phạm quy định công suất phản kháng EVN.</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* INPUT PANEL */}
        <div className="lg:col-span-5 card space-y-4">
          <div className="card-title text-sm font-semibold tracking-wider text-slate-400 uppercase">
            <span>Thông Số Trạm Tụ Bù</span>
          </div>

          <div className="space-y-4">
            <div className="input-group">
              <label className="input-label flex justify-between text-xs font-mono text-slate-400 mb-1.5">
                <span>Công suất tải tác dụng (P)</span>
                {state.useSystemLink && <span className="text-emerald-400 text-[10px] font-bold">[Lấy từ Module 1]</span>}
              </label>
              <CleanFormattedNumberInput
                className={`inp ${state.useSystemLink ? "opacity-60 cursor-not-allowed bg-slate-800/50" : ""}`}
                value={state.useSystemLink && m1Result ? m1Result.activePowerKw : state.loadKw}
                min={1}
                allowDecimals={true}
                disabled={state.useSystemLink}
                onChange={(val) => onChange({ loadKw: val })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-400 mb-1.5 flex justify-between items-center">
                  <span>Cosφ Hiện Trạng</span>
                  {state.useSystemLink && <span className="text-emerald-400 text-[10px] font-bold">[Lấy từ M1]</span>}
                </label>
                <CleanFormattedNumberInput
                  className={`inp ${state.useSystemLink ? "opacity-60 cursor-not-allowed bg-slate-800/50" : ""}`}
                  value={state.useSystemLink && m1Result ? m1Result.powerFactor : state.currentPf}
                  min={0.1}
                  max={0.99}
                  allowDecimals={true}
                  disabled={state.useSystemLink}
                  onChange={(val) => onChange({ currentPf: val })}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Cosφ Mục Tiêu</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.useSystemLink ? profile.targetCosphi : state.targetPf}
                  min={0.5}
                  max={1.0}
                  allowDecimals={true}
                  onChange={(val) => onChange({ targetPf: val })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Điện áp định mức Tụ</label>
                <select
                  className="inp"
                  value={state.capacitorVoltageRating}
                  onChange={(e) => onChange({ capacitorVoltageRating: parseInt(e.target.value) })}
                >
                  <option value="220">220 V (Chuẩn hệ Nhật 200V)</option>
                  <option value="230">230 V (Tụ Nhật JIS)</option>
                  <option value="240">240 V (Tụ 240V)</option>
                  <option value="400">400 V (Chuẩn lưới 380V)</option>
                  <option value="440">440 V (Chống quá áp)</option>
                  <option value="480">480 V (Tải sóng hài)</option>
                </select>
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Cuộn kháng lọc sóng hài</label>
                <select
                  className="inp"
                  value={state.detunedReactorPercent || 7}
                  onChange={(e) => onChange({ detunedReactorPercent: parseInt(e.target.value) })}
                >
                  <option value="6">6% (Phổ biến hệ Nhật 200V/60Hz)</option>
                  <option value="7">7% (Tiêu chuẩn IEC chống cộng hưởng)</option>
                </select>
              </div>
            </div>

            <div className="input-group">
              <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Cỡ Block Tụ / Cấp (kVAr)</label>
              <CleanFormattedNumberInput
                className="inp"
                value={state.selectedStepSize}
                min={5}
                onChange={(val) => onChange({ selectedStepSize: val })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Tải tối thiểu Pmin (kW)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.minLoadKw}
                  min={0}
                  onChange={(val) => onChange({ minLoadKw: val })}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Sóng hài THD%</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.thdPercent}
                  min={0}
                  allowDecimals={true}
                  onChange={(val) => onChange({ thdPercent: val })}
                />
              </div>
            </div>
            <div className="pt-3 border-t border-slate-300/40 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider">Tủ tụ bù hiện hữu của nhà máy</div>
              <div className="grid grid-cols-2 gap-3">
                <div className="input-group">
                  <label className="input-label text-xs font-mono mb-1.5 block">Dung lượng tủ hiện hữu (kVAr)</label>
                  <CleanFormattedNumberInput className="inp" value={state.existingCapKvar ?? 0} min={0} onChange={(val) => onChange({ existingCapKvar: val })} />
                </div>
                <div className="input-group">
                  <label className="input-label text-xs font-mono mb-1.5 block">Số cấp hiện hữu</label>
                  <CleanFormattedNumberInput className="inp" value={state.existingSteps ?? 0} min={0} max={24} onChange={(val) => onChange({ existingSteps: val })} />
                </div>
              </div>
              <div className="text-[11px] opacity-80">Nhập 0 nếu nhà máy chưa có tủ tụ. Dung lượng ghi theo định mức trên nhãn tụ/tủ.</div>
            </div>
          </div>

          <div className="btn-row flex gap-2 pt-4 border-t border-[#1e3248]/20">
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
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Qb Lý Thuyết (Vận Hành)</div>
              <div className="kpi-value cyan text-2xl font-bold font-display mt-1">{result.theoreticalKvar.toFixed(1).replace(".", ",")} kVAr</div>
              <div className="kpi-sub mt-1 text-slate-400">Tại điện áp {safeProfile.voltage}V</div>
            </div>

            <div className="kpi-card green">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Qb Định Mức Cần Lắp</div>
              <div className="kpi-value green text-2xl font-bold font-display mt-1">{result.requiredKvar.toFixed(1).replace(".", ",")} kVAr</div>
              <div className="kpi-sub mt-1 text-slate-400">Theo Uđm tụ {state.capacitorVoltageRating}V</div>
            </div>

            <div className="kpi-card purple font-mono">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Hệ số C/K Relay APFC</div>
              <div className="kpi-value text-purple-400 text-2xl font-bold font-display mt-1">{result.ckRatio.toFixed(3).replace(".", ",")}</div>
              <div className="kpi-sub mt-1 text-slate-400">Cài đặt rơ le Mikro / Selec</div>
            </div>

            <div className="kpi-card amber">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Cosφ Sau Bù Thực Tế</div>
              <div className="kpi-value amber text-2xl font-bold font-display mt-1">{result.compensatedPf.toFixed(3).replace(".", ",")}</div>
              <div className="kpi-sub mt-1 text-slate-400">Đạt yêu cầu thông tư EVN</div>
            </div>
          </div>

          <div className="card space-y-3">
            <h3 className="card-title text-xs tracking-wider uppercase">Đề xuất tủ tụ bù theo trạm biến áp {result.transformerKva.toLocaleString("vi-VN")} kVA</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
              <div>Tải hiện tại<br/><strong className="text-base">{Math.round(result.loadKva).toLocaleString("vi-VN")} kVA</strong><br/><span className="opacity-75">{result.transformerLoadingPercent.toFixed(1).replace(".", ",")}% S_mba</span></div>
              <div>Tủ tụ đề xuất lắp<br/><strong className="text-base text-emerald-600">{result.recommendedCabinetKvar.toLocaleString("vi-VN")} kVAr</strong><br/><span className="opacity-75">{result.recommendedSteps} cấp × {String(result.recommendedStepSizeKvar).replace(".", ",")} kVAr · {result.cabinetRatioPercent.toFixed(1).replace(".", ",")}% S_mba</span></div>
              <div>Dòng tụ / MCCB tủ<br/><strong className="text-base">{Math.round(result.capacitorCurrentA)} A / {result.recommendedMccbA} A</strong><br/><span className="opacity-75">MCCB ≥ 1,35 × I_tụ (IEC 60831)</span></div>
              <div>Tăng áp khi đóng đủ tủ<br/><strong className="text-base">{result.voltageRisePercent.toFixed(2).replace(".", ",")}%</strong><br/><span className="opacity-75">ΔU ≈ Q_tủ / S_ngắn mạch</span></div>
              <div>Bậc cộng hưởng ước tính<br/><strong className="text-base">{result.resonanceOrder ? result.resonanceOrder.toFixed(1).replace(".", ",") : "—"}</strong><br/><span className="opacity-75">{result.resonanceOrder && result.resonanceOrder < 8 ? "Gần hài bậc 5/7: cần cuộn kháng detuned" : "Xa hài bậc 5/7"}</span></div>
              <div>CT cho APFC đề xuất<br/><strong className="text-base">{result.recommendedCtPrimary.toLocaleString("vi-VN")}/5 A</strong><br/><span className="opacity-75">≥ 1,2 × dòng tải</span></div>
            </div>
            <div className="text-xs leading-relaxed opacity-90">
              Căn cứ: Q_bù = P×(tanφ₁−tanφ₂) hiệu chỉnh (U/Uđm)², cộng 15% dự phòng lão hóa tụ/tăng tải rồi làm tròn cấp chuẩn tối đa 12 cấp. Tủ bù hợp lý thường bằng khoảng 25–50% S_mba tùy cosφ ban đầu; cosφ duy trì ≥ 0,90 theo TT 15/2014/TT-BCT, mục tiêu thiết kế 0,95.
            </div>
            {result.existingVerdict !== "chưa nhập" ? (
              <div className={`alert p-3 rounded font-mono text-xs leading-relaxed ${result.existingVerdict === "đủ" ? "alert-green" : "alert-amber"}`}>
                Tủ hiện hữu {result.existingCapKvar.toLocaleString("vi-VN")} kVAr{state.existingSteps ? ` (${state.existingSteps} cấp)` : ""} quy về điện áp vận hành còn {Math.round(result.existingEffectiveKvar)} kVAr, đóng toàn bộ cho cosφ ≈ {result.existingPf.toFixed(3).replace(".", ",")}. Đánh giá: <strong>{result.existingVerdict.toUpperCase()}</strong>
                {result.additionalKvar > 0 ? ` — cần bổ sung thêm khoảng ${Math.round(result.additionalKvar)} kVAr định mức để đạt tủ đề xuất.` : " — không cần bổ sung thêm."}
              </div>
            ) : (
              <div className="text-xs opacity-80">Nhập dung lượng tủ tụ hiện hữu ở cột trái để đánh giá thiếu/đủ/dư và lượng cần bổ sung.</div>
            )}
          </div>

          <div className="card space-y-4">
            <h3 className="card-title text-xs tracking-wider uppercase text-slate-400">So Sánh Hệ Số PF Trước &amp; Sau Bù</h3>
            <div className="h-[210px] relative">
              <Bar {...{ key: "m2-bar", data: barChartData, options: barChartOptions } as any} />
            </div>

            {result.hasOvercompensationRisk ? (
              <div className="alert alert-amber p-3 rounded font-mono text-xs leading-relaxed flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>CẢNH BÁO QUÁ BÙ: Dung lượng tụ lớn so với tải tối thiểu ban đêm (Pmin). Cần cài đặt rơ le chế độ tự động ngắt hoặc chia nhỏ cấp tụ nhỏ hơn.</span>
              </div>
            ) : (
              <div className="alert alert-green p-3 rounded font-mono text-xs leading-relaxed flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>HỆ THỐNG AN TOÀN: Bù phản kháng chính xác, không gây phát ngược công suất phản kháng hoặc quá áp tự bù.</span>
              </div>
            )}

            <div className="text-xs leading-relaxed rounded-lg border border-sky-500/40 bg-sky-950/20 text-sky-300 px-3 py-2 font-mono">
              Lưu ý tiêu chuẩn JIS C 4901: Tần số 50/60Hz ảnh hưởng dung lượng tụ/kvar định mức theo catalogue hãng; Q thực hiệu chỉnh theo (U / Uđm)².
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
