import { QuestionnaireMeta } from "./types";

// Helper to generate generic options
const standardFrequency = [
  { value: 0, label: "Never" },
  { value: 1, label: "Rarely (1-2 days/month)" },
  { value: 2, label: "Sometimes (1-2 days/week)" },
  { value: 3, label: "Often (3-5 days/week)" },
  { value: 4, label: "Always / Daily" }
];

const sleepTroubleOptions = [
  { value: 0, label: "Not at all" },
  { value: 1, label: "Less than once a week" },
  { value: 2, label: "Once or twice a week" },
  { value: 3, label: "Three or more times a week" }
];

const psychologicalSeverity = [
  { value: 0, label: "Not at all" },
  { value: 1, label: "Several days" },
  { value: 2, label: "More than half the days" },
  { value: 3, label: "Nearly every day" }
];

const generalAgreement = [
  { value: 4, label: "Strongly Agree / Excellent" },
  { value: 3, label: "Agree / Good" },
  { value: 2, label: "Neutral / Fair" },
  { value: 1, label: "Disagree / Poor" },
  { value: 0, label: "Strongly Disagree / Very Poor" }
];

export const CLINICAL_QUESTIONNAIRES: QuestionnaireMeta[] = [
  // ----------------------------------------------------
  // SECTION-1 & SECTION-2 COMMON QUESTIONNAIRES
  // ----------------------------------------------------
  {
    id: "steps",
    name: "WHO STEPS NCD Surveillance",
    section: 1,
    category: "Lifestyle",
    lockDurationDays: 30,
    description: "World Health Organization STEPwise approach for chronic non-communicable disease risk factors.",
    uses: "Measures tobacco use, alcohol usage, diet (fruit/vegetable portions), and basic cardiovascular physical markers.",
    questions: [
      {
        id: "steps_1",
        text: "Do you currently smoke any tobacco products daily?",
        options: [
          { value: 4, label: "Yes, heavily (>10 cigarettes/day)" },
          { value: 2, label: "Yes, moderately (<10 cigarettes/day)" },
          { value: 1, label: "Occasionally / Non-daily" },
          { value: 0, label: "No, never" }
        ],
        mandatory: true
      },
      {
        id: "steps_2",
        text: "How many servings of fruits and/or vegetables do you eat on average per day?",
        options: [
          { value: 0, label: "5 or more servings (optimal)" },
          { value: 1, label: "3-4 servings" },
          { value: 2, label: "1-2 servings" },
          { value: 4, label: "Less than 1 serving (high risk)" }
        ],
        mandatory: true
      },
      {
        id: "steps_3",
        text: "How often do you consume processed foods high in sodium / salt?",
        options: standardFrequency,
        mandatory: true
      },
      {
        id: "steps_4",
        text: "Do you have a family history of diabetes, hypertension, or heart disease?",
        options: [
          { value: 4, label: "Yes, multiple primary relatives" },
          { value: 2, label: "Yes, single primary relative" },
          { value: 1, label: "Yes, second degree relatives" },
          { value: 0, label: "No family history" }
        ],
        mandatory: true
      }
    ]
  },
  {
    id: "ipaq",
    name: "IPAQ (Physical Activity)",
    section: 1,
    category: "Lifestyle",
    lockDurationDays: 7,
    description: "International Physical Activity Questionnaire.",
    uses: "Categorizes physical activity levels (Metabolic Equivalent of Task minutes/week) into low, moderate, or high active states.",
    questions: [
      {
        id: "ipaq_1",
        text: "How many days did you do vigorous physical activities (e.g. heavy lifting, running, gym) in the last week?",
        options: [
          { value: 0, label: "5 or more days" },
          { value: 1, label: "3-4 days" },
          { value: 2, label: "1-2 days" },
          { value: 4, label: "No vigorous activity (sedentary)" }
        ],
        mandatory: true
      },
      {
        id: "ipaq_2",
        text: "How much time did you usually spend sitting on a typical weekday?",
        options: [
          { value: 4, label: "More than 8 hours daily" },
          { value: 3, label: "5 to 8 hours daily" },
          { value: 1, label: "2 to 5 hours daily" },
          { value: 0, label: "Less than 2 hours daily" }
        ],
        mandatory: true
      },
      {
        id: "ipaq_3",
        text: "Do you walk or bicycle for transit/recreation for at least 30 minutes daily?",
        options: [
          { value: 0, label: "Yes, almost every day" },
          { value: 1, label: "3-4 times a week" },
          { value: 2, label: "1-2 times a week" },
          { value: 4, label: "Rarely or never" }
        ],
        mandatory: true
      }
    ]
  },
  {
    id: "ffq",
    name: "Food Frequency (FFQ)",
    section: 1,
    category: "Lifestyle",
    lockDurationDays: 30,
    description: "Standard Food Frequency Assessment for cardiovascular and diabetic risks.",
    uses: "Evaluates the balance of macro/micronutrients and potential inflammatory dietary burdens.",
    questions: [
      {
        id: "ffq_1",
        text: "How often do you drink sugar-sweetened beverages (soda, sweetened tea, energy drinks)?",
        options: standardFrequency,
        mandatory: true
      },
      {
        id: "ffq_2",
        text: "How often do you consume deep-fried foods or fast food meals?",
        options: standardFrequency,
        mandatory: true
      },
      {
        id: "ffq_3",
        text: "How often do you eat whole grains, nuts, and healthy fats (olive oil, avocados)?",
        options: [
          { value: 0, label: "Daily / Dynamic balance" },
          { value: 1, label: "3-5 times a week" },
          { value: 2, label: "Sometimes (1-2 times/week)" },
          { value: 4, label: "Rarely or never" }
        ],
        mandatory: true
      }
    ]
  },
  {
    id: "gpaq",
    name: "Global Physical Activity (GPAQ)",
    section: 1,
    category: "Lifestyle",
    lockDurationDays: 30,
    description: "WHO Global Physical Activity questionnaire profiling activity across activity domains.",
    uses: "Differentiates occupational activity, travel routing, and active leisure markers.",
    questions: [
      {
        id: "gpaq_1",
        text: "Does your work involve high-intensity activity that increases heart rate for at least 10 minutes?",
        options: [
          { value: 0, label: "Yes, major physical labor daily" },
          { value: 2, label: "Yes, moderate activity / standing job" },
          { value: 4, label: "No, desk-bound/strictly sedentary" }
        ],
        mandatory: true
      }
    ]
  },
  {
    id: "audit",
    name: "AUDIT (Alcohol Index)",
    section: 1,
    category: "Lifestyle",
    lockDurationDays: 30,
    description: "Alcohol Use Disorders Identification Test developed by WHO.",
    uses: "Evaluates hazardous and harmful alcohol consumption patterns and potential dependency.",
    questions: [
      {
        id: "audit_1",
        text: "How often do you have a drink containing alcohol?",
        options: [
          { value: 0, label: "Never" },
          { value: 1, label: "Monthly or less" },
          { value: 2, label: "2 to 4 times a month" },
          { value: 3, label: "2 to 3 times a week" },
          { value: 4, label: "4 or more times a week" }
        ],
        mandatory: true
      },
      {
        id: "audit_2",
        text: "How many drinks containing alcohol do you have on a typical day when you are drinking?",
        options: [
          { value: 0, label: "1 or 2" },
          { value: 1, label: "3 or 4" },
          { value: 2, label: "5 or 6" },
          { value: 3, label: "7 to 9" },
          { value: 4, label: "10 or more" }
        ],
        mandatory: true
      }
    ]
  },
  {
    id: "ftnd",
    name: "FTND (Nicotine Dependence)",
    section: 1,
    category: "Lifestyle",
    lockDurationDays: 30,
    description: "Fagerström Test for Nicotine Dependence questionnaire scaling cigarette craving intensity.",
    uses: "Determines biological/behavioral nicotine dependency and custom quitting protocols.",
    questions: [
      {
        id: "ftnd_1",
        text: "How soon after you wake up do you smoke your first cigarette?",
        options: [
          { value: 3, label: "Within 5 minutes" },
          { value: 2, label: "6 to 30 minutes" },
          { value: 1, label: "31 to 60 minutes" },
          { value: 0, label: "After 60 minutes" }
        ],
        mandatory: true
      }
    ]
  },

  // ----------------------------------------------------
  // SLEEP & DAILY ACTIVITY
  // ----------------------------------------------------
  {
    id: "psqi",
    name: "PSQI (Sleep Quality Index)",
    section: 1,
    category: "Sleep",
    lockDurationDays: 30,
    description: "Pittsburgh Sleep Quality Index measuring standard sleep hygiene over a 1-month period.",
    uses: "Provides global scores indicating pathological sleep deprivation or circadian misalignment.",
    questions: [
      {
        id: "psqi_1",
        text: "During the past month, how would you rate your sleep quality overall?",
        options: [
          { value: 0, label: "Very good" },
          { value: 1, label: "Fairly good" },
          { value: 2, label: "Fairly bad" },
          { value: 3, label: "Very bad" }
        ],
        mandatory: true
      },
      {
        id: "psqi_2",
        text: "How long does it usually take you to fall asleep each night?",
        options: [
          { value: 0, label: "Less than 15 minutes" },
          { value: 1, label: "16-30 minutes" },
          { value: 2, label: "31-60 minutes" },
          { value: 3, label: "More than 60 minutes" }
        ],
        mandatory: true
      },
      {
        id: "psqi_3",
        text: "During the past month, how many hours of actual sleep did you get at night?",
        options: [
          { value: 0, label: "7 or more hours (recommended)" },
          { value: 1, label: "6 to 7 hours" },
          { value: 2, label: "5 to 6 hours" },
          { value: 3, label: "Less than 5 hours (severe debt)" }
        ],
        mandatory: true
      }
    ]
  },
  {
    id: "ess",
    name: "Epworth Sleepiness Scale (ESS)",
    section: 1,
    category: "Sleep",
    lockDurationDays: 14,
    description: "Standard self-administered questionnaire determining daytime hypersomnolence risk.",
    uses: "Measures probability of falling asleep during active social/leisure events.",
    questions: [
      {
        id: "ess_1",
        text: "Chance of dozing while sitting and reading:",
        options: [
          { value: 0, label: "Would never doze" },
          { value: 1, label: "Slight chance of dozing" },
          { value: 2, label: "Moderate chance of dozing" },
          { value: 3, label: "High chance of dozing" }
        ],
        mandatory: true
      },
      {
        id: "ess_2",
        text: "Chance of dozing while watching TV:",
        options: [
          { value: 0, label: "Would never doze" },
          { value: 1, label: "Slight chance of dozing" },
          { value: 2, label: "Moderate chance of dozing" },
          { value: 3, label: "High chance of dozing" }
        ],
        mandatory: true
      },
      {
        id: "ess_3",
        text: "Chance of dozing while sitting inactive in a public place (e.g. theater, meeting):",
        options: [
          { value: 0, label: "Would never doze" },
          { value: 1, label: "Slight chance of dozing" },
          { value: 2, label: "Moderate chance of dozing" },
          { value: 3, label: "High chance of dozing" }
        ],
        mandatory: true
      }
    ]
  },
  {
    id: "isi",
    name: "Insomnia Severity Index (ISI)",
    section: 1,
    category: "Sleep",
    lockDurationDays: 7,
    description: "A 7-item clinical diagnostic tool evaluating subjective perception of sleep onset and sleep maintenance.",
    uses: "Identifies clinical insomnia syndromes and therapeutic tracking markers.",
    questions: [
      {
        id: "isi_1",
        text: "Rate your current difficulty falling asleep:",
        options: [
          { value: 0, label: "None" },
          { value: 1, label: "Mild" },
          { value: 2, label: "Moderate" },
          { value: 3, label: "Severe" },
          { value: 4, label: "Very Severe" }
        ],
        mandatory: true
      },
      {
        id: "isi_2",
        text: "How satisfied are you with your current sleep pattern?",
        options: [
          { value: 0, label: "Very Satisfied" },
          { value: 1, label: "Satisfied" },
          { value: 2, label: "Moderately Satisfied" },
          { value: 3, label: "Unsatisfied" },
          { value: 4, label: "Very Unsatisfied" }
        ],
        mandatory: true
      }
    ]
  },
  {
    id: "mctq",
    name: "Munich Chronotype (MCTQ)",
    section: 1,
    category: "Sleep",
    lockDurationDays: 30,
    description: "Evaluates individual sleep/wake timings on workdays versus free days.",
    uses: "Calculates social jetlag and clarifies morningness/eveningness (chronotype).",
    questions: [
      {
        id: "mctq_1",
        text: "On days off/free days, do you wake up spontaneously without an alarm clock?",
        options: [
          { value: 0, label: "Always spontaneously" },
          { value: 1, label: "Usually spontaneously" },
          { value: 3, label: "Sometimes with alarms" },
          { value: 4, label: "Always with alarms" }
        ],
        mandatory: true
      }
    ]
  },
  {
    id: "shi",
    name: "Sleep Hygiene Index (SHI)",
    section: 1,
    category: "Sleep",
    lockDurationDays: 30,
    description: "Assesses common sleep habits and nocturnal behaviors.",
    uses: "Correlates lifestyle choices (screen time, late food) to overall micro-arousal frequency.",
    questions: [
      {
        id: "shi_1",
        text: "Do you use bedroom space for non-sleep activities (watching TV, using phone, playing laptop)?",
        options: standardFrequency,
        mandatory: true
      }
    ]
  },
  {
    id: "kss",
    name: "Karolinska Sleepiness Scale (KSS)",
    section: 1,
    category: "Sleep",
    lockDurationDays: 7,
    description: "A highly sensitive scale matching psychological sleepiness to EEG brain waves.",
    uses: "Measures acute drowsiness and immediate performance capabilities.",
    questions: [
      {
        id: "kss_1",
        text: "How sleepy do you feel right now?",
        options: [
          { value: 0, label: "1 - Extremely alert" },
          { value: 1, label: "3 - Alert" },
          { value: 2, label: "5 - Moderate / neither alert nor sleepy" },
          { value: 3, label: "7 - Sleepy, but not hard to stay awake" },
          { value: 4, label: "9 - Extremely sleepy, fighting sleep" }
        ],
        mandatory: true
      }
    ]
  },

  // ----------------------------------------------------
  // PSYCHOLOGICAL
  // ----------------------------------------------------
  {
    id: "phq9",
    name: "Patient Health (PHQ-9)",
    section: 1,
    category: "Psychological",
    lockDurationDays: 14,
    description: "Standard self-administered depression screener based on DSM-5 diagnostic criteria.",
    uses: "Quantifies depression severity to help determine clinical triage needs.",
    questions: [
      {
        id: "phq9_1",
        text: "Little interest or pleasure in doing things over the last 2 weeks:",
        options: psychologicalSeverity,
        mandatory: true
      },
      {
        id: "phq9_2",
        text: "Feeling down, depressed, or hopeless over the last 2 weeks:",
        options: psychologicalSeverity,
        mandatory: true
      },
      {
        id: "phq9_3",
        text: "Trouble falling or staying asleep, or sleeping too much:",
        options: psychologicalSeverity,
        mandatory: true
      },
      {
        id: "phq9_4",
        text: "Feeling tired or having little energy:",
        options: psychologicalSeverity,
        mandatory: true
      }
    ]
  },
  {
    id: "gad7",
    name: "Generalized Anxiety (GAD-7)",
    section: 1,
    category: "Psychological",
    lockDurationDays: 14,
    description: "Consolidated anxiety rating index profiling symptoms over the past fortnight.",
    uses: "Supports tracking of persistent worry, motor tension, and somatic arousal profiles.",
    questions: [
      {
        id: "gad7_1",
        text: "Feeling nervous, anxious, or on edge:",
        options: psychologicalSeverity,
        mandatory: true
      },
      {
        id: "gad7_2",
        text: "Not being able to stop or control worrying:",
        options: psychologicalSeverity,
        mandatory: true
      },
      {
        id: "gad7_3",
        text: "Worrying too much about different things:",
        options: psychologicalSeverity,
        mandatory: true
      }
    ]
  },
  {
    id: "pss",
    name: "Perceived Stress Scale (PSS)",
    section: 1,
    category: "Psychological",
    lockDurationDays: 14,
    description: "Evaluates the degree to which life events are appraised as unpredictable, uncontrollable, and overloading.",
    uses: "Measures overall perceived stress levels and cognitive coping resources.",
    questions: [
      {
        id: "pss_1",
        text: "In the last month, how often have you felt that you were unable to control important things in your life?",
        options: standardFrequency,
        mandatory: true
      },
      {
        id: "pss_2",
        text: "In the last month, how often have you felt high-level nervousness or stress?",
        options: standardFrequency,
        mandatory: true
      }
    ]
  },
  {
    id: "dass21",
    name: "DASS-21 (Tri-Axis Distress)",
    section: 1,
    category: "Psychological",
    lockDurationDays: 14,
    description: "Clinically validated index measuring the three core psychological states: Depression, Anxiety, and Stress.",
    uses: "Supplies multi-axis dimensional health indicators and profiles emotional distress severity.",
    questions: [
      {
        id: "dass21_1",
        text: "I found it hard to wind down and relax:",
        options: psychologicalSeverity,
        mandatory: true
      },
      {
        id: "dass21_2",
        text: "I felt that I was using a lot of nervous energy:",
        options: psychologicalSeverity,
        mandatory: true
      },
      {
        id: "dass21_3",
        text: "I felt that I had nothing to look forward to:",
        options: psychologicalSeverity,
        mandatory: true
      }
    ]
  },
  {
    id: "bdiii",
    name: "Beck Depression (BDI-II)",
    section: 1,
    category: "Psychological",
    lockDurationDays: 14,
    description: "Formulates cognitive, emotional, and physical indicators of depressive states.",
    uses: "Standardized tool for analyzing cognitive distortion severity in academic and clinical setups.",
    questions: [
      {
        id: "bdiii_1",
        text: "Rate your overall level of pessimism / positive outlook:",
        options: [
          { value: 0, label: "I am not discouraged about my future" },
          { value: 1, label: "I feel more discouraged about my future than I used to be" },
          { value: 2, label: "I do not expect things to work out for me" },
          { value: 3, label: "I feel my future is hopeless and will only get worse" }
        ],
        mandatory: true
      }
    ]
  },
  {
    id: "stai",
    name: "State-Trait Anxiety (STAI)",
    section: 1,
    category: "Psychological",
    lockDurationDays: 14,
    description: "Distinguishes between temporary 'state anxiety' and long-term 'trait anxiety'.",
    uses: "Differentiates state-dependent hyper-reactivity from underlying chronic personality traits.",
    questions: [
      {
        id: "stai_1",
        text: "In general, I worry too much over something that really doesn't matter:",
        options: psychologicalSeverity,
        mandatory: true
      }
    ]
  },

  // ----------------------------------------------------
  // PHYSIOLOGICAL & QUALITY OF LIFE
  // ----------------------------------------------------
  {
    id: "sf36",
    name: "SF-36 Health Survey",
    section: 1,
    category: "Physiological",
    lockDurationDays: 30,
    description: "Generic status questionnaire measuring multi-dimensional health parameters.",
    uses: "Details physical constraints, pain, energy, social limitations, and mental health.",
    questions: [
      {
        id: "sf36_1",
        text: "Does your health now limit you in moderate activities like vacuuming, moving furniture, or slow jogging?",
        options: [
          { value: 0, label: "No, not limited at all" },
          { value: 1, label: "Yes, limited a little" },
          { value: 3, label: "Yes, limited a lot" }
        ],
        mandatory: true
      },
      {
        id: "sf36_2",
        text: "How much bodily pain have you had during the past 4 weeks?",
        options: [
          { value: 0, label: "None at all" },
          { value: 1, label: "Very mild" },
          { value: 2, label: "Moderate" },
          { value: 3, label: "Severe" },
          { value: 4, label: "Very Severe" }
        ],
        mandatory: true
      }
    ]
  },
  {
    id: "whoqol",
    name: "WHOQOL-BREF Quality of Life",
    section: 1,
    category: "Physiological",
    lockDurationDays: 30,
    description: "A 26-item clinical index measuring four dynamic quality-of-life domains: physical, psychological, social, and environmental.",
    uses: "Evaluates comprehensive biosocial status and environmental health quality.",
    questions: [
      {
        id: "whoqol_1",
        text: "How would you rate your overall quality of life?",
        options: generalAgreement,
        mandatory: true
      },
      {
        id: "whoqol_2",
        text: "How satisfied are you with your bodily health?",
        options: generalAgreement,
        mandatory: true
      }
    ]
  },
  {
    id: "fss",
    name: "Fatigue Severity Scale (FSS)",
    section: 1,
    category: "Physiological",
    lockDurationDays: 14,
    description: "Measures physical and biological fatigue states.",
    uses: "Differentiates chronic fatigue from standard muscle soreness or psychological depression.",
    questions: [
      {
        id: "fss_1",
        text: "My fatigue significantly interferes with carrying out physical duties:",
        options: generalAgreement,
        mandatory: true
      }
    ]
  },
  {
    id: "vas",
    name: "Visual Analog Scale for Pain (VAS)",
    section: 1,
    category: "Physiological",
    lockDurationDays: 7,
    description: "Somatic index measuring instant absolute pain intensity.",
    uses: "Translates active, subjective distress into discrete, quantitative severity parameters.",
    questions: [
      {
        id: "vas_1",
        text: "Select your overall pain pain score:",
        options: [
          { value: 0, label: "0 - No Pain / Ideal State" },
          { value: 1, label: "1 to 3 - Mild discomfort" },
          { value: 2, label: "4 to 6 - Distressing pain" },
          { value: 3, label: "7 to 8 - Severe pain" },
          { value: 4, label: "9 to 10 - Unbearable / ER triage required" }
        ],
        mandatory: true
      }
    ]
  },
  {
    id: "ghq12",
    name: "General Health (GHQ-12)",
    section: 1,
    category: "Physiological",
    lockDurationDays: 14,
    description: "Consolidated health survey mapping overall functional capacity and mental hygiene over the last week.",
    uses: "Highlights psychological strain, concentration limits, and overall well-being index values.",
    questions: [
      {
        id: "ghq12_1",
        text: "Have you recently been able to concentrate on whatever you're doing?",
        options: [
          { value: 0, label: "Better or same as usual" },
          { value: 1, label: "A little less than usual" },
          { value: 3, label: "Much less than usual" }
        ],
        mandatory: true
      }
    ]
  },

  // ----------------------------------------------------
  // INTEGRATED SCREENING TOOLS (SECTION-1 ONLY)
  // ----------------------------------------------------
  {
    id: "k10",
    name: "Kessler Distress Scale (K10)",
    section: 1,
    category: "Screening",
    lockDurationDays: 30,
    description: "An assessment measuring overall non-specific psychological distress based on anxiety & depressive indicators over the prior month.",
    uses: "Acts as a primary mental health triage instrument.",
    questions: [
      {
        id: "k10_1",
        text: "In the past 4 weeks, how often did you feel tired out for no good reason?",
        options: standardFrequency,
        mandatory: true
      },
      {
        id: "k10_2",
        text: "In the past 4 weeks, how often did you feel nervous or anxious?",
        options: standardFrequency,
        mandatory: true
      }
    ]
  },
  {
    id: "hads",
    name: "Hospital Anxiety & Depression (HADS)",
    section: 1,
    category: "Screening",
    lockDurationDays: 14,
    description: "Distinguishes clinical somatic physical disease constraints from psychiatric anxiety and depression profiles.",
    uses: "Filters out underlying somatic physical ailments to accurately rate mental health status.",
    questions: [
      {
        id: "hads_1",
        text: "I feel tense, wound up, or on edge:",
        options: [
          { value: 3, label: "Most of the time" },
          { value: 2, label: "A lot of the time" },
          { value: 1, label: "From time to time" },
          { value: 0, label: "Not at all" }
        ],
        mandatory: true
      }
    ]
  }
];

// Re-map for section 2 to meet requirements
export const SECTION_2_METAS = CLINICAL_QUESTIONNAIRES.map(q => {
  // If in the core list of Section 2 defined in requirements:
  const isSec2 = [
    "steps", "ipaq", "ffq", // Lifestyle
    "psqi", "ess", "isi",  // Sleep
    "phq9", "gad7", "dass21", // Mental
    "sf36", "whoqol" // QoL
  ].includes(q.id);

  return {
    ...q,
    section: (isSec2 ? 2 : 1) as 1 | 2
  };
});
