export interface NarrativeSegment {
  text: string;
  bold: boolean;
}

export function parseNarrativeLines(narrative: string): NarrativeSegment[][] {
  return narrative.split('\n').map((line) =>
    line.split(/(\*\*.*?\*\*)/g).map((part) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return { text: part.slice(2, -2), bold: true };
      }
      return { text: part, bold: false };
    })
  );
}
