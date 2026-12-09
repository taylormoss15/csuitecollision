import type { Metadata } from "next";
import { LegalPage } from "@/components/sections/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The terms that apply when you use csuitecollision.com.",
  alternates: { canonical: "/terms" },
};

// DRAFT: website terms of use. Paid subscriptions should have their own
// subscription agreement. Have counsel review, and add a governing-law
// clause for the state where the company is organized.
export default function Page() {
  const mail = <a href={`mailto:${site.email}`}>{site.email}</a>;
  return (
    <LegalPage title="Terms of Use" updated="December 9, 2026">
      <p>
        These terms apply when you use csuitecollision.com (the &ldquo;site&rdquo;), operated by {site.legalName}{" "}
        (&ldquo;we&rdquo;, &ldquo;us&rdquo;). By using the site, you agree to them. If you don&apos;t agree, please
        don&apos;t use the site.
      </p>

      <h2>The site</h2>
      <p>
        The site describes our products and lets you rank your shop for free. Paid subscriptions are covered by a
        separate subscription agreement that you accept when you sign up. If that agreement conflicts with these terms,
        the subscription agreement controls.
      </p>

      <h2>Sample data</h2>
      <p>
        Figures shown in product images on the site, including dashboards, charts and benchmarks, are illustrative
        sample data. They are not results from any real shop and are not a promise of any outcome.
      </p>

      <h2>Not professional advice</h2>
      <p>
        Information on the site and in any ranking or report is general business information. It is not financial, accounting,
        legal or tax advice. You are responsible for the decisions you make for your business.
      </p>

      <h2>Pricing and offers</h2>
      <p>
        Prices and plan features shown on the site may change. Your price is the one confirmed when you subscribe.
        Promotional offers, such as founding shop pricing, apply as described in the terms of the offer at signup.
      </p>

      <h2>Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>Submit false information, or information about someone else without their permission</li>
        <li>Interfere with the site&apos;s operation or security, or try to access it in unauthorized ways</li>
        <li>Scrape, copy or resell the site&apos;s content without our written permission</li>
        <li>Use the site in violation of any law</li>
      </ul>

      <h2>Intellectual property</h2>
      <p>
        The site, including its text, design, graphics and the C Suite Collision name and logo, belongs to us or our
        licensors. You may view and share pages for your own business purposes, but you may not use our name or logo
        without our written permission.
      </p>

      <h2>Links to other sites</h2>
      <p>The site may link to other websites. We are not responsible for their content or practices.</p>

      <h2>Disclaimers</h2>
      <p>
        The site is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the fullest extent the law allows,
        we disclaim all warranties, express or implied, including warranties of merchantability, fitness for a
        particular purpose and non-infringement. We do not guarantee the site will always be available or error-free.
      </p>

      <h2>Limitation of liability</h2>
      <p>
        To the fullest extent the law allows, we will not be liable for any indirect, incidental, special,
        consequential or punitive damages, or for lost profits or revenue, arising from your use of the site. Our total
        liability for any claim related to the site will not exceed one hundred US dollars ($100).
      </p>

      <h2>Indemnity</h2>
      <p>
        You agree to indemnify us against claims arising from your misuse of the site or your violation of these terms.
      </p>

      <h2>Changes</h2>
      <p>
        We may update these terms from time to time. When we do, we will change the date at the top of this page.
        Continuing to use the site after a change means you accept the updated terms.
      </p>

      <h2>Contact</h2>
      <p>Questions about these terms: {mail}.</p>
    </LegalPage>
  );
}
