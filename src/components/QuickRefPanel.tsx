import React from "react";
import { ShieldCheck, FileText } from "lucide-react";

export const QuickRefPanel: React.FC = () => {
  const standardsList = [
    {
      code: "JIS C 3301 / JEAC 8001",
      name: "Tiêu chuẩn kỹ thuật điện & Sụt áp cho phép (Nhật Bản)",
      info: "Quy định mức sụt áp cho phép đối với hệ thống điện hạ áp 200V/210V công nghiệp: ≤ 2% từ nguồn đến tủ phân phối chính, và ≤ 3% ÷ 5% từ nguồn đến thiết bị tiêu thụ cuối."
    },
    {
      code: "JIS C 4901 / JEC-210",
      name: "Tiêu chuẩn tụ bù công suất phản kháng & Cuộn kháng (Nhật Bản)",
      info: "Quy định dung lượng, điện áp định mức tụ bù (220V/240V cho hệ 200V) và cuộn kháng lọc sóng hài (6% hoặc 7%) chống cộng hưởng sóng hài bậc cao trong nhà máy."
    },
    {
      code: "QCVN 25:2025/BCT",
      name: "Quy chuẩn kỹ thuật quốc gia về an toàn điện",
      info: "Ban hành kèm theo Thông tư 41/2025/TT-BCT (Hiệu lực 08/08/2025). Quy định các yêu cầu bắt buộc về an toàn điện trong thiết kế, thi công, vận hành và kiểm định hệ thống điện hạ áp công nghiệp."
    },
    {
      code: "QCVN QTĐ-8:2010/BCT",
      name: "Quy chuẩn kỹ thuật điện - Chương 8: Thiết bị điện hạ áp",
      info: "Quy định kỹ thuật an toàn đối với hệ thống lưới điện và thiết bị hạ áp đến 1000V, khoảng cách an toàn, tiêu chuẩn thiết bị đóng cắt và bảo vệ quá dòng."
    },
    {
      code: "TCVN 7447-5-52:2010",
      name: "Hệ thống lắp đặt điện hạ áp - Phần 5-52: Lựa chọn thiết bị điện - Đi dây",
      info: "Tương đương IEC 60364-5-52:2009. Hướng dẫn tính chọn tiết diện cáp, dòng cho phép liên tục Iz, hệ số hiệu chỉnh nhiệt độ môi trường và hệ số nhóm mạch đi chung."
    },
    {
      code: "TCVN 7447-4-43:2010",
      name: "Hệ thống lắp đặt điện hạ áp - Phần 4-43: Bảo vệ quá dòng",
      info: "Điều 433.1 quy định điều kiện phối hợp bảo vệ quá tải: Ib ≤ In ≤ Iz và I2 ≤ 1,45 × Iz giữa dòng tải (Ib), dòng định mức thiết bị bảo vệ (In) và dòng cho phép của cáp (Iz)."
    },
    {
      code: "TCVN 7447-7-712:2019",
      name: "Hệ thống lắp đặt điện hạ áp - Phần 7-712: Nguồn điện quang điện (PV)",
      info: "Tương đương IEC 60364-7-712:2017. Quy định kỹ thuật thiết kế mạch DC/AC hệ thống Solar Rooftop, thiết bị cắt lọc sét SPD, ngắt khẩn cấp và bảo vệ chống dòng rò."
    },
    {
      code: "Thông tư 15/2014/TT-BCT",
      name: "Quy định mua bán công suất phản kháng",
      info: "Quy định hệ số công suất Cosφ chuẩn là ≥ 0.90. Trường hợp Cosφ < 0.90 (với công suất cực đại đăng ký từ 40kW), khách hàng phải mua lượng công suất phản kháng theo điện năng tiêu thụ thực tế."
    },
    {
      code: "Thông tư 05/2025/TT-BCT",
      name: "Quy định đấu nối hệ thống điện mặt trời mái nhà tự sản tự tiêu",
      info: "Yêu cầu hệ thống hạ áp không phát công suất phản kháng ngược lên lưới, Cosφ > 0.98 ở chế độ tiêu thụ phản kháng; dòng DC xâm nhập ≤ 0.5% định mức; hệ thống ≥ 20kWp phải đấu nối 3 pha và tổng công suất solar không vượt công suất trạm biến áp."
    },
    {
      code: "Nghị định 58/2025/NĐ-CP & NĐ 243/2026/NĐ-CP",
      name: "Cơ chế phát triển điện mặt trời mái nhà tự sản tự tiêu",
      info: "Cho phép bán điện dư vào lưới tối đa 50% sản lượng phát thiết kế theo bức xạ Ai (Ai = PVout tháng × tổng kWp), đến hết 31/12/2030. Giá điện dư năm 2026 tham chiếu là 844.8 đ/kWh chưa VAT (theo văn bản 205/NSMO-TTĐ)."
    }
  ];

  return (
    <div className="space-y-6">
      <div className="section-header pb-4 border-b border-slate-200 dark:border-slate-800">
        <h2 className="section-title text-2xl font-bold font-display text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <FileText className="w-5 h-5 text-sky-600 dark:text-sky-400" />
          <span>Tiêu Chuẩn Kỹ Thuật &amp; Tra Cứu Chuyên Ngành Điện EPC</span>
        </h2>
        <p className="section-subtitle text-xs text-slate-600 dark:text-slate-400 mt-1 uppercase tracking-wider font-mono">
          VIỆN DẪN QUY CHUẨN QUỐC GIA VIỆT NAM · TIÊU CHUẨN QUỐC TẾ IEC 60364
        </p>
      </div>

      {/* Japanese Electrical System Dedicated EPC Reference Card */}
      <div className="card bg-white dark:bg-slate-900 border-sky-300 dark:border-sky-600/50 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            <h3 className="font-bold text-sm text-sky-800 dark:text-sky-300 font-mono uppercase tracking-wider">Hệ Thống Điện Công Nghiệp Nhật Bản 3 Pha 200V / 210V (EPC Guide)</h3>
          </div>
          <span className="text-[10px] bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-800 px-2 py-0.5 rounded font-mono font-bold">Tiêu Chuẩn JIS / JEAC 8001</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono text-slate-800 dark:text-slate-200">
          <div className="space-y-2 bg-slate-50 dark:bg-slate-950 p-3 rounded border border-slate-200 dark:border-slate-800">
            <div className="font-bold text-sky-800 dark:text-sky-400">1. Đặc tính lưới điện &amp; Tần số:</div>
            <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc list-inside leading-relaxed">
              <li><strong>Cấu trúc:</strong> 3 pha 3 dây (3P3W) tam giác, không dây trung tính (I_N = 0).</li>
              <li><strong>Tần số vùng:</strong> 50Hz (Đông Nhật Bản - Tokyo) / 60Hz (Tây Nhật Bản - Osaka).</li>
              <li><strong>Điện áp duy trì:</strong> 202V ±20V (182V – 222V) theo Luật Điện lực Nhật Bản. Điện áp danh định thiết bị 200V / 210V.</li>
            </ul>
          </div>

          <div className="space-y-2 bg-slate-50 dark:bg-slate-950 p-3 rounded border border-slate-200 dark:border-slate-800">
            <div className="font-bold text-sky-800 dark:text-sky-400">2. Sụt áp &amp; Tiêu chuẩn cáp (JEAC 8001):</div>
            <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc list-inside leading-relaxed">
              <li><strong>Giới hạn sụt áp:</strong> Khuyến nghị tổng ≤ 4% (Trục chính tủ phân phối ≤ 2% + Mạch nhánh thiết bị ≤ 2%).</li>
              <li><strong>Tổn hao điện kháng:</strong> X tăng tỉ lệ với tần số (X₆₀ = X₅₀ × 1,2).</li>
              <li><strong>Cảnh báo dòng cao:</strong> Dòng điện hệ 200V lớn hơn ~1,9 lần so với 380V, yêu cầu cáp &amp; MCCB lớn hơn tương ứng.</li>
            </ul>
          </div>

          <div className="space-y-2 bg-slate-50 dark:bg-slate-950 p-3 rounded border border-slate-200 dark:border-slate-800">
            <div className="font-bold text-sky-800 dark:text-sky-400">3. Nối đất thiết bị loại D (D種接地工事):</div>
            <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc list-inside leading-relaxed">
              <li><strong>Điện trở yêu cầu:</strong> ≤ 100 Ω (hoặc ≤ 500 Ω khi trang bị relay chống rò ELB cắt trong vòng 0,5 giây) theo Điều 17 Giải thích tiêu chuẩn kỹ thuật thiết bị điện.</li>
              <li><strong>An toàn:</strong> Bắt buộc kiểm tra thứ tự pha và tần số trước khi đóng điện động cơ (n = 120 × f / p).</li>
            </ul>
          </div>

          <div className="space-y-2 bg-slate-50 dark:bg-slate-950 p-3 rounded border border-slate-200 dark:border-slate-800">
            <div className="font-bold text-sky-800 dark:text-sky-400">4. Tụ bù phản kháng &amp; Sóng hài (JIS C 4901):</div>
            <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc list-inside leading-relaxed">
              <li><strong>Điện áp tụ bù:</strong> Dùng tụ định mức 220V / 240V cho hệ 200V.</li>
              <li><strong>Cuộn kháng lọc:</strong> Khuyến nghị dùng cuộn kháng 6% (hoặc 7%) chống cộng hưởng sóng hài thiết bị điện tử công suất.</li>
              <li><strong>Lưu ý:</strong> Không dùng lẫn thiết bị 200V và 380V/400V.</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {standardsList.map((item, idx) => (
          <div key={idx} className="card space-y-3 flex flex-col justify-between hover:border-sky-500/50 transition-colors">
            <div>
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700/60 pb-2 mb-2">
                <span className="font-mono font-bold text-sky-700 dark:text-sky-400 text-sm">{item.code}</span>
                <span className="text-[10px] bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-800/50 px-2 py-0.5 rounded font-mono font-bold">Chính Thức</span>
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 mb-1.5">{item.name}</h3>
              <p className="text-xs text-slate-700 dark:text-slate-300 font-mono leading-relaxed">{item.info}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card space-y-3 bg-sky-50 dark:bg-sky-950/25 border-sky-300 dark:border-sky-600/30">
        <div className="flex items-center gap-2 font-bold text-sm text-sky-800 dark:text-sky-300">
          <ShieldCheck className="w-5 h-5 text-sky-600 dark:text-sky-400" />
          <span>Khuyến Nghị Thiết Kế Từ Kỹ Sư Trưởng EPC</span>
        </div>
        <p className="text-xs text-slate-800 dark:text-slate-200 font-mono leading-relaxed">
          Toàn bộ các kết quả tính toán trong NGOCHIEUPC SOLAR được xây dựng dựa trên phương pháp toán học kỹ thuật điện chuẩn xác (IEC &amp; TCVN). Tuy nhiên, trong hồ sơ thiết kế thi công thực tế, kỹ sư cần khảo sát trực tiếp điều kiện nhiệt độ lắp đặt thực tế, phương pháp đi ống/khay cáp và chủng loại thiết bị cụ thể từ nhà sản xuất để đảm bảo an toàn vận hành dài hạn.
        </p>
      </div>
    </div>
  );
};
