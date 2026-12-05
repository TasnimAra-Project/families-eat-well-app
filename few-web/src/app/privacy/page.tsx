import { LegalArticle } from "@/components/landing/LegalArticle";

export default function PrivacyPage() {
  return (
    <LegalArticle eyebrow="Privacy" title="Your privacy" intro="We keep data collection small and focused on making the app work for you.">
      <h2>Without an account</h2>
      <p>You can browse public recipes and marketing pages without signing in. We do not show ads and we do not sell your information.</p>
      <h2>With an account</h2>
      <p>
        We store what we need to save your profile quiz answers, meal calendar, grocery list, pantry dates, and custom
        recipes. This lives in your Supabase project (local when you develop on your machine).
      </p>
      <h2>Gemini and food checks</h2>
      <p>
        When you run &quot;Can I eat this?&quot; or nutrient suggestions, the food name and plan context are sent to Google
        Gemini using your server-side API key. Do not put personal health details in search boxes.
      </p>
      <h2>Questions</h2>
      <p>
        For privacy requests, use <a href="/contact">Contact</a>. A fuller policy will be posted here as the product
        grows.
      </p>
    </LegalArticle>
  );
}