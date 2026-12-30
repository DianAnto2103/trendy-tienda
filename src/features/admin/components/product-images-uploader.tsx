"use client";

import { useActionState } from "react";
import Image from "next/image";
import { missingPhoto } from "@/features/catalog/product-media";
import { ImagePlus, Star, Trash2, Upload } from "lucide-react";
import {
  deleteProductImageAction,
  setPrimaryProductImageAction,
  uploadProductImageAction,
  type AdminActionState,
} from "@/features/admin/actions";
import type { ProductImageRow } from "@/types/database";

interface ProductImagesUploaderProps {
  productId: string;
  productName: string;
  images: ProductImageRow[];
  fallbackImageUrl: string;
}

const INITIAL_STATE: AdminActionState = {};

function UploadedImageTile({
  productId,
  image,
}: {
  productId: string;
  image: ProductImageRow;
}) {
  const [primaryState, primaryAction, isSettingPrimary] = useActionState(
    setPrimaryProductImageAction,
    INITIAL_STATE
  );
  const [deleteState, deleteAction, isDeleting] = useActionState(
    deleteProductImageAction,
    INITIAL_STATE
  );

  return (
    <div className="group relative overflow-hidden rounded-xl border border-[#e3e3e3] bg-[#fafafa]">
      <div className="relative aspect-square w-full bg-white">
        <Image
          src={image.url}
          alt={image.alt_text || "Foto del producto"}
          fill
          unoptimized
          sizes="160px"
          className="object-contain p-1"
        />
        {image.is_primary ? (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#1a1a1a] px-2 py-0.5 text-[10px] font-medium text-white">
            <Star className="size-2.5 fill-current" />
            Principal
          </span>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-1 border-t border-[#ebebeb] bg-white px-2 py-1.5">
        {!image.is_primary ? (
          <form action={primaryAction}>
            <input type="hidden" name="productId" value={productId} />
            <input type="hidden" name="imageId" value={image.id} />
            <button
              type="submit"
              disabled={isSettingPrimary}
              className="text-[11px] font-medium text-[#303030] hover:text-wine hover:underline cursor-pointer"
            >
              {isSettingPrimary ? "..." : "Hacer principal"}
            </button>
          </form>
        ) : (
          <span className="text-[11px] text-[#737373]">Portada</span>
        )}

        <form action={deleteAction}>
          <input type="hidden" name="productId" value={productId} />
          <input type="hidden" name="imageId" value={image.id} />
          <button
            type="submit"
            disabled={isDeleting}
            title="Eliminar imagen"
            aria-label="Eliminar imagen"
            className="inline-flex size-6 items-center justify-center rounded text-[#737373] hover:bg-destructive/10 hover:text-destructive cursor-pointer"
          >
            <Trash2 className="size-3.5" />
          </button>
        </form>
      </div>

      {primaryState.error || deleteState.error ? (
        <p className="px-2 pb-1.5 text-[10px] text-destructive">
          {primaryState.error || deleteState.error}
        </p>
      ) : null}
    </div>
  );
}

export function ProductImagesUploader({
  productId,
  productName,
  images,
  fallbackImageUrl,
}: ProductImagesUploaderProps) {
  const [uploadState, uploadAction, isUploading] = useActionState(
    uploadProductImageAction,
    INITIAL_STATE
  );

  return (
    <div className="rounded-2xl border border-[#e3e3e3] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ImagePlus className="size-4 text-[#1a1a1a]" />
          <h2 className="text-sm font-semibold text-[#1a1a1a]">
            Multimedia ({images.length})
          </h2>
        </div>
        <span className="text-[11px] text-[#737373]">
          JPG, PNG o WEBP · máx. 5 MB
        </span>
      </div>

      {images.length > 0 && !images.some((img) => img.url === fallbackImageUrl) && (
        <p className="mt-3 text-xs text-wine">{fallbackImageUrl === missingPhoto ? "Falta una foto de esta referencia. Las imágenes importadas que corresponden a otro producto no se muestran en la tienda." : "La tienda usa la foto específica del tono. Al subir una foto propia tendrá prioridad."}</p>
      )}
      {images.length > 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((img) => (
            <UploadedImageTile
              key={img.id}
              productId={productId}
              image={img}
            />
          ))}
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-[#d4d4d4] bg-[#fafafa] p-3">
          <div className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-[#e5e5e5] bg-white">
            <Image
              src={fallbackImageUrl}
              alt={productName}
              fill
              unoptimized={fallbackImageUrl.startsWith("http")}
              sizes="56px"
              className="object-contain"
            />
          </div>
          <div className="text-xs text-[#616161]">
            <p className="font-medium text-[#1a1a1a]">
              {fallbackImageUrl === missingPhoto ? "Falta una imagen del producto" : "Usando imagen automática del catálogo"}
            </p>
            <p className="mt-0.5 text-[11px]">
              Sube tus propias fotos abajo para reemplazarla y crear una galería.
            </p>
          </div>
        </div>
      )}

      <form
        action={uploadAction}
        className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center"
      >
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="altText" value={productName} />

        <input
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          aria-label="Seleccionar imagen del producto"
          className="block w-full rounded-xl border border-dashed border-[#c9c9c9] bg-[#fafafa] px-3 py-2 text-xs text-[#303030] file:mr-3 file:rounded-md file:border-0 file:bg-[#1a1a1a] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white cursor-pointer"
        />

        <button
          type="submit"
          disabled={isUploading}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1a1a1a] px-4 text-xs font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.12)] transition-colors hover:bg-[#333333] disabled:opacity-50 cursor-pointer"
        >
          <Upload className="size-3.5" />
          {isUploading ? "Subiendo..." : "Subir imagen"}
        </button>
      </form>

      {uploadState.error ? (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {uploadState.error}
        </p>
      ) : null}
      {uploadState.success ? (
        <p
          role="status"
          className="mt-3 rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-xs text-[#166534]"
        >
          {uploadState.success}
        </p>
      ) : null}
    </div>
  );
}
