"use client";
import { ImagePlus, LoaderCircle, X } from "lucide-react";
import { useId, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Redibuja la imagen en un canvas antes de subirla. Además de reducir el peso,
 * esto elimina los metadatos EXIF, que en fotos de celular incluyen el GPS del domicilio.
 */
async function compress(file: File, max: number): Promise<Blob> {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.width * k));
  c.height = Math.max(1, Math.round(img.height * k));
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res, rej) =>
    c.toBlob(
      (b) => (b ? res(b) : rej(new Error("canvas"))),
      "image/jpeg",
      0.84,
    ),
  );
}

type Item = { path: string; preview: string | null };
export function PhotoUploader({
  bucket,
  name,
  userId,
  max = 1,
  initial = [],
  label,
  round,
  size = 1600,
}: {
  bucket: "avatars" | "task-photos" | "verification";
  name: string;
  userId: string;
  max?: number;
  initial?: Item[];
  label: string;
  round?: boolean;
  size?: number;
}) {
  const [items, setItems] = useState<Item[]>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const id = useId();

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError("");
    const db = createClient();
    for (const file of [...files].slice(0, max - items.length)) {
      let blob: Blob;
      try {
        blob = await compress(file, size);
      } catch {
        setError("No pudimos leer esa imagen. Usa un archivo JPG, PNG o WebP.");
        continue;
      }
      const path = `${userId}/${crypto.randomUUID()}.jpg`;
      const { error: e } = await db.storage
        .from(bucket)
        .upload(path, blob, { contentType: "image/jpeg" });
      if (e) {
        setError("No se pudo subir la fotografía. Inténtalo otra vez.");
        continue;
      }
      const preview = URL.createObjectURL(blob);
      setItems((x) => [...x, { path, preview }]);
    }
    setBusy(false);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        {items.map((it) => (
          <div key={it.path} className="relative">
            <input type="hidden" name={name} value={it.path} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {it.preview && (
              <img
                src={it.preview}
                alt="Fotografía subida"
                className={`size-24 object-cover ${round ? "rounded-full" : "rounded-xl"}`}
              />
            )}
            <button
              type="button"
              aria-label="Quitar fotografía"
              onClick={() =>
                setItems((x) => x.filter((y) => y.path !== it.path))
              }
              className="absolute -top-2 -right-2 flex size-8 items-center justify-center rounded-full border border-line bg-white shadow-lift hover:text-danger"
            >
              <X size={16} />
            </button>
          </div>
        ))}
        {items.length < max && (
          <label
            htmlFor={id}
            className={`flex size-24 flex-col items-center justify-center gap-1 border-2 border-dashed border-[#a9bcc0] bg-white p-2 text-center text-xs font-semibold text-muted hover:border-green hover:text-green has-focus-visible:outline-3 has-focus-visible:outline-green ${round ? "rounded-full" : "rounded-xl"}`}
          >
            {busy ? (
              <LoaderCircle size={22} className="animate-spin" aria-hidden />
            ) : (
              <ImagePlus size={22} aria-hidden />
            )}{" "}
            {busy ? "Subiendo" : label}
            <input
              id={id}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple={max > 1}
              disabled={busy}
              className="sr-only"
              onChange={(e) => {
                void add(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
