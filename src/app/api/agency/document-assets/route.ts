
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import cloudinary from "@/lib/cloudinary";



const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedMimeTypes = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

type AssetType = "logo" | "header" | "footer";

// Detect the actual image format using its file signature.
function detectImageMimeType(buffer: Buffer): string | null {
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

  // WebP signature: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

export async function POST(request: Request) {
  try {
    // 1. Authenticate the user
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    // 2. Retrieve active agency membership
    const membership = await prisma.agencyMember.findFirst({
      where: {
        userId: session.user.id,
        agency: {
          status: "ACTIVE",
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: "No active agency membership found." },
        { status: 403 }
      );
    }

    // 3. Check role permissions
    if (
      membership.role !== "OWNER" &&
      membership.role !== "ADMIN"
    ) {
      return NextResponse.json(
        {
          error:
            "Only agency owners and administrators can upload document images.",
        },
        { status: 403 }
      );
    }

    // 4. Read uploaded form data
    const formData = await request.formData();

    const file = formData.get("file");
    const assetType = formData.get("assetType");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select an image to upload." },
        { status: 400 }
      );
    }

    // 5. Validate asset type
    if (
      assetType !== "logo" &&
      assetType !== "header" &&
      assetType !== "footer"
    ) {
      return NextResponse.json(
        { error: "Invalid document image type." },
        { status: 400 }
      );
    }

    // 6. Validate declared MIME type
    if (
      !allowedMimeTypes.includes(
        file.type as (typeof allowedMimeTypes)[number]
      )
    ) {
      return NextResponse.json(
        {
          error: "Only PNG, JPG and WebP images are supported.",
        },
        { status: 400 }
      );
    }

    // 7. Validate file size
    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          error:
            "Image must be greater than 0 bytes and no larger than 5 MB.",
        },
        { status: 400 }
      );
    }

    // 8. Convert uploaded file into a buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // 9. Verify actual image format against declared MIME type
    const detectedMimeType = detectImageMimeType(buffer);

    if (!detectedMimeType || detectedMimeType !== file.type) {
      return NextResponse.json(
        {
          error:
            "The uploaded file format is invalid or does not match its declared image type.",
        },
        { status: 400 }
      );
    }

    // 10. Convert image into a Base64 data URI
    const base64 = buffer.toString("base64");

    const dataUri = `data:${detectedMimeType};base64,${base64}`;

    // 11. Upload image to agency-specific Cloudinary folder
    const uploadResult = await cloudinary.uploader.upload(
      dataUri,
      {
        folder: `agency-document-assets/${membership.agencyId}`,
        public_id: `document-${assetType}`,
        resource_type: "image",
        overwrite: true,
        invalidate: true,
      }
    );

    // 12. Determine the corresponding database field
    const settingField =
      assetType === "logo"
        ? "logoUrl"
        : assetType === "header"
          ? "headerImageUrl"
          : "footerImageUrl";

    // 13. Save uploaded image URL in agency document settings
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

    // 14. Return successful response
    return NextResponse.json({
      message: "Document image uploaded successfully.",
      imageUrl: uploadResult.secure_url,
      assetType,
    });
  } catch (error) {
    console.error("Document asset upload error:", error);

    return NextResponse.json(
      {
        error:
          "Failed to upload document image. Please try again.",
      },
      { status: 500 }
    );
  }
}
