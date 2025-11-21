
import React, { useState, useMemo } from 'react';
import { GminaFeature, LivestockData, CropData, Supplier, Plant, Project, PlantType, ProjectSiteType, FeedstockConsumption } from '../types';
import { haversineDistance, analyzeSiteSuitability } from '../services/api';
import { exportToCSV, exportToKML } from '../utils/helpers';
import { CATTLE_MANURE_FACTOR, PIG_MANURE_FACTOR, POULTRY_MANURE_FACTOR, AVAILABLE_FEEDSTOCKS, SUPPLIER_DEFAULT_COLOR, PLANT_DEFAULT_COLOR, PROJECT_DEFAULT_COLOR } from '../constants';
// FIX: Import turf to resolve 'Cannot find name 'turf''.
import * as turf from '@turf/turf';

// A single generic POI form component
const POIForm = ({ poiType, onSave, pendingPOI, onAnalyze, onCancel, existingPOIs }) => {
    const isSupplier = poiType === 'Supplier';
    const isPlant = poiType === 'Plant';
    const isProject = poiType === 'Project';
    
    const [formData, setFormData] = useState(pendingPOI || {});
    const [feedstock, setFeedstock] = useState<FeedstockConsumption[]>(pendingPOI?.feedstock_consumption || []);
    const [analysisResult, setAnalysisResult] = useState('');
    const [isLoadingAnalysis, setIsLoadingAnalysis] = useState(false);

    React.useEffect(() => {
        setFormData(pendingPOI || {});
        setFeedstock(pendingPOI?.feedstock_consumption || []);
        setAnalysisResult('');
    }, [pendingPOI]);
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        const isCheckbox = type === 'checkbox';
        const checked = (e.target as HTMLInputElement).checked;
        setFormData(prev => ({ ...prev, [name]: isCheckbox ? checked : value }));
    };

    const handleFeedstockChange = (id: string, field: keyof FeedstockConsumption, value: string | number) => {
        setFeedstock(prev => prev.map(f => f.id === id ? {...f, [field]: value} : f));
    };

    const addFeedstock = () => {
        setFeedstock(prev => [...prev, {id: `new_${Date.now()}`, name: AVAILABLE_FEEDSTOCKS[0], tonsPerYear: 0}]);
    };

    const removeFeedstock = (id: string) => {
        setFeedstock(prev => prev.filter(f => f.id !== id));
    };

    const handleSave = () => {
        onSave({ ...formData, feedstock_consumption: feedstock });
        setFormData({});
        setFeedstock([]);
    };
    
    const handleAnalyze = async () => {
      setIsLoadingAnalysis(true);
      setAnalysisResult('');
      const result = await onAnalyze();
      setAnalysisResult(result);
      setIsLoadingAnalysis(false);
    }

    if (!pendingPOI) {
        return <div className="text-center py-8 text-gray-500 dark:text-gray-400">Click on the map to add a new {poiType}.</div>;
    }

    return (
        <div className="p-4 space-y-4">
            <h3 className="text-xl font-bold">Add New {poiType} at ({formData.lat?.toFixed(4)}, {formData.lon?.toFixed(4)})</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <input name="name" placeholder="Name" value={formData.name || ''} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600"/>
                {isSupplier && <>
                    <input name="address" placeholder="Address" value={formData.address || ''} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600"/>
                    <input name="email" placeholder="Email" value={formData.email || ''} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600"/>
                    <input name="homepage" placeholder="Homepage" value={formData.homepage || ''} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600"/>
                    <input name="phone" placeholder="Phone" value={formData.phone || ''} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600"/>
                    <input name="cattle_total" type="number" placeholder="Cattle" value={formData.cattle_total || ''} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600"/>
                    <input name="pigs_total" type="number" placeholder="Pigs" value={formData.pigs_total || ''} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600"/>
                    <input name="poultry_total" type="number" placeholder="Poultry" value={formData.poultry_total || ''} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600"/>
                </>}
                {isPlant && <>
                    <input name="operator" placeholder="Operator" value={formData.operator || ''} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600"/>
                    <select name="type" value={formData.type || PlantType.Agricultural} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600">
                        {Object.values(PlantType).map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <input name="product_electricity_gwh" type="number" placeholder="Electricity (GWh/y)" value={formData.product_electricity_gwh || ''} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600"/>
                    <input name="product_heat_gwh" type="number" placeholder="Heat (GWh/y)" value={formData.product_heat_gwh || ''} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600"/>
                    <input name="product_biomethane_gwh" type="number" placeholder="Biomethane (GWh/y)" value={formData.product_biomethane_gwh || ''} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600"/>
                </>}
                {isProject && <>
                    <input name="capacity_gwh" type="number" placeholder="Capacity (GWh/y)" value={formData.capacity_gwh || ''} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600"/>
                    <select name="site_type" value={formData.site_type || ProjectSiteType.Greenfield} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600">
                         {Object.values(ProjectSiteType).map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <div className="flex items-center gap-2"><input name="product_grid_injection" type="checkbox" checked={!!formData.product_grid_injection} onChange={handleChange} /> Grid Injection</div>
                    <div className="flex items-center gap-2"><input name="product_bio_lng" type="checkbox" checked={!!formData.product_bio_lng} onChange={handleChange} /> Bio-LNG</div>
                    <div className="flex items-center gap-2"><input name="product_bio_cng" type="checkbox" checked={!!formData.product_bio_cng} onChange={handleChange} /> Bio-CNG</div>
                </>}
                <textarea name="notes" placeholder="Notes" value={formData.notes || ''} onChange={handleChange} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600 col-span-full"/>
            </div>

            {isPlant && <div className="space-y-2 pt-4 border-t dark:border-gray-600">
                <h4 className="font-semibold">Feedstock Consumption</h4>
                {feedstock.map((f, i) => (
                    <div key={f.id} className="grid grid-cols-3 gap-2 items-center">
                        <select value={f.name} onChange={e => handleFeedstockChange(f.id, 'name', e.target.value)} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600">
                            {AVAILABLE_FEEDSTOCKS.map(fs => <option key={fs} value={fs}>{fs}</option>)}
                        </select>
                        <input type="number" placeholder="Tons/Year" value={f.tonsPerYear} onChange={e => handleFeedstockChange(f.id, 'tonsPerYear', parseFloat(e.target.value))} className="p-2 rounded border dark:bg-gray-700 dark:border-gray-600"/>
                        <button onClick={() => removeFeedstock(f.id)} className="px-2 py-1 text-red-500 hover:text-red-700">Remove</button>
                    </div>
                ))}
                <button onClick={addFeedstock} className="px-3 py-1 bg-gray-200 dark:bg-gray-600 rounded hover:bg-gray-300 dark:hover:bg-gray-500 text-sm">+ Add Feedstock</button>
            </div>}

            <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-600">
                {isProject && <button onClick={handleAnalyze} disabled={isLoadingAnalysis} className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:bg-purple-300">
                    {isLoadingAnalysis ? 'Analyzing...' : 'Analyze with Gemini'}
                </button>}
                <button onClick={onCancel} className="px-4 py-2 bg-gray-300 dark:bg-gray-600 rounded hover:bg-gray-400">Cancel</button>
                <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Save {poiType}</button>
            </div>
            {analysisResult && (
                <div className="prose dark:prose-invert mt-4 p-4 border rounded-lg bg-gray-50 dark:bg-gray-900" dangerouslySetInnerHTML={{ __html: analysisResult.replace(/\n/g, '<br />') }} />
            )}
        </div>
    );
};

interface DashboardProps {
  circleLat: number;
  circleLon: number;
  circleRadius: number;
  gminas: GminaFeature[];
  livestock: LivestockData[];
  crops: CropData[];
  suppliers: Supplier[];
  plants: Plant[];
  projects: Project[];
  pendingSupplier: any;
  setPendingSupplier: (s: any) => void;
  upsertSupplier: (s: any) => void;
  deleteSupplier: (id: string) => void;
  pendingPlant: any;
  setPendingPlant: (p: any) => void;
  upsertPlant: (p: any) => void;
  deletePlant: (id: string) => void;
  pendingProject: any;
  setPendingProject: (p: any) => void;
  upsertProject: (p: any) => void;
  deleteProject: (id: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = (props) => {
  const [activeTab, setActiveTab] = useState('Stats');

  // FIX: Destructure inCircleGminaCodes from useMemo to make it available in the component's scope.
  const { inCircleGminas, inCircleSuppliers, inCirclePlants, inCircleProjects, stats, inCircleGminaCodes } = useMemo(() => {
    // FIX: Add inCircleGminaCodes to the empty return object.
    if (props.circleRadius <= 0) return { inCircleGminas: [], inCircleSuppliers: [], inCirclePlants: [], inCircleProjects: [], stats: {}, inCircleGminaCodes: new Set() };
    
    const inCircleGminas = props.gminas.filter(g => {
        const center = turf.centroid(g.geometry);
        return haversineDistance(props.circleLat, props.circleLon, center.geometry.coordinates[1], center.geometry.coordinates[0]) <= props.circleRadius;
    });
    const inCircleGminaCodes = new Set(inCircleGminas.map(g => g.properties.Code_clean));
    
    const inCircleLivestock = props.livestock.filter(l => inCircleGminaCodes.has(l.Code_clean));
    const inCircleCrops = props.crops.filter(c => inCircleGminaCodes.has(c.Code_clean));

    const inCircleSuppliers = props.suppliers.filter(s => haversineDistance(props.circleLat, props.circleLon, s.lat, s.lon) <= props.circleRadius);
    const inCirclePlants = props.plants.filter(p => haversineDistance(props.circleLat, props.circleLon, p.lat, p.lon) <= props.circleRadius);
    const inCircleProjects = props.projects.filter(p => haversineDistance(props.circleLat, props.circleLon, p.lat, p.lon) <= props.circleRadius);
    
    const totalCattle = inCircleLivestock.reduce((s, d) => s + d.cattle_total_all, 0);
    const totalPigs = inCircleLivestock.reduce((s, d) => s + d.pigs_total_all, 0);
    const totalPoultry = inCircleLivestock.reduce((s, d) => s + d.poultry_total_all, 0);
    const totalSownArea = inCircleCrops.reduce((s, d) => s + d.total_sown_area, 0);

    const cattleManurePotential = totalCattle * CATTLE_MANURE_FACTOR;
    const pigManurePotential = totalPigs * PIG_MANURE_FACTOR;
    const poultryManurePotential = totalPoultry * POULTRY_MANURE_FACTOR;

    const consumedCattleManure = inCirclePlants.flatMap(p => p.feedstock_consumption).filter(f => f.name === "Cattle Manure").reduce((s, f) => s + f.tonsPerYear, 0);
    const consumedPigManure = inCirclePlants.flatMap(p => p.feedstock_consumption).filter(f => f.name === "Pig Manure").reduce((s, f) => s + f.tonsPerYear, 0);
    const consumedPoultryManure = inCirclePlants.flatMap(p => p.feedstock_consumption).filter(f => f.name === "Poultry Manure").reduce((s, f) => s + f.tonsPerYear, 0);
    
    const stats = {
        gminas: inCircleGminas.length,
        suppliers: inCircleSuppliers.length,
        plants: inCirclePlants.length,
        projects: inCircleProjects.length,
        cattle: totalCattle,
        pigs: totalPigs,
        poultry: totalPoultry,
        sownArea: totalSownArea,
        netCattleManure: cattleManurePotential - consumedCattleManure,
        netPigManure: pigManurePotential - consumedPigManure,
        netPoultryManure: poultryManurePotential - consumedPoultryManure,
    };

    // FIX: Return inCircleGminaCodes from useMemo.
    return { inCircleGminas, inCircleLivestock, inCircleCrops, inCircleSuppliers, inCirclePlants, inCircleProjects, stats, inCircleGminaCodes };
  }, [props.circleLat, props.circleLon, props.circleRadius, props.gminas, props.livestock, props.crops, props.suppliers, props.plants, props.projects]);
  
    const tabs = ['Stats', 'Data Tables', 'Suppliers', 'Plants', 'Projects'];

    return (
        <div className="h-full flex flex-col bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-lg">
            <div className="flex border-b border-gray-200 dark:border-gray-700">
                {tabs.map(tab => (
                    <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 text-sm font-medium ${activeTab === tab ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}>
                        {tab}
                    </button>
                ))}
            </div>
            <div className="flex-grow overflow-y-auto">
                {activeTab === 'Stats' && <div className="p-4 grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="text-sm text-gray-500 dark:text-gray-400">Gminas in Circle</div>
                        <div className="text-2xl font-bold">{stats.gminas?.toLocaleString() || 0}</div>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="text-sm text-gray-500 dark:text-gray-400">Suppliers</div>
                        <div className="text-2xl font-bold">{stats.suppliers?.toLocaleString() || 0}</div>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="text-sm text-gray-500 dark:text-gray-400">Plants</div>
                        <div className="text-2xl font-bold">{stats.plants?.toLocaleString() || 0}</div>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="text-sm text-gray-500 dark:text-gray-400">Projects</div>
                        <div className="text-2xl font-bold">{stats.projects?.toLocaleString() || 0}</div>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="text-sm text-gray-500 dark:text-gray-400">Total Cattle</div>
                        <div className="text-2xl font-bold">{stats.cattle?.toLocaleString() || 0}</div>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="text-sm text-gray-500 dark:text-gray-400">Total Pigs</div>
                        <div className="text-2xl font-bold">{stats.pigs?.toLocaleString() || 0}</div>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="text-sm text-gray-500 dark:text-gray-400">Total Poultry</div>
                        <div className="text-2xl font-bold">{stats.poultry?.toLocaleString() || 0}</div>
                    </div>
                    <div className="p-3 bg-green-50 dark:bg-green-900/50 rounded-lg col-span-full">
                        <div className="text-sm text-green-600 dark:text-green-400">Net Cattle Manure (t/y)</div>
                        <div className="text-2xl font-bold text-green-800 dark:text-green-300">{stats.netCattleManure?.toLocaleString() || 0}</div>
                    </div>
                     <div className="p-3 bg-green-50 dark:bg-green-900/50 rounded-lg col-span-full">
                        <div className="text-sm text-green-600 dark:text-green-400">Net Pig Manure (t/y)</div>
                        <div className="text-2xl font-bold text-green-800 dark:text-green-300">{stats.netPigManure?.toLocaleString() || 0}</div>
                    </div>
                     <div className="p-3 bg-green-50 dark:bg-green-900/50 rounded-lg col-span-full">
                        <div className="text-sm text-green-600 dark:text-green-400">Net Poultry Manure (t/y)</div>
                        <div className="text-2xl font-bold text-green-800 dark:text-green-300">{stats.netPoultryManure?.toLocaleString() || 0}</div>
                    </div>
                </div>}
                
                {activeTab === 'Data Tables' && <div className="p-2">
                    <h3 className="text-lg font-semibold p-2">Suppliers in Circle ({inCircleSuppliers.length})</h3>
                    <div className="max-h-60 overflow-auto"><table className="w-full text-sm">...</table></div>
                    {/* Add tables for Plants, Projects etc. */}
                </div>}

                {activeTab === 'Suppliers' && <>
                    {/* FIX: Pass onAnalyze prop to satisfy required prop type. */}
                    <POIForm poiType="Supplier" onSave={props.upsertSupplier} onCancel={() => props.setPendingSupplier(null)} pendingPOI={props.pendingSupplier} onAnalyze={() => Promise.resolve('')} existingPOIs={props.suppliers}/>
                    <div className="p-4 border-t dark:border-gray-600">
                        <h3 className="text-lg font-semibold">All Suppliers ({props.suppliers.length})</h3>
                         <div className="max-h-60 overflow-auto mt-2">
                            {props.suppliers.map(s => <div key={s.id} className="flex justify-between items-center p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"><span>{s.name}</span><button onClick={() => props.deleteSupplier(s.id)} className="text-red-500">Delete</button></div>)}
                         </div>
                    </div>
                </>}
                 {activeTab === 'Plants' && <>
                    {/* FIX: Pass onAnalyze prop to satisfy required prop type. */}
                    <POIForm poiType="Plant" onSave={props.upsertPlant} onCancel={() => props.setPendingPlant(null)} pendingPOI={props.pendingPlant} onAnalyze={() => Promise.resolve('')} existingPOIs={props.plants}/>
                     <div className="p-4 border-t dark:border-gray-600">
                        <h3 className="text-lg font-semibold">All Plants ({props.plants.length})</h3>
                         <div className="max-h-60 overflow-auto mt-2">
                            {props.plants.map(p => <div key={p.id} className="flex justify-between items-center p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"><span>{p.name}</span><button onClick={() => props.deletePlant(p.id)} className="text-red-500">Delete</button></div>)}
                         </div>
                    </div>
                </>}
                 {activeTab === 'Projects' && <>
                    <POIForm 
                        poiType="Project" 
                        onSave={props.upsertProject}
                        onCancel={() => props.setPendingProject(null)}
                        pendingPOI={props.pendingProject} 
                        existingPOIs={props.projects}
                        // FIX: The `inCircleGminaCodes` variable is now in scope and can be used here.
                        onAnalyze={() => analyzeSiteSuitability(props.pendingProject.lat, props.pendingProject.lon, props.circleRadius, props.livestock.filter(l => inCircleGminaCodes.has(l.Code_clean)))}
                    />
                     <div className="p-4 border-t dark:border-gray-600">
                        <h3 className="text-lg font-semibold">All Projects ({props.projects.length})</h3>
                         <div className="max-h-60 overflow-auto mt-2">
                            {props.projects.map(p => <div key={p.id} className="flex justify-between items-center p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"><span>{p.name}</span><button onClick={() => props.deleteProject(p.id)} className="text-red-500">Delete</button></div>)}
                         </div>
                    </div>
                </>}
            </div>
        </div>
    );
};
