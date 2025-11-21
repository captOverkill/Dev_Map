
import React from 'react';
import * as XLSX from 'xlsx';
import { ClickMode, ChoroplethLayer } from '../types';
import { 
    processLivestockXLSX, 
    processCropsXLSX, 
    processBoundariesJSON 
} from '../utils/helpers';

interface SidebarProps {
  circleLat: number;
  setCircleLat: (lat: number) => void;
  circleLon: number;
  setCircleLon: (lon: number) => void;
  circleRadius: number;
  setCircleRadius: (radius: number) => void;
  clickMode: ClickMode;
  setClickMode: (mode: ClickMode) => void;
  choroplethLayer: ChoroplethLayer;
  setChoroplethLayer: (layer: ChoroplethLayer) => void;
  setLivestockData: (data: any[]) => void;
  setCropsData: (data: any[]) => void;
  setGminaBoundaries: (data: any) => void;
  isDarkMode: boolean;
}

const FileInput: React.FC<{ label: string, onFile: (data: any) => void, accept: string }> = ({ label, onFile, accept }) => {
    const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        if (accept.includes('json')) {
            reader.onload = (e) => onFile(JSON.parse(e.target?.result as string));
            reader.readAsText(file);
        } else {
            reader.onload = (e) => {
                const data = new Uint8Array(e.target?.result as ArrayBuffer);
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
                onFile(json);
            };
            reader.readAsArrayBuffer(file);
        }
    };
    return (
        <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
            <input type="file" accept={accept} onChange={handleFile} className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-900/40 dark:file:text-blue-300 dark:hover:file:bg-blue-900/60"/>
        </div>
    );
};


export const Sidebar: React.FC<SidebarProps> = ({
  circleLat, setCircleLat, circleLon, setCircleLon, circleRadius, setCircleRadius,
  clickMode, setClickMode, choroplethLayer, setChoroplethLayer, setLivestockData, 
  setCropsData, setGminaBoundaries, isDarkMode
}) => {
  return (
    <div className={`h-full overflow-y-auto p-4 space-y-6 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-lg`}>
      <h2 className="text-2xl font-bold border-b pb-2 border-gray-200 dark:border-gray-700">⚙️ Configuration</h2>
      
      <div>
        <h3 className="text-lg font-semibold mb-2">🗺️ Map Interaction</h3>
        <div className="space-y-3">
          <div>
            <label htmlFor="click-mode" className="block text-sm font-medium">Click Mode</label>
            <select id="click-mode" value={clickMode} onChange={e => setClickMode(e.target.value as ClickMode)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600">
              <option>Set Circle Center</option>
              <option>Add Supplier</option>
              <option>Add Plant</option>
              <option>Add Project</option>
            </select>
          </div>
          <div>
            <label htmlFor="choropleth-layer" className="block text-sm font-medium">Choropleth Layer</label>
            <select id="choropleth-layer" value={choroplethLayer} onChange={e => setChoroplethLayer(e.target.value as ChoroplethLayer)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600">
              <option value="none">None</option>
              <option value="livestock">Livestock Density</option>
              <option value="crops">Crops Density</option>
            </select>
          </div>
        </div>
      </div>

      <div className="border-t pt-4 border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold mb-2">📍 Analysis Circle</h3>
        <div className="space-y-3">
            <div>
              <label htmlFor="lat-input" className="block text-sm font-medium">Center Latitude</label>
              <input type="number" id="lat-input" value={circleLat} onChange={e => setCircleLat(parseFloat(e.target.value))} step="0.0001" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600" />
            </div>
            <div>
              <label htmlFor="lon-input" className="block text-sm font-medium">Center Longitude</label>
              <input type="number" id="lon-input" value={circleLon} onChange={e => setCircleLon(parseFloat(e.target.value))} step="0.0001" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600" />
            </div>
            <div>
              <label htmlFor="radius-input" className="block text-sm font-medium">Radius (km)</label>
              <input type="number" id="radius-input" value={circleRadius} onChange={e => setCircleRadius(parseFloat(e.target.value))} step="1" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600" />
            </div>
        </div>
      </div>
      
      <div className="border-t pt-4 border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold mb-2">📁 Data Sources</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">Upload your own data files or use the default sample data loaded on startup.</p>
        <div className="space-y-4">
            <FileInput label="Livestock Data (XLSX)" accept=".xlsx, .xls" onFile={(data) => setLivestockData(processLivestockXLSX(data))} />
            <FileInput label="Crops Data (XLSX)" accept=".xlsx, .xls" onFile={(data) => setCropsData(processCropsXLSX(data))} />
            <FileInput label="Municipality Boundaries (JSON)" accept=".json, .geojson" onFile={(data) => setGminaBoundaries(processBoundariesJSON(data))} />
        </div>
      </div>
    </div>
  );
};
