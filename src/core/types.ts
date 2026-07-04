export interface DecodeSectionResult {
  /** Human-readable label for this conversion, shown as a section heading. */
  label: string;
  output: string;
  /** True when the input doesn't look like valid input for this conversion, or the result isn't trustworthy (e.g. binary data). */
  failed: boolean;
  /** Optional explanation shown alongside a failed (or no-op) result. */
  note?: string;
}
