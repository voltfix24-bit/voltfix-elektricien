import { type ReactNode } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { keepTogether } from "@/components/keep-together";
import { useT } from "@/lib/i18n";

export type Faq = { q: string; a: ReactNode };

type Props = {
  faqs: Faq[];
  title?: string;
};

export function ServiceFaq({ faqs, title }: Props) {
  const t = useT();
  return (
    <section className="mx-auto max-w-3xl px-4 section-y">
      <h2 className="t-h2">{title ?? t.faqHeading}</h2>
      <Accordion type="single" collapsible className="mt-8">
        {faqs.map((f, i) => (
          <AccordionItem key={i} value={`item-${i}`} className="border-border">
            <AccordionTrigger className="text-left t-h3 hover:text-primary">
              {/* Eén kind: de kop is een flexrij met het pijltje. */}
              <span>{keepTogether(f.q)}</span>
            </AccordionTrigger>
            {/* forceMount: het antwoord staat ook gesloten in de server-HTML, zodat
                zoekmachines en AI-diensten het lezen. Verbergen doet accordion.tsx. */}
            <AccordionContent forceMount className="text-muted-foreground">
              {keepTogether(f.a)}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
