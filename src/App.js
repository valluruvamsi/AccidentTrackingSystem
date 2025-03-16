import { useState, useEffect } from 'react';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './App.css';
import L from 'leaflet';

// Fix for default marker icons in Leaflet with React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Component to handle map position updates
function MapPositionHandler({ position }) {
  const map = useMap();
  
  useEffect(() => {
    if (position) {
      map.setView([position.lat, position.lng], map.getZoom());
    }
  }, [position, map]);
  
  return null;
}

function App() {
  const [speed, setSpeed] = useState(0);
  const [hasAccident, setHasAccident] = useState(false);
  const [position, setPosition] = useState(null);
  const [mapInitialized, setMapInitialized] = useState(false);

  // Function to fetch data from API
  const fetchData = async () => {
    try {
      const key = process.env.REACT_APP_ADAFRUIT_IO_KEY;
      const username = "udhay6057";
      
      if (!key) {
        console.error("Adafruit IO Key is not set!");
        return;
      }

      // Fetch speed data
      const speedRes = await axios.get(
        `https://io.adafruit.com/api/v2/${username}/feeds/speed/data/last`,
        { headers: { 'X-AIO-Key': key } }
      );
      setSpeed(speedRes.data.value);

      // Fetch accident data
      const accidentRes = await axios.get(
        `https://io.adafruit.com/api/v2/${username}/feeds/accident/data/last`,
        { headers: { 'X-AIO-Key': key } }
      );
      setHasAccident(accidentRes.data.value === "1");

      // Fetch GPS data
      const gpsRes = await axios.get(
        `https://io.adafruit.com/api/v2/${username}/feeds/gps/data/last`,
        { headers: { 'X-AIO-Key': key } }
      );
      
      console.log("GPS data received:", gpsRes.data);
      
      // Extract location from the nested structure
      if (gpsRes.data && gpsRes.data.location) {
        const { lat, lon } = gpsRes.data.location;
        
        const parsedLat = parseFloat(lat);
        const parsedLng = parseFloat(lon);
        
        console.log("Parsed coordinates:", parsedLat, parsedLng);
        
        if(!isNaN(parsedLat) && !isNaN(parsedLng)) {
          setPosition({ lat: parsedLat, lng: parsedLng });
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchData();
    
    // Set up polling interval
    const interval = setInterval(fetchData, 5000);
    
    // Clean up on component unmount
    return () => clearInterval(interval);
  }, []);

  // Only render the map when we have initial position data
  const renderMap = () => {
    if (!position && !mapInitialized) {
      return <div className="text-center p-4">Loading map data...</div>;
    }
    
    // Use the first position we get or a default if we still don't have data
    const initialPosition = position || { lat: 0, lng: 0 };
    
    return (
      <MapContainer 
        center={[initialPosition.lat, initialPosition.lng]} 
        zoom={15} 
        style={{ height: "100%", width: "100%" }}
        zoomControl={false}
        whenCreated={() => setMapInitialized(true)}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {position && <Marker position={[position.lat, position.lng]} />}
        {position && <MapPositionHandler position={position} />}
      </MapContainer>
    );
  };

  return (
    <div className="bg-black text-white h-screen flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center p-4">
        <div className="text-lg">udhay6057 / Dashboards / Tracking System</div>
        <div className="text-white">
          <i className="fas fa-cog"></i>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-grow min-h-0">
        {/* Left Panel */}
        <div className="w-1/3 p-4 flex flex-col gap-4">
          <div className="bg-black border border-gray-700 p-4">
            <div className="text-sm mb-2">SPEED</div>
            <div className="flex justify-center items-center">
              <div className="text-6xl">{speed}</div>
              <div className="text-2xl ml-2">km/h</div>
            </div>
          </div>

          <div className="bg-black border border-gray-700 p-4">
            <div className="flex items-center">
              <div className={`w-4 h-4 rounded-full mr-2 ${hasAccident ? 'bg-red-600' : 'bg-green-600'}`}></div>
              <div className="text-sm">ACCIDENT</div>
            </div>
            {position && (
              <div className="mt-4 text-xs">
                Current Location: {position.lat.toFixed(6)}, {position.lng.toFixed(6)}
              </div>
            )}
          </div>
        </div>

        {/* Map Section */}
        <div className="w-2/3 p-4">
          <div className="bg-black border border-gray-700 h-full relative">
            {renderMap()}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;