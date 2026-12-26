import { API_HOST } from './api';

// Client-side in-memory route cache: key -> { polyline, distanceKm, durationMin, routeName }
const clientRouteCache = new Map();

/**
 * Precise Registry of Ajmer locations matched directly from user's map telemetry
 * Format: [latitude, longitude]
 */
export const KNOWN_LOCATIONS = {
  'geca': [26.4508, 74.7038], // Govt Engineering College Ajmer (Badlya, NH48/NH448)
  'college': [26.4508, 74.7038],
  'engineering college': [26.4508, 74.7038],
  'gweca': [26.3985, 74.6390], // Govt Women Engineering College Ajmer (Makhupura / Nasirabad Rd)
  'women college': [26.3985, 74.6390],
  'bus stand': [26.4696, 74.6447], // Ajmer Central Bus Stand
  'busstand': [26.4696, 74.6447],
  'pushkar': [26.4880, 74.5510], // Pushkar Town
  'market': [26.4550, 74.6340], // City Market
  'station': [26.4520, 74.6360], // Railway Station
  'gandhinagar': [26.4715, 74.6625],
  'shreenagar': [26.4346, 74.7810],
  'srinagar': [26.4346, 74.7810],
  'vaishali nagar': [26.4780, 74.6280],
  'mr indian hacker': [26.4496601, 74.7026472], // Mr Indian Hacker / Badlya, NH-448, Ajmer
  'badlya': [26.4496601, 74.7026472],
  'gwca': [26.4496601, 74.7026472]
};

/**
 * Precise Waypoint Registry for predefined city & highway routes
 * Follows actual Ajmer Bypass (NH448) & highway corridors from user map image
 * Coordinates order: [latitude, longitude]
 */
