import React, { useRef } from "react";
import { Activity, ShieldCheck, Upload } from "lucide-react";
import FractalBloomHero from "./components/ui/fractal-bloom-tree";
import { ImageUpload } from "./home";

const steps = [
  {
    icon: Upload,
    title: "Add a leaf photo",
    description: "Choose a clear, well-lit image of one supported leaf.",
  },
  {
    icon: Activity,
    title: "Run the check",
    description: "The classifier looks for common visual disease patterns.",
  },
  {
    icon: ShieldCheck,
    title: "Review the result",
    description: "See the predicted class and confidence in seconds.",
  },
];

export default function App() {
  const uploadSection = useRef<HTMLElement | null>(null);

  const scrollToUpload = () => {
    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    uploadSection.current?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <div className="min-h-screen bg-cream text-[#18271d]">
      <FractalBloomHero onStart={scrollToUpload} />

      <section
        ref={uploadSection}
        id="how-it-works"
        className="relative z-10 -mt-7 scroll-mt-6 rounded-t-[2rem] bg-cream px-5 pb-20 pt-16 sm:px-8 sm:pt-20"
      >
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#66845e]">
              Your leaf health check
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#183322] sm:text-4xl">
              A clearer look at your crop.
            </h2>
            <p className="mt-4 text-base leading-7 text-[#66736a]">
              Upload a potato, tomato, or pepper leaf image for classification
              across the PlantVillage disease categories.
            </p>
          </div>

          <ImageUpload />

          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {steps.map(({ icon: Icon, title, description }, index) => (
              <article
                key={title}
                className="rounded-2xl border border-[#e1e8dd] bg-white/70 p-5"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf4e9] text-[#426b43]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-widest text-[#7b8a7b]">
                    Step 0{index + 1}
                  </span>
                </div>
                <h3 className="mt-4 font-semibold text-[#183322]">{title}</h3>
                <p className="mt-1 text-sm leading-6 text-[#66736a]">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#e1e8dd] bg-cream px-5 py-7 text-center text-xs leading-5 text-[#78847a]">
        TuberGuard AI supports early screening across supported PlantVillage
        categories; results are not a substitute for professional agricultural
        advice.
      </footer>
    </div>
  );
}
