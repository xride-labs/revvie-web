/**
 * Cities a visitor can browse around without signing in. The geo search proxy needs a session,
 * so the public pages use this list (and the browser's own location) instead. Coordinates are
 * city centres to two decimals; the radius covers the towns around each one.
 */
export interface City {
  name: string
  state: string
  lat: number
  lng: number
  /** Other names people type. */
  aka?: string[]
}

const c = (
  name: string,
  state: string,
  lat: number,
  lng: number,
  ...aka: string[]
): City => ({
  name,
  state,
  lat,
  lng,
  ...(aka.length ? { aka } : {}),
})

/** Largest metros first: with nothing typed, these are the ones on screen. */
export const CITIES: City[] = [
  c('Bengaluru', 'Karnataka', 12.97, 77.59, 'Bangalore'),
  c('Mumbai', 'Maharashtra', 19.08, 72.88, 'Bombay'),
  c('Delhi', 'Delhi', 28.61, 77.21, 'New Delhi'),
  c('Pune', 'Maharashtra', 18.52, 73.86),
  c('Hyderabad', 'Telangana', 17.39, 78.49),
  c('Chennai', 'Tamil Nadu', 13.08, 80.27, 'Madras'),
  c('Kolkata', 'West Bengal', 22.57, 88.36, 'Calcutta'),
  c('Ahmedabad', 'Gujarat', 23.02, 72.57),
  c('Agartala', 'Tripura', 23.83, 91.29),
  c('Agra', 'Uttar Pradesh', 27.18, 78.01),
  c('Aizawl', 'Mizoram', 23.73, 92.72),
  c('Ajmer', 'Rajasthan', 26.45, 74.64),
  c('Aligarh', 'Uttar Pradesh', 27.9, 78.08),
  c('Amritsar', 'Punjab', 31.63, 74.87),
  c('Aurangabad', 'Maharashtra', 19.88, 75.34, 'Sambhajinagar'),
  c('Belagavi', 'Karnataka', 15.85, 74.5, 'Belgaum'),
  c('Bhavnagar', 'Gujarat', 21.76, 72.15),
  c('Bhopal', 'Madhya Pradesh', 23.26, 77.41),
  c('Bhubaneswar', 'Odisha', 20.3, 85.82),
  c('Bikaner', 'Rajasthan', 28.02, 73.31),
  c('Chandigarh', 'Chandigarh', 30.73, 76.78),
  c('Coimbatore', 'Tamil Nadu', 11.02, 76.96),
  c('Cuttack', 'Odisha', 20.46, 85.88),
  c('Dehradun', 'Uttarakhand', 30.32, 78.03),
  c('Dhanbad', 'Jharkhand', 23.8, 86.43),
  c('Dibrugarh', 'Assam', 27.47, 94.91),
  c('Durgapur', 'West Bengal', 23.52, 87.31),
  c('Faridabad', 'Haryana', 28.41, 77.32),
  c('Gandhinagar', 'Gujarat', 23.22, 72.65),
  c('Gangtok', 'Sikkim', 27.33, 88.61),
  c('Ghaziabad', 'Uttar Pradesh', 28.67, 77.45),
  c('Gorakhpur', 'Uttar Pradesh', 26.76, 83.37),
  c('Guntur', 'Andhra Pradesh', 16.31, 80.44),
  c('Gurugram', 'Haryana', 28.46, 77.03, 'Gurgaon'),
  c('Guwahati', 'Assam', 26.14, 91.74),
  c('Gwalior', 'Madhya Pradesh', 26.22, 78.18),
  c('Hubballi', 'Karnataka', 15.36, 75.12, 'Hubli', 'Dharwad'),
  c('Imphal', 'Manipur', 24.82, 93.94),
  c('Indore', 'Madhya Pradesh', 22.72, 75.86),
  c('Itanagar', 'Arunachal Pradesh', 27.08, 93.61),
  c('Jabalpur', 'Madhya Pradesh', 23.18, 79.99),
  c('Jaipur', 'Rajasthan', 26.91, 75.79),
  c('Jalandhar', 'Punjab', 31.33, 75.58),
  c('Jammu', 'Jammu and Kashmir', 32.73, 74.86),
  c('Jamnagar', 'Gujarat', 22.47, 70.06),
  c('Jamshedpur', 'Jharkhand', 22.8, 86.2),
  c('Jodhpur', 'Rajasthan', 26.24, 73.02),
  c('Kannur', 'Kerala', 11.87, 75.37),
  c('Kanpur', 'Uttar Pradesh', 26.45, 80.33),
  c('Kochi', 'Kerala', 9.93, 76.27, 'Cochin', 'Ernakulam'),
  c('Kohima', 'Nagaland', 25.67, 94.11),
  c('Kolhapur', 'Maharashtra', 16.71, 74.24),
  c('Kota', 'Rajasthan', 25.21, 75.86),
  c('Kozhikode', 'Kerala', 11.26, 75.78, 'Calicut'),
  c('Leh', 'Ladakh', 34.15, 77.58),
  c('Lucknow', 'Uttar Pradesh', 26.85, 80.95),
  c('Ludhiana', 'Punjab', 30.9, 75.86),
  c('Madurai', 'Tamil Nadu', 9.93, 78.12),
  c('Mangaluru', 'Karnataka', 12.91, 74.86, 'Mangalore'),
  c('Manali', 'Himachal Pradesh', 32.24, 77.19),
  c('Margao', 'Goa', 15.28, 73.96, 'Madgaon'),
  c('Meerut', 'Uttar Pradesh', 28.98, 77.71),
  c('Mysuru', 'Karnataka', 12.3, 76.64, 'Mysore'),
  c('Nagpur', 'Maharashtra', 21.15, 79.09),
  c('Nashik', 'Maharashtra', 20.0, 73.79, 'Nasik'),
  c('Navi Mumbai', 'Maharashtra', 19.03, 73.03),
  c('Noida', 'Uttar Pradesh', 28.54, 77.39),
  c('Panaji', 'Goa', 15.5, 73.83, 'Panjim', 'Goa'),
  c('Patna', 'Bihar', 25.59, 85.14),
  c('Port Blair', 'Andaman and Nicobar', 11.62, 92.73, 'Sri Vijaya Puram'),
  c('Prayagraj', 'Uttar Pradesh', 25.44, 81.85, 'Allahabad'),
  c('Puducherry', 'Puducherry', 11.94, 79.81, 'Pondicherry'),
  c('Raipur', 'Chhattisgarh', 21.25, 81.63),
  c('Rajkot', 'Gujarat', 22.3, 70.8),
  c('Ranchi', 'Jharkhand', 23.34, 85.31),
  c('Rourkela', 'Odisha', 22.26, 84.85),
  c('Salem', 'Tamil Nadu', 11.66, 78.15),
  c('Shillong', 'Meghalaya', 25.58, 91.89),
  c('Shimla', 'Himachal Pradesh', 31.1, 77.17),
  c('Siliguri', 'West Bengal', 26.73, 88.4),
  c('Solapur', 'Maharashtra', 17.66, 75.91),
  c('Srinagar', 'Jammu and Kashmir', 34.08, 74.8),
  c('Surat', 'Gujarat', 21.17, 72.83),
  c('Thane', 'Maharashtra', 19.22, 72.98),
  c('Thiruvananthapuram', 'Kerala', 8.52, 76.94, 'Trivandrum'),
  c('Thrissur', 'Kerala', 10.53, 76.21),
  c('Tiruchirappalli', 'Tamil Nadu', 10.79, 78.7, 'Trichy'),
  c('Tirupati', 'Andhra Pradesh', 13.63, 79.42),
  c('Tirunelveli', 'Tamil Nadu', 8.71, 77.76),
  c('Udaipur', 'Rajasthan', 24.59, 73.71),
  c('Vadodara', 'Gujarat', 22.31, 73.18, 'Baroda'),
  c('Varanasi', 'Uttar Pradesh', 25.32, 82.97, 'Banaras'),
  c('Vellore', 'Tamil Nadu', 12.92, 79.13),
  c('Vijayawada', 'Andhra Pradesh', 16.51, 80.65),
  c('Visakhapatnam', 'Andhra Pradesh', 17.69, 83.22, 'Vizag'),
  c('Warangal', 'Telangana', 17.97, 79.59),
]

/** Matches from the start of a word in the name or another name; name matches first. */
export function searchCities(query: string): City[] {
  const q = query.trim().toLowerCase()
  if (!q) return CITIES
  const starts = (value: string) => ` ${value.toLowerCase()}`.includes(` ${q}`)
  const byName = CITIES.filter((city) => starts(city.name))
  const byOther = CITIES.filter(
    (city) => !byName.includes(city) && (city.aka?.some(starts) || starts(city.state)),
  )
  return [...byName, ...byOther]
}

const NEAR_KM = 40

function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const rad = Math.PI / 180
  const x = (bLng - aLng) * rad * Math.cos(((aLat + bLat) / 2) * rad)
  const y = (bLat - aLat) * rad
  return Math.sqrt(x * x + y * y) * 6371
}

/** The listed city a point sits in or next to, or null when none is close. */
export function nearestCity(lat: number, lng: number): City | null {
  let best: { city: City; km: number } | null = null
  for (const city of CITIES) {
    const km = distanceKm(lat, lng, city.lat, city.lng)
    if (km <= NEAR_KM && (!best || km < best.km)) best = { city, km }
  }
  return best?.city ?? null
}