export const KNOWN_ROUTE_WAYPOINTS = {
  // GECA to GWECA (Direct Ajmer Bypass NH 448 / NH 58 past Sedariya & Makhupura)
  'geca to gweca': [
    [26.4508, 74.7038], // GECA (Badlya / NH 448)
    [26.4180, 74.6680], // Ajmer Bypass (NH 448 / Sedariya)
    [26.3985, 74.6390]  // GWECA (Makhupura / Nasirabad Rd)
  ],
  'gweca to geca': [
    [26.3985, 74.6390], // GWECA (Makhupura / Nasirabad Rd)
    [26.4180, 74.6680], // Ajmer Bypass (NH 448 / Sedariya)
    [26.4508, 74.7038]  // GECA (Badlya / NH 448)
  ],

  // Ajmer Bus Stand to Mr Indian Hacker / NH-448 (Circular Rd -> Shreenagar Rd / Gulab Bari, ~8.3 km)
  'ajmer bus stand to mr indian hacker': [
    [26.4693518, 74.6445197], // Ajmer Bus Stand
    [26.4496601, 74.7026472]  // Mr Indian Hacker (NH-448, Badlya, Ajmer)
  ],
  'mr indian hacker to ajmer bus stand': [
    [26.4496601, 74.7026472],
    [26.4693518, 74.6445197]
  ],
  'bus stand to mr indian hacker': [
    [26.4693518, 74.6445197],
    [26.4496601, 74.7026472]
  ],
  'bus stand to geca': [
    [26.4693518, 74.6445197],
    [26.4496601, 74.7026472]
  ],
  'bus stand to gwca': [
    [26.4693518, 74.6445197],
    [26.4496601, 74.7026472]
  ],

  // Bus Stand to Pushkar (Exact Google Maps selected route via Vaishali Nagar & Pushkar Road Ghati Pass)
  'bus stand to pushkar': [
    [26.4696, 74.6447], // Ajmer Central Bus Stand
    [26.4780, 74.6390], // Regional College / Shastri Nagar Circle
    [26.4850, 74.6250], // Vaishali Nagar / Pushkar Road Junction
    [26.4860, 74.5950], // Pushkar Road Ghati Pass
    [26.4880, 74.5510]  // Pushkar Bus Stand
  ],
  'ajmer bus stand to pushkar': [
    [26.4696, 74.6447], // Ajmer Central Bus Stand
    [26.4780, 74.6390], // Regional College / Shastri Nagar Circle
    [26.4850, 74.6250], // Vaishali Nagar / Pushkar Road Junction
    [26.4860, 74.5950], // Pushkar Road Ghati Pass
    [26.4880, 74.5510]  // Pushkar Bus Stand
  ],
  'pushkar to bus stand': [
    [26.4880, 74.5510], // Pushkar Bus Stand
    [26.4860, 74.5950], // Pushkar Road Ghati Pass
    [26.4850, 74.6250], // Vaishali Nagar / Pushkar Road Junction
    [26.4780, 74.6390], // Regional College / Shastri Nagar Circle
    [26.4696, 74.6447]  // Ajmer Central Bus Stand
  ],
  'pushkar to ajmer bus stand': [
    [26.4880, 74.5510], // Pushkar Bus Stand
    [26.4860, 74.5950], // Pushkar Road Ghati Pass
    [26.4850, 74.6250], // Vaishali Nagar / Pushkar Road Junction
    [26.4780, 74.6390], // Regional College / Shastri Nagar Circle
    [26.4696, 74.6447]  // Ajmer Central Bus Stand
  ],

  // College to Bus Stand (Via Highway 48 Bypass)
  'college → bus stand': [
    [26.4696, 74.6447], // Ajmer Bus Stand
    [26.4715, 74.6625], // Gandhinagar Ajmer
    [26.4435, 74.6545], // Highway 48 Bypass Curve
    [26.4508, 74.7038]  // GECA College
  ],
  'college -> bus stand': [
    [26.4696, 74.6447],
    [26.4715, 74.6625],
    [26.4435, 74.6545],
    [26.4508, 74.7038]
  ],
  'college to bus stand': [
    [26.4696, 74.6447],
    [26.4715, 74.6625],
    [26.4435, 74.6545],
    [26.4508, 74.7038]
  ],
  'bus stand to ajmer': [
    [26.4693518, 74.6445197], // Ajmer Bus Stand (Google Maps)
    [26.4600, 74.6515],       // C.R.P.F. Road / Circular Rd
    [26.4495, 74.6525],       // NH58 / Circular Rd junction
    [26.4518, 74.6745],       // NH58 Shreenagar Road Flyover
    [26.4496601, 74.7026472]  // Government Engineering College, Ajmer (Google Maps)
  ],
  'ajmer to bus stand': [
    [26.4496601, 74.7026472], // Government Engineering College, Ajmer (Google Maps)
    [26.4518, 74.6745],       // NH58 Shreenagar Road Flyover
    [26.4495, 74.6525],       // NH58 / Circular Rd junction
    [26.4600, 74.6515],       // C.R.P.F. Road / Circular Rd
    [26.4693518, 74.6445197]  // Ajmer Bus Stand (Google Maps)
  ],
  'ajmer bus stand to shreenagar ajmer': [
    [26.4696, 74.6447], // Ajmer Bus Stand
    [26.4715, 74.6625], // Gandhinagar
    [26.4435, 74.6545], // Mountain Bypass
    [26.4508, 74.7038], // GECA
    [26.4346, 74.7810]  // Shreenagar
  ],
  'college → market': [
    [26.4508, 74.7038], // GECA
    [26.4435, 74.6545], // Main Road
    [26.4499, 74.6399]  // Market
  ]
};

/**
 * Ordered Bus Stops Registry for Predefined Routes
 */
