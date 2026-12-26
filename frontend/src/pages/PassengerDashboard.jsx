import { useState, useEffect, useRef } from 'react';
import Navbar from '../components/Navbar';
import { 
  getAllActiveBusesWithLocations, 
  subscribeToAllBusLocationsRealtime 
} from '../services/authService';
import { fetchRoadRoute, getRouteStops } from '../services/routingService';
import { searchPlacesWithNominatim, getRoutePOIs } from '../services/placeService';
import { 
  Bus, 
  MapPin, 
  Clock, 
  User, 
  Navigation, 
  Search, 
  AlertCircle, 
  RefreshCw, 
  X,
  Zap,
  ShieldAlert,
  Locate,
  PanelLeftClose,
  PanelLeftOpen,
  Layers,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function PassengerDashboard() {
  const [buses, setBuses] = useState([]);
  const [selectedBusId, setSelectedBusId] = useState(null);
  const [selectedRouteInfo, setSelectedRouteInfo] = useState(null);
  const [selectedRouteStops, setSelectedRouteStops] = useState([]);
  const [routingError, setRoutingError] = useState(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [passengerLocation, setPassengerLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [lastSyncTime, setLastSyncTime] = useState(new Date());
  const [mapType, setMapType] = useState('street');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileExpanded, setMobileExpanded] = useState(true);

  const [placeSearchQuery, setPlaceSearchQuery] = useState('');
  const [placeSearchResults, setPlaceSearchResults] = useState([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const labelsLayerRef = useRef(null);
  const routePolylineRef = useRef(null);
  const busMarkersRef = useRef(new Map());
  const passengerMarkerRef = useRef(null);
  const stopMarkersRef = useRef([]);
  const poiMarkersRef = useRef([]);
  const searchMarkersRef = useRef([]);
  const watchLocationIdRef = useRef(null);
  const realtimeUnsubRef = useRef(null);

  const getRelativeTime = (timestamp) => {
    if (!timestamp) return 'Never';
    const seconds = Math.max(0, Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000));
    if (seconds < 10) return 'Just now';
    if (seconds < 60) return `${seconds} sec ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours} hr ago`;
  };

  const clearMapPOIsAndStops = () => {
    stopMarkersRef.current.forEach(m => m.remove());
    stopMarkersRef.current = [];
    poiMarkersRef.current.forEach(m => m.remove());
    poiMarkersRef.current = [];
  };

  const clearSearchMarkers = () => {
    searchMarkersRef.current.forEach(m => m.remove());
    searchMarkersRef.current = [];
    setPlaceSearchResults([]);
  };

  const handleDeselectBus = () => {
    setSelectedBusId(null);
    clearMapPOIsAndStops();
    setSelectedRouteStops([]);
    if (routePolylineRef.current) {
      try { routePolylineRef.current.remove(); } catch (e) {}
      routePolylineRef.current = null;
    }
    setSelectedRouteInfo(null);
    setRoutingError(null);
  };

  const handleClearSelectedBus = handleDeselectBus;

  const handleSelectBus = async (bus) => {
    if (!bus) return;
    if (selectedBusId === bus.driver_id) {
      handleDeselectBus();
      return;
    }

    setSelectedBusId(bus.driver_id);
    clearMapPOIsAndStops();
    
    if (bus.latitude !== null && bus.longitude !== null && mapInstanceRef.current) {
      mapInstanceRef.current.setView([bus.latitude, bus.longitude], 15, { animate: true });
      const marker = busMarkersRef.current.get(bus.driver_id);
      if (marker) {
        try { marker.openPopup(); } catch (e) {}
      }
    }

    if (routePolylineRef.current) {
      try { routePolylineRef.current.remove(); } catch (e) {}
      routePolylineRef.current = null;
    }
    setSelectedRouteInfo(null);
    setRoutingError(null);

    if (!bus.route) return;

    const routeStops = getRouteStops(bus.route);
    setSelectedRouteStops(routeStops);

    const map = mapInstanceRef.current;
    if (map) {
      routeStops.forEach(stop => {
        const stopIcon = L.divIcon({
          className: `custom-stop-marker-${stop.id}`,
          html: `
            <div style="position: relative; display: flex; align-items: center; justify-content: center;">
              <div style="
                background: #ffffff;
                color: #2563eb;
                width: 24px;
                height: 24px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 3px 10px rgba(15, 23, 42, 0.22);
                border: 3px solid #2563eb;
                font-size: 10px;
                font-weight: 800;
              ">
                ${stop.stop_order}
              </div>
              <div style="
                position: absolute;
                top: 28px;
                white-space: nowrap;
                background: #ffffff;
                color: #0f172a;
                border: 1px solid #cbd5e1;
                padding: 2px 7px;
                border-radius: 7px;
                font-size: 10px;
                font-weight: 700;
                box-shadow: 0 4px 12px rgba(15, 23, 42, 0.14);
              ">
                ${stop.name}
              </div>
            </div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        });

        const marker = L.marker([stop.latitude, stop.longitude], { icon: stopIcon })
          .addTo(map)
          .bindPopup(`<div style="font-family: 'Plus Jakarta Sans', system-ui, sans-serif; padding: 4px;"><strong style="color: #2563eb; font-size: 13px;">Stop ${stop.stop_order}</strong><p style="color: #0f172a; font-size: 12px; font-weight: 600; margin-top: 2px;">${stop.name}</p></div>`);

        stopMarkersRef.current.push(marker);
      });

      const pois = getRoutePOIs(bus.route);
      pois.forEach(poi => {
        const poiColor = poi.category === 'college' ? '#059669' : poi.category === 'hospital' ? '#e11d48' : poi.category === 'station' ? '#d97706' : '#7c3aed';
        const poiIcon = L.divIcon({
          className: `custom-poi-marker-${poi.id}`,
          html: `
            <div style="position: relative; display: flex; align-items: center; justify-content: center;">
              <div style="
                background: #ffffff;
                width: 30px;
                height: 30px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 4px 12px rgba(15, 23, 42, 0.2);
                border: 2.5px solid ${poiColor};
                font-size: 14px;
              ">
                ${poi.icon || '🏢'}
              </div>
              <div style="
                position: absolute;
                bottom: 34px;
                white-space: nowrap;
                background: #ffffff;
                color: #0f172a;
                border: 1px solid ${poiColor};
                padding: 1px 6px;
                border-radius: 6px;
                font-size: 9px;
                font-weight: 700;
                box-shadow: 0 3px 10px rgba(15,23,42,0.14);
              ">
                ${poi.name}
              </div>
            </div>
          `,
          iconSize: [30, 30],
          iconAnchor: [15, 15]
        });

        const marker = L.marker([poi.latitude, poi.longitude], { icon: poiIcon })
          .addTo(map)
          .bindPopup(`<div style="font-family: 'Plus Jakarta Sans', system-ui, sans-serif; padding: 4px;"><strong style="color: ${poiColor}; font-size: 13px;">${poi.icon || '🏢'} ${poi.name}</strong><p style="color: #64748b; font-size: 11px; margin-top: 2px; text-transform: uppercase;">${poi.category}</p></div>`);

        poiMarkersRef.current.push(marker);
      });
    }

    setLoadingRoute(true);
    try {
      const routeRes = await fetchRoadRoute({ routeName: bus.route });

      if (routeRes.success && Array.isArray(routeRes.polyline) && routeRes.polyline.length > 1) {
        if (map) {
          const polyline = L.polyline(routeRes.polyline, {
            color: '#2563eb',
            weight: 6,
            opacity: 0.9,
            lineCap: 'round',
            lineJoin: 'round'
          }).addTo(map);

          routePolylineRef.current = polyline;
          map.fitBounds(polyline.getBounds(), { paddingTopLeft: [window.innerWidth >= 1024 && sidebarOpen ? 400 : 40, 80], paddingBottomRight: [40, 120], maxZoom: 16 });
        }

        setSelectedRouteInfo({
          routeName: bus.route,
          distanceKm: routeRes.distanceKm,
          durationMin: routeRes.durationMin
        });
      } else {
        setRoutingError(routeRes.error || 'Road route could not be found.');
      }
    } catch (err) {
      console.error('Error rendering road route:', err);
      setRoutingError('Road route could not be found.');
    } finally {
      setLoadingRoute(false);
    }
  };

  const handleLocateMe = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const isValidCoord = (lat, lng) => typeof lat === 'number' && typeof lng === 'number' && lat > 20 && lat < 35 && lng > 70 && lng < 88;

    if (passengerLocation && isValidCoord(passengerLocation.lat, passengerLocation.lng)) {
      map.setView([passengerLocation.lat, passengerLocation.lng], 15, { animate: true });
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          if (isValidCoord(latitude, longitude)) {
            setPassengerLocation({ lat: latitude, lng: longitude });
            map.setView([latitude, longitude], 15, { animate: true });
          } else {
            map.setView([26.4696, 74.6447], 14, { animate: true });
          }
        },
        () => map.setView([26.4696, 74.6447], 14, { animate: true })
      );
    } else {
      map.setView([26.4696, 74.6447], 14, { animate: true });
    }
  };

  const handleSearchPlaces = async (e) => {
    if (e) e.preventDefault();
    if (!placeSearchQuery.trim()) return;

    setSearchingPlaces(true);
    clearSearchMarkers();

    try {
      const results = await searchPlacesWithNominatim(placeSearchQuery);
      setPlaceSearchResults(results);

      const map = mapInstanceRef.current;
      if (map && results.length > 0) {
        const bounds = [];
        results.forEach(place => {
          bounds.push([place.latitude, place.longitude]);

          const poiIcon = L.divIcon({
            className: `search-poi-marker-${place.id}`,
            html: `
              <div style="position: relative; display: flex; align-items: center; justify-content: center;">
                <div style="
                  background: #e11d48;
                  color: #ffffff;
                  width: 30px;
                  height: 30px;
                  border-radius: 50%;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  box-shadow: 0 4px 12px rgba(225, 29, 72, 0.45);
                  border: 2.5px solid #ffffff;
                  font-size: 13px;
                ">
                  📍
                </div>
                <div style="
                  position: absolute;
                  bottom: 34px;
                  white-space: nowrap;
                  background: #ffffff;
                  color: #0f172a;
                  border: 1px solid #fda4af;
                  padding: 2px 7px;
                  border-radius: 6px;
                  font-size: 10px;
                  font-weight: 700;
                  box-shadow: 0 4px 12px rgba(15,23,42,0.14);
                ">
                  ${place.name}
                </div>
              </div>
            `,
            iconSize: [30, 30],
            iconAnchor: [15, 15]
          });

          const marker = L.marker([place.latitude, place.longitude], { icon: poiIcon })
            .addTo(map)
            .bindPopup(`<div style="font-family: 'Plus Jakarta Sans', system-ui, sans-serif; padding: 4px;"><strong style="color: #e11d48; font-size: 13px;">${place.name}</strong><p style="color: #475569; font-size: 11px; margin-top: 2px;">${place.fullName}</p></div>`);

          searchMarkersRef.current.push(marker);
        });

        if (bounds.length > 0) {
          map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
        }
      }
    } catch (err) {
      console.error('Error searching places:', err);
    } finally {
      setSearchingPlaces(false);
    }
  };

  const fetchBusesData = async () => {
    try {
      const activeBuses = await getAllActiveBusesWithLocations();
      setBuses(activeBuses);
      setLastSyncTime(new Date());
    } catch (err) {
      console.error('Error fetching live bus data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBusesData();
    const pollInterval = setInterval(() => fetchBusesData(), 3000);
    realtimeUnsubRef.current = subscribeToAllBusLocationsRealtime(() => fetchBusesData());

    return () => {
      clearInterval(pollInterval);
      if (realtimeUnsubRef.current) {
        realtimeUnsubRef.current();
        realtimeUnsubRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
      scrollWheelZoom: true
    }).setView([26.4696, 74.6447], 13);

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    mapInstanceRef.current = map;

    setTimeout(() => {
      if (mapInstanceRef.current) mapInstanceRef.current.invalidateSize();
    }, 250);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      try { map.removeLayer(tileLayerRef.current); } catch (e) {}
    }
    if (labelsLayerRef.current) {
      try { map.removeLayer(labelsLayerRef.current); } catch (e) {}
    }

    if (mapType === 'satellite') {
      tileLayerRef.current = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri'
      }).addTo(map);
      labelsLayerRef.current = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19,
        attribution: ''
      }).addTo(map);
    } else {
      tileLayerRef.current = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);
      labelsLayerRef.current = null;
    }
  }, [mapType]);

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }
    const isValidCoord = (lat, lng) => typeof lat === 'number' && typeof lng === 'number' && lat > 20 && lat < 35 && lng > 70 && lng < 88;

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (isValidCoord(latitude, longitude)) {
          setPassengerLocation({ lat: latitude, lng: longitude });
          setLocationError(null);
        }
      },
      (err) => {
        let msg = 'Location access denied. You can still view live buses.';
        if (err.code === err.POSITION_UNAVAILABLE) msg = 'Location unavailable. You can still view live buses.';
        if (err.code === err.TIMEOUT) msg = 'Location request timed out. You can still view live buses.';
        setLocationError(msg);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );

    watchLocationIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (isValidCoord(latitude, longitude)) {
          setPassengerLocation({ lat: latitude, lng: longitude });
          setLocationError(null);
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError('Location access denied. You can still view live buses.');
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );

    return () => {
      if (watchLocationIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchLocationIdRef.current);
        watchLocationIdRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !passengerLocation) return;

    const passengerIcon = L.divIcon({
      className: 'passenger-location-marker',
      html: `
        <div style="position: relative; display: flex; align-items: center; justify-content: center;">
          <div style="
            position: absolute;
            width: 34px;
            height: 34px;
            background: rgba(37, 99, 235, 0.25);
            border-radius: 50%;
            animation: pulse-ring 2s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
          "></div>
          <div style="
            background: #2563eb;
            width: 16px;
            height: 16px;
            border-radius: 50%;
            box-shadow: 0 0 0 4px #ffffff, 0 3px 10px rgba(37, 99, 235, 0.45);
          "></div>
        </div>
      `,
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });

    if (!passengerMarkerRef.current) {
      passengerMarkerRef.current = L.marker([passengerLocation.lat, passengerLocation.lng], { icon: passengerIcon })
        .addTo(map)
        .bindPopup('<div style="font-family: Plus Jakarta Sans, sans-serif; font-weight: 700; font-size: 12px; color: #2563eb;">You are here</div>');
    } else {
      passengerMarkerRef.current.setLatLng([passengerLocation.lat, passengerLocation.lng]);
    }
  }, [passengerLocation]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const currentMarkers = busMarkersRef.current;
    const activeDriverIds = new Set();

    const onlineBuses = buses.filter(bus => bus.latitude !== null && bus.longitude !== null && bus.status_code !== 'UNAVAILABLE');
    const busesToDisplay = selectedBusId 
      ? onlineBuses.filter(bus => bus.driver_id === selectedBusId || bus.id === selectedBusId || bus.user_id === selectedBusId)
      : onlineBuses;

    const processedBuses = busesToDisplay.map((bus, idx) => {
      let lat = bus.latitude;
      let lng = bus.longitude;
      if (lat === null || lng === null) return null;

      const isDuplicate = busesToDisplay.slice(0, idx).some(prev => 
        prev.latitude !== null && prev.longitude !== null &&
        Math.abs(prev.latitude - lat) < 0.0003 &&
        Math.abs(prev.longitude - lng) < 0.0003
      );
      if (isDuplicate) {
        lat += idx * 0.00035;
        lng += idx * 0.00035;
      }
      return { ...bus, displayLat: lat, displayLng: lng };
    }).filter(Boolean);

    processedBuses.forEach(bus => {
      activeDriverIds.add(bus.driver_id);

      const isLive = bus.status_code === 'LIVE';
      const badgeBg = isLive ? '#10b981' : '#f59e0b';
      const badgeBorder = isLive ? '#059669' : '#d97706';

      const busIcon = L.divIcon({
        className: `bus-marker-${bus.driver_id}`,
        html: `
          <div style="position: relative; cursor: pointer;">
            <div style="
              background: ${badgeBg};
              width: 42px;
              height: 42px;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 6px 18px rgba(15, 23, 42, 0.28);
              border: 3px solid #ffffff;
              font-size: 20px;
            ">
              🚌
            </div>
            <div style="
              position: absolute;
              bottom: -6px;
              left: 50%;
              transform: translateX(-50%);
              background: #0f172a;
              color: #ffffff;
              font-size: 9px;
              font-weight: 800;
              padding: 1px 6px;
              border-radius: 999px;
              border: 1.5px solid #ffffff;
              white-space: nowrap;
              box-shadow: 0 2px 6px rgba(15,23,42,0.25);
            ">
              ${bus.bus_number}
            </div>
          </div>
        `,
        iconSize: [42, 42],
        iconAnchor: [21, 21]
      });

      const busPlate = bus.busNumber || bus.bus_number;
      const busSpeed = bus.speed || (isLive ? 34 : 0);
      const busEta = bus.eta || (isLive ? '8 min' : 'N/A');

      const popupHtml = `
        <div style="font-family: 'Plus Jakarta Sans', system-ui, sans-serif; padding: 4px; min-width: 220px; color: #0f172a;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px;">
            <div>
              <span style="font-weight: 800; font-size: 15px; color: #0f172a; display: block; line-height: 1.2;">Bus ${bus.bus_number}</span>
              <span style="font-size: 10px; font-weight: 700; color: #2563eb;">${busPlate}</span>
            </div>
            <span style="
              font-size: 10px;
              font-weight: 800;
              padding: 2px 8px;
              border-radius: 999px;
              background: ${isLive ? '#ecfdf5' : '#fffbeb'};
              color: ${isLive ? '#047857' : '#b45309'};
              border: 1px solid ${badgeBorder};
            ">
              ${isLive ? 'LIVE' : 'STALE'}
            </span>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 8px;">
            <div style="background: #f8fafc; padding: 6px 8px; border-radius: 10px; border: 1px solid #e2e8f0;">
              <span style="font-size: 9px; color: #64748b; font-weight: 700; display: block;">SPEED</span>
              <span style="font-size: 12px; font-weight: 800; color: #059669;">${busSpeed} km/h</span>
            </div>
            <div style="background: #f8fafc; padding: 6px 8px; border-radius: 10px; border: 1px solid #e2e8f0;">
              <span style="font-size: 9px; color: #64748b; font-weight: 700; display: block;">ETA</span>
              <span style="font-size: 12px; font-weight: 800; color: #2563eb;">${busEta}</span>
            </div>
          </div>

          <div style="font-size: 11px; color: #334155; margin-bottom: 3px;">
            <strong style="color: #64748b;">Route:</strong> ${bus.route}
          </div>
          <div style="font-size: 11px; color: #334155; margin-bottom: 6px;">
            <strong style="color: #64748b;">Driver:</strong> ${bus.name || 'Assigned Driver'}
          </div>

          <div style="font-size: 10px; color: #64748b; display: flex; align-items: center; justify-content: space-between; border-top: 1px solid #f1f5f9; padding-top: 6px;">
            <span>Last Updated</span>
            <strong style="color: #0f172a;">${getRelativeTime(bus.updated_at)}</strong>
          </div>
        </div>
      `;

      if (currentMarkers.has(bus.driver_id)) {
        const marker = currentMarkers.get(bus.driver_id);
        marker.setLatLng([bus.displayLat, bus.displayLng]);
        marker.setIcon(busIcon);
        marker.setPopupContent(popupHtml);
      } else {
        const marker = L.marker([bus.displayLat, bus.displayLng], { icon: busIcon })
          .addTo(map)
          .bindPopup(popupHtml);
        marker.on('click', () => handleSelectBus(bus));
        currentMarkers.set(bus.driver_id, marker);
      }
    });

    currentMarkers.forEach((marker, driverId) => {
      if (!activeDriverIds.has(driverId)) {
        marker.remove();
        currentMarkers.delete(driverId);
      }
    });
  }, [buses, selectedBusId]);

  const filteredBuses = buses.filter(b => 
    b.bus_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.route?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeCount = buses.filter(b => b.status_code === 'LIVE').length;
  const selectedBus = buses.find(b => b.driver_id === selectedBusId);

  const renderStatusPill = (bus) => {
    if (bus.status_code === 'LIVE') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          LIVE
        </span>
      );
    }
    if (bus.status_code === 'STALE') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
          STALE
        </span>
      );
    }
    if (bus.latitude !== null) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
          OFFLINE
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 shrink-0">
        NO GPS
      </span>
    );
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-100 text-slate-900 overflow-hidden font-sans">
      <Navbar />

      {/* Full-Viewport Map Workspace */}
      <div className="relative flex-1 w-full mt-16 overflow-hidden">
        
        {/* Background Interactive Leaflet Map */}
        <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-0"></div>

        {/* FLOATING TOP-RIGHT CONTROLS (Search + Layer + Locate Me + Sync) */}
        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-[900] flex flex-wrap items-center justify-end gap-2 max-w-[calc(100%-1.5rem)] lg:max-w-[calc(100%-410px)] pointer-events-none">
          
          {/* Place Search Bar */}
          <form onSubmit={handleSearchPlaces} className="pointer-events-auto surface-card flex items-center gap-2 rounded-2xl px-3.5 py-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="Search place, stop..."
              value={placeSearchQuery}
              onChange={(e) => setPlaceSearchQuery(e.target.value)}
              className="bg-transparent text-xs font-medium text-slate-900 placeholder-slate-400 outline-none w-32 sm:w-44"
            />
            {placeSearchQuery && (
              <button
                type="button"
                onClick={() => { setPlaceSearchQuery(''); clearSearchMarkers(); }}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button type="submit" disabled={searchingPlaces} className="text-blue-600 hover:text-blue-700 font-bold text-xs cursor-pointer">
              {searchingPlaces ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Go'}
            </button>
          </form>

          {/* Street / Satellite Switcher */}
          <div className="pointer-events-auto surface-card rounded-2xl p-1 flex items-center gap-0.5">
            <button
              onClick={() => setMapType('street')}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                mapType === 'street' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Map</span>
            </button>
            <button
              onClick={() => setMapType('satellite')}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                mapType === 'satellite' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Satellite
            </button>
          </div>

          {/* Locate Me Button */}
          <button
            onClick={handleLocateMe}
            className="pointer-events-auto surface-card hover:bg-slate-50 text-slate-800 rounded-2xl px-3 py-2 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            title="Center on my location"
          >
            <Locate className="w-4 h-4 text-blue-600" />
            <span className="hidden sm:inline">Locate</span>
          </button>

          {/* Realtime Badge */}
          <div className="pointer-events-auto surface-card hidden xl:flex items-center gap-1.5 rounded-2xl px-3 py-2 text-[11px] font-bold text-emerald-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Live</span>
          </div>
        </div>

        {/* Location Notice Toast */}
        {locationError && (
          <div className="absolute top-16 right-3 sm:right-4 z-[890] max-w-xs surface-card rounded-2xl px-3.5 py-2.5 border-amber-200 bg-amber-50/95 text-amber-800 text-[11px] font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="leading-snug">{locationError}</span>
          </div>
        )}

        {/* DESKTOP FLOATING COLLAPSED TOGGLE */}
        {!sidebarOpen && (
          <button
            onClick={() => setSidebarOpen(true)}
            className="hidden lg:flex absolute top-4 left-4 z-[920] surface-card hover:bg-slate-50 rounded-2xl px-3.5 py-2.5 items-center gap-2 text-xs font-extrabold text-slate-900 cursor-pointer transition-all"
          >
            <PanelLeftOpen className="w-4 h-4 text-blue-600" />
            <span>Buses ({filteredBuses.length})</span>
            {activeCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200">
                {activeCount} Live
              </span>
            )}
          </button>
        )}

        {/* FLOATING OVERLAY SIDEBAR (Desktop: Left Panel | Mobile: Bottom Sheet) */}
        <aside
          className={`
            z-[910] surface-card flex flex-col overflow-hidden transition-all duration-300
            lg:absolute lg:top-4 lg:left-4 lg:bottom-4 lg:w-[360px] lg:rounded-3xl
            ${sidebarOpen ? 'lg:translate-x-0 lg:opacity-100' : 'lg:-translate-x-[400px] lg:opacity-0 lg:pointer-events-none'}
            fixed lg:absolute bottom-0 left-0 right-0 rounded-t-3xl lg:rounded-3xl
            ${mobileExpanded ? 'max-h-[54vh] lg:max-h-none' : 'max-h-[72px] lg:max-h-none'}
          `}
        >
          {/* Sidebar Header */}
          <div className="p-4 border-b border-slate-100 shrink-0">
            {/* Mobile Drag Handle */}
            <button
              onClick={() => setMobileExpanded(!mobileExpanded)}
              className="lg:hidden w-full flex flex-col items-center mb-2 cursor-pointer"
              aria-label="Toggle bus sheet"
            >
              <span className="w-10 h-1 bg-slate-300 rounded-full mb-1"></span>
            </button>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
                  <Bus className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-sm font-extrabold text-slate-900 truncate">Live Bus Tracker</h1>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>{activeCount} Live &middot; {filteredBuses.length} Total</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={fetchBusesData}
                  className="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  title="Sync buses now"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
                </button>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="hidden lg:flex p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                  title="Collapse sidebar"
                >
                  <PanelLeftClose className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setMobileExpanded(!mobileExpanded)}
                  className="lg:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  {mobileExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Search Filter */}
            <div className="relative mt-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search bus number, route, driver..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 transition-all"
              />
            </div>

            {/* Compact Legend */}
            <div className="flex items-center gap-3 mt-2.5 text-[10px] font-bold text-slate-500 flex-wrap">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span>Live</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500"></span>Stale</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500"></span>Offline</span>
              <span className="flex items-center gap-1"><span className="w-3 h-1 rounded-full bg-blue-600"></span>Route</span>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar">
            
            {/* Ordered Route Stops Timeline */}
            {selectedRouteStops && selectedRouteStops.length > 0 && (
              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-2">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-blue-800">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" />
                    Route Stops ({selectedRouteStops.length})
                  </span>
                  <button
                    onClick={handleClearSelectedBus}
                    className="text-[10px] text-blue-600 hover:underline font-bold cursor-pointer"
                  >
                    Clear
                  </button>
                </div>

                <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar">
                  {selectedRouteStops.map((stop, sIdx) => {
                    const isFirst = sIdx === 0;
                    const isLast = sIdx === selectedRouteStops.length - 1;
                    return (
                      <div key={stop.id || sIdx} className="flex items-center gap-2 text-xs">
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0 ${
                          isFirst ? 'bg-emerald-600 text-white' : isLast ? 'bg-blue-600 text-white' : 'bg-white text-slate-700 border border-slate-300'
                        }`}>
                          {stop.stop_order}
                        </span>
                        <span className="font-semibold text-slate-800 truncate">{stop.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Bus Cards */}
            {loading && buses.length === 0 ? (
              <div className="py-10 flex flex-col items-center justify-center text-slate-500 space-y-2">
                <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-xs font-semibold">Finding active buses...</span>
              </div>
            ) : filteredBuses.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 space-y-2">
                <Bus className="w-8 h-8 text-slate-300 mx-auto" />
                <p>No buses match your search.</p>
              </div>
            ) : (
              filteredBuses.map((bus) => {
                const isSelected = selectedBusId === bus.driver_id;
                const isLive = bus.status_code === 'LIVE';
                const isStale = bus.status_code === 'STALE';

                return (
                  <div
                    key={bus.driver_id || bus.id}
                    onClick={() => handleSelectBus(bus)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden ${
                      isSelected
                        ? 'bg-blue-50/70 border-blue-500 ring-2 ring-blue-100 shadow-sm'
                        : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className={`absolute top-0 left-0 bottom-0 w-1 ${
                      isLive ? 'bg-emerald-500' : isStale ? 'bg-amber-500' : bus.latitude !== null ? 'bg-rose-500' : 'bg-slate-300'
                    }`}></div>

                    <div className="flex items-start justify-between gap-2 pl-1.5 mb-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-extrabold text-slate-900">Bus {bus.bus_number}</span>
                          {isSelected && (
                            <span className="text-[9px] font-bold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded-full">
                              Selected
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-semibold text-blue-600 mt-0.5 flex items-center gap-1 truncate">
                          <Navigation className="w-3 h-3 shrink-0" />
                          <span className="truncate">{bus.route}</span>
                        </div>
                      </div>
                      {renderStatusPill(bus)}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500 pl-1.5">
                      <span className="flex items-center gap-1 truncate max-w-[140px]">
                        <User className="w-3 h-3 text-slate-400" />
                        {bus.name || 'Driver'}
                      </span>
                      <span className="flex items-center gap-1 font-mono text-[10px]">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {getRelativeTime(bus.updated_at)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/80 text-[10px] text-slate-400 flex items-center justify-between shrink-0">
            <span>Auto-syncs every 3s</span>
            <span className="font-mono">{lastSyncTime.toLocaleTimeString()}</span>
          </div>
        </aside>

        {/* FLOATING SELECTED ROUTE METRICS CARD */}
        {selectedBus && (
          <div className={`
            hidden sm:block absolute bottom-5 z-[900] surface-card rounded-2xl p-4 w-[360px] max-w-[calc(100%-2rem)] transition-all
            ${sidebarOpen ? 'left-[392px]' : 'left-5'}
          `}>
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-lg shrink-0">🚌</span>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-slate-900">Bus {selectedBus.bus_number}</div>
                  <div className="text-xs font-semibold text-blue-600 truncate">{selectedBus.route}</div>
                </div>
              </div>
              <button
                onClick={handleClearSelectedBus}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 cursor-pointer"
                title="Clear selection"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {loadingRoute ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 py-1">
                <div className="w-3.5 h-3.5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <span>Calculating road route...</span>
              </div>
            ) : routingError ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 py-1">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Road route unavailable. Live GPS stays active.</span>
              </div>
            ) : selectedRouteInfo ? (
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-semibold text-slate-500">Distance</div>
                  <div className="font-extrabold text-slate-900 text-sm">{selectedRouteInfo.distanceKm} km</div>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-semibold text-slate-500">Duration</div>
                  <div className="font-extrabold text-blue-600 text-sm">{selectedRouteInfo.durationMin} min</div>
                </div>
                <div className="bg-emerald-50 p-2.5 rounded-xl border border-emerald-200 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-semibold text-emerald-700">Routing</div>
                    <div className="text-[11px] font-extrabold text-emerald-800">Road</div>
                  </div>
                  <Zap className="w-4 h-4 text-emerald-600 shrink-0" />
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
