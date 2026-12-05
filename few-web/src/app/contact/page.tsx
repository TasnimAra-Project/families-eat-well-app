import { LegalArticle } from "@/components/landing/LegalArticle";

export default function ContactPage() {
  return (
    <LegalArticle eyebrow="Contact" title="Get in touch">
      <h2>App feedback</h2>
      <p>
        Families Eat Well is an in-progress project. 
      </p>
      <h2>Your own health</h2>
      <p>
        For questions about pregnancy, breastfeeding, or whether a food is safe for you personally, talk with your
        doctor, midwife, or lactation consultant—not this app.
      </p>
      <h2>Sources and citations</h2>
      <p>
        See <a href="/sources">Sources</a> for the public agencies we link for food safety and nutrition targets.
      </p>
    </LegalArticle>
  );
}