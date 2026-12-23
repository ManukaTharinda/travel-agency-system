
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";
import cloudinary from "@/lib/cloudinary";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedImageMimeTypes = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

const allowedLetterheadMimeTypes = [
  ...allowedImageMimeTypes,
  "application/pdf",
] as const;

type AssetType = "logo" | "header" | "footer" | "letterhead";

// Detect the actual file format using its file signature.
function detectFileMimeType(buffer: Buffer): string | null {
  // PNG signature
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([
        0x89, 0x50, 0x4e, 0x47,
        0x0d, 0x0a, 0x1a, 0x0a,
      ])
    )
  ) {
    return "image/png";
  }

  // JPEG signature
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  // WebP signature
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  // PDF signature
  if (
    buffer.length >= 5 &&
    buffer.subarray(0, 5).toString("ascii") === "%PDF-"
  ) {
    return "application/pdf";
  }

  return null;
}

export async function POST(request: Request) {
  try {
    // 1. Authenticate and authorize the selected agency.
    const access = await getAgencyAccess({
      headers: request.headers,
      allowedRoles: ["OWNER", "ADMIN"],
    });

    if (!access.ok) {
      return NextResponse.json(
        { error: access.error },
        { status: access.status }
      );
    }

    const { membership } = access;

    // 2. Read uploaded form data.
    let formData: FormData;

    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Invalid file upload request." },
        { status: 400 }
      );
    }

    const file = formData.get("file");
    const assetType = formData.get("assetType");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select a file to upload." },
        { status: 400 }
      );
    }

    // 3. Validate asset type.
    if (
      assetType !== "logo" &&
      assetType !== "header" &&
      assetType !== "footer" &&
      assetType !== "letterhead"
    ) {
      return NextResponse.json(
        { error: "Invalid document asset type." },
        { status: 400 }
      );
    }

    const validatedAssetType = assetType as AssetType;

    // 4. Validate declared MIME type.
    const allowedMimeTypes: readonly string[] =
      validatedAssetType === "letterhead"
        ? allowedLetterheadMimeTypes
        : allowedImageMimeTypes;

    if (!allowedMimeTypes.includes(file.type)) {
      return NextResponse.json(
        {
          error:
            validatedAssetType === "letterhead"
              ? "Letterhead must be a PDF, PNG, JPG or WebP file."
              : "Only PNG, JPG and WebP images are supported.",
        },
        { status: 400 }
      );
    }

    // 5. Validate file size.
    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          error:
            "File must be greater than 0 bytes and no larger than 5 MB.",
        },
        { status: 400 }
      );
    }

    // 6. Convert uploaded file into a buffer.
    const buffer = Buffer.from(await file.arrayBuffer());

    // Confirm the actual buffer size as well.
    if (
      buffer.length === 0 ||
      buffer.length > MAX_FILE_SIZE
    ) {
      return NextResponse.json(
        { error: "The uploaded file exceeds the allowed size." },
        { status: 400 }
      );
    }

    // 7. Verify actual file format.
    const detectedMimeType = detectFileMimeType(buffer);

    if (!detectedMimeType || detectedMimeType !== file.type) {
      return NextResponse.json(
        {
          error:
            "The uploaded file format is invalid or does not match its declared file type.",
        },
        { status: 400 }
      );
    }

    // 8. Convert file into a Base64 data URI.
    const base64 = buffer.toString("base64");
    const dataUri = `data:${detectedMimeType};base64,${base64}`;

    const isPdf = detectedMimeType === "application/pdf";

    // 9. Upload to the selected agency's Cloudinary folder.
    const uploadResult = await cloudinary.uploader.upload(
      dataUri,
      {
        folder: `agency-document-assets/${membership.agencyId}`,
        public_id:
          validatedAssetType === "letterhead" && isPdf
            ? "document-letterhead.pdf"
            : `document-${validatedAssetType}`,
        resource_type: isPdf ? "raw" : "image",
        overwrite: true,
        invalidate: true,
      }
    );

    // 10. Determine the corresponding database field.
    const settingField =
      validatedAssetType === "logo"
        ? "logoUrl"
        : validatedAssetType === "header"
          ? "headerImageUrl"
          : validatedAssetType === "footer"
            ? "footerImageUrl"
            : "letterheadUrl";

    // 11. Save uploaded asset URL in agency document settings.
    await prisma.agencyDocumentSettings.upsert({
      where: {
        agencyId: membership.agencyId,
      },
      update: {
        [settingField]: uploadResult.secure_url,
      },
      create: {
        agencyId: membership.agencyId,
        [settingField]: uploadResult.secure_url,
      },
    });

    // 12. Return successful response.
    return NextResponse.json({
      message:
        validatedAssetType === "letterhead"
          ? "A4 letterhead uploaded successfully."
          : "Document image uploaded successfully.",
      imageUrl: uploadResult.secure_url,
      assetUrl: uploadResult.secure_url,
      assetType: validatedAssetType,
      fileType: detectedMimeType,
    });
  } catch (error) {
    console.error("Document asset upload error:", error);

    return NextResponse.json(
      {
        error:
          "Failed to upload document asset. Please try again.",
      },
      { status: 500 }
    );
  }
}
