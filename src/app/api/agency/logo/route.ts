
import { NextResponse } from "next/server";

import { getAgencyAccess } from "@/lib/agency-access";
import cloudinary from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";

const MAX_FILE_SIZE = 2 * 1024 * 1024;

function isValidImage(
  buffer: Buffer,
  mimeType: string
): boolean {
  const isPng =
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    );

  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const isWebp =
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP";

  return (
    (mimeType === "image/png" && isPng) ||
    (mimeType === "image/jpeg" && isJpeg) ||
    (mimeType === "image/webp" && isWebp)
  );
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

    // 2. Read uploaded file.
    let formData: FormData;

    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Invalid file upload request." },
        { status: 400 }
      );
    }

    const file = formData.get("logo");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Please select an image." },
        { status: 400 }
      );
    }

    // 3. Check file size.
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Maximum logo size is 2 MB." },
        { status: 400 }
      );
    }

    // 4. Validate declared image MIME type.
    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Only PNG, JPG and WebP images are allowed." },
        { status: 400 }
      );
    }

    // 5. Verify actual image signature.
    const buffer = Buffer.from(await file.arrayBuffer());

    if (
      buffer.length === 0 ||
      buffer.length > MAX_FILE_SIZE ||
      !isValidImage(buffer, file.type)
    ) {
      return NextResponse.json(
        { error: "The uploaded file is not a valid image." },
        { status: 400 }
      );
    }

    // 6. Upload to the selected agency's Cloudinary folder.
    const uploadResult = await new Promise<{
      secure_url: string;
      public_id: string;
    }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `agency-logos/${membership.agencyId}`,
          public_id: "agency-logo",
          overwrite: true,
          invalidate: true,
          resource_type: "image",
        },
        (error, result) => {
          if (error || !result) {
            reject(
              error || new Error("Cloudinary upload failed.")
            );
            return;
          }

          resolve({
            secure_url: result.secure_url,
            public_id: result.public_id,
          });
        }
      );

      stream.end(buffer);
    });

    // 7. Update the selected agency's logo.
    await prisma.agency.update({
      where: {
        id: membership.agencyId,
      },
      data: {
        logoUrl: uploadResult.secure_url,
      },
    });

    // 8. Return the existing response structure.
    return NextResponse.json({
      message: "Logo uploaded successfully.",
      logoUrl: uploadResult.secure_url,
      publicId: uploadResult.public_id,
    });
  } catch (error) {
    console.error("Agency logo upload error:", error);

    return NextResponse.json(
      { error: "Unable to upload agency logo." },
      { status: 500 }
    );
  }
}
