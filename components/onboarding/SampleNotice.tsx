import { SampleTag } from "@/components/ui/SampleTag";

/** Shown wherever stub connectors supply the numbers. */
export function SampleNotice({ className }: { className?: string }) {
  return (
    <p className={className}>
      <SampleTag wrap label="Sample data: vendor connections are stand-ins until we have CCC, QuickBooks and other partner access" />
    </p>
  );
}
