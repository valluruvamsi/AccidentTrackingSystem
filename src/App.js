import React, { useEffect, useState } from "react";
import axios from "axios";
import { MapContainer, TileLayer, Marker, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { CircularProgressbar, buildStyles } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import { motion } from "framer-motion";
import { FaEnvelope, FaPhoneAlt } from "react-icons/fa";

// Fix Leaflet marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

const MapPositionHandler = ({ position }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(position);
  }, [position, map]);
  return null;
};

function App() {
  const [speed, setSpeed] = useState(0);
  const [hasAccident, setHasAccident] = useState(false);
  const [position, setPosition] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const key = process.env.REACT_APP_ADAFRUIT_IO_KEY || "aio_DAiL85G4Fy9zXbVjFJ6p47dEkxx0";
      const username = "udhay6057";

      const speedRes = await axios.get(
        `https://io.adafruit.com/api/v2/${username}/feeds/speed/data/last`,
        { headers: { "X-AIO-Key": key } }
      );
      setSpeed(parseFloat(speedRes.data.value));

      const accidentRes = await axios.get(
        `https://io.adafruit.com/api/v2/${username}/feeds/accident/data/last`,
        { headers: { "X-AIO-Key": key } }
      );
      setHasAccident(accidentRes.data.value === "1");

      const gpsRes = await axios.get(
        `https://io.adafruit.com/api/v2/${username}/feeds/gps/data/last`,
        { headers: { "X-AIO-Key": key } }
      );
      if (gpsRes.data && gpsRes.data.location) {
        const { lat, lon } = gpsRes.data.location;
        setPosition({ lat: parseFloat(lat), lng: parseFloat(lon) });
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const mapCenter = position || { lat: 17.385044, lng: 78.486671 };

  return (
    <div className="bg-[#0f172a] text-white min-h-screen font-sans flex flex-col">
      <motion.div
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-4xl font-bold text-center py-6 text-cyan-400 tracking-wide"
      >
        Accident Tracking System
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.3 }}
        className="flex flex-col md:flex-row gap-6 p-6"
      >
        {/* Left Column */}
        <motion.div
          className="w-full md:w-1/3 flex flex-col gap-6"
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
        >
          {/* Speed */}
          <motion.div className="bg-[#1e293b] rounded-2xl p-6 shadow-lg flex flex-col items-center">
            <div className="text-sm text-slate-400 mb-2">Current Speed</div>
            <div className="w-32 h-32">
              <CircularProgressbar
                value={speed}
                maxValue={120}
                text={`${speed.toFixed(1)} km/h`}
                styles={buildStyles({
                  pathColor: "#38bdf8",
                  textColor: "#ffffff",
                  trailColor: "#334155",
                  textSize: "14px",
                })}
              />
            </div>
          </motion.div>

          {/* Accident Status */}
          <motion.div className="bg-[#1e293b] rounded-2xl p-5 shadow-lg">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-slate-400">Accident Status</span>
              <span
                className={`text-sm font-semibold px-3 py-1 rounded-full ${
                  hasAccident ? "bg-red-500" : "bg-green-600"
                }`}
              >
                {hasAccident ? "Detected" : "No Accident Detected"}
              </span>
            </div>
            {position && (
              <div className="text-xs text-slate-300">
                Coordinates:
                <div className="font-mono">
                  {position.lat.toFixed(6)}, {position.lng.toFixed(6)}
                </div>
              </div>
            )}
          </motion.div>

          {/* Vehicle Info */}
          <motion.div className="bg-[#1e293b] rounded-2xl p-5 shadow-lg space-y-1 text-sm text-slate-300">
            <div><span className="text-slate-400">Driver:</span> Purna</div>
            <div><span className="text-slate-400">Vehicle:</span> Bus</div>
            <div><span className="text-slate-400">Age:</span> 29</div>
            <div><span className="text-slate-400">Mobile:</span> 9989892339</div>
          </motion.div>
        </motion.div>

        {/* Right Column - Map */}
        <motion.div
          className="w-full md:w-2/3"
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.7 }}
        >
          <div className="bg-[#1e293b] rounded-2xl overflow-hidden shadow-lg h-[500px]">
            {loading ? (
              <div className="flex justify-center items-center h-full animate-pulse">
                <div className="text-white text-xl">Loading...</div>
              </div>
            ) : (
              <MapContainer
                center={[mapCenter.lat, mapCenter.lng]}
                zoom={15}
                style={{ height: "100%", width: "100%" }}
              >
                <TileLayer
                  attribution='&copy; OpenStreetMap contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {position && <Marker position={[position.lat, position.lng]} />}
                {position && <MapPositionHandler position={position} />}
              </MapContainer>
            )}
          </div>
        </motion.div>
      </motion.div>

      {/* Footer Buttons */}
      <motion.div
        className="flex justify-center gap-6 py-6"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 1 }}
      >
        <a
          href="mailto:udhay6057@gmail.com"
          className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 transition px-4 py-2 rounded-xl text-sm font-medium"
        >
          <FaEnvelope /> Mail Us
        </a>
        <a
          href="tel:9989097644"
          className="flex items-center gap-2 bg-green-600 hover:bg-green-500 transition px-4 py-2 rounded-xl text-sm font-medium"
        >
          <FaPhoneAlt /> Call Us
        </a>
      </motion.div>
    </div>
  );
}

export default App;
