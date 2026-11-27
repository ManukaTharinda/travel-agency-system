
"use client";

import { useState, useRef } from "react";
import ReactCrop, {
  type Crop,
  type PixelCrop,
} from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";

type LogoEditorProps = {
  image: string;
  onCancel: () => void;
  onSave: (file: File) => void;
};

function rotateImage(
  image: HTMLImageElement,
  degrees: number
): string {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to rotate image.");
  }

  const radians = (degrees * Math.PI) / 180;

  canvas.width = image.naturalHeight;
  canvas.height = image.naturalWidth;

  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate(radians);

  context.drawImage(
    image,
    -image.naturalWidth / 2,
    -image.naturalHeight / 2
  );

  return canvas.toDataURL("image/png");
}

async function createCroppedImage(
  image: HTMLImageElement,
  crop: PixelCrop
): Promise<File> {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to create cropped image.");
  }

  const scaleX = image.naturalWidth / image.width;
  const scaleY = image.naturalHeight / image.height;

  canvas.width = Math.round(crop.width * scaleX);
  canvas.height = Math.round(crop.height * scaleY);

  context.drawImage(
    image,
    crop.x * scaleX,
    crop.y * scaleY,
    crop.width * scaleX,
    crop.height * scaleY,
    0,
    0,
    canvas.width,
    canvas.height
  );

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error("Unable to process cropped image."));
      },
      "image/png"
    );
  });

  return new File([blob], "agency-logo.png", {
    type: "image/png",
  });
}

export default function LogoEditor({
  image,
  onCancel,
  onSave,
}: LogoEditorProps) {
  const imageRef = useRef<HTMLImageElement>(null);

  const [crop, setCrop] = useState<Crop>({
    unit: "%",
    x: 10,
    y: 10,
    width: 80,
    height: 80,
  });

  const [completedCrop, setCompletedCrop] =
    useState<PixelCrop | null>(null);

  const [zoom, setZoom] = useState(1);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [editedImage, setEditedImage] = useState(image);

  function handleImageLoad(event: React.SyntheticEvent<HTMLImageElement>) {
    const img = event.currentTarget;

    setCrop({
      unit: "%",
      x: 5,
      y: 5,
      width: 90,
      height: 90,
    });

    setCompletedCrop(null);
  }

  function handleRotate(degrees: number) {
    const img = imageRef.current;

    if (!img) return;

    try {
      const rotated = rotateImage(img, degrees);
      setEditedImage(rotated);
      setCrop({
        unit: "%",
        x: 5,
        y: 5,
        width: 90,
        height: 90,
      });
      setCompletedCrop(null);
      setError("");
    } catch {
      setError("Unable to rotate the image.");
    }
  }

  function handleZoom(value: number) {
    setZoom(value);
  }

  async function handleSave() {
    const img = imageRef.current;

    if (!img || !completedCrop || !completedCrop.width || !completedCrop.height) {
      setError("Please select a crop area first.");
      return;
    }

    setProcessing(true);
    setError("");

    try {
      const croppedFile = await createCroppedImage(
        img,
        completedCrop
      );

      onSave(croppedFile);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to crop the image."
      );
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-700 bg-[#080D19] shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 p-5">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Crop Agency Logo
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Drag the crop box or its corners to adjust the image.
            </p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={processing}
            className="rounded-lg px-3 py-2 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* Adjustable Crop Area */}
        <div className="flex max-h-[480px] min-h-[280px] items-center justify-center overflow-auto bg-[#030712] p-4">
          <ReactCrop
            crop={crop}
            onChange={(_, percentCrop) => setCrop(percentCrop)}
            onComplete={(pixelCrop) => setCompletedCrop(pixelCrop)}
            keepSelection
            ruleOfThirds
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imageRef}
              src={editedImage}
              alt="Logo crop preview"
              onLoad={handleImageLoad}
              style={{
                maxHeight: "400px",
                maxWidth: "100%",
                width: `${zoom * 100}%`,
                objectFit: "contain",
              }}
            />
          </ReactCrop>
        </div>

        {/* Editing Controls */}
        <div className="space-y-5 p-5">

          {/* Zoom */}
          <div className="space-y-2">
            <div className="flex justify-between">
              <label className="text-sm font-medium text-slate-300">
                Zoom
              </label>
              <span className="text-xs text-slate-400">
                {zoom.toFixed(1)}x
              </span>
            </div>

            <input
              type="range"
              min={0.5}
              max={2}
              step={0.1}
              value={zoom}
              onChange={(event) =>
                handleZoom(Number(event.target.value))
              }
              className="w-full accent-blue-500"
            />
          </div>

          {/* Rotation */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleRotate(-90)}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              ↶ Rotate Left
            </button>

            <button
              type="button"
              onClick={() => handleRotate(90)}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              ↷ Rotate Right
            </button>

            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setCrop({
                  unit: "%",
                  x: 5,
                  y: 5,
                  width: 90,
                  height: 90,
                });
                setCompletedCrop(null);
              }}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              Reset Crop
            </button>
          </div>

          {error && (
            <p className="text-sm text-red-400">{error}</p>
          )}

          <div className="border-t border-slate-800 pt-4">
            <p className="mb-3 text-xs text-slate-500">
              Drag inside the box to move it. Drag its corners or edges to resize.
            </p>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={onCancel}
                disabled={processing}
                className="app-button-secondary"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={processing || !completedCrop}
                className="app-button-primary disabled:opacity-50"
              >
                {processing ? "Processing..." : "Apply & Upload"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
