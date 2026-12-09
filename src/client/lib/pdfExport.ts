import { jsPDF } from 'jspdf';
import { BRAND_CONFIG } from '@shared/brand';
import type { ChartResult } from '@shared/types';

export function exportKundliPdf(name: string, chart: ChartResult) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  let y = 48;

  doc.setFillColor(6, 9, 25);
  doc.rect(0, 0, 595, 90, 'F');
  doc.setTextColor(212, 175, 55);
  doc.setFontSize(22);
  doc.text(`${BRAND_CONFIG.name} — Vedic Kundli Report`, 40, 42);
  doc.setTextColor(220, 225, 235);
  doc.setFontSize(11);
  doc.text(`Native: ${name}  |  Ayanamsha: ${chart.meta.ayanamsha} (${chart.meta.ayanamshaValue}°)  |  ${chart.meta.ephemerisVersion}`, 40, 66);

  y = 115;
  doc.setTextColor(20, 25, 45);
  doc.setFontSize(13);
  doc.text('Core Chart Summary', 40, y);
  y += 18;
  doc.setFontSize(10);
  const summaryLines = [
    `Ascendant (Lagna): ${chart.ascendant ? `${chart.ascendant.sign} (${chart.ascendant.signDegree.toFixed(2)}°)` : 'Unavailable (Unknown Birth Time)'}`,
    `Moon Sign (Rashi): ${chart.moonSign}   |   Sun Sign: ${chart.sunSign}`,
    `Janma Nakshatra: ${chart.janmaNakshatra} (Pada ${chart.janmaPada})`,
    `Active Dasha: ${chart.activeDasha ? `${chart.activeDasha.mahadasha} > ${chart.activeDasha.antardasha} > ${chart.activeDasha.pratyantardasha}` : 'N/A'}`,
    `Manglik Status: ${chart.manglik.severity} — ${chart.manglik.reason}`,
  ];
  for (const line of summaryLines) {
    doc.text(line, 40, y);
    y += 15;
  }

  y += 14;
  doc.setFontSize(13);
  doc.text('Planetary Placements (Sidereal)', 40, y);
  y += 18;
  doc.setFontSize(9);
  doc.text('Planet        Sign          Deg      House  Nakshatra (Pada)       Dignity      Navamsa', 40, y);
  y += 12;
  doc.line(40, y - 4, 555, y - 4);

  for (const p of chart.placements) {
    const row = [
      p.planet.padEnd(12),
      p.sign.padEnd(13),
      `${p.signDegree.toFixed(2)}°`.padEnd(8),
      (p.house ? `H${p.house}` : '-').padEnd(6),
      `${p.nakshatra} (${p.pada})`.padEnd(22),
      p.dignity.padEnd(12),
      p.navamsaSign,
    ].join(' ');
    doc.text(row, 40, y);
    y += 14;
  }

  y += 18;
  doc.setFontSize(13);
  doc.text('Vimshottari Mahadasha Timeline', 40, y);
  y += 16;
  doc.setFontSize(9.5);
  for (const d of chart.vimshottariDasha) {
    doc.text(`${d.planet.padEnd(10)} : ${d.startDate}  to  ${d.endDate}`, 40, y);
    y += 14;
    if (y > 760) {
      doc.addPage();
      y = 48;
    }
  }

  y += 16;
  doc.setFontSize(8);
  doc.setTextColor(110, 115, 130);
  doc.text(BRAND_CONFIG.legal.disclaimerShort, 40, y, { maxWidth: 515 });

  doc.save(`${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-kundli-report.pdf`);
}
