import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Customer Help & FAQs | Gorkhacart Nepal 🇳🇵",
  description: "Find answers about shipping inside & outside Kathmandu, Cash on Delivery, eSewa payments, 7-day returns, and becoming a seller on Gorkhacart.",
  alternates: {
    canonical: "/help",
  },
};

const FAQ_ITEMS = [
  {
    q: "How do I place an order on Gorkhacart?",
    a: "Browsing and purchasing is easy: Search for your desired product or browse by category. Click 'Add to Cart' or 'Buy Now'. In your cart, review quantities, enter your Nepal delivery address, choose your payment method (Cash on Delivery, eSewa, or Khalti), and click 'Confirm Order'.",
  },
  {
    q: "What payment methods are supported in Nepal?",
    a: "We support Cash on Delivery (COD) across all 77 districts of Nepal, eSewa Digital Wallet, Khalti Wallet, Fonepay QR, and Visa / Mastercard debit and credit cards.",
  },
  {
    q: "How long does delivery take inside and outside Kathmandu Valley?",
    a: "Inside Kathmandu Valley (Kathmandu, Lalitpur, Bhaktapur), orders are delivered within 24 to 48 hours. For destinations outside the valley (Pokhara, Biratnagar, Chitwan, Butwal, and provincial hubs), delivery takes between 3 to 5 business days.",
  },
  {
    q: "What is Gorkhacart's 7-Day Return and Refund policy?",
    a: "If an item is defective, damaged, or not as described, you can initiate a return within 7 calendar days of delivery through your Gorkhacart account or by contacting support. We will arrange a free courier pickup and issue a full refund to your wallet or bank account.",
  },
  {
    q: "What does the 'Made in Nepal 🇳🇵' badge mean?",
    a: "The 'Made in Nepal' badge is awarded only to verified domestic goods, handloom textiles (such as Palpali Dhaka), locally formulated organics, and Nepali tech innovations that have undergone origin certification.",
  },
  {
    q: "How do I become a verified seller on Gorkhacart?",
    a: "Seller registration is currently unavailable. Products are managed by Gorkhacart administrators.",
  },
];

export default function HelpLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      {children}
    </>
  );
}
