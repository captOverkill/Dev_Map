
import React, { useMemo } from 'react';
import { MapContainer, TileLayer, GeoJSON, Marker, Circle, Popup, useMapEvents } from 'react-leaflet';
import { LatLngExpression, divIcon } from 'leaflet';
import { GminaFeature, POI, ClickMode, ChoroplethLayer } from '../types';
import { getChoroplethColor } from '../utils/helpers';
import 'leaflet/dist/leaflet.css';

interface MapEventsProps {
  onClick: (latlng: { lat: number, lng: number }) => void;
}

const MapEvents: React.FC<MapEventsProps> = ({ onClick }) => {
  useMapEvents({
    click(e) {
      onClick(e.latlng);
    },
  });
  return null;
};

interface MapWrapperProps {
  center: LatLngExpression;
  zoom: number;
  circleCenter: [number, number];
  circleRadius: number;
  gminaBoundaries: GminaFeature[];
  pois: POI[];
  pendingPOI?: { lat: number, lon: number };
  clickMode: ClickMode;
  choroplethLayer: ChoroplethLayer;
  onMapClick: (latlng: { lat: number, lng: number }) => void;
  isDarkMode: boolean;
}

export const MapWrapper: React.FC<MapWrapperProps> = ({
  center, zoom, circleCenter, circleRadius, gminaBoundaries, pois, pendingPOI,
  clickMode, choroplethLayer, onMapClick, isDarkMode
}) => {

  const choroplethData = useMemo(() => {
    if (choroplethLayer === 'none' || gminaBoundaries.length === 0) return { min: 0, max: 0 };
    const values = gminaBoundaries
      .map(f => choroplethLayer === 'livestock' ? f.properties.total_livestock : f.properties.total_sown_area)
      .filter(v => v !== undefined && v > 0) as number[];
    if (values.length === 0) return { min: 0, max: 0 };
    return {
      min: Math.min(...values),
      max: Math.max(...values),
    };
  }, [gminaBoundaries, choroplethLayer]);

  const geoJsonStyle = (feature?: GminaFeature) => {
    if (!feature) return {};
    let fillColor = 'transparent';
    if (choroplethLayer !== 'none') {
      const value = choroplethLayer === 'livestock' 
        ? feature.properties.total_livestock || 0 
        : feature.properties.total_sown_area || 0;
      fillColor = getChoroplethColor(value, choroplethData.min, choroplethData.max, choroplethLayer);
    }

    return {
      fillColor: fillColor,
      weight: 0.5,
      opacity: 1,
      color: isDarkMode ? '#6b7280' : '#a1a1aa', // gray-500
      fillOpacity: 0.7,
    };
  };

  const getPoiIcon = (poi: POI) => {
    let iconClass = 'fa-solid fa-location-dot';
    let typeColor = poi.color;

    if ('cattle_total' in poi) { // Is Supplier
        iconClass = 'fa-solid fa-tractor';
    } else if ('product_electricity_gwh' in poi) { // Is Plant
        iconClass = 'fa-solid fa-industry';
    } else if ('capacity_gwh' in poi) { // Is Project
        iconClass = 'fa-solid fa-lightbulb';
    }
    
    return divIcon({
        html: `<i class="${iconClass}" style="color: ${typeColor}; font-size: 24px; text-shadow: 0 0 3px black;"></i>`,
        className: 'bg-transparent border-0',
        iconSize: [24, 24],
        iconAnchor: [12, 24],
    });
  };

  return (
    <div className="relative h-full w-full">
      <MapContainer center={center} zoom={zoom} style={{ height: '100%', width: '100%' }} preferCanvas={true}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url={isDarkMode 
               ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
               : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
          }
        />

        {gminaBoundaries && <GeoJSON data={gminaBoundaries as any} style={geoJsonStyle} />}

        {circleRadius > 0 && (
          <Circle center={circleCenter} radius={circleRadius * 1000} pathOptions={{ color: 'blue', fillColor: 'blue', fillOpacity: 0.1 }} />
        )}
        
        {pois.map(poi => (
            <Marker key={poi.id} position={[poi.lat, poi.lon]} icon={getPoiIcon(poi)}>
                <Popup>
                    <div className="font-sans">
                        <strong className="text-base">{poi.name}</strong><br/>
                        {('notes' in poi) && poi.notes && <p>Notes: {poi.notes}</p>}
                        <p className="text-xs text-gray-500">ID: {poi.id}</p>
                    </div>
                </Popup>
            </Marker>
        ))}

        {pendingPOI && (
           <Marker position={[pendingPOI.lat, pendingPOI.lon]} icon={divIcon({
               html: `<i class="fa-solid fa-map-pin fa-bounce" style="color: #f59e0b; font-size: 32px; text-shadow: 0 0 4px black;"></i>`,
               className: 'bg-transparent border-0',
               iconSize: [32, 32],
               iconAnchor: [16, 32],
           })}>
                <Popup>Adding new Point of Interest here.</Popup>
           </Marker>
        )}

        <MapEvents onClick={onMapClick} />
      </MapContainer>
       <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-white/80 dark:bg-black/70 text-black dark:text-white px-4 py-2 rounded-lg shadow-md z-[1000] pointer-events-none">
          <span className="font-bold">🖱️ Click Mode:</span> {clickMode}
       </div>
    </div>
  );
};
