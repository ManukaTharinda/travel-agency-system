
import { NextRequest, NextResponse, connection } from "next/server";

import { prisma } from "@/lib/prisma";



const RETENTION_DAYS = 30;

function jsonNoStore(
  data: unknown,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(request: NextRequest) {
  await connection();

  try {
    // 1. Verify the scheduled request.
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
      console.error("CRON_SECRET is not configured.");

      return jsonNoStore(
        { error: "Scheduled cleanup is not configured." },
        503
      );
    }

    const authorization = request.headers.get("authorization");

    if (authorization !== `Bearer ${cronSecret}`) {
      return jsonNoStore(
        { error: "Unauthorized." },
        401
      );
    }

    // 2. Calculate the 30-day retention deadline.
    const retentionDeadline = new Date(
      Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000
    );

    // 3. Permanently delete eligible documents.
    // Linked invoice records are explicitly excluded.
    const result = await prisma.$transaction(async (tx) => {
      const itineraryResult = await tx.itinerary.deleteMany({
        where: {
          deletedAt: {
            lte: retentionDeadline,
          },
          invoices: {
            none: {},
          },
        },
      });

      const quotationResult = await tx.quotation.deleteMany({
        where: {
          deletedAt: {
            lte: retentionDeadline,
          },
          invoice: {
            is: null,
          },
        },
      });

      return {
        itinerariesDeleted: itineraryResult.count,
        quotationsDeleted: quotationResult.count,
      };
    });

    // 4. Return cleanup summary.
    return jsonNoStore({
      success: true,
      message: "Recycle Bin cleanup completed.",
      retentionDays: RETENTION_DAYS,
      cutoffDate: retentionDeadline.toISOString(),
      ...result,
      totalDeleted:
        result.itinerariesDeleted +
        result.quotationsDeleted,
      completedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error(
      "Automatic Recycle Bin cleanup failed:",
      error
    );

    return jsonNoStore(
      { error: "Automatic Recycle Bin cleanup failed." },
      500
    );
  }
}