export const PREDEFINED_BUS_STOPS = {
  'geca to gweca': [
    { id: 'stop_geca', name: 'Government Engineering College (GECA)', latitude: 26.4508, longitude: 74.7038, stop_order: 1, category: 'college', icon: '🏫' },
    { id: 'stop_sedariya', name: 'Sedariya NH448 Bypass', latitude: 26.4180, longitude: 74.6680, stop_order: 2, category: 'stop', icon: '📍' },
    { id: 'stop_gweca', name: 'Govt Women Engineering College (GWECA)', latitude: 26.3985, longitude: 74.6390, stop_order: 3, category: 'college', icon: '🏫' }
  ],
  'gweca to geca': [
    { id: 'stop_gweca', name: 'Govt Women Engineering College (GWECA)', latitude: 26.3985, longitude: 74.6390, stop_order: 1, category: 'college', icon: '🏫' },
    { id: 'stop_sedariya', name: 'Sedariya NH448 Bypass', latitude: 26.4180, longitude: 74.6680, stop_order: 2, category: 'stop', icon: '📍' },
    { id: 'stop_geca', name: 'Government Engineering College (GECA)', latitude: 26.4508, longitude: 74.7038, stop_order: 3, category: 'college', icon: '🏫' }
  ],
  'ajmer bus stand to mr indian hacker': [
    { id: 'stop_ajmer_busstand', name: 'Ajmer Bus Stand', latitude: 26.4693518, longitude: 74.6445197, stop_order: 1, category: 'stop', icon: '🚌' },
    { id: 'stop_circular_turn', name: 'Circular Rd / Shreenagar Rd Junction', latitude: 26.449228, longitude: 74.655392, stop_order: 2, category: 'stop', icon: '📍' },
    { id: 'stop_gulab_bari', name: 'Shreenagar Rd / Gulab Bari (NH-6)', latitude: 26.448767, longitude: 74.661627, stop_order: 3, category: 'stop', icon: '📍' },
    { id: 'stop_mr_indian_hacker', name: 'Mr Indian Hacker (NH-448, Badlya)', latitude: 26.4496601, longitude: 74.7026472, stop_order: 4, category: 'poi', icon: '📍' }
  ],
  'bus stand to ajmer': [
    { id: 'stop_ajmer_busstand', name: 'Ajmer Central Bus Stand', latitude: 26.4693518, longitude: 74.6445197, stop_order: 1, category: 'stop', icon: '🚌' },
    { id: 'stop_circular_rd', name: 'NH58 / Circular Rd Junction', latitude: 26.4495, longitude: 74.6525, stop_order: 2, category: 'stop', icon: '📍' },
    { id: 'stop_shreenagar_rd', name: 'NH58 Shreenagar Road Flyover', latitude: 26.4518, longitude: 74.6745, stop_order: 3, category: 'stop', icon: '📍' },
    { id: 'stop_geca_main', name: 'Government Engineering College (GECA)', latitude: 26.4496601, longitude: 74.7026472, stop_order: 4, category: 'college', icon: '🏫' }
  ],
  'ajmer to bus stand': [
    { id: 'stop_geca_main', name: 'Government Engineering College (GECA)', latitude: 26.4496601, longitude: 74.7026472, stop_order: 1, category: 'college', icon: '🏫' },
    { id: 'stop_shreenagar_rd', name: 'NH58 Shreenagar Road Flyover', latitude: 26.4518, longitude: 74.6745, stop_order: 2, category: 'stop', icon: '📍' },
    { id: 'stop_circular_rd', name: 'NH58 / Circular Rd Junction', latitude: 26.4495, longitude: 74.6525, stop_order: 3, category: 'stop', icon: '📍' },
    { id: 'stop_ajmer_busstand', name: 'Ajmer Central Bus Stand', latitude: 26.4693518, longitude: 74.6445197, stop_order: 4, category: 'stop', icon: '🚌' }
  ],
  'bus stand to pushkar': [
    { id: 'stop_busstand', name: 'Ajmer Central Bus Stand', latitude: 26.4696, longitude: 74.6447, stop_order: 1, category: 'stop', icon: '📍' },
    { id: 'stop_shastri', name: 'Regional College / Shastri Nagar', latitude: 26.4780, longitude: 74.6390, stop_order: 2, category: 'market', icon: '🏪' },
    { id: 'stop_vaishali', name: 'Vaishali Nagar Pushkar Rd Junction', latitude: 26.4850, longitude: 74.6250, stop_order: 3, category: 'stop', icon: '📍' },
    { id: 'stop_ghati', name: 'Pushkar Road Ghati Pass', latitude: 26.4860, longitude: 74.5950, stop_order: 4, category: 'poi', icon: '⛰️' },
    { id: 'stop_pushkar', name: 'Pushkar Bus Stand', latitude: 26.4880, longitude: 74.5510, stop_order: 5, category: 'stop', icon: '📍' }
  ],
  'pushkar to bus stand': [
    { id: 'stop_pushkar', name: 'Pushkar Bus Stand', latitude: 26.4880, longitude: 74.5510, stop_order: 1, category: 'stop', icon: '📍' },
    { id: 'stop_ghati', name: 'Pushkar Road Ghati Pass', latitude: 26.4860, longitude: 74.5950, stop_order: 2, category: 'poi', icon: '⛰️' },
    { id: 'stop_vaishali', name: 'Vaishali Nagar Pushkar Rd Junction', latitude: 26.4850, longitude: 74.6250, stop_order: 3, category: 'stop', icon: '📍' },
    { id: 'stop_shastri', name: 'Regional College / Shastri Nagar', latitude: 26.4780, longitude: 74.6390, stop_order: 4, category: 'market', icon: '🏪' },
    { id: 'stop_busstand', name: 'Ajmer Central Bus Stand', latitude: 26.4696, longitude: 74.6447, stop_order: 5, category: 'stop', icon: '📍' }
  ]
};

