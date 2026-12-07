"use client";

import { Section } from "@/components/ui/Section";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";

export default function SiteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Section border={false}>
      <Container className="text-center py-16">
        <p className="font-mono text-[0.75rem] font-medium uppercase tracking-[0.22em] text-(--color-brand-blue)">Error</p>
        <h1 className="mt-5 font-display text-4xl sm:text-5xl font-bold">Something went wrong.</h1>
        <p className="mt-5 text-(--color-steel) max-w-md mx-auto">
          Please try again. If the problem continues, email{" "}
          <a href="mailto:info@airtech.com.np" className="text-(--color-brand-blue) underline-offset-2 hover:underline">info@airtech.com.np</a>{" "}
          or call{" "}
          <a href="tel:+97714219999" className="text-(--color-brand-blue) underline-offset-2 hover:underline">+977-1-4219999</a>.
        </p>
        <div className="mt-9">
          <Button onClick={() => reset()}>Try again</Button>
        </div>
      </Container>
    </Section>
  );
}
