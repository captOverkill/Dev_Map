
import { GminaFeature, LivestockData, CropData } from '../types';
import { scaleLinear } from 'd3-scale';
import { interpolateGreens, interpolateYlOrRd } from 'd3-scale-chromatic';

// File Parsing
export const cleanGminaCode = (code: any): string => {
  try {
    let codeStr = String(code);
    if (codeStr.includes('.')) {
      codeStr = codeStr.split('.')[0];
    }
    return codeStr.padStart(7, '0');
  } catch {
    return String(code);
  }
};

export const getVoivodeshipFromCode = (code: string): string => {
  const VOIV_MAP: { [key: string]: string } = {
    "02": "DOLNOŚLĄSKIE", "04": "KUJAWSKO-POMORSKIE", "06": "LUBELSKIE",
    "08": "LUBUSKIE", "10": "ŁÓDZKIE", "12": "MAŁOPOLSKIE",
    "14": "MAZOWIECKIE", "16": "OPOLSKIE", "18": "PODKARPACKIE",
    "20": "PODLASKIE", "22": "POMORSKIE", "24": "ŚLĄSKIE",
    "26": "ŚWIĘTOKRZYSKIE", "28": "WARMIŃSKO-MAZURSKIE", "30": "WIELKOPOLSKIE",
    "32": "ZACHODNIOPOMORSKIE",
  };
  return VOIV_MAP[code.substring(0, 2)] || "Unknown";
};

export const processLivestockXLSX = (data: any[]): LivestockData[] => {
  const rows = data.slice(5);
  return rows.map(row => ({
    Code_clean: cleanGminaCode(row[0]),
    Name: row[1],
    cattle_total_all: Number(row[2]) || 0,
    pigs_total_all: Number(row[3]) || 0,
    poultry_total_all: Number(row[4]) || 0,
    Voivodeship: getVoivodeshipFromCode(cleanGminaCode(row[0])),
  })).filter(d => !d.Code_clean.endsWith("000"));
};

export const processCropsXLSX = (data: any[]): CropData[] => {
  const rows = data.slice(6);
  return rows.map(row => ({
    Code_clean: cleanGminaCode(row[0]),
    Name: row[1],
    total_sown_area: Number(row[2]) || 0,
    cereals_total: Number(row[3]) || 0,
    winter_wheat: Number(row[5]) || 0,
    spring_wheat: Number(row[6]) || 0,
    maize_grain: Number(row[18]) || 0,
    potatoes: Number(row[20]) || 0,
    sugar_beets: Number(row[21]) || 0,
    rape_turnip: Number(row[22]) || 0,
    Voivodeship: getVoivodeshipFromCode(cleanGminaCode(row[0])),
  })).filter(d => !d.Code_clean.endsWith("000"));
};

export const processBoundariesJSON = (data: any): GminaFeature[] => {
    const features = data.features.map((feat: any) => {
        const code = feat.properties.JPT_KOD_JE || feat.properties.jpt_kod_je || feat.properties.terc || feat.properties.TERC || '';
        const cleanCode = cleanGminaCode(code);
        return {
            ...feat,
            properties: {
                ...feat.properties,
                Code_clean: cleanCode,
                Name: feat.properties.JPT_NAZWA_ || feat.properties.jpt_nazwa_ || 'Unknown',
                Voivodeship: getVoivodeshipFromCode(cleanCode)
            }
        };
    });
    return features;
};

// Color Calculation for Choropleth
export const getChoroplethColor = (value: number, min: number, max: number, type: 'livestock' | 'crops') => {
  if (value === 0 || min === max) return 'transparent';
  const scale = scaleLinear().domain([min, max]);
  const colorInterpolator = type === 'livestock' ? interpolateYlOrRd : interpolateGreens;
  return colorInterpolator(scale(value));
};

// File Exporting
const downloadFile = (content: string, fileName: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportToCSV = (data: any[], fileName: string) => {
  if (data.length === 0) return;
  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(','),
    ...data.map(row =>
      headers.map(header => JSON.stringify(row[header] ?? '')).join(',')
    ),
  ].join('\n');
  downloadFile(csvRows, fileName, 'text/csv');
};

export const exportToKML = (data: any[], fileName: string) => {
    const kmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    ${data.map(item => `
      <Placemark>
        <name>${item.name || 'Unnamed'}</name>
        <description><![CDATA[
          ${Object.entries(item).map(([key, value]) => `${key}: ${value}`).join('<br>')}
        ]]></description>
        <Point>
          <coordinates>${item.lon},${item.lat},0</coordinates>
        </Point>
      </Placemark>
    `).join('')}
  </Document>
</kml>`;
  downloadFile(kmlContent, fileName, 'application/vnd.google-earth.kml+xml');
};
