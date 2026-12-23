
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

function parseDate(value: unknown): Date | null {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return date;
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function optionalText(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  return trimmed || null;
}

export async function POST(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    // 1. Authenticate and verify the selected agency.
    const access = await getAgencyAccess({
      headers: request.headers,
    });

    if (!access.ok) {
      return NextResponse.json(
        { error: access.error },
        {
          status: access.status,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    const { membership } = access;

    // 2. Only OWNER and ADMIN can record payments.
    if (
      membership.role !== "OWNER" &&
      membership.role !== "ADMIN"
    ) {
      return NextResponse.json(
        {
          error: "Only an OWNER or ADMIN can record invoice payments.",
        },
        {
          status: 403,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    // 3. Validate invoice ID.
    const { id } = await params;

    if (!id || !id.trim()) {
      return NextResponse.json(
        { error: "Invoice ID is required." },
        {
          status: 400,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    // 4. Parse request body safely.
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        {
          status: 400,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "Invalid payment information." },
        {
          status: 400,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    const data = body as Record<string, unknown>;

    const {
      amount,
      paymentDate,
      paymentMethod,
      reference,
      notes,
    } = data;

    // 5. Validate payment amount.
 // 5. Validate payment amount.
if (
  (typeof amount !== "number" && typeof amount !== "string") ||
  (typeof amount === "string" && !amount.trim())
) {
  return NextResponse.json(
    { error: "Please enter a valid payment amount." },
    {
      status: 400,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

const paymentAmount = Number(amount);

if (
  !Number.isFinite(paymentAmount) ||
  paymentAmount <= 0 ||
  paymentAmount > 100000000000
) {
  return NextResponse.json(
    { error: "Please enter a valid payment amount." },
    {
      status: 400,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

const finalAmount = roundMoney(paymentAmount);

if (finalAmount <= 0) {
  return NextResponse.json(
    { error: "Payment amount must be greater than zero." },
    {
      status: 400,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
    // 6. Validate payment date.
    const parsedPaymentDate = parseDate(paymentDate);

    if (!parsedPaymentDate) {
      return NextResponse.json(
        { error: "Please provide a valid payment date." },
        {
          status: 400,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    // 7. Validate optional payment information.
    if (
      paymentMethod !== undefined &&
      paymentMethod !== null &&
      (typeof paymentMethod !== "string" ||
        paymentMethod.trim().length > 100)
    ) {
      return NextResponse.json(
        { error: "Invalid payment method." },
        {
          status: 400,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    if (
      reference !== undefined &&
      reference !== null &&
      (typeof reference !== "string" ||
        reference.trim().length > 200)
    ) {
      return NextResponse.json(
        { error: "Invalid payment reference." },
        {
          status: 400,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    if (
      notes !== undefined &&
      notes !== null &&
      (typeof notes !== "string" ||
        notes.trim().length > 2000)
    ) {
      return NextResponse.json(
        { error: "Payment notes are too long." },
        {
          status: 400,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    // 8. Record payment and update invoice atomically.
    const result = await prisma.$transaction(
      async (tx) => {
        const invoice = await tx.invoice.findFirst({
          where: {
            id,
            agencyId: membership.agencyId,
          },
        });

        if (!invoice) {
          throw new Error("INVOICE_NOT_FOUND");
        }

        if (
          invoice.status === "DRAFT" ||
          invoice.status === "CANCELLED"
        ) {
          throw new Error("INVOICE_NOT_PAYABLE");
        }

        const currentPaid = Number(invoice.amountPaid);
        const currentBalance = Number(invoice.balanceDue);
        const totalAmount = Number(invoice.totalAmount);

        if (
          !Number.isFinite(currentPaid) ||
          !Number.isFinite(currentBalance) ||
          !Number.isFinite(totalAmount) ||
          currentBalance <= 0 ||
          finalAmount > currentBalance
        ) {
          throw new Error("PAYMENT_EXCEEDS_BALANCE");
        }

        const newAmountPaid = roundMoney(
          currentPaid + finalAmount
        );

        const newBalanceDue = roundMoney(
          totalAmount - newAmountPaid
        );

        if (newBalanceDue < 0) {
          throw new Error("PAYMENT_EXCEEDS_BALANCE");
        }

        const newStatus =
          newBalanceDue === 0
            ? "PAID"
            : "PARTIALLY_PAID";

        // Create payment record.
        const payment = await tx.invoicePayment.create({
          data: {
            invoiceId: invoice.id,
            amount: finalAmount,
            paymentDate: parsedPaymentDate,
            paymentMethod: optionalText(paymentMethod),
            reference: optionalText(reference),
            notes: optionalText(notes),
          },
        });

        // Update invoice financial information.
        const updatedInvoice = await tx.invoice.update({
          where: {
            id: invoice.id,
          },
          data: {
            amountPaid: newAmountPaid,
            balanceDue: newBalanceDue,
            status: newStatus,
          },
          include: {
            items: {
              orderBy: {
                sortOrder: "asc",
              },
            },
            payments: {
              orderBy: {
                paymentDate: "desc",
              },
            },
          },
        });

        return {
          payment,
          invoice: updatedInvoice,
        };
      },
      {
       isolationLevel: "Serializable",
      }
    );

    return NextResponse.json(
      {
        message: "Payment recorded successfully.",
        payment: result.payment,
        invoice: result.invoice,
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "INVOICE_NOT_FOUND") {
        return NextResponse.json(
          { error: "Invoice not found." },
          {
            status: 404,
            headers: { "Cache-Control": "no-store" },
          }
        );
      }

      if (error.message === "INVOICE_NOT_PAYABLE") {
        return NextResponse.json(
          {
            error:
              "Payments cannot be recorded against draft or cancelled invoices.",
          },
          {
            status: 400,
            headers: { "Cache-Control": "no-store" },
          }
        );
      }

      if (error.message === "PAYMENT_EXCEEDS_BALANCE") {
        return NextResponse.json(
          {
            error:
              "Payment amount cannot exceed the outstanding balance.",
          },
          {
            status: 400,
            headers: { "Cache-Control": "no-store" },
          }
        );
      }
    }

    // Concurrent serializable transactions may conflict.
     if (
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === "P2034"
) {
      return NextResponse.json(
        {
          error:
            "Another payment update occurred at the same time. Please refresh the invoice and try again.",
        },
        {
          status: 409,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    console.error("Invoice payment error:", error);

    return NextResponse.json(
      {
        error: "Something went wrong while recording the payment.",
      },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
