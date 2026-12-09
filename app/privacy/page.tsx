import type { Metadata } from "next";
import { LegalPage } from "@/components/sections/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How C Suite Collision collects, uses and protects your information.",
  alternates: { canonical: "/privacy" },
};

// DRAFT: written to match how this site actually works. Have counsel review
// before relying on it, and update it whenever data practices change.
export default function Page() {
  const mail = <a href={`mailto:${site.email}`}>{site.email}</a>;
  return (
    <LegalPage title="Privacy Policy" updated="December 9, 2026">
      <p>
        This policy explains what information {site.legalName} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) collects when you
        visit csuitecollision.com or request a free shop scorecard, how we use it, and the choices you have. If you have
        questions, email us at {mail}.
      </p>

      <h2>Information you give us</h2>
      <p>When you request a free scorecard or contact us, we collect:</p>
      <ul>
        <li>Your name and work email address</li>
        <li>Your shop&apos;s name and number of locations</li>
        <li>Anything else you choose to include when you email us</li>
      </ul>
      <p>
        If you become a customer, you may also share business information such as financial and operational reports.
        That information is used to provide the service to you and is also covered by your subscription agreement.
      </p>

      <h2>Information collected automatically</h2>
      <p>
        We use Cloudflare Web Analytics to understand how many people visit the site and which pages they view. It does
        not use cookies and does not track you across other websites. Our hosting provider, Cloudflare, also processes
        technical information such as IP addresses and browser type to deliver the site and protect it from abuse.
      </p>

      <h2>How we use information</h2>
      <ul>
        <li>To prepare your scorecard and respond to your request</li>
        <li>To tell you about C Suite Collision. You can ask us to stop at any time.</li>
        <li>To provide, maintain and improve our service</li>
        <li>To keep the site and service secure</li>
        <li>To meet legal obligations</li>
      </ul>

      <h2>Peer benchmarks</h2>
      <p>
        Benchmarks compare a shop with similar shops. If you are a customer, your shop&apos;s data may be included in
        benchmarks only in aggregated form that does not identify your shop to anyone else.
      </p>

      <h2>How we share information</h2>
      <p>
        <strong>We do not sell your personal information.</strong> We share it only with:
      </p>
      <ul>
        <li>
          Service providers that help us run the business, such as Cloudflare (hosting and analytics) and Resend (email
          delivery). They may use it only to provide services to us.
        </li>
        <li>Authorities, when required by law or to protect our rights and users</li>
        <li>A buyer or successor, if our business is sold or reorganized</li>
      </ul>

      <h2>How long we keep information</h2>
      <p>
        We keep information for as long as we need it for the purposes above, or as required by law. You can ask us to
        delete your information at any time.
      </p>

      <h2>Security</h2>
      <p>
        We use reasonable technical and organizational measures to protect your information. No method of transmission
        or storage is completely secure, so we cannot guarantee absolute security.
      </p>

      <h2>Your choices and rights</h2>
      <p>
        You can ask us to access, correct or delete the personal information we hold about you, or to stop sending you
        marketing emails, by writing to {mail}. Depending on where you live, you may have additional rights under local
        law. We will not discriminate against you for exercising them.
      </p>

      <h2>Children</h2>
      <p>
        This site is for businesses and is not directed at children. We do not knowingly collect information from
        anyone under 16.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        We may update this policy from time to time. When we do, we will change the date at the top of this page. If a
        change is significant, we will take reasonable steps to let you know.
      </p>

      <h2>Contact</h2>
      <p>Questions or requests about privacy: {mail}.</p>
    </LegalPage>
  );
}
