
import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { MapWrapper } from './components/MapWrapper';
import { Dashboard } from './components/Dashboard';
import {
  GminaFeature, LivestockData, CropData, Supplier, Plant, Project,
  ClickMode, ChoroplethLayer, PlantType, ProjectSiteType
} from './types';
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, DEFAULT_CIRCLE_RADIUS_KM, PROJECT_COLORS, SUPPLIER_DEFAULT_COLOR, PLANT_DEFAULT_COLOR, PROJECT_DEFAULT_COLOR } from './constants';
import { reverseGeocode, findGminaForPoint } from './services/api';

const App: React.FC = () => {
  // App-wide state
  const [isDarkMode, setIsDarkMode] = useState(false);
  
  // Map and Circle State
  const [circleLat, setCircleLat] = useState(DEFAULT_MAP_CENTER[0]);
  const [circleLon, setCircleLon] = useState(DEFAULT_MAP_CENTER[1]);
  const [circleRadius, setCircleRadius] = useState(DEFAULT_CIRCLE_RADIUS_KM);

  // Data State
  const [gminaBoundaries, setGminaBoundaries] = useState<GminaFeature[]>([]);
  const [livestockData, setLivestockData] = useState<LivestockData[]>([]);
  const [cropsData, setCropsData] = useState<CropData[]>([]);

  // POI State
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [plants, setPlants] = useState<Plant[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectColorIndex, setProjectColorIndex] = useState(0);

  // UI Interaction State
  const [clickMode, setClickMode] = useState<ClickMode>('Set Circle Center');
  const [choroplethLayer, setChoroplethLayer] = useState<ChoroplethLayer>('livestock');
  const [pendingSupplier, setPendingSupplier] = useState<Partial<Supplier> | null>(null);
  const [pendingPlant, setPendingPlant] = useState<Partial<Plant> | null>(null);
  const [pendingProject, setPendingProject] = useState<Partial<Project> | null>(null);

  // Dark mode effect
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Combine Gmina boundaries with livestock/crop data when available
  const enrichedGminaData = React.useMemo(() => {
    if (!gminaBoundaries.length || (!livestockData.length && !cropsData.length)) return gminaBoundaries;
    
    // FIX: Explicitly type Maps to help TypeScript inference.
    const livestockMap = new Map<string, LivestockData>(livestockData.map(d => [d.Code_clean, d]));
    const cropsMap = new Map<string, CropData>(cropsData.map(d => [d.Code_clean, d]));
    
    return gminaBoundaries.map(feature => {
      const liveData = livestockMap.get(feature.properties.Code_clean);
      const cropData = cropsMap.get(feature.properties.Code_clean);
      return {
        ...feature,
        properties: {
          ...feature.properties,
          total_livestock: liveData ? liveData.cattle_total_all + liveData.pigs_total_all + liveData.poultry_total_all : 0,
          total_sown_area: cropData ? cropData.total_sown_area : 0,
        }
      };
    });
  }, [gminaBoundaries, livestockData, cropsData]);

  const handleMapClick = useCallback(async (latlng: { lat: number, lng: number }) => {
    const { lat, lng } = latlng;
    setPendingSupplier(null);
    setPendingPlant(null);
    setPendingProject(null);

    switch (clickMode) {
      case 'Set Circle Center':
        setCircleLat(lat);
        setCircleLon(lng);
        break;
      case 'Add Supplier':
        const supplierAddress = await reverseGeocode(lat, lng);
        setPendingSupplier({ lat, lon: lng, address: supplierAddress });
        break;
      case 'Add Plant':
         const plantAddress = await reverseGeocode(lat, lng);
        setPendingPlant({ lat, lon: lng, address: plantAddress });
        break;
      case 'Add Project':
        setPendingProject({ lat, lon: lng });
        break;
    }
  }, [clickMode]);
  
  const getNextProjectColor = useCallback(() => {
    const color = PROJECT_COLORS[projectColorIndex % PROJECT_COLORS.length];
    setProjectColorIndex(prev => prev + 1);
    return color;
  }, [projectColorIndex]);

  // POI CRUD functions
  // FIX: Update generic constraint for T to include lat and lon properties.
  const upsertPOI = <T extends {id?: string, lat: number, lon: number}>(items: T[], setItems: React.Dispatch<React.SetStateAction<T[]>>, newItem: T): void => {
      const existingIndex = newItem.id ? items.findIndex(item => item.id === newItem.id) : -1;
      const gmina = findGminaForPoint(newItem.lat, newItem.lon, gminaBoundaries);

      if (existingIndex > -1) {
          setItems(prev => prev.map(item => item.id === newItem.id ? {...item, ...newItem, gmina_code: gmina?.properties.Code_clean || ''} : item));
      } else {
          const withId = {
              ...newItem,
              id: `${Date.now()}`,
              created_at: new Date().toISOString(),
              gmina_code: gmina?.properties.Code_clean || '',
          };
          setItems(prev => [...prev, withId]);
      }
  };
  
  const deletePOI = <T extends {id: string}>(setItems: React.Dispatch<React.SetStateAction<T[]>>, id: string): void => {
    setItems(prev => prev.filter(item => item.id !== id));
  };
  
  const allPois = [...suppliers, ...plants, ...projects];
  const pendingPoiLocation = pendingSupplier || pendingPlant || pendingProject;

  return (
    <div className={`w-screen h-screen font-sans text-gray-900 bg-gray-100 dark:bg-gray-900 dark:text-gray-100 grid grid-cols-1 lg:grid-cols-12 grid-rows-[auto_1fr] lg:grid-rows-1`}>
        <header className="col-span-full p-3 bg-white dark:bg-gray-800 shadow-md flex justify-between items-center z-20">
            <h1 className="text-xl font-bold">🌾 Agricultural Resource Mapper</h1>
            <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
                {isDarkMode ? '☀️' : '🌙'}
            </button>
        </header>
        
        <main className="lg:col-span-12 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            <div className="lg:col-span-3 h-full overflow-y-auto">
                <Sidebar
                    circleLat={circleLat} setCircleLat={setCircleLat}
                    circleLon={circleLon} setCircleLon={setCircleLon}
                    circleRadius={circleRadius} setCircleRadius={setCircleRadius}
                    clickMode={clickMode} setClickMode={setClickMode}
                    choroplethLayer={choroplethLayer} setChoroplethLayer={setChoroplethLayer}
                    setLivestockData={setLivestockData} setCropsData={setCropsData}
                    setGminaBoundaries={setGminaBoundaries}
                    isDarkMode={isDarkMode}
                />
            </div>

            <div className="lg:col-span-5 h-full z-10">
                <MapWrapper
                    center={[circleLat, circleLon]} zoom={DEFAULT_MAP_ZOOM}
                    circleCenter={[circleLat, circleLon]} circleRadius={circleRadius}
                    gminaBoundaries={enrichedGminaData}
                    pois={allPois}
                    pendingPOI={pendingPoiLocation ? { lat: pendingPoiLocation.lat!, lon: pendingPoiLocation.lon! } : undefined}
                    clickMode={clickMode}
                    choroplethLayer={choroplethLayer}
                    onMapClick={handleMapClick}
                    isDarkMode={isDarkMode}
                />
            </div>
            
            <div className="lg:col-span-4 h-full overflow-y-auto">
                <Dashboard
                    circleLat={circleLat} circleLon={circleLon} circleRadius={circleRadius}
                    gminas={enrichedGminaData} livestock={livestockData} crops={cropsData}
                    suppliers={suppliers} plants={plants} projects={projects}
                    pendingSupplier={pendingSupplier} setPendingSupplier={setPendingSupplier}
                    upsertSupplier={(s) => {
                        upsertPOI(suppliers, setSuppliers, {...s, color: s.color || SUPPLIER_DEFAULT_COLOR});
                        setPendingSupplier(null);
                    }}
                    deleteSupplier={(id) => deletePOI(setSuppliers, id)}
                    pendingPlant={pendingPlant} setPendingPlant={setPendingPlant}
                    upsertPlant={(p) => {
                        upsertPOI(plants, setPlants, {...p, color: p.color || PLANT_DEFAULT_COLOR, type: p.type || PlantType.Agricultural});
                        setPendingPlant(null);
                    }}
                    deletePlant={(id) => deletePOI(setPlants, id)}
                    pendingProject={pendingProject} setPendingProject={setPendingProject}
                    upsertProject={(p) => {
                        upsertPOI(projects, setProjects, {...p, color: p.color || getNextProjectColor(), site_type: p.site_type || ProjectSiteType.Greenfield});
                        setPendingProject(null);
                    }}
                    deleteProject={(id) => deletePOI(setProjects, id)}
                />
            </div>
        </main>
    </div>
  );
};

export default App;
