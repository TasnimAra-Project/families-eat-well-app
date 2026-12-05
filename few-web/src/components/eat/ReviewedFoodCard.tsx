import { SafetyNote } from "@/components/ui/SafetyBadge";
import { UnverifiedNote } from "@/components/eat/UnverifiedNote";
import type { ReviewedFood } from "@/app/eat/review";

export function ReviewedFoodCard({
  item,
  large = false,
}: {
  item: ReviewedFood;
  large?: boolean;
}) {
  const Title = large ? "h2" : "p";
  return (
    <article className="rounded-[20px] bg-white p-5">
      <Title className={large ? "font-display text-4xl font-bold" : "text-base font-semibold"}>{item.name}</Title>
      <div className="mt-4">
        {item.verdict && item.verdict !== "unknown" ? (
          <>
            <SafetyNote
              verdict={item.verdict}
              change={item.safeVersion}
              reason={item.reason}
              sourceName={item.sourceName}
              sourceUrl={item.sourceUrl}
            />
            {item.sourceLinkKind === "vetted_fallback" ? (
              <p className="mt-2 text-sm text-muted-foreground">
                Official link from our vetted list (the page was not automatically checked against this verdict).
              </p>
            ) : null}
            {item.extraSources.length > 0 ? (
              <div className="mt-4 rounded-2xl border border-rose bg-blush px-3 py-3 text-base">
                <p className="font-semibold">Also confirmed on</p>
                <ul className="mt-2 space-y-1">
                  {item.extraSources.map((source) => (
                    <li key={source.sourceUrl}>
                      <a className="underline" href={source.sourceUrl}>
                        {source.sourceName}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        ) : item.reason ? (
          <>
            <p className="rounded-2xl border-2 border-ink bg-white px-3 py-3 text-base">{item.reason}</p>
            {item.guides.length > 0 ? (
              <div className="mt-4">
                <UnverifiedNote guides={item.guides} />
              </div>
            ) : null}
          </>
        ) : (
          <UnverifiedNote guides={item.guides} />
        )}
      </div>
    </article>
  );
}