import { LegalArticle } from "@/components/landing/LegalArticle";

const SOURCES = [
  { name: "FDA: Food safety for pregnant women", url: "https://www.fda.gov/food/people-risk-foodborne-illness/food-safety-pregnant-women-and-their-unborn-babies" },
  { name: "FDA and EPA: Advice about eating fish", url: "https://www.fda.gov/food/consumers/advice-about-eating-fish" },
  { name: "CDC: Safer food choices for pregnant women", url: "https://www.cdc.gov/food-safety/foods/pregnant-women.html" },
  { name: "CDC: Preventing Listeria infection", url: "https://www.cdc.gov/listeria/prevention/" },
  { name: "ACOG: Healthy eating during pregnancy", url: "https://www.acog.org/womens-health/faqs/healthy-eating-during-pregnancy" },
  {
    name: "ACOG: How much coffee can I drink while pregnant?",
    url: "https://www.acog.org/womens-health/experts-and-stories/ask-acog/how-much-coffee-can-i-drink-while-pregnant",
  },
  { name: "NIH ODS: Protein", url: "https://ods.od.nih.gov/factsheets/Protein-Consumer/" },
  { name: "NIH ODS: Pregnancy", url: "https://ods.od.nih.gov/factsheets/Pregnancy-HealthProfessional/" },
  { name: "NIH: Pregnancy (NICHD)", url: "https://www.nichd.nih.gov/health/topics/pregnancy" },
  {
    name: "USDA: Safe minimum internal temperatures",
    url: "https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/safe-temperature-chart",
  },
];

export default function SourcesPage() {
  return (
    <LegalArticle
      eyebrow="Sources"
      title="Where our answers come from"
      intro="Safety answers and nutrient targets link to public U.S. government guidance."
    >
      <h2>Food safety</h2>
      <ul className="space-y-3">
        {SOURCES.map((source) => (
          <li key={source.url}>
            <a href={source.url}>{source.name}</a>
          </li>
        ))}
      </ul>
    </LegalArticle>
  );
}