/**
 * Fetch ordered bus stops for a specific route name
 */
export function getRouteStops(routeName) {
  const norm = (routeName || '').trim().toLowerCase();
  if (PREDEFINED_BUS_STOPS[norm]) {
    return PREDEFINED_BUS_STOPS[norm];
  }
  if (norm.includes('mr indian hacker') || norm.includes('badlya')) {
    return PREDEFINED_BUS_STOPS['ajmer bus stand to mr indian hacker'];
  }
  if (norm.includes('pushkar')) {
    return PREDEFINED_BUS_STOPS['bus stand to pushkar'];
  }
  if (norm.includes('bus stand') && (norm.includes('ajmer') || norm.includes('geca') || norm.includes('gwca'))) {
    return PREDEFINED_BUS_STOPS['ajmer bus stand to mr indian hacker'];
  }
  return PREDEFINED_BUS_STOPS['geca to gweca'];
}

/**
 * Automatically resolves coordinates from a route string (e.g., "GECA to GWECA" or "Bus Stand to Pushkar")
 */
function resolveWaypointsFromRouteString(routeName) {
  const norm = (routeName || '').trim().toLowerCase();
  
  if (KNOWN_ROUTE_WAYPOINTS[norm]) {
    return KNOWN_ROUTE_WAYPOINTS[norm];
  }

  // Parse delimiters: " to ", " -> ", " → ", " - "
  const parts = norm.split(/\s+(?:to|->|→|-)\s+/);
  if (parts.length >= 2) {
    const startToken = parts[0].trim();
    const endToken = parts[parts.length - 1].trim();

    let startCoord = null;
    let endCoord = null;

    Object.keys(KNOWN_LOCATIONS).forEach(key => {
      if (!startCoord && (startToken.includes(key) || key.includes(startToken))) {
        startCoord = KNOWN_LOCATIONS[key];
      }
      if (!endCoord && (endToken.includes(key) || key.includes(endToken))) {
        endCoord = KNOWN_LOCATIONS[key];
      }
    });

    if (startCoord && endCoord) {
      // If GECA to GWECA or GWECA to GECA, inject Ajmer Bypass NH 448 Sedariya waypoint
      if (norm.includes('geca') && norm.includes('gweca')) {
        return [startCoord, [26.4180, 74.6680], endCoord];
      }
      // If Bus Stand to Pushkar, inject Ghati Road waypoint
      if (norm.includes('pushkar')) {
        return [startCoord, [26.4850, 74.6050], endCoord];
      }
      return [startCoord, endCoord];
    }
  }

  // Default fallback to GECA -> GWECA highway route
  return KNOWN_ROUTE_WAYPOINTS['geca to gweca'];
}

/**
 * Fetch real-world road-following route from backend ORS proxy / OpenRouteService
 * @param {Object} params - { routeName, waypoints }
 * @returns {Promise<Object>} { success, polyline, distanceKm, durationMin, error }
 */
