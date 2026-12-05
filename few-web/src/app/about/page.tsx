import { LegalArticle } from "@/components/landing/LegalArticle";

export default function AboutPage() {
  return (
    <LegalArticle
      eyebrow="About"
      title="Good food for busy moms"
      intro="Families Eat Well is free and helps pregnant and breastfeeding families plan quick, budget-friendly meals."
    >
      <h2>What this app does</h2>
      <p>
        We bring together recipes, a meal planner, a grocery list, and &quot;Can I eat this?&quot; answers so you do not
        have to jump between websites and guess what is safe.
      </p>
      <h2>How we check information</h2>
      <p>
        Recipe safety notes and food answers are checked against public U.S. guidance from the FDA, CDC, ACOG, NIH, and
        USDA. When Gemini is used, it is asked to cite those official pages—not blogs or news.
      </p>
      <h2>Medical disclaimer</h2>
      <p>
        This is general information, not medical advice. Ask your doctor or midwife about your own diet, allergies, and
        any complications.
      </p>
    </LegalArticle>
  );
}