import * as XLSX from "xlsx";
import { CLINICAL_QUESTIONNAIRES } from "../questionnairesData";
import { User, PersonalDetails, AssessmentRecord } from "../types";

/**
 * Technical Client-Side Multi-Sheet Excel Cohort Exporter.
 * Generates an Excel spreadsheet with 25 distinct worksheets (one for each Clinical Questionnaire scale).
 * 
 * Complies with strict Excel formatting:
 * - Row 1: Questionnaire Title positioned over response columns (Cell E1)
 * - Row 2: Standard cohort metadata columns (SL.No, Name, Age, Email) + each question's prompt text
 * - Row 3+: Patient diagnostic submissions, chronologically ordered, with attempts labeled appropriately.
 */
export function exportCohortToExcel(
  records: AssessmentRecord[],
  personalDetails: Record<string, PersonalDetails>,
  usersMap: Record<string, User>
) {
  // Create a new Excel Workbook container
  const wb = XLSX.utils.book_new();

  // Sort assessment records in ascending chronological order (from oldest assessment to present)
  const sortedRecords = [...records].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  // Group assessment records by user ID to track longitudinal attempts for each questionnaire scale
  const userAttemptsCount: Record<string, Record<string, number>> = {};

  // Clean sheet name helper to comply with Excel <= 31 length and special character rules
  const getCleanSheetName = (name: string, fallbackId: string): string => {
    let cleanName = name
      .replace(/[\\/?*\[\]:]/g, " ") // Remove restricted characters
      .replace(/\s+/g, " ")           // Single spaces
      .trim();
    
    // Fallback or truncation to excel sheet limits
    if (cleanName.length > 30) {
      // Prioritize short, highly recognizable initials
      if (cleanName.includes("WHO STEPS")) cleanName = "WHO_STEPS";
      else if (cleanName.includes("Physical Activity")) cleanName = "IPAQ_Physical";
      else if (cleanName.includes("Food Frequency")) cleanName = "FFQ_Dietary";
      else if (cleanName.includes("Pittsburgh Sleep")) cleanName = "PSQI_Sleep";
      else if (cleanName.includes("Patient Health Questionnaire")) cleanName = "PHQ9_Depression";
      else if (cleanName.includes("Generalized Anxiety")) cleanName = "GAD7_Anxiety";
      else if (cleanName.includes("Perceived Stress")) cleanName = "PSS_Stress";
      else if (cleanName.includes("Depression Anxiety Stress Scales")) cleanName = "DASS21_Distress";
      else if (cleanName.includes("Beck Depression")) cleanName = "BDI_Depression";
      else if (cleanName.includes("State-Trait Anxiety")) cleanName = "STAI_Anxiety";
      else if (cleanName.includes("Short Form Health Survey")) cleanName = "SF36_QoL";
      else if (cleanName.includes("World Health Organization Quality")) cleanName = "WHOQOL_QoL";
      else if (cleanName.includes("Fatigue Severity Scale")) cleanName = "FSS_Fatigue";
      else if (cleanName.includes("Visual Analogue Scale")) cleanName = "VAS_Pain";
      else if (cleanName.includes("General Health Questionnaire")) cleanName = "GHQ12_Psych";
      else if (cleanName.includes("Kessler Psychological")) cleanName = "K10_Distress";
      else if (cleanName.includes("Hospital Anxiety")) cleanName = "HADS_Mood";
      else {
        cleanName = cleanName.substring(0, 30);
      }
    }
    return cleanName || fallbackId.toUpperCase();
  };

  // Iterate over all 25 registered questionnaires to build dedicated worksheet tabs
  CLINICAL_QUESTIONNAIRES.forEach((q) => {
    const sheetRows: any[][] = [];

    // Row 1: Header banner containing the specific Questionnaire Name in Column E (index 4)
    const row1: string[] = ["", "", "", "", q.name];
    sheetRows.push(row1);

    // Row 2: Standard Cohort and Question columns
    const headers = [
      "SL.No",
      "Name",
      "Age",
      "Email"
    ];

    // Append each question prompt as subsequent headers
    q.questions.forEach((question) => {
      // Truncate long questions for sheet column readable headers, keep them distinct and communicative
      const cleanPrompt = question.text.length > 70 
        ? question.text.substring(0, 67) + "..." 
        : question.text;
      headers.push(cleanPrompt);
    });
    sheetRows.push(headers);

    // Row 3+: Filter records containing responses for this specific questionnaire
    let serializeNumber = 1;

    sortedRecords.forEach((record) => {
      const qResponse = record.responses && record.responses[q.id];
      if (!qResponse) return; // Skip if participant has not taken this specific questionnaire

      const userId = record.userId;
      const user = usersMap[userId];
      const details = personalDetails[userId];

      // Retrieve display name
      let fullName = "Research Participant";
      if (details?.name) {
        fullName = details.name;
      } else if (user) {
        fullName = `${user.firstName} ${user.lastName}`.trim();
      }

      // Track individual submission count per student for this specific questionnaire scale
      if (!userAttemptsCount[userId]) {
        userAttemptsCount[userId] = {};
      }
      if (!userAttemptsCount[userId][q.id]) {
        userAttemptsCount[userId][q.id] = 0;
      }
      userAttemptsCount[userId][q.id] += 1;

      const attemptNum = userAttemptsCount[userId][q.id];
      let displayNameWithAttempt = fullName;

      // Format attempt tags according to user's "Pre" and "2nd / Post" system
      if (attemptNum === 1) {
        displayNameWithAttempt = `${fullName} (1st Assessment)`;
      } else if (attemptNum === 2) {
        displayNameWithAttempt = `${fullName} (2nd Assessment / Post)`;
      } else {
        displayNameWithAttempt = `${fullName} (${attemptNum}th Assessment)`;
      }

      const age = details?.age ?? "N/A";
      const email = user?.email ?? "N/A";

      // Formulate data row values starting with SL.No, Name, Age, Email
      const dataRow: any[] = [
        serializeNumber++,
        displayNameWithAttempt,
        age,
        email
      ];

      // Map scores matching each specific question ID
      q.questions.forEach((quest) => {
        const score = qResponse.answers && qResponse.answers[quest.id] !== undefined 
          ? qResponse.answers[quest.id] 
          : ""; // Output blank if not answered
        dataRow.push(score);
      });

      sheetRows.push(dataRow);
    });

    // Populate worksheet
    const ws = XLSX.utils.aoa_to_sheet(sheetRows);

    // Apply auto-fitted column width styling in Excel properties
    ws["!cols"] = [
      { wch: 8 },  // SL.No
      { wch: 32 }, // Name + Attempt text
      { wch: 8 },  // Age
      { wch: 28 }, // Email
      ...q.questions.map(() => ({ wch: 36 })) // Roomy spacing for clinical questions
    ];

    // Merge Row 1 across Columns E to G to give beautiful banner (Optional, let sheetjs auto-fit)
    // ws["!merges"] = [
    //   { s: { r: 0, c: 4 }, e: { r: 0, c: 4 + q.questions.length - 1 } }
    // ];

    const cleanSheetName = getCleanSheetName(q.name, q.id);
    XLSX.utils.book_append_sheet(wb, ws, cleanSheetName);
  });

  // Write and auto-trigger client-side browser file download binary attachment
  const timestamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Clinical_Cohort_Research_Data_${timestamp}.xlsx`);
}
