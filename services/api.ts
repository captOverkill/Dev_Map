
import { GoogleGenAI } from "@google/genai";
import { GminaFeature, LivestockData } from '../types';
import * as turf from '@turf/turf';

// Geo Service
export const reverseGeocode = async (lat: number, lon: number): Promise<string> => {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Failed to fetch address");
    const data = await response.json();
    return data.display_name || "Address not found";
  } catch (error) {
    console.error("Reverse geocoding error:", error);
    return "";
  }
};

export const haversineDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Radius of the Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
};

export const findGminaForPoint = (lat: number, lon: number, gminaFeatures: GminaFeature[]): GminaFeature | null => {
    const point = turf.point([lon, lat]);
    for (const feature of gminaFeatures) {
        if (turf.booleanPointInPolygon(point, feature.geometry)) {
            return feature;
        }
    }
    return null;
};

// Gemini Service
// FIX: Initialize GoogleGenAI with a named apiKey parameter.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeSiteSuitability = async (
    lat: number,
    lon: number,
    radius: number,
    livestock: LivestockData[],
): Promise<string> => {
    if (!process.env.API_KEY) {
        return "Gemini API key is not configured. Please set the API_KEY environment variable.";
    }

    const totalCattle = livestock.reduce((sum, item) => sum + item.cattle_total_all, 0);
    const totalPigs = livestock.reduce((sum, item) => sum + item.pigs_total_all, 0);
    const totalPoultry = livestock.reduce((sum, item) => sum + item.poultry_total_all, 0);

    const prompt = `
        Analyze the suitability of a location for a new biomethane plant based on the following data.
        Provide a concise, expert analysis in a few paragraphs.

        Location Coordinates: Latitude ${lat.toFixed(4)}, Longitude ${lon.toFixed(4)}
        Analysis Radius: ${radius} km

        Available Livestock Resources within the radius:
        - Total Cattle: ${totalCattle.toLocaleString()} heads
        - Total Pigs: ${totalPigs.toLocaleString()} heads
        - Total Poultry: ${totalPoultry.toLocaleString()} birds

        Based on this data, evaluate the potential feedstock availability. Consider logistics, potential for contracts with local suppliers, and give a general recommendation on the viability of a project at this site. Structure the response in clear, easy-to-read markdown.
    `;

    try {
        // FIX: Use ai.models.generateContent to generate content.
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        // FIX: Access the generated text directly from the .text property.
        return response.text;
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        return "An error occurred while analyzing the site. Please check the console for details.";
    }
};
