import type { SourceReference } from './campaign.js';
import { MAP_SECTIONS, type MapSection } from './weather.js';

export interface HexCoordinates {
  mapSection: MapSection;
  northSouth: number;
  eastWest: number;
}

export interface MapSectionSource {
  s1PdfPage: number;
  s6PdfPage: number;
  source: SourceReference;
}

export const MAP_SECTION_SOURCES: Readonly<Record<MapSection, MapSectionSource>> = {
  A: { s1PdfPage: 188, s6PdfPage: 1, source: { sourceId: 'S6.10', pdfPage: 1, reference: 'Map A (label, Tripolitania/Tripoli); S1 PDF 188 duplicate printing' } },
  B: { s1PdfPage: 189, s6PdfPage: 2, source: { sourceId: 'S6.10', pdfPage: 2, reference: 'Map B (label, Derna Holding Box); S1 PDF 189 duplicate printing' } },
  C: { s1PdfPage: 190, s6PdfPage: 3, source: { sourceId: 'S6.10', pdfPage: 3, reference: 'Map C (Tobruk/Bardia grid labels); S1 PDF 190 duplicate printing' } },
  D: { s1PdfPage: 191, s6PdfPage: 4, source: { sourceId: 'S6.10', pdfPage: 4, reference: 'Map D (label); S1 PDF 191 duplicate printing' } },
  E: { s1PdfPage: 192, s6PdfPage: 5, source: { sourceId: 'S6.10', pdfPage: 5, reference: 'Map E (label, Ismailia); S1 PDF 192 duplicate printing' } },
};

export const HEX_NUMBERING = {
  firstPairAxis: 'north-south',
  firstPairDirection: 'increases northward',
  secondPairAxis: 'east-west',
  secondPairDirection: 'increases eastward',
  scope: 'map-relative; each map section restarts its own grid and sections connect at their edges',
  sources: [
    { sourceId: 'S1', pdfPage: 71, reference: 'Section 37 air-distance Examples 1-2: A2629-B2629-C2629-D2629-E2629 eastward legs of 33 hexes each, then E2629-E3425 (northwest), E3425-E3433 (8 east), E3433-Ismailia (9 east)' },
    { sourceId: 'S1', pdfPage: 73, reference: 'Summary of Important Locations hex IDs cross-checked against geography (Tobruk C4807, Bardia C4321, Sollum C4021, Sidi Barrani C4131)' },
    { sourceId: 'S6.10', pdfPage: 3, reference: 'Map C printed grid labels: first pair increases with image x, second pair with image y in the 90-degree-clockwise view; compass rose and sea position confirm north=image-right, east=image-down' },
  ] as readonly SourceReference[],
} as const;

const HEX_ID_PATTERN = /^([A-E])(\d{2})(\d{2})$/;

export function parseHexId(hexId: string): HexCoordinates {
  const match = HEX_ID_PATTERN.exec(hexId);
  if (!match) {
    throw new Error(`invalid CNA hex ID "${hexId}": expected map letter A-E followed by four digits`);
  }
  const northSouth = Number(match[2]);
  const eastWest = Number(match[3]);
  if (northSouth < 1 || eastWest < 1) {
    throw new Error(`invalid CNA hex ID "${hexId}": coordinate pairs must be 01 or greater`);
  }
  return { mapSection: match[1] as MapSection, northSouth, eastWest };
}

export function formatHexId(coordinates: HexCoordinates): string {
  if (!MAP_SECTIONS.includes(coordinates.mapSection)) {
    throw new Error(`invalid map section "${coordinates.mapSection}"`);
  }
  if (!Number.isInteger(coordinates.northSouth) || coordinates.northSouth < 1 || coordinates.northSouth > 99) {
    throw new Error(`invalid north-south coordinate ${coordinates.northSouth}`);
  }
  if (!Number.isInteger(coordinates.eastWest) || coordinates.eastWest < 1 || coordinates.eastWest > 99) {
    throw new Error(`invalid east-west coordinate ${coordinates.eastWest}`);
  }
  return `${coordinates.mapSection}${String(coordinates.northSouth).padStart(2, '0')}${String(coordinates.eastWest).padStart(2, '0')}`;
}

export function isValidHexId(hexId: string): boolean {
  try {
    parseHexId(hexId);
    return true;
  } catch {
    return false;
  }
}

export function findMapGridDataIssues(): string[] {
  const issues: string[] = [];
  for (const section of MAP_SECTIONS) {
    const entry = MAP_SECTION_SOURCES[section];
    if (!entry) {
      issues.push(`map section ${section} has no source registry entry`);
      continue;
    }
    if (entry.s1PdfPage < 188 || entry.s1PdfPage > 192) {
      issues.push(`map section ${section} has out-of-range S1 PDF page ${entry.s1PdfPage}`);
    }
    if (entry.s6PdfPage < 1 || entry.s6PdfPage > 5) {
      issues.push(`map section ${section} has out-of-range S6.10 PDF page ${entry.s6PdfPage}`);
    }
  }
  const s1Pages = MAP_SECTIONS.map(section => MAP_SECTION_SOURCES[section].s1PdfPage);
  if (new Set(s1Pages).size !== s1Pages.length) {
    issues.push('S1 map PDF pages are not unique across sections');
  }
  const s6Pages = MAP_SECTIONS.map(section => MAP_SECTION_SOURCES[section].s6PdfPage);
  if (new Set(s6Pages).size !== s6Pages.length) {
    issues.push('S6.10 map PDF pages are not unique across sections');
  }
  return issues;
}
