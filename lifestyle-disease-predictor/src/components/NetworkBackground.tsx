import React, { useMemo } from "react";

interface NodeParticle {
  id: string;
  angle: number; // in degrees
  radius: number; // distance from center in px
  size: number; // radius of circle dot in px
  color: "teal" | "lavender" | "indigo" | "mint";
  glow: boolean;
  pulseDelay: string;
  floatDelay: string;
}

interface ConstellationProps {
  flavor: "left" | "center" | "right";
  positionClass: string;
  label: string;
  sublabel: string;
}

function Constellation({ flavor, positionClass, label, sublabel }: ConstellationProps) {
  // Stably generate a deterministic, highly balanced set of nodes based on its flavor
  const particles: NodeParticle[] = useMemo(() => {
    const list: NodeParticle[] = [];
    
    // Choose color selection based on flavor
    let possibleColors: Array<"teal" | "lavender" | "indigo" | "mint"> = [];
    if (flavor === "left") {
      possibleColors = ["teal", "mint", "teal", "mint"]; // heavy cyan/mint
    } else if (flavor === "right") {
      possibleColors = ["indigo", "lavender", "indigo", "lavender"]; // heavy indigo/purple
    } else {
      possibleColors = ["teal", "lavender", "mint", "indigo"]; // full diagnostic blend
    }

    // Core Cluster (density in the center)
    for (let i = 0; i < 18; i++) {
      list.push({
        id: `${flavor}-core-${i}`,
        angle: (i * 20) + (Math.sin(i) * 10),
        radius: 10 + (i * 2.5),
        size: 2.5 + (i % 3 === 0 ? 2.5 : i % 2 === 0 ? 1 : 2),
        color: possibleColors[i % possibleColors.length],
        glow: i % 3 === 0,
        pulseDelay: `${(i * 0.3).toFixed(2)}s`,
        floatDelay: `${(i * 0.4).toFixed(2)}s`
      });
    }

    // Inner Tracking Ring elements (Radius ~80)
    for (let i = 0; i < 20; i++) {
      const col = possibleColors[(i + 1) % possibleColors.length];
      list.push({
        id: `${flavor}-inner-${i}`,
        angle: i * 18,
        radius: 78 + (Math.sin(i) * 5),
        size: 2 + (i % 4 === 0 ? 3 : i % 2 === 0 ? 0.8 : 1.8),
        color: col,
        glow: i % 4 === 0,
        pulseDelay: `${(i * 0.45).toFixed(2)}s`,
        floatDelay: `${(i * 0.25).toFixed(2)}s`
      });
    }

    // Middle Tracking Ring elements (Radius ~140)
    for (let i = 0; i < 24; i++) {
      const col = possibleColors[(i + 2) % possibleColors.length];
      list.push({
        id: `${flavor}-middle-${i}`,
        angle: i * 15,
        radius: 138 + (Math.cos(i) * 8),
        size: 1.8 + (i % 5 === 0 ? 4 : i % 2 === 0 ? 1.2 : 2.5),
        color: col,
        glow: i % 5 === 0,
        pulseDelay: `${(i * 0.2).toFixed(2)}s`,
        floatDelay: `${(i * 0.5).toFixed(2)}s`
      });
    }

    // Outer Orbiting Satellites (Radius ~190)
    for (let i = 0; i < 22; i++) {
      const col = possibleColors[(i + 3) % possibleColors.length];
      list.push({
        id: `${flavor}-outer-${i}`,
        angle: i * 16.3 + 4,
        radius: 192 + (Math.sin(i * 1.4) * 6),
        size: 2.2 + (i % 6 === 0 ? 4.5 : i % 3 === 0 ? 0.8 : 2),
        color: col,
        glow: i % 2 === 0,
        pulseDelay: `${(i * 0.35).toFixed(2)}s`,
        floatDelay: `${(i * 0.65).toFixed(2)}s`
      });
    }

    return list;
  }, [flavor]);

  // Map logical colors to high-tech Tailwind colors and glowing dropshadow coordinates
  const getColorClass = (color: "teal" | "lavender" | "indigo" | "mint") => {
    switch (color) {
      case "teal":
        return {
          fill: "#06b6d4", // bright cyan
          glowColor: "rgba(6, 182, 212, 0.4)",
        };
      case "mint":
        return {
          fill: "#2dd4bf", // vibrant mint
          glowColor: "rgba(45, 212, 191, 0.4)",
        };
      case "lavender":
        return {
          fill: "#a78bfa", // lavender violet
          glowColor: "rgba(167, 139, 250, 0.4)",
        };
      case "indigo":
        return {
          fill: "#818cf8", // soft preview indigo
          glowColor: "rgba(129, 140, 248, 0.4)",
        };
    }
  };

  const centerCoreColor = flavor === "left" ? "border-teal-400 shadow-[0_0_16px_rgba(45,212,191,0.55)]" :
                          flavor === "right" ? "border-indigo-400 shadow-[0_0_16px_rgba(129,140,248,0.55)]" :
                          "border-pink-400 shadow-[0_0_20px_rgba(244,63,94,0.65)]";

  const centerDotDot = flavor === "left" ? "bg-teal-400" :
                        flavor === "right" ? "bg-indigo-400" :
                        "bg-pink-400";

  return (
    <div className={`absolute w-[440px] h-[440px] transition-all duration-1000 ${positionClass}`}>
      
      {/* Sphere bounding visual wraps */}
      <div className="relative w-full h-full flex items-center justify-center">
        
        {/* Subtle Outer Boundary Ring Glow (Radar look) */}
        <div className="absolute w-[410px] h-[410px] rounded-full border border-white/[0.02] bg-white/[0.001]" />
        
        {/* Track Orbit Ring 3: Outer Tracking (concentric outer) */}
        <div className="absolute w-[340px] h-[340px] rounded-full border border-dashed border-white/[0.03] animate-pulse-slow" />
        
        {/* Track Orbit Ring 2: Intermediate Tracking */}
        <div className="absolute w-[240px] h-[240px] rounded-full border border-slate-850/20 bg-slate-500/[0.001] animate-spin" style={{ animationDuration: flavor === "left" ? '180s' : flavor === "right" ? '140s' : '110s' }} />
        
        {/* Track Orbit Ring 1: Inner tracking */}
        <div className="absolute.w-[140px] h-[140px] rounded-full border border-dashed border-white/[0.04]" />

        {/* SVG canvas layer for perfect crisp rendering & complex orbital layers */}
        <svg className="absolute w-full h-full overflow-visible" viewBox="-220 -220 440 440">
          
          <defs>
            <radialGradient id={`shadowGlow-${flavor}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={flavor === "left" ? "rgba(45,212,191,0.08)" : flavor === "right" ? "rgba(129,140,248,0.08)" : "rgba(244,63,94,0.08)"} />
              <stop offset="50%" stopColor="rgba(15,23,42,0.01)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </radialGradient>
          </defs>

          {/* Glowing core shadow underlay */}
          <circle cx="0" cy="0" r="130" fill={`url(#shadowGlow-${flavor})`} pointerEvents="none" className="opacity-70" />

          {/* LAYER 1: Core Cluster & Static central structure */}
          <g>
            {particles.filter(p => p.id.includes("core")).map((p) => {
              const conf = getColorClass(p.color);
              const rad = (p.angle * Math.PI) / 180;
              const cx = p.radius * Math.cos(rad);
              const cy = p.radius * Math.sin(rad);
              
              return (
                <circle
                  key={p.id}
                  cx={cx}
                  cy={cy}
                  r={p.size}
                  fill={conf?.fill}
                  style={{
                    fillOpacity: p.glow ? 0.9 : 0.6,
                    filter: p.glow ? `drop-shadow(0 0 5px ${conf?.glowColor})` : undefined,
                    animation: `network-pulse-glow 5s ease-in-out infinite`,
                    animationDelay: p.pulseDelay,
                  }}
                />
              );
            })}
          </g>

          {/* LAYER 2: Inner Orbit Layer (concentric spin CCW) */}
          <g className="animate-net-orbit-ccw-medium transform-gpu" style={{ animationDuration: flavor === "left" ? "75s" : "90s" }}>
            {particles.filter(p => p.id.includes("inner")).map((p) => {
              const conf = getColorClass(p.color);
              const rad = (p.angle * Math.PI) / 180;
              const cx = p.radius * Math.cos(rad);
              const cy = p.radius * Math.sin(rad);
              
              return (
                <circle
                  key={p.id}
                  cx={cx}
                  cy={cy}
                  r={p.size}
                  fill={conf?.fill}
                  style={{
                    fillOpacity: p.glow ? 0.85 : 0.5,
                    filter: p.glow ? `drop-shadow(0 0 6px ${conf?.glowColor})` : undefined,
                    animation: `network-pulse-glow 4s ease-in-out infinite`,
                    animationDelay: p.pulseDelay,
                  }}
                />
              );
            })}
          </g>

          {/* LAYER 3: Middle Orbit Layer (concentric spin CW) */}
          <g className="animate-net-orbit-cw-slow transform-gpu" style={{ animationDuration: flavor === "right" ? "100s" : "130s" }}>
            {particles.filter(p => p.id.includes("middle")).map((p) => {
              const conf = getColorClass(p.color);
              const rad = (p.angle * Math.PI) / 180;
              const cx = p.radius * Math.cos(rad);
              const cy = p.radius * Math.sin(rad);
              
              return (
                <circle
                  key={p.id}
                  cx={cx}
                  cy={cy}
                  r={p.size}
                  fill={conf?.fill}
                  style={{
                    fillOpacity: p.glow ? 0.8 : 0.4,
                    filter: p.glow ? `drop-shadow(0 0 7px ${conf?.glowColor})` : undefined,
                  }}
                />
              );
            })}
          </g>

          {/* LAYER 4: Outer Orbit Layer (concentric spin CCW slow) */}
          <g className="animate-net-orbit-ccw-medium transform-gpu" style={{ animationDuration: '200s' }}>
            {particles.filter(p => p.id.includes("outer")).map((p) => {
              const conf = getColorClass(p.color);
              const rad = (p.angle * Math.PI) / 180;
              const cx = p.radius * Math.cos(rad);
              const cy = p.radius * Math.sin(rad);
              
              return (
                <g key={p.id}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={p.size}
                    fill={conf?.fill}
                    style={{
                      fillOpacity: p.glow ? 0.85 : 0.35,
                      filter: p.glow ? `drop-shadow(0 0 8px ${conf?.glowColor})` : undefined,
                      animation: `network-pulse-glow 6s ease-in-out infinite`,
                      animationDelay: p.pulseDelay,
                    }}
                  />
                  {p.glow && p.size > 3 && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={p.size * 1.8}
                      fill="none"
                      stroke={`${conf?.fill}15`}
                      strokeWidth="1"
                      className="animate-ping"
                      style={{ animationDuration: '4s' }}
                    />
                  )}
                </g>
              );
            })}
          </g>

        </svg>

        {/* Central Diagnostic HUD Core Dot representing predictive endpoint */}
        <div className={`absolute w-4.5 h-4.5 rounded-full bg-slate-950 border-2 ${centerCoreColor} flex items-center justify-center animate-pulse`}>
          <div className={`w-1.5 h-1.5 rounded-full ${centerDotDot}`} />
        </div>

        {/* Floating diagnostic telemetry tag */}
        <div className="absolute -bottom-5 bg-slate-950/85 border border-white/5 px-2.5 py-0.5 rounded-lg shadow-xl backdrop-blur-sm pointer-events-none transform scale-[0.8] block text-center min-w-[120px]">
          <div className="flex flex-col items-center justify-center">
            <span className="text-[7.5px] text-slate-400 uppercase tracking-widest font-mono font-bold leading-tight">{label}</span>
            <span className="text-[6.5px] text-slate-500 font-mono tracking-wider">{sublabel}</span>
          </div>
        </div>
        
      </div>
    </div>
  );
}

export default function NetworkBackground() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 select-none">
      {/* Self-contained high performance CSS animations inject block */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes network-pulse-glow {
          0%, 100% { opacity: 0.35; transform: scale(0.95); }
          50% { opacity: 0.85; transform: scale(1.1); }
        }
        @keyframes network-orbit-cw {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes network-orbit-ccw {
          from { transform: rotate(0deg); }
          to { transform: rotate(-360deg); }
        }
        @keyframes network-particle-float {
          0%, 100% { transform: translate(0px, 0px); }
          33% { transform: translate(3px, -4px); }
          66% { transform: translate(-2px, 3px); }
        }
        .animate-net-pulse {
          animation: network-pulse-glow 5s ease-in-out infinite;
        }
        .animate-net-orbit-cw-slow {
          animation: network-orbit-cw 120s linear infinite;
        }
        .animate-net-orbit-ccw-medium {
          animation: network-orbit-ccw 90s linear infinite;
        }
        .animate-net-float {
          animation: network-particle-float 4s ease-in-out infinite;
        }
      `}} />

      {/* Grid container spanning left, center, and right alignments.
          They are positioned stagnant relative to the viewport. */}
      <div className="relative w-full h-full min-h-screen opacity-20 sm:opacity-[0.22] md:opacity-[0.38] lg:opacity-[0.45] transition-opacity duration-1000">
        
        {/* 1. FIRST CONSTELLATION: On the Left (Vigor / Metabolism) */}
        <Constellation
          flavor="left"
          positionClass="left-[-160px] sm:left-[-60px] md:left-[2%] lg:left-[5%] xl:left-[8%] top-[25%] md:top-[30%] transform-gpu scale-90 sm:scale-100"
          label="Metabolic Intake"
          sublabel="steps / inactivity lock"
        />

        {/* 2. SECOND CONSTELLATION: In the Center (AI Heart Core) */}
        <Constellation
          flavor="center"
          positionClass="left-[50%] -translate-x-1/2 top-[40%] md:top-[38%] transform-gpu scale-100 sm:scale-[1.1]"
          label="Neural Prediction"
          sublabel="clinical ai core"
        />

        {/* 3. THIRD CONSTELLATION: On the Right (Cognitive Trajectory / Psychological & Sleep Status) */}
        <Constellation
          flavor="right"
          positionClass="right-[-160px] sm:right-[-60px] md:right-[2%] lg:right-[5%] xl:right-[8%] top-[25%] md:top-[30%] transform-gpu scale-90 sm:scale-100"
          label="Distress Trajectory"
          sublabel="psqi / phq-9 mapper"
        />

      </div>
    </div>
  );
}
