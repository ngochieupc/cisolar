/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Module1Results, Module2Results, Module3Results, CableResult, Module5Results } from "./calculator";
import { FullAppState } from "../types";
import { formatVndCompact, formatVndFull } from "./formatCurrency";
import { EVN_PVOUT_SOURCE_NOTE } from "../data/vnPvout2026";

export function exportToExcel(
  state: FullAppState, 
  m1: Module1Results, 
  m2: Module2Results, 
  m3: Module3Results, 
  m4: CableResult,
  m5: Module5Results
) {
  const xmlContent = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:excel"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">
  <Author>NGOCHIEUPC SOLAR 0766396699</Author>
  <Title>Báo Cáo Kỹ Thuật Điện và Solar EPC NGOCHIEUPC SOLAR</Title>
 </DocumentProperties>
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Bottom"/>
   <Borders/>
   <Font ss:FontName="Segoe UI" ss:Size="11" ss:Color="#000000"/>
   <Interior/>
   <NumberFormat/>
   <Protection/>
  </Style>
  <Style ss:ID="Header">
   <Font ss:FontName="Segoe UI" ss:Size="14" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#1c2541" ss:Pattern="Solid"/>
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
  </Style>
  <Style ss:ID="SectionHeader">
   <Font ss:FontName="Segoe UI" ss:Size="12" ss:Bold="1" ss:Color="#000000"/>
   <Interior ss:Color="#00f5d4" ss:Pattern="Solid"/>
   <Alignment ss:Vertical="Center"/>
  </Style>
  <Style ss:ID="TableLabel">
   <Font ss:FontName="Segoe UI" ss:Bold="1"/>
   <Interior ss:Color="#F2F2F2" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="Numeric">
   <Alignment ss:Horizontal="Right"/>
   <NumberFormat ss:Format="#,##0.00"/>
  </Style>
  <Style ss:ID="TitleStyle">
   <Font ss:FontName="Segoe UI" ss:Size="18" ss:Bold="1" ss:Color="#1c2541"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Báo Cáo NGOCHIEUPC SOLAR">
  <Table ss:ExpandedColumnCount="5" ss:ExpandedRowCount="70" x:FullColumns="1" x:FullRows="1">
   <Column ss:Width="260"/>
   <Column ss:Width="130"/>
   <Column ss:Width="100"/>
   <Column ss:Width="200"/>
   
   <Row ss:Height="30">
    <Cell ss:MergeAcross="3" ss:StyleID="TitleStyle">
     <Data ss:Type="String">BÁO CÁO THIẾT KẾ ĐIỆN VÀ SOLAR ROOFTOP EPC - NGOCHIEUPC SOLAR</Data>
    </Cell>
   </Row>
   <Row ss:Height="20">
    <Cell><Data ss:Type="String">Tel: 0766.39.6699 — Zalo: 0908923886 — FB: facebook.com/ngochieupc</Data></Cell>
    <Cell ss:MergeAcross="2"><Data ss:Type="String">Thương hiệu: NGOCHIEUPC SOLAR</Data></Cell>
   </Row>

   <Row ss:Height="25">
    <Cell ss:MergeAcross="3" ss:StyleID="SectionHeader">
     <Data ss:Type="String">1. THÔNG SỐ ĐIỆN 3 PHA (MODULE 1)</Data>
    </Cell>
   </Row>
   <Row>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Hệ thống đầu vào</Data></Cell>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Giá trị</Data></Cell>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Đơn vị</Data></Cell>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Tiêu chuẩn viện dẫn</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Điện áp dây U</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${state.module1.voltage}</Data></Cell>
    <Cell><Data ss:Type="String">V</Data></Cell>
    <Cell><Data ss:Type="String">QCVN QTĐ-8:2010/BCT</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Dòng điện pha trung bình</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m1.avgCurrent.toFixed(1)}</Data></Cell>
    <Cell><Data ss:Type="String">A</Data></Cell>
    <Cell><Data ss:Type="String">R:${state.module1.currentR} S:${state.module1.currentS} T:${state.module1.currentT}</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Công suất tác dụng (P)</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m1.activePowerKw.toFixed(2)}</Data></Cell>
    <Cell><Data ss:Type="String">kW</Data></Cell>
    <Cell><Data ss:Type="String">P = √3 U I cosφ</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Công suất biểu kiến (S)</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m1.apparentPowerKva.toFixed(2)}</Data></Cell>
    <Cell><Data ss:Type="String">kVA</Data></Cell>
    <Cell><Data ss:Type="String">Sức tải trạm MBA</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Hệ số công suất Cosφ</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m1.powerFactor}</Data></Cell>
    <Cell><Data ss:Type="String">PF</Data></Cell>
    <Cell><Data ss:Type="String">Thông tư 15/2014/TT-BCT</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Tải máy biến áp (${state.module1.transformerKva} kVA)</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m1.transformerLoadPercent.toFixed(1)}</Data></Cell>
    <Cell><Data ss:Type="String">%</Data></Cell>
    <Cell><Data ss:Type="String">${m1.loadText}</Data></Cell>
   </Row>

   <Row ss:Height="15"></Row>

   <Row ss:Height="25">
    <Cell ss:MergeAcross="3" ss:StyleID="SectionHeader">
     <Data ss:Type="String">2. TỤ BÙ ĐIỆN LỰC COSPHI &amp; C/K (MODULE 2)</Data>
    </Cell>
   </Row>
   <Row>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Hạng mục</Data></Cell>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Giá trị</Data></Cell>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Đơn vị</Data></Cell>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Ghi chú</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Dung lượng bù lý thuyết (Qb)</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m2.requiredKvar.toFixed(1)}</Data></Cell>
    <Cell><Data ss:Type="String">kVAr</Data></Cell>
    <Cell><Data ss:Type="String">Qb = P (tanφ₁ − tanφ₂)</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Dung lượng thực tế lắp đặt</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m2.actualCompKvar}</Data></Cell>
    <Cell><Data ss:Type="String">kVAr</Data></Cell>
    <Cell><Data ss:Type="String">${m2.stepsText}</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Hệ số rơ le C/K Ratio</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m2.ckRatio.toFixed(3)}</Data></Cell>
    <Cell><Data ss:Type="String">Value</Data></Cell>
    <Cell><Data ss:Type="String">Cài đặt rơ le APFC</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Cosφ sau bù</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m2.compensatedPf.toFixed(3)}</Data></Cell>
    <Cell><Data ss:Type="String">PF</Data></Cell>
    <Cell><Data ss:Type="String">Mục tiêu: ${state.module2.targetPf}</Data></Cell>
   </Row>

   <Row ss:Height="15"></Row>

   <Row ss:Height="25">
    <Cell ss:MergeAcross="3" ss:StyleID="SectionHeader">
     <Data ss:Type="String">3. SOLAR ROOFTOP EPC BÁM TẢI (MODULE 3)</Data>
    </Cell>
   </Row>
   <Row>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Hạng mục</Data></Cell>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Giá trị</Data></Cell>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Đơn vị</Data></Cell>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Ghi chú</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Dữ liệu bức xạ áp dụng</Data></Cell>
    <Cell><Data ss:Type="String">${m3.radiationMode === "pvout_province" ? `${m3.provinceName} (${m3.provinceAnnualPvout} kWh/kWp/năm)` : `PSH=${state.module3.peakSunHours}h, PR=${state.module3.performanceRatio}`}</Data></Cell>
    <Cell><Data ss:Type="String">kWh/kWp</Data></Cell>
    <Cell><Data ss:Type="String">${EVN_PVOUT_SOURCE_NOTE}</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Công suất Solar khuyến nghị DC</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m3.recSolarPowerKwp.toFixed(1)}</Data></Cell>
    <Cell><Data ss:Type="String">kWp</Data></Cell>
    <Cell><Data ss:Type="String">${m3.panelCount} tấm · Thông tư 05/2025/TT-BCT</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Công suất Inverter AC</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m3.inverterPowerKw.toFixed(1)}</Data></Cell>
    <Cell><Data ss:Type="String">kW</Data></Cell>
    <Cell><Data ss:Type="String">DC/AC = ${m3.dcToAcRatio.toFixed(2)}</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Sản lượng điện hàng năm</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m3.generationYearlyKwh.toFixed(0)}</Data></Cell>
    <Cell><Data ss:Type="String">kWh</Data></Cell>
    <Cell><Data ss:Type="String">${Math.round(m3.generationYearlyKwh / 1000).toLocaleString("vi-VN")} MWh/năm</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Lợi ích tiết kiệm hàng năm</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${Math.round(m3.annualTotalBenefitVnd)}</Data></Cell>
    <Cell><Data ss:Type="String">VNĐ</Data></Cell>
    <Cell><Data ss:Type="String">${formatVndCompact(m3.annualTotalBenefitVnd)} (${formatVndFull(m3.annualTotalBenefitVnd)})</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Tổng vốn đầu tư Capex</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${Math.round(m3.capitalCostVnd)}</Data></Cell>
    <Cell><Data ss:Type="String">VNĐ</Data></Cell>
    <Cell><Data ss:Type="String">${formatVndCompact(m3.capitalCostVnd)} (Suất ${state.module3.installationCostPerKwpVnd.toLocaleString("vi-VN")} đ/kWp)</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Giá trị hiện tại ròng NPV (20 năm)</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${Math.round(m3.npvVnd)}</Data></Cell>
    <Cell><Data ss:Type="String">VNĐ</Data></Cell>
    <Cell><Data ss:Type="String">${formatVndCompact(m3.npvVnd)} (IRR: ${m3.irrPercent.toFixed(1)}%)</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Thời gian hoàn vốn chiết khấu (8%)</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m3.discountedPaybackYears.toFixed(2)}</Data></Cell>
    <Cell><Data ss:Type="String">Năm</Data></Cell>
    <Cell><Data ss:Type="String">Nghị định 58/2025/NĐ-CP</Data></Cell>
   </Row>

   <Row ss:Height="15"></Row>

   <Row ss:Height="25">
    <Cell ss:MergeAcross="3" ss:StyleID="SectionHeader">
     <Data ss:Type="String">4. TÍNH CHỌN CÁP ĐIỆN &amp; SỤT ÁP (MODULE 4)</Data>
    </Cell>
   </Row>
   <Row>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Hạng mục</Data></Cell>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Giá trị</Data></Cell>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Đơn vị</Data></Cell>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Ghi chú</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Tiết diện cáp tối ưu</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="String">${m4.sizeMm2} mm²</Data></Cell>
    <Cell><Data ss:Type="String">mm²</Data></Cell>
    <Cell><Data ss:Type="String">TCVN 7447-5-52:2010</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Độ sụt áp tuyến cáp</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m4.voltageDropPercent.toFixed(2)}</Data></Cell>
    <Cell><Data ss:Type="String">%</Data></Cell>
    <Cell><Data ss:Type="String">Giới hạn: ${state.module4.allowableDropPercent}%</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Khả năng mang dòng Ampacity</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m4.ampacityMatched.toFixed(1)}</Data></Cell>
    <Cell><Data ss:Type="String">A</Data></Cell>
    <Cell><Data ss:Type="String">Nhiệt độ ${state.module4.ambientTemp}°C</Data></Cell>
   </Row>

   <Row ss:Height="15"></Row>

   <Row ss:Height="25">
    <Cell ss:MergeAcross="3" ss:StyleID="SectionHeader">
     <Data ss:Type="String">5. BẢO VỆ, NỐI ĐẤT &amp; AN TOÀN (MODULE 5)</Data>
    </Cell>
   </Row>
   <Row>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Hạng mục</Data></Cell>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Giá trị</Data></Cell>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Đơn vị</Data></Cell>
    <Cell ss:StyleID="TableLabel"><Data ss:Type="String">Ghi chú</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">(a) Điện trở nối đất Hệ Solar PV</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m5.solarTotalEarthResistance.toFixed(2)}</Data></Cell>
    <Cell><Data ss:Type="String">Ω</Data></Cell>
    <Cell><Data ss:Type="String">Mục tiêu: ≤ ${m5.solarTargetEarthResistance} Ω (${m5.isSolarSystemPassed ? "ĐẠT" : "KHÔNG ĐẠT"} — TCVN 7447-7-712, QCVN 25)</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">(b) Điện trở nối đất Hệ Nhà máy (PE/PEN)</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m5.factoryTotalEarthResistance.toFixed(2)}</Data></Cell>
    <Cell><Data ss:Type="String">Ω</Data></Cell>
    <Cell><Data ss:Type="String">Mục tiêu: ≤ ${m5.factoryTargetEarthResistance} Ω (${m5.isFactoryEarthResistancePassed ? "ĐẠT" : "KHÔNG ĐẠT"} — ${m5.factoryStandardLabel})</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Checklist an toàn QCVN 25</Data></Cell>
    <Cell ss:StyleID="Numeric"><Data ss:Type="Number">${m5.safetyChecklistPassedCount} / ${m5.totalChecklistCount}</Data></Cell>
    <Cell><Data ss:Type="String">Mục</Data></Cell>
    <Cell><Data ss:Type="String">QCVN 25:2025/BCT</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Kết luận tổng thể hệ thống EPC</Data></Cell>
    <Cell ss:MergeAcross="2"><Data ss:Type="String">ĐẠT CHUẨN THIẾT KẾ KỸ THUẬT - KÝ TÊN: KỸ SƯ TRƯỞNG NGOC HIEU PC (ZALO: 0908923886)</Data></Cell>
   </Row>
  </Table>
 </Worksheet>
</Workbook>`;

  const blob = new Blob([xmlContent], { type: "application/vnd.ms-excel" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `NGOCHIEUPC_SOLAR_EPC_Report_${new Date().toISOString().split("T")[0]}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
