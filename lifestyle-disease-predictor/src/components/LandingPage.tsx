import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Activity, Beaker, ShieldAlert, FileSpreadsheet, Lock, Sparkles, LogIn, HeartPulse, BrainCircuit, ActivitySquare, ArrowLeft } from "lucide-react";
import { CLINICAL_QUESTIONNAIRES } from "../questionnairesData";

interface LandingPageProps {
  onStart: () => void;
  theme?: "light" | "dark";
}

export default function LandingPage({ onStart, theme = "dark" }: LandingPageProps) {
  const isLight = theme === "light";
  const [visualMode, setVisualMode] = useState<"helix" | "neural" | "cardio">("helix");
  const [activeSystemTab, setActiveSystemTab] = useState<"chronicity" | "chronobiology" | "biomarker" | null>(null);
  const [selectedQuestionnaireId, setSelectedQuestionnaireId] = useState<string | null>(null);

  // High-fidelity tab visualizer elements & simulations
  const [visTab, setVisTab] = useState<"dna" | "body" | "cardiac">("dna");
  const [selectedBodyPart, setSelectedBodyPart] = useState<string>("Heart");
  const [heartBpm, setHeartBpm] = useState<number>(72);

  // Fluctuating Heart Rate stimulation
  useEffect(() => {
    const interval = setInterval(() => {
      setHeartBpm(prev => {
        const delta = Math.random() > 0.5 ? 1 : -1;
        const next = Math.max(70, Math.min(74, prev + delta));
        return next;
      });
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  const ecgCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live Scrolling ECG wave simulation
  useEffect(() => {
    if (visTab !== "cardiac") return;
    const canvas = ecgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || 240);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 75);

    let x = 0;
    const points: number[] = new Array(width).fill(height / 2);

    const drawEcg = () => {
      ctx.clearRect(0, 0, width, height);

      // Grid backing
      ctx.strokeStyle = "rgba(20, 184, 166, 0.08)";
      ctx.lineWidth = 0.5;
      for (let i = 0; i < width; i += 12) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, height);
        ctx.stroke();
      }
      for (let j = 0; j < height; j += 12) {
        ctx.beginPath();
        ctx.moveTo(0, j);
        ctx.lineTo(width, j);
        ctx.stroke();
      }

      x = (x + 2) % 100;
      let waveVal = height / 2;

      if (x > 10 && x <= 16) {
        // P swell
        waveVal -= Math.sin(((x - 10) / 6) * Math.PI) * 3;
      } else if (x > 26 && x <= 29) {
        // Q notch
        waveVal += 2;
      } else if (x > 29 && x <= 34) {
        // Peak R spike
        waveVal -= Math.sin(((x - 29) / 5) * Math.PI) * 26;
      } else if (x > 34 && x <= 37) {
        // S drop
        waveVal += Math.sin(((x - 34) / 3) * Math.PI) * 7;
      } else if (x > 45 && x <= 58) {
        // T swell
        waveVal -= Math.sin(((x - 45) / 13) * Math.PI) * 5;
      }

      points.push(waveVal);
      if (points.length > width) {
        points.shift();
      }

      // Draw scrolling line path
      ctx.strokeStyle = "#4f46e5";
      ctx.lineWidth = 1.6;
      ctx.shadowBlur = 3;
      ctx.shadowColor = "#4f46e5";
      ctx.beginPath();
      for (let i = 0; i < points.length; i++) {
        if (i === 0) ctx.moveTo(i, points[i]);
        else ctx.lineTo(i, points[i]);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      frameId = requestAnimationFrame(drawEcg);
    };

    drawEcg();
    return () => cancelAnimationFrame(frameId);
  }, [visTab]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0, isHovered: false });

  // Interactive 3D Medical Visualizations (Double Helix, Neural Network, and Cardiobionic Pulse)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || 280);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 200);

    // Dynamic 3D double helix coordinates
    interface Particle3D {
      x: number;
      y: number;
      z: number;
      r: number;
      color: "indigo" | "teal";
      strand: number;
      idx: number;
    }

    const numSteps = 24;
    const dnaParticles: Particle3D[] = [];
    const helixRadius = 26;

    for (let i = 0; i < numSteps; i++) {
      const ratio = i / (numSteps - 1);
      const t = ratio * Math.PI * 3.5; // turns
      const yVal = ratio * 180 - 90; // height span
      
      dnaParticles.push({
        x: helixRadius * Math.cos(t),
        y: yVal,
        z: helixRadius * Math.sin(t),
        r: 2.5,
        color: "indigo",
        strand: 1,
        idx: i
      });

      dnaParticles.push({
        x: helixRadius * Math.cos(t + Math.PI),
        y: yVal,
        z: helixRadius * Math.sin(t + Math.PI),
        r: 2.5,
        color: "teal",
        strand: 2,
        idx: i
      });
    }

    // 3D Human Skeleton & Wireframe Mesh Setup
    interface Node3D {
      x: number;
      y: number;
      z: number;
      size: number;
      color: "indigo" | "teal";
    }

    interface Edge {
      from: number;
      to: number;
      opacityMultiplier: number;
    }

    const generateWireframeHuman = () => {
      const nodes: Node3D[] = [];
      const edges: Edge[] = [];
      const joints: { [key: string]: number } = {};

      const addJoint = (name: string, x: number, y: number, z: number, size = 3) => {
        nodes.push({ x, y, z, size, color: "teal" });
        joints[name] = nodes.length - 1;
      };

      addJoint("headTop", 0, -68, 0, 1.5);
      addJoint("headL", -5, -61, 0, 1.2);
      addJoint("headR", 5, -61, 0, 1.2);
      addJoint("headBack", 0, -61, -5, 1.2);
      addJoint("headFront", 0, -61, 5, 1.2);
      addJoint("neck", 0, -50, 0, 1.2);
      
      addJoint("lShoulder", -18, -44, 0, 1.8);
      addJoint("rShoulder", 18, -44, 0, 1.8);
      addJoint("lElbow", -22, -15, 2, 1.2);
      addJoint("rElbow", 22, -15, -2, 1.2);
      addJoint("lHand", -25, 10, 4, 1.5);
      addJoint("rHand", 25, 10, -4, 1.5);

      addJoint("spineChest", 0, -35, 1.5, 2.2);
      addJoint("spineNavel", 0, -10, 1, 2.2);
      addJoint("spinePubis", 0, 10, 0, 2.2);

      addJoint("lHip", -10, 14, 0, 2.2);
      addJoint("rHip", 10, 14, 0, 2.2);
      addJoint("lKnee", -11, 42, 3, 1.6);
      addJoint("rKnee", 11, 42, -3, 1.6);
      addJoint("lAnkle", -10, 71, 1, 1.6);
      addJoint("rAnkle", 10, 71, -1, 1.6);

      const addBone = (from: string, to: string) => {
        edges.push({ from: joints[from], to: joints[to], opacityMultiplier: 0.8 });
      };
      addBone("headTop", "headL");
      addBone("headTop", "headR");
      addBone("headTop", "headFront");
      addBone("headTop", "headBack");
      addBone("headL", "neck");
      addBone("headR", "neck");
      addBone("headFront", "neck");
      addBone("headBack", "neck");
      addBone("neck", "spineChest");
      addBone("spineChest", "spineNavel");
      addBone("spineNavel", "spinePubis");

      addBone("spineChest", "lShoulder");
      addBone("spineChest", "rShoulder");
      addBone("lShoulder", "lElbow");
      addBone("rShoulder", "rElbow");
      addBone("lElbow", "lHand");
      addBone("rElbow", "rHand");

      addBone("spinePubis", "lHip");
      addBone("spinePubis", "rHip");
      addBone("lHip", "lKnee");
      addBone("rHip", "rKnee");
      addBone("lKnee", "lAnkle");
      addBone("rKnee", "rAnkle");

      const addRing = (centerY: number, rx: number, rz: number, pointsCount = 6) => {
        const ringStartIndex = nodes.length;
        for (let i = 0; i < pointsCount; i++) {
          const angle = (i / pointsCount) * Math.PI * 2;
          nodes.push({
            x: rx * Math.cos(angle),
            y: centerY,
            z: rz * Math.sin(angle),
            size: 0.8,
            color: "indigo"
          });
          const nextIndex = ringStartIndex + ((i + 1) % pointsCount);
          edges.push({ from: ringStartIndex + i, to: nextIndex, opacityMultiplier: 0.25 });
        }
        return ringStartIndex;
      };

      const torsoRings = [
        { y: -40, rx: 14, rz: 9 },
        { y: -30, rx: 15, rz: 9.5 },
        { y: -20, rx: 14, rz: 9 },
        { y: -10, rx: 12, rz: 8 },
        { y: 0, rx: 11, rz: 7.5 },
        { y: 8, rx: 11, rz: 7.5 },
      ];

      const ringIndices: number[][] = [];
      torsoRings.forEach((ring) => {
        const startIdx = addRing(ring.y, ring.rx, ring.rz, 8);
        const indices = [];
        for (let k = 0; k < 8; k++) indices.push(startIdx + k);
        ringIndices.push(indices);
      });

      for (let r = 0; r < ringIndices.length - 1; r++) {
        for (let p = 0; p < 8; p++) {
          edges.push({ from: ringIndices[r][p], to: ringIndices[r+1][p], opacityMultiplier: 0.15 });
        }
      }

      const headStart = addRing(-61, 5.5, 5.5, 6);
      for (let p = 0; p < 6; p++) {
        edges.push({ from: headStart + p, to: joints["headTop"], opacityMultiplier: 0.2 });
        edges.push({ from: headStart + p, to: joints["neck"], opacityMultiplier: 0.2 });
      }

      return { nodes, edges };
    };

    const humanData = generateWireframeHuman();

    let angleY = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      const cy = height / 2;
      angleY += 0.015; // smooth rotation spin

      // 1. PROJECT AND RENDER ROTATING DNA HELIX ON LEFT (cx_dna = width * 0.25)
      const cxDna = width * 0.24;
      const dnaAngleY = angleY * 0.9;
      const tiltX = 0.12;

      interface ProjectedPart {
        projX: number;
        projY: number;
        scale: number;
        opacity: number;
        color: "indigo" | "teal";
        strand: number;
        idx: number;
      }

      const projectedDna: ProjectedPart[] = [];

      dnaParticles.forEach((p) => {
        // Rotate
        const x1 = p.x * Math.cos(dnaAngleY) - p.z * Math.sin(dnaAngleY);
        const z1 = p.z * Math.cos(dnaAngleY) + p.x * Math.sin(dnaAngleY);

        const y2 = p.y * Math.cos(tiltX) - z1 * Math.sin(tiltX);
        const z2 = z1 * Math.cos(tiltX) + p.y * Math.sin(tiltX);

        const scale = 180 / Math.max(50, 180 + z2);
        const projX = cxDna + x1 * scale;
        const projY = cy + y2 * scale;
        const opacity = Math.max(0.12, Math.min(1.0, (z2 + 80) / 160));

        projectedDna.push({
          projX,
          projY,
          scale,
          opacity,
          color: p.color,
          strand: p.strand,
          idx: p.idx
        });
      });

      // Draw DNA Strand 1 Backbone
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = isLight ? "rgba(99, 102, 241, 0.4)" : "rgba(99, 102, 241, 0.65)";
      ctx.beginPath();
      const s1Points = projectedDna.filter((p) => p.strand === 1).sort((a, b) => a.idx - b.idx);
      s1Points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.projX, pt.projY);
        else ctx.lineTo(pt.projX, pt.projY);
      });
      ctx.stroke();

      // Draw DNA Strand 2 Backbone
      ctx.strokeStyle = isLight ? "rgba(13, 148, 136, 0.4)" : "rgba(20, 184, 166, 0.65)";
      ctx.beginPath();
      const s2Points = projectedDna.filter((p) => p.strand === 2).sort((a, b) => a.idx - b.idx);
      s2Points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.projX, pt.projY);
        else ctx.lineTo(pt.projX, pt.projY);
      });
      ctx.stroke();

      // Draw Helix Rungs
      ctx.lineWidth = 0.7;
      s1Points.forEach((pt1) => {
        const pt2 = s2Points.find((pt) => pt.idx === pt1.idx);
        if (pt2) {
          const avgOpacity = (pt1.opacity + pt2.opacity) / 2;
          ctx.strokeStyle = isLight ? `rgba(100, 116, 139, ${avgOpacity * 0.25})` : `rgba(148, 163, 184, ${avgOpacity * 0.4})`;
          ctx.beginPath();
          ctx.moveTo(pt1.projX, pt1.projY);
          ctx.lineTo(pt2.projX, pt2.projY);
          ctx.stroke();
        }
      });

      // Draw Helix Nodes
      projectedDna.forEach((pt) => {
        const size = Math.max(1, (pt.strand === 1 ? 2.5 : 2.2) * pt.scale);
        ctx.beginPath();
        ctx.arc(pt.projX, pt.projY, size, 0, Math.PI * 2);
        ctx.fillStyle = pt.color === "indigo"
          ? (isLight ? `rgba(79, 70, 229, ${pt.opacity})` : `rgba(129, 140, 248, ${pt.opacity})`)
          : (isLight ? `rgba(13, 148, 136, ${pt.opacity})` : `rgba(45, 212, 191, ${pt.opacity})`);
        ctx.fill();
      });

      // 2. PROJECT AND RENDER ROTATING 3D WIREFRAME HUMAN ON RIGHT (cx_human = width * 0.65)
      const cxHuman = width * 0.68;
      const breathing = 1.0 + 0.015 * Math.sin((Date.now() / 1500) * Math.PI);
      
      // Rotate back and forth slightly to feel like an active scan sweep
      const humanAngleY = Math.sin((Date.now() / 3200) * Math.PI * 0.5) * 0.35;
      const humanTiltX = 0.06;

      interface ProjectedNode {
        projX: number;
        projY: number;
        scale: number;
        opacity: number;
        color: "indigo" | "teal";
        size: number;
        z: number;
      }

      const projectedHuman: ProjectedNode[] = [];

      humanData.nodes.forEach((node) => {
        let rx = node.x * breathing;
        let ry = node.y;
        let rz = node.z * breathing;

        // Y-axis rotation
        const x1 = rx * Math.cos(humanAngleY) - rz * Math.sin(humanAngleY);
        const z1 = rz * Math.cos(humanAngleY) + rx * Math.sin(humanAngleY);

        // Tilt
        const y2 = ry * Math.cos(humanTiltX) - z1 * Math.sin(humanTiltX);
        const z2 = z1 * Math.cos(humanTiltX) + ry * Math.sin(humanTiltX);

        const scale = 200 / Math.max(50, 200 + z2);
        const projX = cxHuman + x1 * scale;
        // Shift lower body slightly
        const projY = (cy + 22) + y2 * scale;
        const opacity = Math.max(0.15, Math.min(1.0, (z2 + 80) / 160));

        projectedHuman.push({
          projX,
          projY,
          scale,
          opacity,
          color: node.color,
          size: node.size,
          z: z2
        });
      });

      // Draw Human Edges
      humanData.edges.forEach((edge) => {
        const pt1 = projectedHuman[edge.from];
        const pt2 = projectedHuman[edge.to];
        if (pt1 && pt2) {
          const avgOpacity = (pt1.opacity + pt2.opacity) / 2 * edge.opacityMultiplier;
          ctx.lineWidth = edge.opacityMultiplier > 0.5 ? 1.4 : 0.6;
          ctx.strokeStyle = pt1.color === "teal" || pt2.color === "teal"
            ? (isLight ? `rgba(13, 148, 136, ${avgOpacity * 0.7})` : `rgba(45, 212, 191, ${avgOpacity * 0.8})`)
            : (isLight ? `rgba(99, 102, 241, ${avgOpacity * 0.45})` : `rgba(99, 102, 241, ${avgOpacity * 0.55})`);
          
          ctx.beginPath();
          ctx.moveTo(pt1.projX, pt1.projY);
          ctx.lineTo(pt2.projX, pt2.projY);
          ctx.stroke();
        }
      });

      // Draw Human Joints
      projectedHuman.forEach((pt) => {
        const size = Math.max(1, pt.size * pt.scale);
        ctx.beginPath();
        ctx.arc(pt.projX, pt.projY, size, 0, Math.PI * 2);
        ctx.fillStyle = pt.color === "teal"
          ? (isLight ? "rgba(13, 148, 136, 0.85)" : "rgba(45, 212, 191, 0.95)")
          : (isLight ? "rgba(79, 70, 229, 0.7)" : "rgba(129, 140, 248, 0.8)");
        ctx.fill();

        // Glow ring for major skeletal nodes
        if (pt.size > 1.6) {
          ctx.beginPath();
          ctx.arc(pt.projX, pt.projY, size * 2.2, 0, Math.PI * 2);
          ctx.strokeStyle = pt.color === "teal"
            ? (isLight ? "rgba(13, 148, 136, 0.2)" : "rgba(45, 212, 191, 0.25)")
            : (isLight ? "rgba(99, 102, 241, 0.15)" : "rgba(99, 102, 241, 0.2)");
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      });

      // 3. SCI-FI FLOOR PEDESTAL
      const floorY = cy + 104;
      const floorX = cxHuman;
      const beamPulse = (Date.now() / 1000) % (Math.PI * 2);

      for (let r = 10; r <= 42; r += 10) {
        const radiusScaleX = r * 1.5;
        const radiusScaleY = r * 0.4;
        const ringAlpha = (0.35 - (r / 120)) * (1.0 + 0.15 * Math.sin(beamPulse + r));

        ctx.strokeStyle = isLight ? `rgba(13, 148, 136, ${ringAlpha})` : `rgba(20, 184, 166, ${ringAlpha})`;
        ctx.lineWidth = r === 10 ? 1.8 : 0.7;

        ctx.beginPath();
        ctx.ellipse(floorX, floorY, radiusScaleX, radiusScaleY, 0, 0, Math.PI * 2);
        ctx.stroke();

        if (r === 30) {
          ctx.save();
          ctx.strokeStyle = isLight ? "rgba(79, 70, 229, 0.25)" : "rgba(99, 102, 241, 0.35)";
          ctx.setLineDash([2, 5]);
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.ellipse(floorX, floorY, radiusScaleX, radiusScaleY, Date.now() / 4200, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 4. DIAGNOSTIC SCAN SWEEP LASER BAR ON HUMAN ONLY
      const sweepPercent = (Date.now() / 4500) % 1.0;
      const scanTop = -75;
      const scanBottom = 80;
      const scanYVal = scanTop + (scanBottom - scanTop) * sweepPercent;
      
      const beamScale = 200 / 200; // rough baseline scale
      const sweepProjectedY = (cy + 22) + scanYVal * beamScale;

      ctx.strokeStyle = isLight ? "rgba(13, 148, 136, 0.2)" : "rgba(20, 184, 166, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cxHuman - 35, sweepProjectedY);
      ctx.lineTo(cxHuman + 35, sweepProjectedY);
      ctx.stroke();

      // Pulse dots on side of beam
      ctx.fillStyle = isLight ? "rgba(13, 148, 136, 0.8)" : "rgba(45, 212, 191, 0.95)";
      ctx.beginPath();
      ctx.arc(cxHuman - 35, sweepProjectedY, 2, 0, Math.PI * 2);
      ctx.arc(cxHuman + 35, sweepProjectedY, 2, 0, Math.PI * 2);
      ctx.fill();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.parentElement?.clientWidth || 280;
      height = canvas.height = canvas.parentElement?.clientHeight || 200;
    };

    window.addEventListener("resize", handleResize);
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
    };
  }, [visTab, theme]);

  // Filter clinical categories for the metadata viewer
  const categories = ["Lifestyle", "Sleep", "Psychological", "Physiological", "Screening"];

  function renderMappingSystemPage() {
    if (!activeSystemTab) return null;

    const data = {
      chronicity: {
        title: "Chronicity Diagnostics Scope",
        concept: "Examine behavioral loads & cardiovascular stiffness predictors",
        description: "Assesses daily tobacco intake (FTND), alcohol dependencies (AUDIT), and diet/exercise records (WHO STEPS/GPAQ/FFQ) over a cumulative 30-day window to map vascular hyper-adaptation and hypertensive onset risks.",
        whySelected: "Chronic diseases of cardiorespiratory and metabolic pathways take years to manifest clinically, but arise from repetitive daily behavioral selections. Early screening must capture these continuous lifestyle loads.",
        importance: "By compiling nicotine dependence metrics (FTND), hazard alcohol scores (AUDIT), and active exercise/diet ratios (WHO STEPS / GPAQ / FFQ), standard diagnostic models can calculate vascular stiffness long before any physical damage becomes permanent. This permits the AI system to recommend lifestyle interventions before the formal onset of disease.",
        linkedIds: ["steps", "ipaq", "ffq", "gpaq", "audit", "ftnd"],
        colorTheme: "amber",
        icon: <HeartPulse className="w-8 h-8 text-amber-300" />
      },
      chronobiology: {
        title: "Neural Chronobiology Scope",
        concept: "Profile circadian alignments, sleep hygiene & drowsiness debt",
        description: "Profiles social jetlag, daytime drowsiness/sleepiness indices (KSS, ESS), nocturnal sleep hygiene behaviors (SHI), and subjective depth scoring (PSQI, ISI) to preempt central nervous fatigue and autonomic sleep dysrhythmias.",
        whySelected: "Erratic social, academic, and professional schedules frequently force high social jetlag—where a mismatch between biological sleep preferences and real social obligations triggers continuous sympathetic overdrive.",
        importance: "Correlates sleep-onset difficulties (PSQI, ISI) with daytime drowsiness levels (KSS, ESS) and irregular schedule behaviors (SHI, MCTQ). The AI model parses these chronobiological mismatches to recognize autonomic exhaustion patterns, indicating central nervous system strain before it triggers severe fatigue states.",
        linkedIds: ["psqi", "ess", "isi", "mctq", "shi", "kss"],
        colorTheme: "teal",
        icon: <BrainCircuit className="w-8 h-8 text-teal-300" />
      },
      biomarker: {
        title: "Distress & Biomarker Synthesis",
        concept: "Map cognitive distress indicators with global health surveys",
        description: "Synthesizes standard psychological distress indices (PHQ-9, GAD-7, DASS-21, Perceived Stress PSS) with quality of life monitors (SF-36, WHOQOL-BREF) evaluating sub-clinical exhaustion thresholds.",
        whySelected: "Cognitive overload, persistent worrying, and social or physical pains function as primary metabolic stressors. They elicit continuous cortisol release, elevating long-term blood pressure bases.",
        importance: "Integrates standard screens for depression symptoms (PHQ-9, BDI-II), persistent worry (GAD-7), systemic distress levels (DASS-21, STAI), and perceived stress loads (PSS) with global wellness surveys (SF-36, WHOQOL, FSS, VAS, GHQ-12, K10, HADS). The AI model builds a comprehensive emotional-somatic distress profile, mapping vulnerable strain conditions before somatic illness matures.",
        linkedIds: ["phq9", "gad7", "pss", "dass21", "bdiii", "stai", "sf36", "whoqol", "fss", "vas", "ghq12", "k10", "hads"]
      }
    }[activeSystemTab];

    const linkedQuestionnaires = CLINICAL_QUESTIONNAIRES.filter(q => data.linkedIds.includes(q.id));

    return (
      <div className="max-w-7xl mx-auto px-6 py-12 text-left relative z-10">
        {/* Back navigation button */}
        <button
          onClick={() => setActiveSystemTab(null)}
          className="flex items-center gap-2 text-xs font-mono font-bold text-slate-400 hover:text-white mb-8 group transition-all"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Main Library</span>
        </button>

        {/* Detailed Header Card */}
        <div className="p-8 rounded-3xl bg-slate-900/60 border border-white/10 mb-12 relative overflow-hidden backdrop-blur-md">
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <div className="p-4 bg-slate-950/80 border border-white/10 text-indigo-400 rounded-2xl w-fit">
              {activeSystemTab === "chronicity" ? <HeartPulse className="w-8 h-8 text-amber-300" /> : activeSystemTab === "chronobiology" ? <BrainCircuit className="w-8 h-8 text-teal-300" /> : <ActivitySquare className="w-8 h-8 text-indigo-300" />}
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-sans font-bold text-white tracking-tight">{data.title}</h1>
              <p className="text-indigo-300 font-mono text-xs tracking-wide mt-1.5 uppercase font-bold">{data.concept}</p>
            </div>
          </div>
          <p className="text-slate-300 text-sm leading-relaxed mt-6 max-w-4xl">{data.description}</p>
        </div>

        {/* Details Informational Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          <div className="p-8 bg-slate-900/40 border border-white/10 rounded-2xl">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
              <span>Clinical Definition & Purpose</span>
            </h3>
            <p className="text-slate-350 text-sm leading-relaxed mb-4">{data.whySelected}</p>
            <div className="p-4 bg-slate-950/60 border border-white/5 rounded-xl text-xs text-slate-400 leading-normal">
              <strong>Methodology Standard:</strong> These indicators establish structural diagnostics for cardiorespiratory endurance, neuro-alignment, and psychiatric stability.
            </div>
          </div>

          <div className="p-8 bg-slate-900/40 border border-white/10 rounded-2xl">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
              <span>Diagnostic Importance & AI Modeling Role</span>
            </h3>
            <p className="text-slate-350 text-sm leading-relaxed mb-4">{data.importance}</p>
            <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-xs text-indigo-300 leading-normal">
              <strong>Machine Learning Action:</strong> By compiling cross-session questionnaire trends, our diagnostic predictor highlights hidden metabolic strain vectors, offering proactive interventions to reverse lifestyle risks.
            </div>
          </div>
        </div>

        {/* Mapped Scales Section */}
        <div>
          <h3 className="text-lg font-bold text-white mb-3">Linked Medical Questionnaires ({linkedQuestionnaires.length} Scales)</h3>
          <p className="text-xs text-slate-400 mb-6 max-w-2xl">The following specialized clinical surveys feed directly into this diagnosis mapping system. Click any block to view its database reference.</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {linkedQuestionnaires.map(q => (
              <div
                key={q.id}
                onClick={() => setSelectedQuestionnaireId(q.id)}
                className="p-6 bg-slate-950/60 border border-white/5 rounded-2xl hover:border-indigo-500/30 hover:scale-[1.01] transition-all cursor-pointer flex flex-col justify-between text-left group"
              >
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-[9px] font-mono font-bold bg-slate-800 px-2 py-0.5 rounded text-slate-300 uppercase tracking-widest">{q.category}</span>
                    <span className="text-[9px] font-mono font-bold bg-indigo-500/10 px-2 py-0.5 rounded text-indigo-350">Lock: {q.lockDurationDays} days</span>
                  </div>
                  <h4 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors">{q.name}</h4>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed line-clamp-2">{q.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-slate-500">
                  <span>{q.questions.length} Diagnostic Items</span>
                  <span className="text-indigo-400 group-hover:underline">View Sheet &rarr;</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  function renderQuestionnaireDetailsModal() {
    if (!selectedQuestionnaireId) return null;
    const q = CLINICAL_QUESTIONNAIRES.find(item => item.id === selectedQuestionnaireId);
    if (!q) return null;

    const questionnaireMoreDetails: Record<string, { what: string; why: string; importance: string }> = {
      steps: {
        what: "The STEPwise approach to Surveillance (STEPS) is a simple, sequential, standardized method for collecting, analyzing, and disseminating data on core chronic disease risk factors.",
        why: "Chosen because it is the world standard developed by the WHO for monitoring key behavioral risks (tobacco, alcohol, nutrition, cardiovascular histories) to profile baseline non-communicable disease risk levels.",
        importance: "Highly important for early prediction as daily fruit/vegetable intake, unprocessed diets, and family history are directly correlated with endothelial stiffness, arterial calcification, and diabetes susceptibility."
      },
      ipaq: {
        what: "The International Physical Activity Questionnaire (IPAQ) provides standard instruments for measuring physical activity patterns across different active domains (Metabolic Equivalents of Task).",
        why: "Integrates standard measurement parameters to quantify sitting hours versus light, moderate, and high athletic movement, directly profiling metabolic resistance values.",
        importance: "Critically important as prolonged daily sitting (>8 hours) directly results in sub-clinical muscle atrophy and arterial sluggishness, contributing heavily to insulin resistance and resting vascular load."
      },
      ffq: {
        what: "The Food Frequency Questionnaire (FFQ) measures the intake frequency of broad food groups, focusing on high-sodium options, sugars, deep-fried items, and healthy anti-inflammatory fats.",
        why: "Selected to identify insulin surges, inflammatory dietary burdens, and cardiovascular-stressing trans fat intakes.",
        importance: "Dietary habits govern long-term lipid profiles and plaque accumulation. Mapping sugar-sweetened beverage and soda consumption rates models risk indexes for diabetes and metabolic NCD."
      },
      gpaq: {
        what: "The Global Physical Activity Questionnaire (GPAQ) is developed by WHO for physical activity surveillance, mapping sitting time, active commutes, and light/heavy occupational tasks.",
        why: "Determines physical demand levels across non-leisure hours, ensuring accurate sedentary tracking beyond voluntary workouts.",
        importance: "Crucial for identifying low-intensity vascular movement patterns and predicting deep vein health, chronic back/joint strains, and overall cardiovascular tone."
      },
      audit: {
        what: "The Alcohol Use Disorders Identification Test (AUDIT) is a 10-item screen developed by the WHO to detect hazardous and harmful alcohol consumption patterns.",
        why: "Selected because alcohol excess triggers autonomic instability, blood pressure spikes, and hepatorenal stress, directly undermining metabolic processing.",
        importance: "Enables the predictive model to factor in standard dependency thresholds that can lead to heart muscle weakening (cardiomyopathy) or sympathetic system imbalances."
      },
      ftnd: {
        what: "The Fagerström Test for Nicotine Dependence (FTND) is a standard instrument for assessing the intensity of physical addiction to nicotine.",
        why: "Identifies early nicotine cravings, which are key drivers of immediate vasoconstriction, arterial stiffening, and respiratory strain.",
        importance: "Cigarette frequency and early morning craving latency are some of the strongest standalone predictors of ischemic cardiac events, vascular damage, and chronic respiratory distress."
      },
      psqi: {
        what: "The Pittsburgh Sleep Quality Index (PSQI) is a clinical self-report questionnaire used to rate sleep quality and sleep disturbances over a one-month interval.",
        why: "Chosen as the leading clinical standard to measure sleep debt, sleep latency, and actual nighttime rest duration.",
        importance: "Low sleep duration (<5 hours) induces significant sympathetic over-activation, elevating blood pressure during sleep, causing resting heart rate increases, and prompting cognitive fog."
      },
      ess: {
        what: "The Epworth Sleepiness Scale (ESS) is a self-administered questionnaire measuring daytime hypersomnolence (excessive daytime sleepiness) across routine social scenarios.",
        why: "Identifies hidden sleep obstructive disorders (such as sleep apnea) and neurological system fatigue levels.",
        importance: "High scores act as a premium predictor for daytime accidents and serve as a warning sign of poor underlying slow-wave sleep recovery."
      },
      isi: {
        what: "The Insomnia Severity Index (ISI) is a brief self-report instrument evaluating the sleep-onset, sleep-maintenance, and early-morning awakening problems associated with insomnia.",
        why: "Targets subjective distress and satisfaction levels regarding current sleep hygiene and sleeping patterns.",
        importance: "Persistent insomnia directly hampers neural plasticity, accelerates neuroendocrine stress, and serves as an primary trigger for chronic central nervous system exhaustion."
      },
      mctq: {
        what: "The Munich Chronotype Questionnaire (MCTQ) evaluates sleep-wake times separately for workdays and free days.",
        why: "Calculates 'social jetlag', which represents the discrepancy between biological circadian preferences and real social obligations.",
        importance: "High social jetlag induces chronic stress, raises the resting cortisol baseline, and is directly correlated with an increased risk of obesity and cardiovascular strain."
      },
      shi: {
        what: "The Sleep Hygiene Index (SHI) is a 13-item instrument assessing the frequency of sleep-disruptive biological behaviors and habits.",
        why: "Discovers everyday factors like using screens in bed, drinking caffeine late, and irregular schedules.",
        importance: "Poor sleep hygiene triggers frequent micro-arousals during the night, eroding deep sleep, which is highly critical for natural hormonal balance and muscle repair."
      },
      kss: {
        what: "The Karolinska Sleepiness Scale (KSS) is a 9-point scale measuring active, subjective sleepiness levels.",
        why: "Captures instant state-dependent sleepiness, matching immediate alertness levels with underlying EEG wave patterns.",
        importance: "Essential in safety screening and cognitive fatigue prediction, indicating current neurological system strain, making it vital for active lifestyle tracking."
      },
      phq9: {
        what: "The Patient Health Questionnaire (PHQ-9) is a standardized 9-item tool used to screen, diagnose, monitor, and measure the severity of depression.",
        why: "Selected as the internationally trusted DSM-5-aligned criteria screen for depression, anhedonia, and somatic exhaustion.",
        importance: "Depressive index scores are highly related to systemic low-grade inflammation, direct vagal nerve suppression, and cardiovascular strain."
      },
      gad7: {
        what: "The Generalized Anxiety Disorder (GAD-7) scale is an integrated 7-item clinical diagnostic questionnaire mapping anxiety symptoms.",
        why: "Measures states of constant tension, restlessness, and excessive worry over a fortnight.",
        importance: "Chronic state anxiety drives persistent sympathetic nervous system arousal, elevating systemic blood pressure, adrenaline, and cortisol cycles."
      },
      pss: {
        what: "The Perceived Stress Scale (PSS) is the most widely used psychological instrument for measuring the perception of stress.",
        why: "Evaluates how unpredictable, uncontrollable, and overloaded a participant views their daily responsibilities.",
        importance: "Perceived stress affects physical coping resources. High scores indicate continuous hypothalamic-pituitary-adrenal (HPA) axis activation, disrupting metabolic balance."
      },
      dass21: {
        what: "The Depression Anxiety Stress Scales (DASS-21) is a 21-item questionnaire measuring the three related negative emotional states: Depression, Anxiety, and Stress.",
        why: "Chosen to supply multi-dimensional indicators of emotional distress and psychological strain.",
        importance: "Allows simultaneous tracking of psychological strain, letting our AI model isolate pure mental distress from somatic physical disorders."
      },
      bdiii: {
        what: "The Beck Depression Inventory (BDI-II) is a 21-item self-report scale assessing cognitive and physical symptoms of depression.",
        why: "Profiles severe cognitive distortions, pessimism, and negative outlooks on future survival.",
        importance: "Helps analyze sub-clinical cognitive vulnerabilities that contribute to prolonged chronic stress and metabolic deterioration."
      },
      stai: {
        what: "The State-Trait Anxiety Inventory (STAI) is an instrument that measures stable baseline traits of anxiety versus temporary state anxiety.",
        why: "Isolates lifelong worry tendencies from temporary acute situational pressure points.",
        importance: "Identifying chronic high-trait anxiety helps predict long-term autonomic dysfunction and resting heart rate elevations."
      },
      sf36: {
        what: "The Medical Outcomes Study 36-Item Short-Form Health Survey (SF-36) is an indicator of general health status.",
        why: "Details active physical limitations, bodily pain levels, and general social functioning limits.",
        importance: "Translates patient-reported overall wellness into quantifiable physical wellness parameters, critical for determining the severity of lifestyle limitations."
      },
      whoqol: {
        what: "The World Health Organization Quality of Life (WHOQOL-BREF) measures physical, psychological, social, and environmental quality-of-life.",
        why: "Provides a broad overview of general satisfaction with environment, health, and living circumstances.",
        importance: "A strong quality-of-life status correlates with faster healing, robust immune responses, and lower chronic disease severity."
      },
      fss: {
        what: "The Fatigue Severity Scale (FSS) is a 9-item method of evaluating the impact of physical and biological fatigue on daily living.",
        why: "Differentiates simple physical muscle soreness from pathological chronic fatigue syndrome.",
        importance: "Chronic fatiguing states indicate mitochondrial under-activity, which is a major symptom of underlying systemic metabolic dysfunction."
      },
      vas: {
        what: "The Visual Analog Scale (VAS) for Pain is a simple graphic rating scale measuring active subjective pain intensity.",
        why: "Translates complex, subjective pain levels into discrete quantitative parameters.",
        importance: "Pain is a primary driver of sympathetic tone. Elevated pain indices raise resting heart rate, disturb sleep, and increase direct physical strain."
      },
      ghq12: {
        what: "The General Health Questionnaire (GHQ-12) maps mental hygiene and psychiatric well-being over a week span.",
        why: "Screens for a participant's ability to concentrate, stay functional, and manage daily trials.",
        importance: "Provides quick alerts for acute social or academic burnouts, allowing early intervention before physiological decompensation set in."
      },
      k10: {
        what: "The Kessler Psychological Distress Scale (K10) is a 10-item questionnaire yielding a global measure of distress based on anxiety and depressive symptoms.",
        why: "Selected as a trusted clinical triage instrument for non-specific mental distress.",
        importance: "High scores indicate a heavy mental stress load, directly correlating with blood pressure fluctuations and cardiovascular vulnerabilities."
      },
      hads: {
        what: "The Hospital Anxiety and Depression Scale (HADS) is a 14-item scale that determines levels of anxiety and depression, excluding physical symptoms.",
        why: "Helps separate underlying somatic physical diseases from pure psychological distress.",
        importance: "Crucial for medically compromised patients to ensure their mental score is not artificially elevated by their physical ailments."
      }
    };

    const currentDetails = questionnaireMoreDetails[q.id] || {
      what: "This validated clinical assessment scale is standard for mapping behavioral and physiological metrics.",
      why: "Selected to ensure standard, reproducible evaluations of patient habits.",
      importance: "Highly important for early prediction by providing validated metrics to feed standard predictive diagnostic models."
    };

    const totalQuestionnairesCount = CLINICAL_QUESTIONNAIRES.length;
    const totalQuestionsCount = CLINICAL_QUESTIONNAIRES.reduce((acc, item) => acc + item.questions.length, 0);

    return (
      <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className={`w-full max-w-2xl border rounded-3xl overflow-hidden shadow-2xl p-6 sm:p-8 relative text-left backdrop-blur-lg ${
            isLight 
              ? "bg-white/95 border-slate-200 text-slate-900 shadow-xl shadow-slate-200/50" 
              : "bg-slate-900/90 border-indigo-500/25 text-white shadow-2xl"
          }`}
        >
          {/* Total Count Banner */}
          <div className={`absolute top-4 right-4 font-mono text-[9px] px-3 py-1 rounded-full uppercase tracking-wider font-bold border ${
            isLight 
              ? "bg-indigo-50 border-indigo-150 text-indigo-700" 
              : "bg-indigo-500/10 border-indigo-500/20 text-indigo-300"
          }`}>
            Database Total: {totalQuestionnairesCount} Scales
          </div>

          {/* Categories */}
          <div className="flex items-center gap-2 mb-3 mt-4 sm:mt-0">
            <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-1 rounded border ${
              isLight ? "text-slate-700 bg-slate-100 border-slate-200" : "text-slate-300 bg-slate-800 border-transparent"
            }`}>
              {q.category}
            </span>
            <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-1 rounded border ${
              isLight ? "text-indigo-600 bg-indigo-50 border-indigo-150" : "text-indigo-300 bg-indigo-500/15 border-transparent"
            }`}>
              Lock Interval: {q.lockDurationDays} Days
            </span>
          </div>

          <h2 className={`text-xl sm:text-2xl font-bold font-sans mb-2 ${isLight ? "text-slate-900" : "text-white"}`}>{q.name}</h2>
          <p className={`text-xs sm:text-sm leading-relaxed mb-6 italic border-l-2 pl-3 ${
            isLight ? "text-slate-600 border-indigo-550 bg-slate-50/50 py-1 pr-2" : "text-slate-400 border-indigo-500"
          }`}>
            &ldquo;{q.description}&rdquo;
          </p>

          <div className="space-y-6 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
            <div>
              <h4 className={`text-xs font-bold uppercase tracking-widest font-mono mb-1 ${isLight ? "text-indigo-700" : "text-indigo-350"}`}>What is this Questionnaire?</h4>
              <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? "text-slate-750" : "text-slate-200"}`}>{currentDetails.what}</p>
            </div>

            <div>
              <h4 className={`text-xs font-bold uppercase tracking-widest font-mono mb-1 ${isLight ? "text-indigo-700" : "text-indigo-350"}`}>Why is it Selected?</h4>
              <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? "text-slate-750" : "text-slate-200"}`}>{currentDetails.why}</p>
            </div>

            <div>
              <h4 className={`text-xs font-bold uppercase tracking-widest font-mono mb-1 ${isLight ? "text-indigo-700" : "text-indigo-350"}`}>Scale Importance on Lifestyle NCD</h4>
              <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? "text-slate-750" : "text-slate-200"}`}>{currentDetails.importance}</p>
            </div>

            <div className={`pt-4 border-t grid grid-cols-2 gap-4 text-center ${isLight ? "border-slate-100" : "border-white/5"}`}>
              <div className={`p-4 rounded-xl border transition-all ${
                isLight 
                  ? "bg-slate-50 border-slate-200/80 text-slate-800 shadow-xs" 
                  : "bg-slate-950/65 border-white/5 text-white"
              }`}>
                <span className={`text-[10px] font-mono uppercase block font-bold tracking-wider ${
                  isLight ? "text-slate-500" : "text-slate-400"
                }`}>No. of Questions</span>
                <span className={`text-base font-sans font-extrabold mt-1 block ${
                  isLight ? "text-slate-905" : "text-white"
                }`}>{q.questions.length} Items</span>
              </div>
              <div className={`p-4 rounded-xl border transition-all ${
                isLight 
                  ? "bg-teal-50/40 border-teal-150 text-teal-900 shadow-xs" 
                  : "bg-slate-950/65 border-white/5 text-teal-300"
              }`}>
                <span className={`text-[10px] font-mono uppercase block font-bold tracking-wider ${
                  isLight ? "text-teal-700" : "text-slate-400"
                }`}>Global Registry Size</span>
                <span className={`text-base font-sans font-extrabold mt-1 block ${
                  isLight ? "text-teal-605" : "text-indigo-300"
                }`}>{totalQuestionsCount} Parameters</span>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className={`mt-8 flex justify-end gap-3 border-t pt-4 ${isLight ? "border-slate-100" : "border-white/10"}`}>
            <button
              onClick={() => setSelectedQuestionnaireId(null)}
              className={`px-6 py-2.5 text-xs font-bold rounded-xl transition duration-150 cursor-pointer border ${
                isLight 
                  ? "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200" 
                  : "bg-slate-950 border-white/10 hover:border-slate-400 text-slate-200"
              }`}
            >
              Close Reference Sheet
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (activeSystemTab) {
    return (
      <div id="landing-container" className={`min-h-screen bg-transparent overflow-x-hidden pb-16 ${isLight ? "text-slate-900" : "text-white"}`}>
        {renderMappingSystemPage()}
        {renderQuestionnaireDetailsModal()}
      </div>
    );
  }

  return (
    <div id="landing-container" className={`min-h-screen bg-transparent overflow-x-hidden ${isLight ? "text-slate-900" : "text-white"}`}>
      {renderQuestionnaireDetailsModal()}
          {/* 3D Hero Screen Grid Section */}
      <section className="relative max-w-7xl mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        
        {/* Decorative Grid Accent */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(99,102,241,0.05),transparent_50%)] pointer-events-none" />
        <div className="absolute top-20 right-10 w-96 h-96 bg-indigo-500/5 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute bottom-10 left-20 w-96 h-96 bg-teal-500/5 blur-[120px] rounded-full pointer-events-none" />

        {/* Text Area */}
        <div className="lg:col-span-7 flex flex-col justify-center space-y-6 z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="flex items-center gap-2 bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-3 py-1.5 rounded-full w-fit text-xs font-mono font-bold"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Research-Grade Preventive Healthcare Intelligence</span>
          </motion.div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-sans font-bold tracking-tight leading-tight text-white">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-teal-400">AI-Powered Lifestyle Disease Prediction</span>, Clinical Risk Intelligence & Preventive Healthcare
          </h2>

          <p className="text-slate-350 text-base leading-relaxed max-w-xl text-left">
            PrismDx AI is a research-grade clinical intelligence platform that combines internationally validated clinical questionnaires, explainable artificial intelligence, behavioral analytics, physiological assessment, and preventive medicine to identify lifestyle disease risks before clinical manifestation.
          </p>

          <p className="text-slate-400 text-xs sm:text-sm leading-relaxed max-w-xl text-left mt-[-8px]">
            The platform empowers clinicians, researchers, healthcare institutions, universities, and individuals with evidence-based clinical decision support and personalized preventive healthcare recommendations.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <button
              id="start-assessment-btn"
              onClick={onStart}
              className="px-8 py-4 bg-indigo-600 hover:bg-indigo-505 text-white font-semibold rounded-xl transition duration-300 shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 group transform active:scale-95 cursor-pointer border-none"
            >
              <span>Start Clinical Assessment</span>
              <Activity className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <a
              href="#questionnaires-docs"
              className="px-8 py-4 bg-slate-900/60 hover:bg-slate-800 text-slate-200 border border-white/10 font-semibold rounded-xl text-center transition duration-300 shadow-sm hover:text-indigo-400 flex items-center justify-center"
            >
              Explore Clinical Instruments
            </a>
          </div>

          <div className="grid grid-cols-3 gap-6 pt-8 border-t border-white/10 text-left">
            <div>
              <p className="text-3px sm:text-3xl font-bold font-sans text-indigo-400">21+</p>
              <p className="text-xs text-slate-405 uppercase tracking-wider font-mono font-medium">Validated Clinical Instruments</p>
            </div>
            <div>
              <p className="text-3px sm:text-3xl font-bold font-sans text-teal-400">100%</p>
              <p className="text-xs text-slate-405 uppercase tracking-wider font-mono font-medium">AI Clinical Intelligence</p>
            </div>
            <div>
              <p className="text-3px sm:text-3xl font-bold font-sans text-indigo-300">7 & 30 Days</p>
              <p className="text-xs text-slate-405 uppercase tracking-wider font-mono font-medium">Adaptive Longitudinal Follow-up</p>
            </div>
          </div>
        </div>

        {/* 3D Live Element Projection WITH NEW PREMIUM VISUALIZATION TABS */}
        <div className={`lg:col-span-5 min-h-[580px] lg:h-[610px] relative rounded-3xl border flex flex-col overflow-hidden shadow-2xl transition-all duration-300 z-10 ${
          isLight ? "bg-white border-slate-200" : "bg-[#0b1326] border-indigo-500/15"
        }`}>
          {/* Tabs header bar */}
          <div className={`p-4 pb-2 border-b flex items-center justify-between gap-1 select-none ${
            isLight ? "bg-slate-50 border-slate-200" : "bg-slate-950/40 border-white/5"
          }`}>
            <span className={`text-[10px] font-mono uppercase tracking-widest font-black shrink-0 ${
              isLight ? "text-indigo-600" : "text-indigo-400"
            }`}>System Matrix</span>
            
            <div className={`flex items-center gap-1 p-1 rounded-xl border ${
              isLight ? "bg-slate-100 border-slate-200" : "bg-slate-950/85 border-white/5"
            }`}>
              <button
                onClick={() => setVisTab("dna")}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono font-black tracking-wider uppercase rounded-lg transition-all border-none cursor-pointer ${
                  visTab === "dna"
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10"
                    : isLight
                      ? "text-slate-600 hover:text-indigo-650"
                      : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <span>🧬 DNA</span>
              </button>
              
              <button
                onClick={() => setVisTab("body")}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-mono font-black tracking-wider uppercase rounded-lg transition-all border-none cursor-pointer ${
                  visTab === "body"
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10"
                    : isLight
                      ? "text-slate-600 hover:text-indigo-650"
                      : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <span>🧍 Body Map</span>
              </button>

              <button
                onClick={() => setVisTab("cardiac")}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-mono font-black tracking-wider uppercase rounded-lg transition-all border-none cursor-pointer ${
                  visTab === "cardiac"
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10"
                    : isLight
                      ? "text-slate-600 hover:text-indigo-650"
                      : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <span>❤️ Cardiac</span>
              </button>
            </div>
          </div>

          {/* Tab contents */}
          <div className="flex-1 p-5 overflow-y-auto custom-scrollbar flex flex-col justify-between text-left relative min-h-0">
            {visTab === "dna" && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch flex-1 min-h-0"
              >
                {/* COLUMN 1: RISK ASSESSMENT PANEL */}
                <div className="col-span-12 md:col-span-3 flex flex-col justify-between gap-2.5">
                  
                  {/* Gauge Progress Meter */}
                  <div className={`p-3 rounded-2xl border text-center flex flex-col items-center justify-center flex-1 ${
                    isLight ? "bg-slate-50 border-slate-200" : "bg-slate-950/40 border-white/5"
                  }`}>
                    <span className={`text-[8px] font-mono font-bold uppercase tracking-widest block mb-2 ${
                      isLight ? "text-slate-500" : "text-slate-400"
                    }`}>Risk Score</span>
                    
                    <div className="relative w-28 h-20 flex items-center justify-center mt-1">
                      {/* Semi-circle Gauge drawing */}
                      <svg className="absolute w-full h-full transform" viewBox="0 0 100 60">
                        {/* Track */}
                        <path 
                          d="M10 50 A 40 40 0 0 1 90 50" 
                          fill="transparent" 
                          stroke={isLight ? "rgba(0,0,0,0.06)" : "rgba(255, 255, 255, 0.05)"} 
                          strokeWidth="8" 
                          strokeLinecap="round" 
                        />
                        {/* Active Progress */}
                        <path 
                          d="M10 50 A 40 40 0 0 1 90 50" 
                          fill="transparent" 
                          stroke="url(#riskScoreArcGrad)" 
                          strokeWidth="8" 
                          strokeDasharray="125" 
                          strokeDashoffset="31" 
                          strokeLinecap="round" 
                        />
                        <defs>
                          <linearGradient id="riskScoreArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#10b981" />
                            <stop offset="60%" stopColor="#f59e0b" />
                            <stop offset="100%" stopColor="#ef4444" />
                          </linearGradient>
                        </defs>
                      </svg>
                      
                      {/* Value display inside semi-circle */}
                      <div className="text-center mt-3 relative z-10">
                        <span className={`text-2xl font-black font-sans leading-none block ${
                          isLight ? "text-slate-900" : "text-white"
                        }`}>76</span>
                        <span className={`text-[9px] font-mono font-bold ${
                          isLight ? "text-slate-505" : "text-slate-400"
                        }`}>/ 100</span>
                      </div>
                    </div>
                    
                    <span className="text-[9px] font-black font-sans text-rose-500 uppercase tracking-widest px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/20 mt-1">
                      High Risk
                    </span>
                  </div>

                  {/* Risk Categories List */}
                  <div className={`p-3 rounded-2xl border text-left flex-1 ${
                    isLight ? "bg-slate-50/60 border-slate-200" : "bg-slate-950/30 border-white/5"
                  }`}>
                    <span className={`text-[8.5px] font-mono font-bold uppercase tracking-widest block mb-2.5 pb-1 border-b ${
                      isLight ? "text-slate-500 border-slate-150" : "text-slate-400 border-white/5"
                    }`}>Risk Categories</span>
                    
                    <div className="space-y-2.5 font-sans">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                          <span className={isLight ? "text-slate-700" : "text-slate-300"}>Metabolic</span>
                        </div>
                        <span className="text-red-500 font-bold text-[9px] uppercase font-mono">High</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                          <span className={isLight ? "text-slate-700" : "text-slate-300"}>Cardiovascular</span>
                        </div>
                        <span className="text-red-500 font-bold text-[9px] uppercase font-mono">High</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          <span className={isLight ? "text-slate-700" : "text-slate-300"}>Mental Health</span>
                        </div>
                        <span className="text-amber-555 font-bold text-[9px] uppercase font-mono">Moderate</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          <span className={isLight ? "text-slate-700" : "text-slate-300"}>Sleep Health</span>
                        </div>
                        <span className="text-amber-555 font-bold text-[9px] uppercase font-mono">Moderate</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          <span className={isLight ? "text-slate-700" : "text-slate-300"}>Lifestyle</span>
                        </div>
                        <span className="text-emerald-400 font-bold text-[9px] uppercase font-mono">Low</span>
                      </div>
                    </div>
                  </div>

                  {/* AI Prediction Confidence */}
                  <div className={`p-3 rounded-2xl border text-left ${
                    isLight ? "bg-slate-50 border-slate-200" : "bg-slate-950/40 border-white/5"
                  }`}>
                    <span className={`text-[8px] font-mono font-bold uppercase tracking-widest block mb-1 ${
                      isLight ? "text-slate-500" : "text-slate-400"
                    }`}>AI Prediction Confidence</span>
                    <div className="flex items-baseline gap-1.5 mb-1.5">
                      <span className={`text-xl font-black font-sans leading-none ${
                        isLight ? "text-indigo-650" : "text-teal-400"
                      }`}>92%</span>
                    </div>
                    {/* Teal Progress Bar */}
                    <div className={`w-full h-1.5 rounded-full overflow-hidden ${
                      isLight ? "bg-slate-200" : "bg-slate-800"
                    }`}>
                      <div className="bg-teal-400 h-full rounded-full" style={{ width: "92%" }} />
                    </div>
                  </div>
                </div>

                {/* COLUMN 2: CENTER SYSTEM MATRIX CANVAS PROJECTION */}
                <div className={`col-span-12 md:col-span-5 border rounded-2xl relative overflow-hidden flex flex-col justify-between p-3 min-h-[340px] md:min-h-0 ${
                  isLight ? "bg-slate-50 border-slate-200" : "bg-slate-950/70 border-white/5"
                }`}>
                  <span className={`text-[8px] font-mono font-bold uppercase tracking-widest text-left block border-b pb-1 ${
                    isLight ? "text-slate-500 border-slate-150" : "text-slate-400 border-white/5"
                  }`}>
                    3D Genome Model &amp; System Matrix
                  </span>
                  
                  {/* Canvas block wrapper */}
                  <div className="relative flex-1 w-full my-2 flex items-center justify-center min-h-[220px]">
                    <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none opacity-95" />
                  </div>
                  
                  {/* Glowing Laser Alert Bar or label indicator */}
                  <div className="flex items-center justify-between text-[7.5px] font-mono uppercase tracking-widest border-t pt-1 border-dashed border-white/5">
                    <span className="text-slate-500">Terminal ID: PLX-001</span>
                    <span className="text-teal-405 animate-pulse font-bold">● Active Scanner</span>
                  </div>
                </div>

                {/* COLUMN 3: HEALTH ANALYSIS & RECOMMENDATIONS */}
                <div className="col-span-12 md:col-span-4 flex flex-col justify-between gap-2.5">
                  
                  {/* Health Metrics Card */}
                  <div className={`p-3 rounded-2xl border text-left flex-1 ${
                    isLight ? "bg-slate-50 border-slate-200" : "bg-slate-950/40 border-white/5"
                  }`}>
                    <h5 className={`text-[8.5px] font-mono font-bold uppercase tracking-widest border-b pb-1 mb-2 flex items-center justify-between ${
                      isLight ? "text-slate-600 border-slate-150" : "text-slate-400 border-white/5"
                    }`}>
                      <span>Health Metrics</span>
                    </h5>
                    
                    <div className="space-y-1.5 text-[10px] font-sans font-medium">
                      <div className="flex items-center justify-between">
                        <span className={isLight ? "text-slate-550 font-semibold" : "text-slate-400"}>💓 Heart Rate</span>
                        <span className={`font-mono font-bold ${isLight ? "text-slate-900 animate-pulse" : "text-slate-200"}`}>{heartBpm} bpm</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={isLight ? "text-slate-550 font-semibold" : "text-slate-400"}>🩸 Blood Pressure</span>
                        <span className={`font-mono font-bold ${isLight ? "text-slate-900" : "text-slate-200"}`}>120/80 mmHg</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={isLight ? "text-slate-550 font-semibold" : "text-slate-400"}>⚖️ BMI</span>
                        <span className={`font-mono font-bold ${isLight ? "text-slate-900" : "text-slate-200"}`}>24.6 kg/m²</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={isLight ? "text-slate-550 font-semibold" : "text-slate-400"}>💧 Body Fat</span>
                        <span className={`font-mono font-bold ${isLight ? "text-slate-900" : "text-slate-200"}`}>18.7%</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={isLight ? "text-slate-550 font-semibold" : "text-slate-400"}>🫁 VO₂ Max</span>
                        <span className={`font-mono font-bold ${isLight ? "text-slate-900" : "text-slate-200"}`}>46.2 ml/kg/min</span>
                      </div>
                    </div>
                  </div>

                  {/* Risk Trend (Next 6 Months) Card */}
                  <div className={`p-3 rounded-2xl border text-left flex-1 flex flex-col justify-between ${
                    isLight ? "bg-slate-50 border-slate-200" : "bg-slate-950/40 border-white/5"
                  }`}>
                    <h5 className={`text-[8.5px] font-mono font-bold uppercase tracking-widest border-b pb-1 mb-2 ${
                      isLight ? "text-slate-600 border-slate-150" : "text-slate-400 border-white/5"
                    }`}>
                      <span>Risk Trend (Next 6 Months)</span>
                    </h5>

                    {/* Highly detailed glowing Vector Line Chart representing May-Oct */}
                    <div className="h-16 w-full relative flex items-end my-1">
                      <svg className="w-full h-full" viewBox="0 0 100 40" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="trendFillGrad2" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="#14b8a6" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        {/* Horizontal GRID lines */}
                        <line x1="5" y1="10" x2="95" y2="10" stroke={isLight ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.03)"} strokeWidth="0.5" />
                        <line x1="5" y1="20" x2="95" y2="20" stroke={isLight ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.03)"} strokeWidth="0.5" />
                        <line x1="5" y1="30" x2="95" y2="30" stroke={isLight ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.03)"} strokeWidth="0.5" />
                        
                        {/* Shaded Area */}
                        <path d="M 5 30 Q 23 25, 41 12 T 77 31 T 95 14 L 95 40 L 5 40 Z" fill="url(#trendFillGrad2)" />
                        
                        {/* Glowing Green/Teal Line */}
                        <path d="M 5 30 Q 23 25, 41 12 T 77 31 T 95 14" fill="none" stroke={isLight ? "#0d9488" : "#14b8a6"} strokeWidth="1.8" strokeLinecap="round" />
                        
                        {/* Data Points */}
                        <circle cx="5" cy="30" r="1.8" fill={isLight ? "#0d9488" : "#14b8a6"} />
                        <circle cx="23" cy="25" r="1.8" fill={isLight ? "#0d9488" : "#14b8a6"} />
                        <circle cx="41" cy="12" r="1.8" fill={isLight ? "#0d9488" : "#2dd4bf"} />
                        <circle cx="59" cy="21" r="1.8" fill={isLight ? "#0d9488" : "#14b8a6"} />
                        <circle cx="77" cy="31" r="1.8" fill={isLight ? "#0d9488" : "#14b8a6"} />
                        <circle cx="95" cy="14" r="2.2" fill={isLight ? "#0d9488" : "#2dd4bf"} className="animate-ping" style={{ animationDuration: "3s" }} />
                        <circle cx="95" cy="14" r="1.8" fill={isLight ? "#0d9488" : "#2dd4bf"} />
                      </svg>
                      
                      {/* X-Axis labels */}
                      <div className="absolute inset-x-0 -bottom-1 flex justify-between text-[7px] font-mono text-slate-500 font-semibold px-0.5 select-none pt-0.5">
                        <span>May</span>
                        <span>Jun</span>
                        <span>Jul</span>
                        <span>Aug</span>
                        <span>Sep</span>
                        <span>Oct</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-[8px] font-mono border-t pt-1.5 mt-1 border-white/5">
                      <span className={isLight ? "text-slate-500" : "text-slate-455"}>Trend Direction:</span>
                      <span className="font-extrabold text-teal-400 uppercase">Optimal Zone Declining</span>
                    </div>
                  </div>

                  {/* Recommendations Card */}
                  <div className={`p-3 rounded-2xl border text-left flex-1 ${
                    isLight ? "bg-indigo-50 border-indigo-150" : "bg-indigo-500/5 border-indigo-500/10"
                  }`}>
                    <span className={`text-[8.5px] font-mono font-bold uppercase tracking-widest block mb-2 ${
                      isLight ? "text-indigo-700" : "text-indigo-400"
                    }`}>Recommendations</span>
                    
                    <div className="space-y-1.5 text-[9.5px] font-semibold">
                      <div className={`flex items-center gap-1.5 p-1 px-2 rounded-lg border ${
                        isLight ? "bg-white border-slate-200 text-slate-800" : "bg-slate-950/20 border-white/5 text-slate-300"
                      }`}>
                        <span className="text-teal-450 text-[10px]">☘️</span>
                        <span>Improve Sleep Quality</span>
                      </div>
                      <div className={`flex items-center gap-1.5 p-1 px-2 rounded-lg border ${
                        isLight ? "bg-white border-slate-200 text-slate-800" : "bg-slate-950/20 border-white/5 text-slate-300"
                      }`}>
                        <span className="text-teal-450 text-[10px]">🏋️</span>
                        <span>Increase Physical Activity</span>
                      </div>
                      <div className={`flex items-center gap-1.5 p-1 px-2 rounded-lg border ${
                        isLight ? "bg-white border-slate-200 text-slate-800" : "bg-slate-950/20 border-white/5 text-slate-300"
                      }`}>
                        <span className="text-teal-450 text-[10px]">🧘</span>
                        <span>Stress Management</span>
                      </div>
                      <div className={`flex items-center gap-1.5 p-1 px-2 rounded-lg border ${
                        isLight ? "bg-white border-slate-200 text-slate-800" : "bg-slate-950/20 border-white/5 text-slate-300"
                      }`}>
                        <span className="text-teal-450 text-[10px]">🥦</span>
                        <span>Balanced Nutrition</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {visTab === "body" && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="space-y-4 flex-1 flex flex-col justify-between"
              >
                <div className="text-left">
                  <span className={`text-[8px] font-mono font-bold uppercase tracking-wider block mb-1 ${
                    isLight ? "text-slate-505 font-bold" : "text-slate-400"
                  }`}>Human Biomolecular Anatomy Explorer</span>
                  <p className={`text-[10px] ${isLight ? "text-slate-600" : "text-slate-400"}`}>Hover or click glowing hotspots to analyze organ-specific risk coefficients.</p>
                </div>

                {/* Silhouette & hotspots row */}
                <div className="grid grid-cols-12 gap-4 items-center">
                  
                  {/* Human SVG Outline Interactive Drawing */}
                  <div className={`col-span-6 relative h-64 rounded-2xl border flex items-center justify-center p-3 overflow-hidden ${
                    isLight ? "bg-slate-50 border-slate-200" : "bg-slate-950/65 border-white/5"
                  }`}>
                    
                    {/* Diagnostic laser line sweep */}
                    <div className="absolute inset-x-0 h-0.5 bg-indigo-500/25 shadow-[0_0_8px_indigo] animate-bounce pointer-events-none" style={{ animationDuration: "7s" }} />

                    <svg className={`h-full w-auto relative z-0 ${
                      isLight ? "text-slate-300" : "text-slate-600"
                    }`} viewBox="0 0 100 180" fill="none" stroke="currentColor" strokeWidth="1.2">
                      {/* Body outline */}
                      <path d="M50 15 C54 15, 57 19, 57 24 C57 29, 54 33, 50 33 C46 33, 43 29, 43 24 C43 19, 46 15, 50 15 Z" fill={isLight ? "rgba(0,0,0,0.01)" : "rgba(255,255,255,0.03)"} />
                      {/* Neck & Shoulders */}
                      <path d="M47 33 L53 33 L55 37 L72 43 C77 45, 78 50, 77 56 L72 82 C71 85, 68 87, 65 85 L61 84 L64 125 L60 174 L51 174 L52 135 L48 135 L49 174 L40 174 L36 125 L39 84 L35 85 C32 87, 29 85, 28 82 L23 56 C22 50, 23 45, 28 43 L45 37 Z" fill={isLight ? "rgba(99, 102, 241, 0.05)" : "rgba(99, 102, 241, 0.02)"} />
                      
                      {/* Spine segment lines */}
                      <line x1="50" y1="37" x2="50" y2="105" stroke={isLight ? "rgba(79, 70, 229, 0.3)" : "rgba(20, 184, 166, 0.3)"} strokeWidth="1" strokeDasharray="2 2" />
                    </svg>

                    {/* INTERACTIVE HOTSPOTS overlay */}
                    {/* Brain */}
                    <button
                      onClick={() => setSelectedBodyPart("Brain")}
                      className={`absolute top-[18%] left-[49%] w-3 h-3 rounded-full cursor-pointer animate-ping transition-all border-none ${
                        selectedBodyPart === "Brain" ? "bg-rose-500 shadow-[0_0_12px_#f43f5e]" : "bg-rose-500/70"
                      }`}
                      style={{ transform: "translate(-50%, -50%)" }}
                      title="Brain"
                    />
                    <div className="absolute top-[18%] left-[49%] w-1.5 h-1.5 bg-rose-500 rounded-full pointer-events-none" style={{ transform: "translate(-50%, -50%)" }} />

                    {/* Heart */}
                    <button
                      onClick={() => setSelectedBodyPart("Heart")}
                      className={`absolute top-[34%] left-[47%] w-3 h-3 rounded-full cursor-pointer animate-ping transition-all border-none ${
                        selectedBodyPart === "Heart" ? "bg-orange-500 shadow-[0_0_12px_#f97316]" : "bg-orange-500/70"
                      }`}
                      style={{ transform: "translate(-50%, -50%)", animationDelay: "0.5s" }}
                      title="Heart"
                    />
                    <div className="absolute top-[34%] left-[47%] w-1.5 h-1.5 bg-orange-500 rounded-full pointer-events-none" style={{ transform: "translate(-50%, -50%)" }} />

                    {/* Lungs */}
                    <button
                      onClick={() => setSelectedBodyPart("Lungs")}
                      className={`absolute top-[34%] left-[56%] w-3 h-3 rounded-full cursor-pointer animate-ping transition-all border-none ${
                        selectedBodyPart === "Lungs" ? "bg-orange-400 shadow-[0_0_12px_#fb923c]" : "bg-orange-400/70"
                      }`}
                      style={{ transform: "translate(-50%, -50%)", animationDelay: "1s" }}
                      title="Lungs"
                    />
                    <div className="absolute top-[34%] left-[56%] w-1.5 h-1.5 bg-orange-400 rounded-full pointer-events-none" style={{ transform: "translate(-50%, -50%)" }} />

                    {/* Liver */}
                    <button
                      onClick={() => setSelectedBodyPart("Liver")}
                      className={`absolute top-[43%] left-[45%] w-3 h-3 rounded-full cursor-pointer animate-ping transition-all border-none ${
                        selectedBodyPart === "Liver" ? "bg-amber-400 shadow-[0_0_12px_#fbbf24]" : "bg-amber-400/70"
                      }`}
                      style={{ transform: "translate(-50%, -50%)", animationDelay: "1.5s" }}
                      title="Liver"
                    />
                    <div className="absolute top-[43%] left-[45%] w-1.5 h-1.5 bg-amber-400 rounded-full pointer-events-none" style={{ transform: "translate(-50%, -50%)" }} />

                    {/* Stomach */}
                    <button
                      onClick={() => setSelectedBodyPart("Stomach")}
                      className={`absolute top-[44%] left-[53%] w-3 h-3 rounded-full cursor-pointer animate-ping transition-all border-none ${
                        selectedBodyPart === "Stomach" ? "bg-yellow-400 shadow-[0_0_12px_#facc15]" : "bg-yellow-400/70"
                      }`}
                      style={{ transform: "translate(-50%, -50%)", animationDelay: "2s" }}
                      title="Stomach"
                    />
                    <div className="absolute top-[44%] left-[53%] w-1.5 h-1.5 bg-amber-500 rounded-full pointer-events-none" style={{ transform: "translate(-50%, -50%)" }} />

                    {/* Kidneys */}
                    <button
                      onClick={() => setSelectedBodyPart("Kidneys")}
                      className={`absolute top-[52%] left-[49%] w-3 h-3 rounded-full cursor-pointer animate-ping transition-all border-none ${
                        selectedBodyPart === "Kidneys" ? "bg-indigo-400 shadow-[0_0_12px_#818cf8]" : "bg-indigo-400/70"
                      }`}
                      style={{ transform: "translate(-50%, -50%)", animationDelay: "0.2s" }}
                      title="Kidneys"
                    />
                    <div className="absolute top-[52%] left-[49%] w-1.5 h-1.5 bg-indigo-500 rounded-full pointer-events-none" style={{ transform: "translate(-50%, -50%)" }} />

                    {/* Spine */}
                    <button
                      onClick={() => setSelectedBodyPart("Spine")}
                      className={`absolute top-[55%] left-[50%] w-3 h-3 rounded-full cursor-pointer animate-ping transition-all border-none ${
                        selectedBodyPart === "Spine" ? "bg-teal-400 shadow-[0_0_12px_#2dd4bf]" : "bg-teal-400/70"
                      }`}
                      style={{ transform: "translate(-50%, -50%)", animationDelay: "0.7s" }}
                      title="Spine"
                    />
                    <div className="absolute top-[55%] left-[50%] w-1.5 h-1.5 bg-teal-400 rounded-full pointer-events-none" style={{ transform: "translate(-50%, -50%)" }} />

                    {/* Muscles */}
                    <button
                      onClick={() => setSelectedBodyPart("Muscles")}
                      className={`absolute top-[68%] left-[43%] w-3 h-3 rounded-full cursor-pointer animate-ping transition-all border-none ${
                        selectedBodyPart === "Muscles" ? "bg-indigo-400 shadow-[0_0_12px_#818cf8]" : "bg-indigo-400/70"
                      }`}
                      style={{ transform: "translate(-50%, -50%)", animationDelay: "1.2s" }}
                      title="Muscles"
                    />
                    <div className="absolute top-[68%] left-[43%] w-1.5 h-1.5 bg-indigo-400 rounded-full pointer-events-none" style={{ transform: "translate(-50%, -50%)" }} />

                    {/* Joints */}
                    <button
                      onClick={() => setSelectedBodyPart("Joints")}
                      className={`absolute top-[82%] left-[50%] w-3 h-3 rounded-full cursor-pointer animate-ping transition-all border-none ${
                        selectedBodyPart === "Joints" ? "bg-emerald-400 shadow-[0_0_12px_#34d399]" : "bg-emerald-400/70"
                      }`}
                      style={{ transform: "translate(-50%, -50%)", animationDelay: "1.7s" }}
                      title="Joints"
                    />
                    <div className="absolute top-[82%] left-[50%] w-1.5 h-1.5 bg-emerald-500 rounded-full pointer-events-none" style={{ transform: "translate(-50%, -50%)" }} />
                  </div>

                  {/* Hotspots details panel */}
                  <div className="col-span-6 space-y-3 font-sans text-left">
                    <div className={`p-3.5 rounded-2xl border space-y-2 ${
                      isLight ? "bg-slate-50 border-slate-200" : "bg-slate-950/75 border-white/5"
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className={`text-[9px] font-mono font-bold uppercase tracking-widest ${
                          isLight ? "text-indigo-600 animate-pulse font-extrabold" : "text-indigo-400"
                        }`}>Active Organ</span>
                        <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded ${
                          selectedBodyPart === "Brain" || selectedBodyPart === "Heart" ? "bg-rose-500/15 text-rose-500 font-extrabold" :
                          selectedBodyPart === "Lungs" || selectedBodyPart === "Liver" || selectedBodyPart === "Stomach" ? "bg-orange-500/15 text-orange-600 font-extrabold" :
                          "bg-emerald-500/15 text-emerald-600 font-extrabold"
                        }`}>
                          {selectedBodyPart === "Brain" || selectedBodyPart === "Heart" ? "Severe Risk" :
                           selectedBodyPart === "Lungs" || selectedBodyPart === "Liver" || selectedBodyPart === "Stomach" ? "Moderate Risk" : "Minimal"}
                        </span>
                      </div>
                      
                      <h4 className={`text-sm font-black font-sans flex items-center gap-1.5 ${
                        isLight ? "text-slate-900" : "text-white"
                      }`}>
                        <span>{selectedBodyPart}</span>
                      </h4>

                      <div className={`text-[11px] leading-relaxed font-sans min-h-[60px] ${
                        isLight ? "text-slate-700 font-medium" : "text-slate-350"
                      }`}>
                        {selectedBodyPart === "Brain" && "Primary neurological distress profile indicates high cortisol load, affecting sleep latency and chronic sympathetic nervous activation."}
                        {selectedBodyPart === "Heart" && "Vascular stiffness index predicts high coronary load (76%). System identifies early vascular hypertrophy vectors."}
                        {selectedBodyPart === "Lungs" && "Aerobic volume metric VO₂ max (46.2) is moderate. Chronic cardiorespiratory assessment recommends progressive pacing."}
                        {selectedBodyPart === "Liver" && "Behavioral nutritional load (FFQ lipid score) denotes moderate toxic overload threshold. Recommend trans-fat limitation."}
                        {selectedBodyPart === "Stomach" && "Unsaturated glucose indexing identifies a moderate-to-high food group load. Diet-tracking values are unstable."}
                        {selectedBodyPart === "Kidneys" && "Osmoregulatory filter baseline is minimal risk. Recommend healthy systematic water logging."}
                        {selectedBodyPart === "Spine" && "Sedentary occupational sitting (>8h) contributes to mild disk compressing. Recommend lumbar support stretch."}
                        {selectedBodyPart === "Muscles" && "Biomarker profile shows normal lean muscle retention. Glycogen processing value is stable."}
                        {selectedBodyPart === "Joints" && "Aerobic movement indices (IPAQ/GPAQ) reflect minimal joints stress, displaying normal movement indices."}
                      </div>
                    </div>

                    <div className={`p-3.5 rounded-2xl border space-y-1.5 font-mono text-[9px] ${
                      isLight ? "bg-slate-50 border-slate-200" : "bg-slate-950/75 border-white/5"
                    }`}>
                      <span className={`font-bold uppercase tracking-widest block mb-1 ${
                        isLight ? "text-slate-600" : "text-slate-400"
                      }`}>Affected Systems Analysis</span>
                      <div className="flex justify-between items-center">
                        <span className={isLight ? "text-slate-600" : "text-slate-300"}>Nervous System:</span>
                        <span className={`font-extrabold text-[10px] ${isLight ? "text-rose-600" : "text-rose-400"}`}>80% Strain</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className={isLight ? "text-slate-600" : "text-slate-300"}>Cardiovascular System:</span>
                        <span className={`font-extrabold text-[10px] ${isLight ? "text-rose-600" : "text-rose-400"}`}>75% Strain</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className={isLight ? "text-slate-600" : "text-slate-300"}>Metabolic System:</span>
                        <span className={`font-extrabold text-[10px] ${isLight ? "text-amber-600" : "text-amber-500"}`}>55% Strain</span>
                      </div>
                    </div>

                    {/* Legend */}
                    <div className={`flex items-center justify-between text-[8px] p-2 rounded-xl border font-mono ${
                      isLight ? "bg-slate-100 border-slate-200" : "bg-slate-950/40 border-white/5"
                    }`}>
                      <span className={`font-bold uppercase tracking-wider ${isLight ? "text-slate-600" : "text-slate-500"}`}>Heat Legend</span>
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Min</span>
                        <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-yellow-400" /> Mod</span>
                        <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-orange-500" /> High</span>
                        <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> Sev</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {visTab === "cardiac" && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="space-y-4 flex-1 flex flex-col justify-between"
              >
                {/* 3D animated Heart beat loop & ECG line graph */}
                <div className="grid grid-cols-12 gap-3.5 items-center">
                  
                  {/* Beating Heart Vector Container */}
                  <div className={`col-span-5 flex flex-col items-center p-2 rounded-2xl border h-44 justify-center relative overflow-hidden ${
                    isLight ? "bg-slate-50 border-slate-200" : "bg-slate-950/65 border-white/5"
                  }`}>
                    <span className="text-[7.5px] font-mono text-slate-500 font-bold uppercase absolute top-1.5 text-center">Bionic Cardiac Model</span>
                    
                    {/* Glowing pulse ring */}
                    <motion.div
                      animate={{ scale: [1, 1.25, 1], opacity: [0.4, 0.1, 0.4] }}
                      transition={{ repeat: Infinity, duration: 60 / heartBpm, ease: "easeInOut" }}
                      className="absolute w-20 h-20 bg-rose-500/10 rounded-full border border-rose-500/20 pointer-events-none"
                    />

                    {/* Stylized Beating Heart shape vector SVG */}
                    <motion.svg
                      animate={{ scale: [1, 1.14, 0.96, 1.08, 1] }}
                      transition={{ repeat: Infinity, duration: 60 / heartBpm, ease: "linear" }}
                      className="w-14 h-14 text-rose-500 drop-shadow-[0_0_12px_rgba(244,63,94,0.3)] relative z-10"
                      viewBox="0 0 24 24"
                      fill="#f43f5e"
                      stroke="#ea580c"
                      strokeWidth="1.2"
                    >
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </motion.svg>

                    <div className="mt-2 text-center relative z-10">
                      <span className={`text-sm font-mono font-black shrink-0 uppercase tracking-widest ${
                        isLight ? "text-slate-900" : "text-white"
                      }`}>{heartBpm} <span className="text-[10px] text-rose-500 font-bold">BPM</span></span>
                    </div>
                  </div>

                  {/* Vitals matrix */}
                  <div className={`col-span-7 space-y-2 text-left font-mono text-[10px] p-3 rounded-2xl border h-44 flex flex-col justify-between ${
                    isLight ? "bg-slate-50 border-slate-200" : "bg-slate-950/65 border-white/5"
                  }`}>
                    <h5 className={`text-[7.5px] font-mono font-bold uppercase tracking-widest border-b pb-1 flex justify-between items-center ${
                      isLight ? "text-slate-600 border-slate-200" : "text-[#64748b] border-white/5"
                    }`}>
                      <span>Cardiovascular Vitals</span>
                      <span className="text-emerald-505 animate-pulse uppercase font-black">Active</span>
                    </h5>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center">
                        <span className={isLight ? "text-slate-600 font-medium" : "text-slate-300"}>Systolic/Diastolic:</span>
                        <span className={`font-extrabold ${isLight ? "text-slate-900" : "text-white"}`}>120/80 mmHg</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className={isLight ? "text-slate-600 font-medium" : "text-slate-300"}>Oxygen Saturation SpO₂:</span>
                        <span className={`font-extrabold ${isLight ? "text-teal-650" : "text-teal-400"}`}>99% Normal</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className={isLight ? "text-slate-600 font-medium" : "text-slate-300"}>Heart Rate Variability HRV:</span>
                        <span className={`font-extrabold ${isLight ? "text-indigo-650" : "text-indigo-400"}`}>65 ms</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className={isLight ? "text-slate-600 font-medium" : "text-slate-300"}>Pulse Velocity Factor:</span>
                        <span className={`font-extrabold ${isLight ? "text-indigo-650" : "text-indigo-300"}`}>5.8 m/s</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className={isLight ? "text-slate-600 font-medium" : "text-slate-300"}>Resting Coronary Index:</span>
                        <span className={`font-extrabold ${isLight ? "text-amber-600" : "text-amber-500"}`}>Moderate Load</span>
                      </div>
                    </div>

                    <div className="text-[7.5px] text-slate-500 font-bold tracking-wider leading-tight text-center uppercase">
                      Vitals updated index {new Date().toLocaleTimeString()}
                    </div>
                  </div>
                </div>

                {/* Real-time scrolling ECG wave line canvas */}
                <div className={`p-3 rounded-2xl border relative h-22 flex flex-col justify-between overflow-hidden ${
                  isLight ? "bg-slate-900 border-slate-200" : "bg-slate-950 border-white/5"
                }`}>
                  <span className={`text-[7.5px] font-mono font-bold uppercase tracking-widest absolute top-1.5 left-2 z-10 ${
                    isLight ? "text-slate-405" : "text-slate-500"
                  }`}>Longitudinal Lead-II ECG Monitor</span>
                  <canvas ref={ecgCanvasRef} className="w-full h-full pointer-events-none opacity-85" />
                </div>

                {/* AI Cardiac Analysis */}
                <div className={`p-3 rounded-2xl border space-y-1 font-sans text-[11px] text-left ${
                  isLight ? "bg-rose-50 border-rose-100" : "bg-rose-500/5 border-rose-500/10"
                }`}>
                  <span className={`text-[8px] font-mono font-bold uppercase tracking-widest block mb-1 ${
                    isLight ? "text-rose-700" : "text-[#f43f5e]"
                  }`}>AI Cardiac Assessment Report Insights</span>
                  <p className={`font-medium leading-relaxed ${isLight ? "text-slate-700" : "text-slate-350"}`}>
                    Arterial calcification modeling reveals a moderate progression pattern. Autonomic stress indexes reflect daytime fatigue burdens of sleep debt (PSQI score). Advise low-glycemic meal cycles and vagal nerve recovery exercises.
                  </p>
                </div>
              </motion.div>
            )}

            {/* Premium Clinical Indicator Row */}
            <div className={`mt-4 pt-3 border-t flex items-center justify-between font-mono text-[8.5px] uppercase tracking-wider ${
              isLight ? "border-slate-200 text-slate-500" : "border-white/5 text-slate-500"
            }`}>
              <div className="flex items-center gap-1.5 font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-505 animate-pulse" />
                <span>PrismDx AI Clinical Engine v4.0</span>
              </div>
              <span className="font-black text-teal-400">Security: Verified HLA Link</span>
            </div>
          </div>
        </div>
      </section>

      {/* About Application Details Section */}
      <section className="bg-slate-900/40 border-t border-white/5 py-20 px-6 backdrop-blur-md">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h3 className="text-sm font-semibold tracking-wider text-indigo-400 uppercase font-mono">Medical Scope</h3>
            <h2 className="text-3xl sm:text-4xl font-sans font-bold text-white mt-2">Disease Mapping System Description</h2>
            <p className="text-slate-400 mt-4 leading-relaxed text-sm sm:text-base">
              Lifestyle diseases emerge through complex interactions among behavioral, metabolic, physiological, psychological, environmental, and genetic factors. PrismDx AI integrates validated clinical assessments with explainable AI to estimate disease trajectories, identify future health risks, and generate evidence-based personalized preventive healthcare recommendations before disease develops.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8" style={{ perspective: 1000 }}>
            <motion.div
              id="card-lifestyle-scope"
              onClick={() => setActiveSystemTab("chronicity")}
              whileHover={{ 
                scale: 1.04, 
                rotateY: 6, 
                rotateX: -4, 
                boxShadow: "0px 20px 45px rgba(245, 158, 11, 0.22)" 
              }}
              transition={{ type: "spring", stiffness: 220, damping: 18 }}
              className="p-8 cyber-panel-amber rounded-2xl border border-amber-500/15 hover:border-amber-400/30 transition-all cursor-pointer group relative overflow-hidden"
              style={{ transformStyle: "preserve-3d" }}
            >
              {/* Glossy sheen overlays */}
              <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/10 opacity-30 pointer-events-none rounded-2xl" />
              <div className="absolute inset-0 w-[200%] h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[150%] skew-x-25 group-hover:translate-x-[150%] transition-transform duration-[1200ms] ease-in-out pointer-events-none" />

              <div className="p-3 bg-amber-500/20 rounded-xl text-amber-300 w-fit mb-6">
                <HeartPulse className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold font-sans text-white mb-3">1. Chronicity Diagnostics</h3>
              <p className="text-slate-350 text-sm leading-relaxed mb-4">
                Assesses daily tobacco loads (FTND), alcohol dependence indexes (AUDIT), and diet/exercise vectors (WHO STEPS/GPAQ/FFQ) to highlight cardiovascular stiffness and hypertensive onset predictors.
              </p>
              <span className="text-xs font-mono font-bold text-amber-300 bg-amber-500/10 py-1 px-2.5 rounded-full">Primary Vector</span>
            </motion.div>

            <motion.div
              id="card-sleep-scope"
              onClick={() => setActiveSystemTab("chronobiology")}
              whileHover={{ 
                scale: 1.04, 
                rotateY: 6, 
                rotateX: -4, 
                boxShadow: "0px 20px 45px rgba(20, 184, 166, 0.22)" 
              }}
              transition={{ type: "spring", stiffness: 220, damping: 18 }}
              className="p-8 cyber-panel-teal rounded-2xl border border-teal-500/15 hover:border-teal-400/30 transition-all cursor-pointer group relative overflow-hidden"
              style={{ transformStyle: "preserve-3d" }}
            >
              {/* Glossy sheen overlays */}
              <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/10 opacity-30 pointer-events-none rounded-2xl" />
              <div className="absolute inset-0 w-[200%] h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[150%] skew-x-25 group-hover:translate-x-[150%] transition-transform duration-[1200ms] ease-in-out pointer-events-none" />

              <div className="p-3 bg-teal-500/20 rounded-xl text-teal-300 w-fit mb-6">
                <BrainCircuit className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold font-sans text-white mb-3">2. Neural Chronobiology</h3>
              <p className="text-slate-350 text-sm leading-relaxed mb-4">
                Profiles social jetlag (MCTQ), daytime drowsiness indexes (KSS, ESS), sleep hygiene behaviors (SHI), and subjective depth scoring (PSQI, ISI) to preempt chronic central nervous fatigue states.
              </p>
              <span className="text-xs font-mono font-bold text-teal-300 bg-teal-500/10 py-1 px-2.5 rounded-full">Circadian Sync</span>
            </motion.div>

            <motion.div
              id="card-psych-scope"
              onClick={() => setActiveSystemTab("biomarker")}
              whileHover={{ 
                scale: 1.04, 
                rotateY: 6, 
                rotateX: -4, 
                boxShadow: "0px 20px 45px rgba(20, 184, 166, 0.22)" 
              }}
              transition={{ type: "spring", stiffness: 220, damping: 18 }}
              className="p-8 cyber-panel-indigo rounded-2xl border border-indigo-500/15 hover:border-indigo-400/30 transition-all cursor-pointer group relative overflow-hidden"
              style={{ transformStyle: "preserve-3d" }}
            >
              {/* Glossy sheen overlays */}
              <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/10 opacity-30 pointer-events-none rounded-2xl" />
              <div className="absolute inset-0 w-[200%] h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[150%] skew-x-25 group-hover:translate-x-[150%] transition-transform duration-[1200ms] ease-in-out pointer-events-none" />

              <div className="p-3 bg-indigo-500/20 rounded-xl text-indigo-300 w-fit mb-6">
                <ActivitySquare className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold font-sans text-white mb-3">3. Biomarker Synthesis</h3>
              <p className="text-slate-350 text-sm leading-relaxed mb-4">
                Synthesizes psychological distress severity indices (PHQ-9, GAD-7, DASS-21, Perceived Stress PSS) with quality of life monitors (SF-36, WHOQOL) evaluating sub-clinical exhaustion thresholds.
              </p>
              <span className="text-xs font-mono font-bold text-indigo-300 bg-indigo-500/10 py-1 px-2.5 rounded-full">Predictive Engine</span>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Standard Questionnaires Interactive Documentation */}
      <section id="questionnaires-docs" className="max-w-7xl mx-auto px-6 py-20 pb-24">
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between mb-12 border-b border-white/10 pb-8">
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-indigo-400 uppercase font-mono">Reference Library</h3>
            <h2 className="text-3xl font-sans font-bold text-white mt-1">Research-Validated Clinical Assessment Library</h2>
            <p className="text-slate-400 text-sm mt-1 max-w-xl">
              Our assessment uses precise scientific screening scales in strict adherence with NCD tracking standards:
            </p>
          </div>
          
          <div className="flex items-center gap-2 text-xs font-mono text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 py-2 px-4 rounded-xl mt-4 md:mt-0">
            <Lock className="w-4 h-4" />
            <span>Integrity Shield: Lock intervals are standard</span>
          </div>
        </div>

        {/* Categories grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8" style={{ perspective: 1200 }}>
          {CLINICAL_QUESTIONNAIRES.map((q) => (
            <motion.div
              key={q.id}
              onClick={() => setSelectedQuestionnaireId(q.id)}
              whileHover={{ 
                scale: 1.025, 
                rotateY: 3.5, 
                rotateX: -1.5,
                boxShadow: "0px 20px 45px rgba(20, 184, 166, 0.15)"
              }}
              transition={{ type: "spring", stiffness: 220, damping: 18 }}
              className="p-6 cyber-panel rounded-2xl hover:border-indigo-500/30 transition-all shadow-lg cursor-pointer group relative overflow-hidden"
              style={{ transformStyle: "preserve-3d" }}
            >
              {/* Glossy sheen overlays */}
              <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/10 opacity-20 pointer-events-none rounded-2xl" />
              <div className="absolute inset-0 w-[200%] h-full bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-[150%] skew-x-25 group-hover:translate-x-[150%] transition-transform duration-[1200ms] ease-in-out pointer-events-none" />

              <div className="flex items-start justify-between relative z-10">
                <div>
                  <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-1 rounded mr-2 ${
                    isLight ? "text-slate-700 bg-slate-100" : "text-slate-300 bg-slate-800"
                  }`}>
                    {q.category}
                  </span>
                  <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-1 rounded border ${
                    isLight 
                      ? "text-teal-700 bg-teal-50/50 border-teal-150" 
                      : "text-indigo-300 bg-indigo-500/15 border-transparent"
                  }`}>
                    Lock: {q.lockDurationDays} Days
                  </span>
                  <h3 className={`text-lg font-bold font-sans mt-2 mb-1 ${isLight ? "text-slate-900" : "text-white"}`}>{q.name}</h3>
                </div>
                <div className={`p-2 border rounded text-xs font-mono ${
                  isLight ? "border-slate-200 bg-slate-50 text-slate-700" : "border-white/10 bg-slate-900 text-slate-300"
                }`}>
                  {q.questions.length} Items
                </div>
              </div>

              <p className={`text-sm mt-3 leading-relaxed relative z-10 ${isLight ? "text-slate-650" : "text-slate-300"}`}>
                {q.description}
              </p>
              
              <div className={`mt-4 pt-4 border-t p-3 rounded-xl border relative z-10 ${
                isLight 
                  ? "bg-slate-50/80 border-slate-200/80" 
                  : "bg-slate-950/40 border-white/5"
              }`}>
                <h4 className={`text-xs font-bold uppercase tracking-widest font-mono flex items-center gap-1.5 mb-1.5 ${
                  isLight ? "text-teal-700" : "text-indigo-300"
                }`}>
                  <FileSpreadsheet className={`w-3.5 h-3.5 ${isLight ? "text-teal-605" : "text-indigo-400"}`} />
                  <span>Clinical Research Uses</span>
                </h4>
                <p className={`text-xs leading-normal ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                  {q.uses}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* NEW SECTION: RESEARCH VALIDATION */}
      <section id="research-validation" className="max-w-7xl mx-auto px-6 py-20 pb-24 border-t border-white/5 relative">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-teal-500/5 blur-[130px] rounded-full pointer-events-none" />
        
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs font-semibold tracking-wider text-indigo-400 uppercase font-mono bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20">Quality Framework</span>
          <h2 className="text-3xl sm:text-4xl font-sans font-bold text-white mt-3">Research Validation</h2>
          <p className="text-slate-400 text-sm mt-2 font-medium">Internationally Validated Clinical Assessment Framework</p>
        </div>

        {/* Premium cards for categories */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              category: "Lifestyle Assessment",
              desc: "Underlying behavioral patterns, dietary indexes, physical activity frequency and substance dependency ratios.",
              scales: ["WHO STEPS", "IPAQ", "GPAQ", "FFQ", "AUDIT", "FTND"],
              icon: "☘️",
              color: "from-indigo-500/20 to-teal-500/10"
            },
            {
              category: "Mental Health",
              desc: "Cognitive symptom severity, longitudinal anxiety indexes, depressive cycles and generalized stress indicators.",
              scales: ["PHQ-9", "GAD-7", "DASS-21", "PSS", "BDI-II", "STAI"],
              icon: "🧠",
              color: "from-teal-500/20 to-indigo-500/10"
            },
            {
              category: "Sleep Assessment",
              desc: "Sleep latency thresholds, daytime dysfunction indexes, chronic sleep hygiene parameters and insomnia scales.",
              scales: ["PSQI", "ESS", "ISI"],
              icon: "💤",
              color: "from-purple-500/20 to-indigo-500/10"
            },
            {
              category: "Quality of Life",
              desc: "Multidimensional health related metrics, systemic function states and emotional/somatic wellbeing quotients.",
              scales: ["SF-36", "WHOQOL-BREF", "HADS", "FSS", "VAS"],
              icon: "🌟",
              color: "from-rose-500/20 to-indigo-500/10"
            }
          ].map((card, idx) => (
            <motion.div
              key={idx}
              whileHover={{ y: -6, boxShadow: "0px 15px 35px rgba(99,102,241,0.12)" }}
              className={`p-6 rounded-2xl bg-gradient-to-br ${card.color} border border-white/5 backdrop-blur-md relative overflow-hidden flex flex-col justify-between`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{card.icon}</span>
                  <span className="text-[9px] font-mono font-bold text-slate-500 bg-white/5 px-2 py-0.5 rounded uppercase">Clinical Code</span>
                </div>
                <h3 className="text-base font-extrabold text-white font-sans">{card.category}</h3>
                <p className="text-xs text-slate-400 leading-relaxed font-sans">{card.desc}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-white/5 space-y-2">
                <span className="text-[9px] font-mono text-indigo-400 font-bold uppercase tracking-wider block">Validated Standard Scales</span>
                <div className="flex flex-wrap gap-1.5">
                  {card.scales.map((s, i) => (
                    <span key={i} className="text-[9px] font-mono bg-slate-950/70 border border-white/5 px-2 py-0.5 rounded text-slate-400 font-bold">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Badge pill indicators */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 mt-12 pb-4">
          {["WHO Guidelines", "CDC Recommendations", "NICE Clinical Guidance", "Evidence-Based Assessment", "Explainable AI (XAI)", "Research Grade"].map((tag, i) => (
            <span key={i} className="text-[10px] font-mono tracking-widest uppercase font-black bg-indigo-550/15 text-indigo-300 border border-indigo-500/20 px-4 py-1.5 rounded-full select-none shadow-sm">
              🌟 {tag}
            </span>
          ))}
        </div>
      </section>

      {/* NEW SECTION: WHY PRISMDX AI */}
      <section id="why-prismdx" className="max-w-7xl mx-auto px-6 py-20 pb-24 border-t border-white/5 relative">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs font-semibold tracking-wider text-teal-400 uppercase font-mono bg-teal-500/10 px-3 py-1 rounded-full border border-teal-500/20">Analytical Merits</span>
          <h2 className="text-3xl sm:text-4xl font-sans font-bold text-white mt-3">Why PrismDx AI</h2>
          <p className="text-slate-400 text-sm mt-2 font-medium">Standard of excellence in digital medicine and preventive health</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              title: "Clinical Intelligence",
               desc: "Research-grade AI for early lifestyle disease prediction.",
              metric: "Early Detection Vector",
              icon: "💡"
            },
            {
              title: "Evidence-Based Medicine",
              desc: "Built using internationally validated clinical questionnaires.",
              metric: "Standard Clinical Trials Included",
              icon: "🛡️"
            },
            {
              title: "Personalized Prevention",
              desc: "Personalized recommendations generated using multidimensional health profiles.",
              metric: "High Fidelity Insights",
              icon: "👥"
            },
            {
              title: "Research Ready",
              desc: "Designed for clinicians, universities, hospitals, researchers, and public health organizations.",
              metric: "Data Exchange Ready",
              icon: "📋"
            }
          ].map((elem, idx) => (
            <motion.div
              key={idx}
              whileHover={{ y: -5, boxShadow: "0px 15px 35px rgba(20,184,166,0.15)" }}
              className="p-6 rounded-2xl bg-slate-900/40 border border-white/5 backdrop-blur-md relative overflow-hidden flex flex-col justify-between text-left"
            >
              <div className="space-y-3">
                <div className="text-3xl">{elem.icon}</div>
                <h3 className="text-base font-black text-white font-sans">{elem.title}</h3>
                <p className="text-xs text-slate-355 leading-relaxed font-sans">{elem.desc}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-white/5">
                <span className="text-[8px] font-mono text-teal-400 font-bold uppercase tracking-wider block">{elem.metric}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer / Contact Details */}
      <footer className="border-t border-white/10 bg-slate-950/70 py-12 px-6 backdrop-blur-md">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-6 space-y-4 text-left">
            <div className="space-y-1">
              <h3 className="text-xl font-bold font-sans text-white tracking-tight">PrismDx AI</h3>
              <p className="text-[10px] uppercase tracking-wider text-indigo-400 font-bold font-mono">Predict. Prevent. Personalize.</p>
              <p className="text-[9.5px] uppercase tracking-wider text-slate-400 font-semibold font-mono">Research-Grade Lifestyle Disease Intelligence Platform</p>
            </div>
            <p className="text-slate-400 text-xs max-w-sm font-sans">
              An advanced epidemiological modeling application. Intended strictly as a research-grade physical tool. Consult with authorized clinicians for formal diagnostic therapies.
            </p>
            <p className="text-slate-500 text-[10px] font-mono">
              Research Project Standard License &copy; 2026. All rights reserved.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2 text-sm">
            <h4 className="font-mono text-xs uppercase text-slate-500 tracking-wider">Research Department</h4>
            <p className="text-slate-300">Section of Preventive Medicine</p>
            <p className="text-slate-300">Epidemiology & Biostatistics Hub</p>
            <p className="text-slate-450 text-xs">AISTUDIO Clinical Group, India</p>
          </div>

          <div className="md:col-span-3 space-y-2 text-sm">
            <h4 className="font-mono text-xs uppercase text-slate-500 tracking-wider">Contact & Inquiry</h4>
            <p className="text-slate-300">clinical-research@aistudio.org</p>
            <p className="text-indigo-400 font-bold">+91 7416364981</p>
            <p className="text-slate-450 text-xs">Available for multi-center research data exchange.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
