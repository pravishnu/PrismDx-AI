import { jsPDF } from "jspdf";
import { PersonalDetails, QuestionnaireResponse, AIPrediction } from "../types";

export function generatePDFReport(
  personalDetails: PersonalDetails,
  currentResponses: Record<string, QuestionnaireResponse>,
  currentPrediction: AIPrediction
) {
  // Create document: portrait, millimeters, A4
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  let pageNum = 1;

  // Helper: Draw professional header and footer margins on current page
  const drawPageDecorations = (pdf: jsPDF, page: number) => {
    // 1. Top border rule
    pdf.setDrawColor(79, 70, 229); // Indigo-600
    pdf.setLineWidth(1);
    pdf.line(15, 12, 195, 12);

    // 2. Top labels
    pdf.setFont("Helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(79, 70, 229);
    pdf.text("AI CLINICAL RISK INTELLIGENCE SUMMARY", 15, 9);

    pdf.setFont("Helvetica", "normal");
    pdf.setTextColor(100, 116, 139); // Slate-500
    pdf.text("EPIDEMIOLOGICAL LIFESTYLE SURVEILLANCE • RESEARCH SPECIFICATION", 98, 9);

    // 3. Bottom border rule
    pdf.setDrawColor(226, 232, 240); // Slate-200
    pdf.setLineWidth(0.5);
    pdf.line(15, 280, 195, 280);

    // 4. Bottom labels
    pdf.setFont("Helvetica", "normal");
    pdf.setFontSize(7.5);
    pdf.setTextColor(148, 163, 184); // Slate-400
    pdf.text(
      "CONFIDENTIAL MEDICAL REPORT • Formulated via PITTSBURGH SLEEP QUALITY INDEX (PSQI) & IPAQ Standards",
      15,
      284
    );
    pdf.text(`Patient Assessment Page ${page}`, 172, 284);
  };

  // Initial page decorations
  drawPageDecorations(doc, pageNum);

  let y = 22; // starting Y below top header line

  // Helper to flow Y and perform automatic page break
  const ensureSpace = (heightNeeded: number) => {
    if (y + heightNeeded > 274) {
      doc.addPage();
      pageNum++;
      drawPageDecorations(doc, pageNum);
      y = 22; // Reset Y on next page
    }
  };

  // Title section
  ensureSpace(16);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42); // Slate-900
  doc.text("AI DIAGNOSTIC REPORT", 15, y);
  
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(79, 70, 229); // Indigo
  doc.text("PREDICTIVE ADVISORY & CLINICAL RISK STATUS", 15, y + 4.5);
  y += 9.5;

  // Patient Profile Header Block (Slate Card)
  ensureSpace(28);
  doc.setFillColor(248, 250, 252); // Slate-50
  doc.roundedRect(15, y, 180, 24, 3, 3, "F");

  // Border stroke left column
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.roundedRect(15, y, 180, 24, 3, 3, "S");

  doc.setTextColor(15, 23, 42);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Patient Full Name:", 20, y + 6);
  doc.setFont("Helvetica", "normal");
  doc.text(personalDetails.name || "N/A", 52, y + 6);

  doc.setFont("Helvetica", "bold");
  doc.text("Age / Gender Constraints:", 20, y + 11.5);
  doc.setFont("Helvetica", "normal");
  doc.text(`${personalDetails.age} Years  /  ${personalDetails.gender}`, 62, y + 11.5);

  doc.setFont("Helvetica", "bold");
  doc.text("Emergency Contacts:", 20, y + 17);
  doc.setFont("Helvetica", "normal");
  doc.text(personalDetails.contactNumber || "N/A", 55, y + 17);

  // Right column inside card
  doc.setFont("Helvetica", "bold");
  doc.text("Risk Registry Stamp:", 110, y + 6);
  doc.setFont("Helvetica", "normal");
  doc.setTextColor(79, 70, 229);
  doc.text("Epidemiological Sandbox Sandbox", 146, y + 6);

  doc.setTextColor(15, 23, 42);
  doc.setFont("Helvetica", "bold");
  doc.text("Surveillance Timeline:", 110, y + 11.5);
  doc.setFont("Helvetica", "normal");
  doc.text(new Date(currentPrediction.generatedAt).toLocaleString(), 148, y + 11.5);

  doc.setFont("Helvetica", "bold");
  doc.text("Clinical Center Access:", 110, y + 17);
  doc.setFont("Helvetica", "normal");
  doc.text("Doctor / Research Level Privilege", 148, y + 17);

  y += 28.5;

  // AI Triage Stratification Alert Banner (High Contrast block matching risk level)
  const getRiskColorConfig = (lvl: string) => {
    switch (lvl) {
      case "Severe":
        return { bg: [254, 242, 242], border: [239, 68, 68], text: [185, 28, 28] }; // Red
      case "High":
        return { bg: [255, 247, 237], border: [249, 115, 22], text: [194, 65, 12] }; // Orange
      case "Moderate":
        return { bg: [254, 252, 232], border: [245, 158, 11], text: [180, 83, 9] }; // Amber
      case "Low":
      default:
        return { bg: [240, 253, 250], border: [20, 184, 166], text: [13, 148, 136] }; // Teal
    }
  };

  const riskCfg = getRiskColorConfig(currentPrediction.riskLevel);
  
  // Calculate dynamic heights for Alert block
  const alertLines = doc.splitTextToSize(currentPrediction.alertMessage, 166);
  const primaryRisksStr = currentPrediction.primaryRisks.join(", ");
  const riskLines = doc.splitTextToSize(`Primary Clinical Targets: ${primaryRisksStr}`, 166);
  
  const alertBlockHeight = 16 + (alertLines.length * 4.5) + (riskLines.length * 4.5);
  ensureSpace(alertBlockHeight);

  // Draw background card
  doc.setFillColor(riskCfg.bg[0], riskCfg.bg[1], riskCfg.bg[2]);
  doc.roundedRect(15, y, 180, alertBlockHeight, 3.5, 3.5, "F");

  // Left solid accent bar
  doc.setFillColor(riskCfg.border[0], riskCfg.border[1], riskCfg.border[2]);
  doc.rect(15, y, 4, alertBlockHeight, "F");

  // Stroke border
  doc.setDrawColor(riskCfg.border[0], riskCfg.border[1], riskCfg.border[2]);
  doc.setLineWidth(0.3);
  doc.roundedRect(15, y, 180, alertBlockHeight, 3.5, 3.5, "S");

  // Alert Text Inside
  let alertY = y + 6.5;
  doc.setTextColor(riskCfg.text[0], riskCfg.text[1], riskCfg.text[2]);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(11);
  doc.text(`TRIAGE RISK CLASS: ${currentPrediction.riskLevel.toUpperCase()}`, 22, alertY);
  alertY += 6.5;

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(9);
  alertLines.forEach((line: string) => {
    doc.text(line, 22, alertY);
    alertY += 4.5;
  });

  doc.setFont("Helvetica", "bold");
  riskLines.forEach((line: string) => {
    doc.text(line, 22, alertY);
    alertY += 4.5;
  });

  y += alertBlockHeight + 6;

  // Diagnostic Executive Summary
  const summaryLines = doc.splitTextToSize(currentPrediction.summary, 178);
  const summaryBlockHeight = 12 + (summaryLines.length * 4.5);
  ensureSpace(summaryBlockHeight);

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42); // Slate-900
  doc.text("EXECUTIVE MEDICAL SUMMARY", 15, y);
  
  // Tiny line below header
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(0.5);
  doc.line(15, y + 2, 70, y + 2);
  y += 7;

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85); // Slate-700
  summaryLines.forEach((line: string) => {
    doc.text(line, 15, y);
    y += 4.5;
  });
  y += 5; // Spacing below summary

  // CLINICAL CATEGORY BAR CHARTS (Representing clinical questionnaire scores & burden percentage)
  ensureSpace(12);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text("CLINICAL BURDEN PROFILE BY CATEGORY", 15, y);
  
  // Tiny line
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(0.5);
  doc.line(15, y + 2, 85, y + 2);
  y += 7.5;

  const responsesArray = Object.entries(currentResponses);
  const chartHeightNeeded = responsesArray.length * 15;
  ensureSpace(chartHeightNeeded);

  responsesArray.forEach(([qId, val]) => {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);

    let formatTitle = qId.toUpperCase();
    if (qId.toUpperCase() === "STEPS") formatTitle = "WHO STEPS Surveillance (Metabolism & Vitals)";
    if (qId.toUpperCase() === "IPAQ") formatTitle = "IPAQ Physical Mobility Score";
    if (qId.toUpperCase() === "FFQ") formatTitle = "FFQ Food Intake Frequency Index";
    if (qId.toUpperCase() === "PSQI") formatTitle = "Pittsburg Sleep Quality Index (PSQI)";

    doc.text(`${formatTitle}: ${val.score} / ${val.maxScore}`, 15, y);
    
    // Draw right-aligned percentage block
    const percentage = Math.round((val.score / val.maxScore) * 100);
    doc.setFont("Helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(`Burden percentage: ${percentage}% (` + val.interpretation + ")", 120, y);

    // Draw Visual Horisontal Progress Bar Chart
    y += 2.2;
    // Track Background Rect
    doc.setFillColor(226, 232, 240); // Slate-200
    doc.roundedRect(15, y, 180, 4, 1.5, 1.5, "F");

    // Dynamic Fill Rect represent progress bar
    if (percentage > 0) {
      doc.setFillColor(79, 70, 229); // Indigo theme color
      const fillWidth = Math.min((percentage / 100) * 180, 180);
      doc.roundedRect(15, y, fillWidth, 4, 1.5, 1.5, "F");
    }

    y += 8.3; // spacer step to next item
  });
  y += 4;

  // New Page for Physiological Systems Matrix and Clinical Guidelines
  doc.addPage();
  pageNum++;
  drawPageDecorations(doc, pageNum);
  y = 22; // reset Y

  ensureSpace(12);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text("PHYSIOLOGICAL SYSTEM STATUS ANALYSIS", 15, y);
  
  // Underline
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(0.5);
  doc.line(15, y + 2, 85, y + 2);
  y += 7.5;

  const getStatusColorConfig = (status: string) => {
    switch (status) {
      case "Critical":
        return { fill: [254, 226, 226], text: [185, 28, 28], label: "CRITICAL" };
      case "At Risk":
        return { fill: [254, 243, 199], text: [180, 83, 9], label: "AT RISK" };
      case "Healthy":
      default:
        return { fill: [204, 251, 241], text: [13, 148, 136], label: "HEALTHY" };
    }
  };

  currentPrediction.systemAnalyses.forEach((sys) => {
    const statusCfg = getStatusColorConfig(sys.status);
    const detailLines = doc.splitTextToSize(sys.details, 178);
    const rowHeight = 12 + (detailLines.length * 4.5);

    ensureSpace(rowHeight);

    // Box surround
    doc.setFillColor(248, 250, 252); // Soft gray
    doc.roundedRect(15, y, 180, rowHeight - 2, 2, 2, "F");
    
    doc.setDrawColor(241, 245, 249);
    doc.setLineWidth(0.3);
    doc.roundedRect(15, y, 180, rowHeight - 2, 2, 2, "S");

    // Header system name inside row
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42); // Slate-900
    doc.text(sys.system.toUpperCase(), 20, y + 5.5);

    // Draw formatted status label badge
    doc.setFillColor(statusCfg.fill[0], statusCfg.fill[1], statusCfg.fill[2]);
    doc.roundedRect(165, y + 2.5, 24, 4.5, 1, 1, "F");

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(statusCfg.text[0], statusCfg.text[1], statusCfg.text[2]);
    // Center text coordinates
    doc.text(statusCfg.label, 177, y + 5.6, { align: "center" });

    // Details paragraph
    let detailY = y + 10.5;
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105); // Slate-600
    detailLines.forEach((line: string) => {
      doc.text(line, 20, detailY);
      detailY += 4.5;
    });

    y += rowHeight;
  });
  y += 5;

  // AI lifestyle guidance and clinical directives
  ensureSpace(12);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text("CLINICIAL DIRECTS & LIFESTYLE INTERVENTIONS", 15, y);

  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(0.5);
  doc.line(15, y + 2, 95, y + 2);
  y += 7.5;

  currentPrediction.recommendations.forEach((rec, idx) => {
    const wrappedRec = doc.splitTextToSize(`${idx + 1}.  ${rec}`, 174);
    const itemHeight = wrappedRec.length * 4.5 + 3.5;
    
    ensureSpace(itemHeight);

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);

    let recY = y + 4;
    wrappedRec.forEach((line: string) => {
      doc.text(line, 18, recY);
      recY += 4.5;
    });

    y += itemHeight;
  });

  y += 2.5;

  // Clinical warnings note at bottom
  const advisoryText = "Institutional Health Warning Note: These metrics have been computed model-side using verified public lifestyle indices. Any strenuous therapeutic changes, physical patterns revision, or medications titration must first undergo individual cross-examination by personal medical physicians and primary clinicians.";
  const advisoryLines = doc.splitTextToSize(advisoryText, 172);
  const advisoryHeight = 10 + advisoryLines.length * 4;
  ensureSpace(advisoryHeight);

  doc.setFillColor(240, 249, 255); // Sky-50
  doc.roundedRect(15, y, 180, advisoryHeight - 2, 2.5, 2.5, "F");

  doc.setDrawColor(186, 230, 253); // Sky-200
  doc.roundedRect(15, y, 180, advisoryHeight - 2, 2.5, 2.5, "S");

  let advisoryY = y + 5.5;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(7, 89, 133); // Sky-900
  doc.text("Clinical Safety Guideline Notice:", 19, advisoryY);
  advisoryY += 4.2;

  doc.setFont("Helvetica", "italic");
  doc.setFontSize(7.5);
  doc.setTextColor(3, 105, 161); // Sky-700
  advisoryLines.forEach((line: string) => {
    doc.text(line, 19, advisoryY);
    advisoryY += 3.8;
  });

  // Save the PDF locally for the user with patient formatted file stamp
  const formattedName = (personalDetails.name || "patient").replace(/\s+/g, "_").toLowerCase();
  doc.save(`risk_report_${formattedName}_${Date.now()}.pdf`);
}
