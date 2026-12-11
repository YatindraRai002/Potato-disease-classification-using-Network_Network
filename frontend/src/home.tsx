import React, {
  useEffect,
  useRef,
  useState,
} from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { cn } from "./lib/utils";

const API_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8000/predict";
type Prediction = {
  class: string;
  confidence: number;
};

function isPrediction(value: unknown): value is Prediction {
  if (typeof value !== "object" || value === null) return false;

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.class === "string" &&
    candidate.class.trim().length > 0 &&
    typeof candidate.confidence === "number" &&
    Number.isFinite(candidate.confidence) &&
    candidate.confidence >= 0 &&
    candidate.confidence <= 1
  );
}

export function ImageUpload() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!selectedFile) return;

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  useEffect(
    () => () => {
      activeRequest.current?.abort();
    },
    [],
  );

  const analyzeFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file to analyze.");
      return;
    }

    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setSelectedFile(file);
    setPrediction(null);
    setError(null);
    setIsLoading(true);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`The prediction service returned ${response.status}.`);
      }

      const payload: unknown = await response.json();
      if (!isPrediction(payload)) {
        throw new Error("The prediction service returned an unexpected result.");
      }
      setPrediction(payload);
    } catch (requestError) {
      if (controller.signal.aborted) return;
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The image could not be analyzed. Please try again.",
      );
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setIsLoading(false);
      }
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (file) void analyzeFile(file);
    event.currentTarget.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void analyzeFile(file);
  };

  const clearImage = () => {
    activeRequest.current?.abort();
    activeRequest.current = null;
    setSelectedFile(null);
    setPreviewUrl(null);
    setPrediction(null);
    setError(null);
    setIsLoading(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const confidence = prediction
    ? (prediction.confidence * 100).toFixed(2)
    : null;
  const isHealthy = prediction?.class.toLowerCase().includes("healthy") ?? false;

  return (
    <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
      <section className="overflow-hidden rounded-3xl border border-[#e2e8de] bg-white shadow-[0_20px_65px_rgba(27,54,34,0.07)]">
        <div className="flex items-center justify-between border-b border-[#edf0e9] px-5 py-4 sm:px-6">
          <div>
            <h3 className="text-sm font-semibold text-[#20372a]">Leaf image</h3>
            <p className="mt-0.5 text-xs text-[#879188]">
              JPG, PNG, or another common image format
            </p>
          </div>
          {selectedFile && (
            <button
              type="button"
              onClick={clearImage}
              className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-medium text-[#66736a] transition hover:bg-[#f1f5ee] hover:text-[#20372a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76956b]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>

        <input
          ref={inputRef}
          id="leaf-image-input"
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Choose a plant leaf image"
        />

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "relative m-4 flex min-h-[300px] items-center justify-center overflow-hidden rounded-2xl border border-dashed transition sm:m-5 sm:min-h-[380px]",
            isDragging
              ? "border-[#567c50] bg-[#edf5e9]"
              : "border-[#d9e2d5] bg-[#f7f9f5]",
          )}
        >
          {previewUrl ? (
            <>
              <img
                src={previewUrl}
                alt="Selected plant leaf"
                className="absolute inset-0 h-full w-full object-contain p-3"
              />
              <label
                htmlFor="leaf-image-input"
                className="absolute bottom-4 right-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/95 px-4 py-2.5 text-xs font-semibold text-[#294632] shadow-lg transition hover:bg-white focus-within:ring-2 focus-within:ring-[#76956b]"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                Change image
              </label>
            </>
          ) : (
            <label
              htmlFor="leaf-image-input"
              className="flex h-full min-h-[300px] w-full cursor-pointer flex-col items-center justify-center px-6 py-12 text-center sm:min-h-[380px]"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-[#547c4d] shadow-sm ring-1 ring-[#e8eee4]">
                <Upload className="h-7 w-7" aria-hidden="true" />
              </span>
              <span className="mt-5 text-base font-semibold text-[#294632]">
                Drop a leaf photo here
              </span>
              <span className="mt-2 text-sm text-[#7d897f]">
                or choose an image from your device
              </span>
              <span className="mt-6 rounded-full bg-[#1d3d2c] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#2b563a]">
                Browse images
              </span>
              <span className="mt-4 text-xs text-[#9aa39b]">
                For best results, use one clear leaf in natural light.
              </span>
            </label>
          )}
        </div>

        {selectedFile && (
          <p className="truncate px-6 pb-5 text-xs text-[#879188]">
            {selectedFile.name}
          </p>
        )}
      </section>

      <section
        aria-live="polite"
        className="flex min-h-[440px] flex-col rounded-3xl border border-[#e2e8de] bg-white p-6 shadow-[0_20px_65px_rgba(27,54,34,0.07)] sm:p-8"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#789071]">
              TuberGuard analysis
            </p>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight text-[#20372a]">
              Diagnosis
            </h3>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#edf4e9] text-[#547c4d]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>

        <div className="my-7 h-px bg-[#edf0e9]" />

        {isLoading ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <Loader2 className="h-9 w-9 animate-spin text-[#547c4d]" aria-hidden="true" />
            <p className="mt-4 font-medium text-[#294632]">Reading the leaf...</p>
            <p className="mt-1 text-sm text-[#879188]">
              This usually takes just a moment.
            </p>
          </div>
        ) : error ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <AlertCircle className="h-9 w-9 text-[#b65b4c]" aria-hidden="true" />
            <p className="mt-4 font-semibold text-[#773c32]">
              We couldn&apos;t analyze this image
            </p>
            <p className="mt-2 max-w-xs text-sm leading-6 text-[#8b6a64]">{error}</p>
            <button
              type="button"
              onClick={() => selectedFile && void analyzeFile(selectedFile)}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#e5d7d3] px-4 py-2 text-sm font-medium text-[#773c32] transition hover:bg-[#fff7f4]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : prediction && confidence ? (
          <div className="flex flex-1 flex-col">
            <div
              className={cn(
                "rounded-2xl border p-5",
                isHealthy
                  ? "border-[#d9e9d2] bg-[#f3f8f0]"
                  : "border-[#f0e2c7] bg-[#fffaf0]",
              )}
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-xl",
                    isHealthy
                      ? "bg-[#e3f0dc] text-[#4c7544]"
                      : "bg-[#f8edda] text-[#aa7830]",
                  )}
                >
                  {isHealthy ? (
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <div>
                  <p className="text-xs font-medium text-[#7d897f]">
                    Predicted class
                  </p>
                  <p className="mt-0.5 text-lg font-semibold text-[#24392b]">
                    {prediction.class}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-[#69766b]">
                {isHealthy
                  ? "The model did not detect signs of a disease in this supported crop."
                  : `The model found visual patterns associated with ${prediction.class.toLowerCase()}.`}
              </p>
            </div>

            <div className="mt-7">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[#425448]">Model confidence</span>
                <span className="font-semibold tabular-nums text-[#20372a]">
                  {confidence}%
                </span>
              </div>
              <div
                className="mt-3 h-2 overflow-hidden rounded-full bg-[#edf1ea]"
                role="meter"
                aria-label="Model confidence"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Number(confidence)}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#9fc987] to-[#426b43] transition-[width] duration-700"
                  style={{ width: `${confidence}%` }}
                />
              </div>
            </div>

            <p className="mt-auto pt-8 text-xs leading-5 text-[#8a948b]">
              Confidence reflects the model&apos;s score, not a confirmed
              diagnosis. Check uncertain results with an agricultural expert.
            </p>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f3f6f0] text-[#789071]">
              <ImagePlus className="h-7 w-7" aria-hidden="true" />
            </span>
            <p className="mt-5 font-semibold text-[#294632]">
              Your result will appear here
            </p>
            <p className="mt-2 max-w-xs text-sm leading-6 text-[#879188]">
              Add a clear leaf image from a supported crop to get an AI-assisted
              classification.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
