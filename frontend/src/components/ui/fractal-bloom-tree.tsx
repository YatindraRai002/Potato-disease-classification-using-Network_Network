"use client";

import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import type { Variants } from "framer-motion";
import { ArrowDown, ArrowRight, Leaf, ShieldCheck } from "lucide-react";
import { cn } from "../../lib/utils";

type FractalBloomHeroProps = {
  onStart: () => void;
};

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 22 },
  visible: (index: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: index * 0.16 + 0.45,
      duration: 0.75,
      ease: "easeOut",
    },
  }),
};

function FractalBloomCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const mouse = { x: window.innerWidth / 2, y: window.innerHeight };
    const maxDepth = 9;
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let currentDepth = reducedMotion ? maxDepth : 0;
    let animationFrameId: number | undefined;

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect();
      const width = bounds.width || window.innerWidth;
      const height = bounds.height || window.innerHeight;
      const pixelRatio = window.devicePixelRatio || 1;

      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      mouse.x = width / 2;
      mouse.y = height;
    };

    const drawBranch = (
      x: number,
      y: number,
      angle: number,
      length: number,
      depth: number,
      height: number,
    ) => {
      if (depth > currentDepth) return;

      const endX = x + Math.cos(angle) * length;
      const endY = y + Math.sin(angle) * length;
      const opacity = 1 - depth / maxDepth;

      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(endX, endY);
      context.strokeStyle = `rgba(190, 235, 169, ${opacity * 0.42})`;
      context.lineWidth = 1.4 - (depth / maxDepth) * 0.65;
      context.stroke();

      const distance = Math.hypot(endX - mouse.x, endY - mouse.y);
      const mouseEffect = Math.max(0, 1 - distance / (height / 2));
      const angleOffset = (Math.PI / 8) * mouseEffect;

      drawBranch(
        endX,
        endY,
        angle - Math.PI / 10 - angleOffset,
        length * 0.79,
        depth + 1,
        height,
      );
      drawBranch(
        endX,
        endY,
        angle + Math.PI / 10 + angleOffset,
        length * 0.79,
        depth + 1,
        height,
      );
    };

    const drawFrame = () => {
      const width = canvas.clientWidth || window.innerWidth;
      const height = canvas.clientHeight || window.innerHeight;

      context.fillStyle = "rgba(7, 23, 16, 0.2)";
      context.fillRect(0, 0, width, height);
      drawBranch(width / 2, height, -Math.PI / 2, height / 5, 0, height);
    };

    const animate = () => {
      if (currentDepth < maxDepth) {
        currentDepth = Math.min(maxDepth, currentDepth + 0.035);
      }
      drawFrame();

      if (!reducedMotion || currentDepth < maxDepth) {
        animationFrameId = window.requestAnimationFrame(animate);
      }
    };

    const handleMouseMove = (event: MouseEvent) => {
      const bounds = canvas.getBoundingClientRect();
      mouse.x = event.clientX - bounds.left;
      mouse.y = event.clientY - bounds.top;
    };

    const handleResize = () => {
      resizeCanvas();
      if (reducedMotion) drawFrame();
    };

    resizeCanvas();
    animate();
    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove);

    return () => {
      if (animationFrameId !== undefined) {
        window.cancelAnimationFrame(animationFrameId);
      }
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 z-0 h-full w-full bg-[#071710]"
    />
  );
}

export default function FractalBloomHero({ onStart }: FractalBloomHeroProps) {
  return (
    <section className="relative isolate flex min-h-screen flex-col overflow-hidden bg-[#071710] text-white">
      <FractalBloomCanvas />
      <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_50%_42%,rgba(7,23,16,0.12),rgba(7,23,16,0.78)_72%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-48 bg-gradient-to-t from-[#071710] to-transparent" />

      <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-6 sm:px-10">
        <a
          href="#top"
          className="inline-flex items-center gap-3 rounded-full text-sm font-semibold tracking-wide text-white"
          aria-label="TuberGuard AI home"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-leaf/30 bg-leaf/10 text-leaf">
            <Leaf className="h-5 w-5" />
          </span>
          <span>
            TuberGuard <span className="text-leaf">AI</span>
          </span>
        </a>
        <a
          href="#how-it-works"
          className="hidden items-center gap-2 text-sm text-white/70 transition hover:text-white sm:inline-flex"
        >
          How it works
          <ArrowDown className="h-4 w-4" />
        </a>
      </header>

      <main
        id="top"
        className="relative z-20 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 pb-24 pt-12 text-center sm:px-10"
      >
        <motion.div
          custom={0}
          variants={fadeUpVariants}
          initial="hidden"
          animate="visible"
          className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-4 py-2 text-sm text-white/80 backdrop-blur-md"
        >
          <ShieldCheck className="h-4 w-4 text-leaf" />
          Multi-crop leaf health, at a glance
        </motion.div>

        <motion.h1
          custom={1}
          variants={fadeUpVariants}
          initial="hidden"
          animate="visible"
          className="max-w-4xl text-5xl font-semibold leading-[1.04] tracking-[-0.055em] text-white sm:text-7xl md:text-8xl"
        >
          Catch the signs.
          <span className="block text-leaf">
            Protect the harvest.
          </span>
        </motion.h1>

        <motion.p
          custom={2}
          variants={fadeUpVariants}
          initial="hidden"
          animate="visible"
          className="mt-7 max-w-2xl text-base leading-7 text-white/65 sm:text-lg sm:leading-8"
        >
          Upload a potato, tomato, or pepper leaf photo for an AI-assisted check
          across 15 PlantVillage crop and disease categories.
        </motion.p>

        <motion.div
          custom={3}
          variants={fadeUpVariants}
          initial="hidden"
          animate="visible"
          className="mt-10 flex flex-col items-center gap-5"
        >
          <button
            type="button"
            onClick={onStart}
            className={cn(
              "group inline-flex items-center gap-3 rounded-full bg-leaf px-7 py-4 text-sm font-semibold text-[#10261c]",
              "shadow-[0_12px_45px_rgba(185,230,163,0.2)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#d0f0bf]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-[#071710]",
            )}
          >
            Analyze a leaf
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
          <span className="text-xs tracking-wide text-white/45">
            Potato · Tomato · Pepper
          </span>
        </motion.div>
      </main>

      <div className="relative z-20 mx-auto mb-7 flex items-center gap-2 text-xs text-white/45">
        <span className="h-1.5 w-1.5 rounded-full bg-leaf" />
        Scroll to explore
      </div>
    </section>
  );
}