export async function fetchRoadRoute({ routeName, waypoints }) {
  const normName = (routeName || '').trim().toLowerCase();
  
  // Resolve waypoints array dynamically
  let routeWaypoints = waypoints;
  if (!Array.isArray(routeWaypoints) || routeWaypoints.length < 2) {
    routeWaypoints = resolveWaypointsFromRouteString(normName);
  }

  const cacheKey = `${normName}_${JSON.stringify(routeWaypoints)}`;
  if (clientRouteCache.has(cacheKey)) {
    return clientRouteCache.get(cacheKey);
  }

  try {
    // 1. Try fetching via Backend ORS Proxy endpoint
    const response = await fetch(`${API_HOST}/api/routes/directions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ waypoints: routeWaypoints })
    });

    const data = await response.json();

    if (response.ok && data.success && Array.isArray(data.polyline) && data.polyline.length > 0) {
      const payload = {
        success: true,
        polyline: data.polyline, // [[lat, lng], ...]
        distanceKm: data.distanceKm,
        durationMin: data.durationMin,
        routeName: routeName || 'Assigned Road Route'
      };
      clientRouteCache.set(cacheKey, payload);
      return payload;
    }
  } catch (err) {
    console.warn('Backend routing proxy notice:', err.message);
  }

  // 2. Direct OpenRouteService API Fallback
  try {
    const orsApiKey = import.meta.env.VITE_ORS_API_KEY || 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImIzODNkNzE3N2FhZjQ2OTI5NTc2ZGE5ZDIyZDEyYzQ0IiwiaCI6Im11cm11cjY0In0=';
    const orsCoordinates = routeWaypoints.map(pt => [pt[1], pt[0]]); // [lng, lat]

    const orsRes = await fetch('https://api.openrouteservice.org/v2/directions/driving-car/geojson', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': orsApiKey
      },
      body: JSON.stringify({ coordinates: orsCoordinates })
    });

    const orsData = await orsRes.json();

    if (orsRes.ok && orsData.features && orsData.features[0]) {
      const feature = orsData.features[0];
      const geoCoords = feature.geometry.coordinates;
      const polylinePoints = geoCoords.map(coord => [coord[1], coord[0]]); // [lat, lng]
      const summary = feature.properties.summary || {};

      const payload = {
        success: true,
        polyline: polylinePoints,
        distanceKm: summary.distance ? parseFloat((summary.distance / 1000).toFixed(1)) : 0,
        durationMin: summary.duration ? Math.round(summary.duration / 60) : 0,
        routeName: routeName || 'Assigned Road Route'
      };
      clientRouteCache.set(cacheKey, payload);
      return payload;
    }
  } catch (directErr) {
    console.error('Direct ORS fetch notice:', directErr);
  }

  // 3. Free Public OSRM API Fallback (road-following polyline, no API key required)
  try {
    const coordString = routeWaypoints.map(pt => `${pt[1]},${pt[0]}`).join(';');
    const osrmRes = await fetch(`https://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=geojson`);
    const osrmData = await osrmRes.json();

    if (osrmRes.ok && osrmData.routes && osrmData.routes[0]) {
      const route = osrmData.routes[0];
      const polylinePoints = route.geometry.coordinates.map(coord => [coord[1], coord[0]]);
      const payload = {
        success: true,
        polyline: polylinePoints,
        distanceKm: route.distance ? parseFloat((route.distance / 1000).toFixed(1)) : 0,
        durationMin: route.duration ? Math.round(route.duration / 60) : 0,
        routeName: routeName || 'Assigned Road Route'
      };
      clientRouteCache.set(cacheKey, payload);
      return payload;
    }
  } catch (osrmErr) {
    console.warn('OSRM routing fallback notice:', osrmErr.message);
  }

  // 4. Final Fallback: Draw polyline directly through the route's waypoints
  if (Array.isArray(routeWaypoints) && routeWaypoints.length >= 2) {
    return {
      success: true,
      polyline: routeWaypoints,
      distanceKm: 0,
      durationMin: 0,
      routeName: routeName || 'Assigned Road Route'
    };
  }

  return {
    success: false,
    error: 'Road route could not be found.'
  };
}
