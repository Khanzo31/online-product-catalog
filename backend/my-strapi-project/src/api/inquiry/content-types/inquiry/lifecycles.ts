// backend/my-strapi-project/src/api/inquiry/content-types/inquiry/lifecycles.ts
import { Resend } from "resend";

interface PopulatedInquiry {
  id: string | number;
  documentId?: string;
  CustomerName?: string;
  CustomerEmail?: string;
  Message?: string;
  Product?: {
    id: string | number;
    Name?: string;
    documentId?: string;
  };
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHeaderValue(input: string): string {
  return input.replace(/[\r\n]+/g, " ").trim();
}

function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/g, "");
}

function buildProductUrl(name: string, documentId?: string): string {
  const siteUrl = "https://www.alpialcanada.com";
  if (!documentId) return `${siteUrl}/search`;
  const slug = slugify(name);
  const pathSegment = slug ? `${slug}--${documentId}` : documentId;
  return `${siteUrl}/products/${pathSegment}`;
}

export default {
  async afterCreate(event) {
    const { result } = event;

    if (!process.env.RESEND_API_KEY) {
      strapi.log.warn(
        "RESEND_API_KEY is not configured. Skipping inquiry notification email.",
      );
      return;
    }

    if (!result?.documentId) {
      strapi.log.error("Inquiry afterCreate missing documentId. Email aborted.");
      return;
    }

    const inquiry = (await strapi
      .documents("api::inquiry.inquiry")
      .findOne({
        documentId: result.documentId,
        populate: { Product: true },
      })) as PopulatedInquiry | null;

    if (
      !inquiry ||
      !inquiry.Product?.Name ||
      !inquiry.CustomerName ||
      !inquiry.CustomerEmail
    ) {
      strapi.log.error(
        `Inquiry ${result.documentId} is missing required fields or product relation. Email aborted.`,
      );
      return;
    }

    const resend = new Resend(process.env.RESEND_API_KEY);
    const adminEmail = process.env.ADMIN_EMAIL || "alpialcanada@gmail.com";
    const fromAddress = "AlpialCanada <inquiry@alpialcanada.com>";

    const rawProductName = sanitizeHeaderValue(inquiry.Product.Name);
    const rawCustomerName = sanitizeHeaderValue(inquiry.CustomerName);
    const rawCustomerEmail = sanitizeHeaderValue(inquiry.CustomerEmail);
    const rawMessage = (inquiry.Message || "No message provided.").trim();

    const safeProductName = escapeHtml(rawProductName);
    const safeCustomerName = escapeHtml(rawCustomerName);
    const safeCustomerEmail = escapeHtml(rawCustomerEmail);
    const safeMessageHtml = escapeHtml(rawMessage).replace(/\r?\n/g, "<br />");
    const productUrl = buildProductUrl(
      rawProductName,
      inquiry.Product.documentId,
    );

    // 1. Send Admin Notification (no BCC — prevents leaking admin notes or open-relay abuse)
    try {
      await resend.emails.send({
        from: fromAddress,
        to: adminEmail,
        replyTo: rawCustomerEmail,
        subject: `Product Inquiry: ${rawProductName} (from ${rawCustomerName})`,
        html: `
          <div style="font-family: Georgia, serif; line-height: 1.6; color: #1c1917; max-width: 600px;">
            <h2 style="color: #7f1d1d; border-bottom: 1px solid #d6d3d1; padding-bottom: 10px;">
              New Product Inquiry
            </h2>

            <p><strong>Item:</strong> ${safeProductName}</p>
            <p><strong>From:</strong> ${safeCustomerName} (${safeCustomerEmail})</p>

            <div style="background: #f5f5f4; padding: 18px; border-left: 4px solid #b45309; margin: 20px 0;">
              <p style="margin-top: 0; font-weight: bold;">Customer Message:</p>
              <p style="margin-bottom: 0;">${safeMessageHtml}</p>
            </div>

            <p>
              <a href="${productUrl}" style="color: #b45309; font-weight: bold;">
                View Listing on AlpialCanada
              </a>
            </p>

            <hr style="border: 0; border-top: 1px solid #e7e5e4; margin: 28px 0;" />

            <p style="font-size: 12px; color: #57534e;">
              <strong>Admin Tip:</strong> Click "Reply" in your email client to respond directly to ${safeCustomerName}.
            </p>
          </div>
        `,
      });

      strapi.log.info(
        `Admin notification sent for Inquiry ${inquiry.documentId || inquiry.id}`,
      );
    } catch (error) {
      strapi.log.error("Resend Admin Email Error:", error);
    }

    // 2. Send Clean Customer Confirmation (does not echo arbitrary message content)
    try {
      await resend.emails.send({
        from: fromAddress,
        to: rawCustomerEmail,
        replyTo: adminEmail,
        subject: `Inquiry Received: ${rawProductName} — AlpialCanada`,
        html: `
          <div style="font-family: Georgia, serif; line-height: 1.6; color: #1c1917; max-width: 600px;">
            <h2 style="color: #7f1d1d; border-bottom: 1px solid #d6d3d1; padding-bottom: 10px;">
              Thank You for Your Inquiry
            </h2>

            <p>Hi ${safeCustomerName},</p>

            <p>
              We have received your message regarding <strong>${safeProductName}</strong>
              and will get back to you shortly to answer any questions or arrange local pickup in Ottawa.
            </p>

            <p>
              <a href="${productUrl}" style="color: #b45309; font-weight: bold;">
                View Original Listing
              </a>
            </p>

            <hr style="border: 0; border-top: 1px solid #e7e5e4; margin: 28px 0;" />

            <p style="font-size: 12px; color: #57534e;">
              AlpialCanada • Ottawa, Ontario, Canada • Phone / Text: 613-302-0549
            </p>
          </div>
        `,
      });
    } catch (error) {
      strapi.log.error("Resend Customer Confirmation Error:", error);
    }
  },
};