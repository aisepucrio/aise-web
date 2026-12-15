import { uploadJpeg } from "@shared/s3-images";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { requireUser } from "@/lib/auth-server";
import { requireCSRF } from "@/lib/csrf-protection";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGE_SIDE_PX = 1000;
const ACCEPTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png"]);
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    requireCSRF(request);
    await requireUser(request);

    const formData = await request.formData();
    const file = formData.get("image");

    if (!(file instanceof File)) {
      throw new Error("The 'image' field is missing from the upload.");
    }

    const lowerCaseName = file.name.toLowerCase();
    const hasAcceptedExtension =
      lowerCaseName.endsWith(".jpg") || lowerCaseName.endsWith(".jpeg") || lowerCaseName.endsWith(".png");
    if (!ACCEPTED_IMAGE_TYPES.has(file.type) && !hasAcceptedExtension) {
      throw new Error("Invalid format. Upload a JPG, JPEG or PNG image.");
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new Error("The file is larger than 10MB.");
    }

    const inputBuffer = Buffer.from(await file.arrayBuffer());
    const metadata = await sharp(inputBuffer).metadata();
    const width = metadata.width ?? 0;
    const height = metadata.height ?? 0;
    if (!width || !height) {
      throw new Error("Could not read the image dimensions.");
    }

    // Redimensiona só se algum lado passar do limite; preserva a proporção.
    const needsResize = Math.max(width, height) > MAX_IMAGE_SIDE_PX;
    const resizedBuffer = needsResize
      ? await sharp(inputBuffer)
          .resize({ width: MAX_IMAGE_SIDE_PX, height: MAX_IMAGE_SIDE_PX, fit: "inside", withoutEnlargement: true })
          .toBuffer()
      : inputBuffer;

    // Normaliza em JPEG e comprime pra uso web.
    const compressedBuffer = await sharp(resizedBuffer)
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 82, mozjpeg: true, progressive: true })
      .toBuffer();

    const imageUrl = await uploadJpeg(compressedBuffer);
    return NextResponse.json({ success: true, imageUrl });
  } catch (error: unknown) {
    if (error instanceof NextResponse) return error;
    const message = error instanceof Error ? error.message : "Could not process the image upload.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
