import { formatUtcOffset, zonedWallTimeToUtc } from "./engines/timeTools";

export interface CityDefinition {
  city: string;
  country: string;
  zone: string;
  aliases?: string[];
}

export interface ZonedClockParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: string;
}

export type DayRelation = "today" | "tomorrow" | "yesterday";
export type DayState = "day" | "night";

export interface CitySnapshot {
  parts: ZonedClockParts;
  dateShort: string;
  dateLong: string;
  relation: DayRelation;
  relationLabel: string;
  offsetFromLocalMinutes: number;
  offsetLabel: string;
  utcOffsetMinutes: number;
  utcOffsetLabel: string;
  abbreviation: string;
  dayState: DayState;
  dayStateLabel: string;
}

export interface WorkingHours {
  start: number;
  end: number;
}

export interface PlannerCityInput {
  city: string;
  zone: string;
  workingHours?: WorkingHours;
}

export interface PlannerDayCity {
  city: string;
  zone: string;
  workingHours: WorkingHours;
  workingSlots: boolean[];
}

export interface PlannerMinuteRange {
  startMinute: number;
  endMinute: number;
}

export interface PlannerRulerMark {
  minute: number;
  label: string;
}

export interface PlannerOverlapRange extends PlannerMinuteRange {
  label: string;
}

export interface PlannerStrip {
  city: string;
  zone: string;
  workingHours: WorkingHours;
  workingSlots: boolean[];
  localTimeAtMarker: string;
  localDateAtMarker: string;
  relation: DayRelation;
  relationLabel: string;
  offsetFromLocalMinutes: number;
  offsetLabel: string;
  isWorkingAtMarker: boolean;
}

export interface PlannerDayData {
  date: string;
  localZone: string;
  windowStartMs: number;
  slotCount: number;
  cities: PlannerDayCity[];
  overlapSlots: boolean[];
  overlapRanges: PlannerMinuteRange[];
  rulerMarks: { minute: number; hour: number; minuteOfHour: number }[];
}

export interface MeetingPlannerData {
  date: string;
  localZone: string;
  dateLabel: string;
  localTimeAtMarker: string;
  localDateShortAtMarker: string;
  markerMinutes: number;
  markerInstant: Date;
  overlapSlots: boolean[];
  overlapRanges: PlannerOverlapRange[];
  overlapLabel: string;
  rulerMarks: PlannerRulerMark[];
  strips: PlannerStrip[];
  summary: string;
}

export interface IcsInviteOptions {
  title: string;
  description: string;
  start: Date;
  durationMinutes?: number;
  stamp?: Date;
  uid?: string;
}

export const MAX_CITY_COUNT = 24;
export const PLANNER_SLOT_MINUTES = 15;
export const PLANNER_SLOT_COUNT = (24 * 60) / PLANNER_SLOT_MINUTES;
export const DEFAULT_WORKING_HOURS: WorkingHours = { start: 9, end: 18 };

export const DEFAULT_ZONE_IDS = [
  "Asia/Kolkata",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
] as const;

/**
 * Curated city list. One canonical city per IANA zone; common alternative
 * city names live in `aliases` so searches still find the right zone.
 * Zones not listed here are filled in from Intl.supportedValuesOf().
 */
export const CITY_DATABASE: CityDefinition[] = [
  {
    city: "New Delhi / Mumbai",
    country: "India",
    zone: "Asia/Kolkata",
    aliases: ["New Delhi", "Delhi", "Mumbai", "Kolkata", "Bengaluru", "Bangalore", "Chennai", "Hyderabad", "Pune", "Ahmedabad"],
  },
  {
    city: "London",
    country: "United Kingdom",
    zone: "Europe/London",
    aliases: ["Manchester", "Edinburgh", "Birmingham", "Glasgow"],
  },
  {
    city: "New York",
    country: "United States",
    zone: "America/New_York",
    aliases: ["Boston", "Washington", "Washington DC", "Miami", "Atlanta", "Philadelphia", "Detroit"],
  },
  {
    city: "San Francisco",
    country: "United States",
    zone: "America/Los_Angeles",
    aliases: ["Los Angeles", "LA", "Seattle", "San Diego", "Las Vegas", "Portland", "Sacramento"],
  },
  {
    city: "Dubai",
    country: "United Arab Emirates",
    zone: "Asia/Dubai",
    aliases: ["Abu Dhabi", "Sharjah", "Ajman"],
  },
  { city: "Singapore", country: "Singapore", zone: "Asia/Singapore" },
  { city: "Tokyo", country: "Japan", zone: "Asia/Tokyo", aliases: ["Osaka", "Kyoto", "Nagoya", "Sapporo"] },
  { city: "Sydney", country: "Australia", zone: "Australia/Sydney", aliases: ["Canberra", "Newcastle", "Wollongong"] },

  { city: "Toronto", country: "Canada", zone: "America/Toronto", aliases: ["Ottawa", "Montreal"] },
  { city: "Chicago", country: "United States", zone: "America/Chicago", aliases: ["Dallas", "Houston", "Austin", "Minneapolis", "Nashville", "New Orleans"] },
  { city: "Denver", country: "United States", zone: "America/Denver", aliases: ["Salt Lake City", "Albuquerque", "El Paso"] },
  { city: "Phoenix", country: "United States", zone: "America/Phoenix", aliases: ["Tucson"] },
  { city: "Anchorage", country: "United States", zone: "America/Anchorage", aliases: ["Fairbanks", "Juneau"] },
  { city: "Honolulu", country: "United States", zone: "Pacific/Honolulu", aliases: ["Hawaii", "Maui"] },
  { city: "Vancouver", country: "Canada", zone: "America/Vancouver", aliases: ["Victoria"] },
  { city: "Calgary", country: "Canada", zone: "America/Edmonton", aliases: ["Edmonton", "Banff"] },
  { city: "Winnipeg", country: "Canada", zone: "America/Winnipeg" },
  { city: "Halifax", country: "Canada", zone: "America/Halifax", aliases: ["Nova Scotia"] },
  { city: "St. John's", country: "Canada", zone: "America/St_Johns", aliases: ["Newfoundland"] },
  { city: "Mexico City", country: "Mexico", zone: "America/Mexico_City", aliases: ["Guadalajara", "Monterrey", "Puebla"] },
  { city: "Tijuana", country: "Mexico", zone: "America/Tijuana", aliases: ["Mexicali"] },
  { city: "Bogotá", country: "Colombia", zone: "America/Bogota", aliases: ["Bogota", "Medellin", "Cali"] },
  { city: "Lima", country: "Peru", zone: "America/Lima" },
  { city: "Santiago", country: "Chile", zone: "America/Santiago", aliases: ["Valparaiso"] },
  { city: "Buenos Aires", country: "Argentina", zone: "America/Argentina/Buenos_Aires", aliases: ["Cordoba", "Córdoba"] },
  { city: "São Paulo", country: "Brazil", zone: "America/Sao_Paulo", aliases: ["Sao Paulo", "Rio de Janeiro", "Brasilia", "Belo Horizonte"] },
  { city: "Caracas", country: "Venezuela", zone: "America/Caracas" },
  { city: "Havana", country: "Cuba", zone: "America/Havana" },
  { city: "Panama City", country: "Panama", zone: "America/Panama" },
  { city: "San José", country: "Costa Rica", zone: "America/Costa_Rica", aliases: ["San Jose"] },
  { city: "Guatemala City", country: "Guatemala", zone: "America/Guatemala" },
  { city: "San Juan", country: "Puerto Rico", zone: "America/Puerto_Rico" },
  { city: "Santo Domingo", country: "Dominican Republic", zone: "America/Santo_Domingo" },
  { city: "Kingston", country: "Jamaica", zone: "America/Jamaica" },
  { city: "Manaus", country: "Brazil", zone: "America/Manaus" },
  { city: "Montevideo", country: "Uruguay", zone: "America/Montevideo" },
  { city: "La Paz", country: "Bolivia", zone: "America/La_Paz" },
  { city: "Asunción", country: "Paraguay", zone: "America/Asuncion", aliases: ["Asuncion"] },
  { city: "Nuuk", country: "Greenland", zone: "America/Nuuk", aliases: ["Godthab"] },
  { city: "Reykjavik", country: "Iceland", zone: "Atlantic/Reykjavik" },
  { city: "Ponta Delgada", country: "Portugal", zone: "Atlantic/Azores", aliases: ["Azores"] },
  { city: "Praia", country: "Cape Verde", zone: "Atlantic/Cape_Verde" },
  { city: "Hamilton", country: "Bermuda", zone: "Atlantic/Bermuda" },
  { city: "Stanley", country: "Falkland Islands", zone: "Atlantic/Stanley" },
  { city: "Georgetown", country: "Guyana", zone: "America/Guyana" },
  { city: "Paramaribo", country: "Suriname", zone: "America/Paramaribo" },
  { city: "Cayenne", country: "French Guiana", zone: "America/Cayenne" },
  { city: "Bridgetown", country: "Barbados", zone: "America/Barbados" },
  { city: "Belize City", country: "Belize", zone: "America/Belize" },
  { city: "San Salvador", country: "El Salvador", zone: "America/El_Salvador" },
  { city: "Tegucigalpa", country: "Honduras", zone: "America/Tegucigalpa" },
  { city: "Managua", country: "Nicaragua", zone: "America/Managua" },
  { city: "Port-au-Prince", country: "Haiti", zone: "America/Port-au-Prince" },
  { city: "Nassau", country: "Bahamas", zone: "America/Nassau" },
  { city: "Port of Spain", country: "Trinidad and Tobago", zone: "America/Port_of_Spain" },

  { city: "Dublin", country: "Ireland", zone: "Europe/Dublin", aliases: ["Cork", "Galway"] },
  { city: "Lisbon", country: "Portugal", zone: "Europe/Lisbon", aliases: ["Porto"] },
  { city: "Madrid", country: "Spain", zone: "Europe/Madrid", aliases: ["Barcelona", "Valencia", "Seville"] },
  { city: "Paris", country: "France", zone: "Europe/Paris", aliases: ["Lyon", "Marseille", "Nice"] },
  { city: "Amsterdam", country: "Netherlands", zone: "Europe/Amsterdam", aliases: ["Rotterdam", "The Hague"] },
  { city: "Brussels", country: "Belgium", zone: "Europe/Brussels", aliases: ["Antwerp"] },
  { city: "Berlin", country: "Germany", zone: "Europe/Berlin", aliases: ["Frankfurt", "Munich", "Hamburg", "Cologne", "Stuttgart"] },
  { city: "Zurich", country: "Switzerland", zone: "Europe/Zurich", aliases: ["Geneva", "Basel", "Bern"] },
  { city: "Vienna", country: "Austria", zone: "Europe/Vienna", aliases: ["Salzburg"] },
  { city: "Prague", country: "Czechia", zone: "Europe/Prague", aliases: ["Czech Republic", "Brno"] },
  { city: "Warsaw", country: "Poland", zone: "Europe/Warsaw", aliases: ["Krakow", "Gdansk"] },
  { city: "Budapest", country: "Hungary", zone: "Europe/Budapest" },
  { city: "Rome", country: "Italy", zone: "Europe/Rome", aliases: ["Milan", "Naples", "Turin", "Florence", "Venice"] },
  { city: "Stockholm", country: "Sweden", zone: "Europe/Stockholm", aliases: ["Gothenburg", "Malmo"] },
  { city: "Oslo", country: "Norway", zone: "Europe/Oslo", aliases: ["Bergen"] },
  { city: "Copenhagen", country: "Denmark", zone: "Europe/Copenhagen", aliases: ["Aarhus"] },
  { city: "Helsinki", country: "Finland", zone: "Europe/Helsinki", aliases: ["Tampere", "Espoo"] },
  { city: "Tallinn", country: "Estonia", zone: "Europe/Tallinn" },
  { city: "Riga", country: "Latvia", zone: "Europe/Riga" },
  { city: "Vilnius", country: "Lithuania", zone: "Europe/Vilnius" },
  { city: "Kyiv", country: "Ukraine", zone: "Europe/Kyiv", aliases: ["Kiev", "Lviv", "Odesa", "Kharkiv"] },
  { city: "Minsk", country: "Belarus", zone: "Europe/Minsk" },
  { city: "Moscow", country: "Russia", zone: "Europe/Moscow", aliases: ["Saint Petersburg", "St Petersburg"] },
  { city: "Istanbul", country: "Türkiye", zone: "Europe/Istanbul", aliases: ["Turkey", "Ankara", "Izmir"] },
  { city: "Athens", country: "Greece", zone: "Europe/Athens", aliases: ["Thessaloniki"] },
  { city: "Bucharest", country: "Romania", zone: "Europe/Bucharest", aliases: ["Cluj-Napoca"] },
  { city: "Sofia", country: "Bulgaria", zone: "Europe/Sofia", aliases: ["Plovdiv"] },
  { city: "Belgrade", country: "Serbia", zone: "Europe/Belgrade", aliases: ["Novi Sad"] },
  { city: "Zagreb", country: "Croatia", zone: "Europe/Zagreb", aliases: ["Split"] },
  { city: "Sarajevo", country: "Bosnia and Herzegovina", zone: "Europe/Sarajevo" },
  { city: "Ljubljana", country: "Slovenia", zone: "Europe/Ljubljana" },
  { city: "Bratislava", country: "Slovakia", zone: "Europe/Bratislava", aliases: ["Kosice"] },
  { city: "Luxembourg", country: "Luxembourg", zone: "Europe/Luxembourg" },
  { city: "Monaco", country: "Monaco", zone: "Europe/Monaco" },
  { city: "Valletta", country: "Malta", zone: "Europe/Malta" },
  { city: "Andorra la Vella", country: "Andorra", zone: "Europe/Andorra" },
  { city: "Chișinău", country: "Moldova", zone: "Europe/Chisinau", aliases: ["Chisinau"] },
  { city: "Tirana", country: "Albania", zone: "Europe/Tirane" },
  { city: "Skopje", country: "North Macedonia", zone: "Europe/Skopje" },
  { city: "Podgorica", country: "Montenegro", zone: "Europe/Podgorica" },
  { city: "Vaduz", country: "Liechtenstein", zone: "Europe/Vaduz" },
  { city: "San Marino", country: "San Marino", zone: "Europe/San_Marino" },
  { city: "Kaliningrad", country: "Russia", zone: "Europe/Kaliningrad" },
  { city: "Samara", country: "Russia", zone: "Europe/Samara" },
  { city: "Yekaterinburg", country: "Russia", zone: "Asia/Yekaterinburg" },
  { city: "Novosibirsk", country: "Russia", zone: "Asia/Novosibirsk" },
  { city: "Vladivostok", country: "Russia", zone: "Asia/Vladivostok" },
  { city: "Tórshavn", country: "Faroe Islands", zone: "Atlantic/Faroe", aliases: ["Torshavn"] },
  { city: "Gibraltar", country: "Gibraltar", zone: "Europe/Gibraltar" },
  { city: "Douglas", country: "Isle of Man", zone: "Europe/Isle_of_Man" },
  { city: "Saint Helier", country: "Jersey", zone: "Europe/Jersey" },
  { city: "St Peter Port", country: "Guernsey", zone: "Europe/Guernsey" },

  { city: "Kathmandu", country: "Nepal", zone: "Asia/Kathmandu" },
  { city: "Dhaka", country: "Bangladesh", zone: "Asia/Dhaka", aliases: ["Chittagong"] },
  { city: "Karachi", country: "Pakistan", zone: "Asia/Karachi", aliases: ["Lahore", "Islamabad", "Faisalabad", "Peshawar"] },
  { city: "Kabul", country: "Afghanistan", zone: "Asia/Kabul" },
  { city: "Tehran", country: "Iran", zone: "Asia/Tehran", aliases: ["Mashhad", "Isfahan"] },
  { city: "Baghdad", country: "Iraq", zone: "Asia/Baghdad", aliases: ["Erbil", "Basra"] },
  { city: "Riyadh", country: "Saudi Arabia", zone: "Asia/Riyadh", aliases: ["Jeddah", "Mecca", "Medina", "Dammam"] },
  { city: "Doha", country: "Qatar", zone: "Asia/Qatar" },
  { city: "Kuwait City", country: "Kuwait", zone: "Asia/Kuwait" },
  { city: "Manama", country: "Bahrain", zone: "Asia/Bahrain" },
  { city: "Muscat", country: "Oman", zone: "Asia/Muscat", aliases: ["Salalah"] },
  { city: "Jerusalem", country: "Israel", zone: "Asia/Jerusalem", aliases: ["Tel Aviv", "Haifa"] },
  { city: "Beirut", country: "Lebanon", zone: "Asia/Beirut" },
  { city: "Amman", country: "Jordan", zone: "Asia/Amman" },
  { city: "Damascus", country: "Syria", zone: "Asia/Damascus", aliases: ["Aleppo"] },
  { city: "Nicosia", country: "Cyprus", zone: "Asia/Nicosia", aliases: ["Limassol", "Larnaca"] },
  { city: "Tbilisi", country: "Georgia", zone: "Asia/Tbilisi" },
  { city: "Yerevan", country: "Armenia", zone: "Asia/Yerevan" },
  { city: "Baku", country: "Azerbaijan", zone: "Asia/Baku" },
  { city: "Tashkent", country: "Uzbekistan", zone: "Asia/Tashkent", aliases: ["Samarkand"] },
  { city: "Almaty", country: "Kazakhstan", zone: "Asia/Almaty", aliases: ["Astana"] },
  { city: "Bishkek", country: "Kyrgyzstan", zone: "Asia/Bishkek" },
  { city: "Dushanbe", country: "Tajikistan", zone: "Asia/Dushanbe" },
  { city: "Ashgabat", country: "Turkmenistan", zone: "Asia/Ashgabat" },
  { city: "Ulaanbaatar", country: "Mongolia", zone: "Asia/Ulaanbaatar", aliases: ["Ulan Bator"] },
  { city: "Beijing", country: "China", zone: "Asia/Shanghai", aliases: ["Shanghai", "Guangzhou", "Shenzhen", "Chengdu", "Tianjin"] },
  { city: "Hong Kong", country: "Hong Kong", zone: "Asia/Hong_Kong", aliases: ["Hong Kong SAR"] },
  { city: "Macau", country: "Macau", zone: "Asia/Macau", aliases: ["Macao"] },
  { city: "Taipei", country: "Taiwan", zone: "Asia/Taipei", aliases: ["Kaohsiung"] },
  { city: "Seoul", country: "South Korea", zone: "Asia/Seoul", aliases: ["Busan", "Incheon"] },
  { city: "Pyongyang", country: "North Korea", zone: "Asia/Pyongyang" },
  { city: "Bangkok", country: "Thailand", zone: "Asia/Bangkok", aliases: ["Chiang Mai", "Phuket"] },
  { city: "Ho Chi Minh City", country: "Vietnam", zone: "Asia/Ho_Chi_Minh", aliases: ["Saigon", "Hanoi"] },
  { city: "Phnom Penh", country: "Cambodia", zone: "Asia/Phnom_Penh", aliases: ["Siem Reap"] },
  { city: "Vientiane", country: "Laos", zone: "Asia/Vientiane" },
  { city: "Yangon", country: "Myanmar", zone: "Asia/Yangon", aliases: ["Rangoon", "Naypyidaw"] },
  { city: "Jakarta", country: "Indonesia", zone: "Asia/Jakarta", aliases: ["Surabaya", "Bandung"] },
  { city: "Makassar", country: "Indonesia", zone: "Asia/Makassar", aliases: ["Bali", "Denpasar"] },
  { city: "Jayapura", country: "Indonesia", zone: "Asia/Jayapura", aliases: ["Papua"] },
  { city: "Pontianak", country: "Indonesia", zone: "Asia/Pontianak" },
  { city: "Kuala Lumpur", country: "Malaysia", zone: "Asia/Kuala_Lumpur", aliases: ["Penang", "Johor Bahru"] },
  { city: "Kuching", country: "Malaysia", zone: "Asia/Kuching", aliases: ["Sarawak"] },
  { city: "Manila", country: "Philippines", zone: "Asia/Manila", aliases: ["Quezon City", "Cebu", "Davao"] },
  { city: "Colombo", country: "Sri Lanka", zone: "Asia/Colombo" },
  { city: "Malé", country: "Maldives", zone: "Indian/Maldives", aliases: ["Male"] },
  { city: "Thimphu", country: "Bhutan", zone: "Asia/Thimphu" },
  { city: "Aden", country: "Yemen", zone: "Asia/Aden", aliases: ["Sanaa"] },
  { city: "Gaza", country: "Palestine", zone: "Asia/Gaza" },
  { city: "Hebron", country: "Palestine", zone: "Asia/Hebron" },

  { city: "Cairo", country: "Egypt", zone: "Africa/Cairo", aliases: ["Alexandria", "Giza"] },
  { city: "Casablanca", country: "Morocco", zone: "Africa/Casablanca", aliases: ["Rabat", "Marrakesh"] },
  { city: "Algiers", country: "Algeria", zone: "Africa/Algiers", aliases: ["Oran"] },
  { city: "Tunis", country: "Tunisia", zone: "Africa/Tunis" },
  { city: "Tripoli", country: "Libya", zone: "Africa/Tripoli", aliases: ["Benghazi"] },
  { city: "Khartoum", country: "Sudan", zone: "Africa/Khartoum" },
  { city: "Addis Ababa", country: "Ethiopia", zone: "Africa/Addis_Ababa" },
  { city: "Nairobi", country: "Kenya", zone: "Africa/Nairobi", aliases: ["Mombasa"] },
  { city: "Kampala", country: "Uganda", zone: "Africa/Kampala" },
  { city: "Dar es Salaam", country: "Tanzania", zone: "Africa/Dar_es_Salaam", aliases: ["Zanzibar"] },
  { city: "Kinshasa", country: "DR Congo", zone: "Africa/Kinshasa" },
  { city: "Lagos", country: "Nigeria", zone: "Africa/Lagos", aliases: ["Abuja", "Ibadan"] },
  { city: "Accra", country: "Ghana", zone: "Africa/Accra", aliases: ["Kumasi"] },
  { city: "Abidjan", country: "Côte d'Ivoire", zone: "Africa/Abidjan", aliases: ["Ivory Coast", "Yamoussoukro"] },
  { city: "Dakar", country: "Senegal", zone: "Africa/Dakar" },
  { city: "Bamako", country: "Mali", zone: "Africa/Bamako" },
  { city: "Johannesburg", country: "South Africa", zone: "Africa/Johannesburg", aliases: ["Cape Town", "Pretoria", "Durban"] },
  { city: "Harare", country: "Zimbabwe", zone: "Africa/Harare", aliases: ["Bulawayo"] },
  { city: "Lusaka", country: "Zambia", zone: "Africa/Lusaka" },
  { city: "Maputo", country: "Mozambique", zone: "Africa/Maputo", aliases: ["Beira"] },
  { city: "Luanda", country: "Angola", zone: "Africa/Luanda" },
  { city: "Windhoek", country: "Namibia", zone: "Africa/Windhoek" },
  { city: "Gaborone", country: "Botswana", zone: "Africa/Gaborone" },
  { city: "Mogadishu", country: "Somalia", zone: "Africa/Mogadishu" },
  { city: "Djibouti", country: "Djibouti", zone: "Africa/Djibouti" },
  { city: "Asmara", country: "Eritrea", zone: "Africa/Asmara" },
  { city: "Porto-Novo", country: "Benin", zone: "Africa/Porto-Novo", aliases: ["Cotonou"] },
  { city: "Ouagadougou", country: "Burkina Faso", zone: "Africa/Ouagadougou" },
  { city: "Conakry", country: "Guinea", zone: "Africa/Conakry" },
  { city: "Freetown", country: "Sierra Leone", zone: "Africa/Freetown" },
  { city: "Monrovia", country: "Liberia", zone: "Africa/Monrovia" },
  { city: "Bissau", country: "Guinea-Bissau", zone: "Africa/Bissau" },
  { city: "Banjul", country: "Gambia", zone: "Africa/Banjul" },
  { city: "Nouakchott", country: "Mauritania", zone: "Africa/Nouakchott" },
  { city: "Niamey", country: "Niger", zone: "Africa/Niamey" },
  { city: "N'Djamena", country: "Chad", zone: "Africa/Ndjamena" },
  { city: "Bangui", country: "Central African Republic", zone: "Africa/Bangui" },
  { city: "Brazzaville", country: "Republic of the Congo", zone: "Africa/Brazzaville" },
  { city: "Libreville", country: "Gabon", zone: "Africa/Libreville" },
  { city: "Malabo", country: "Equatorial Guinea", zone: "Africa/Malabo" },
  { city: "São Tomé", country: "São Tomé and Príncipe", zone: "Africa/Sao_Tome", aliases: ["Sao Tome"] },
  { city: "Maseru", country: "Lesotho", zone: "Africa/Maseru" },
  { city: "Mbabane", country: "Eswatini", zone: "Africa/Mbabane", aliases: ["Swaziland"] },
  { city: "Blantyre", country: "Malawi", zone: "Africa/Blantyre", aliases: ["Lilongwe"] },
  { city: "Kigali", country: "Rwanda", zone: "Africa/Kigali" },
  { city: "Bujumbura", country: "Burundi", zone: "Africa/Bujumbura", aliases: ["Gitega"] },
  { city: "Antananarivo", country: "Madagascar", zone: "Indian/Antananarivo" },
  { city: "Port Louis", country: "Mauritius", zone: "Indian/Mauritius" },
  { city: "Victoria", country: "Seychelles", zone: "Indian/Mahe" },
  { city: "Moroni", country: "Comoros", zone: "Indian/Comoro" },
  { city: "Saint-Denis", country: "Réunion", zone: "Indian/Reunion" },
  { city: "Mamoudzou", country: "Mayotte", zone: "Indian/Mayotte" },
  { city: "Jamestown", country: "Saint Helena", zone: "Atlantic/St_Helena" },

  { city: "Melbourne", country: "Australia", zone: "Australia/Melbourne", aliases: ["Victoria"] },
  { city: "Brisbane", country: "Australia", zone: "Australia/Brisbane", aliases: ["Queensland", "Gold Coast"] },
  { city: "Perth", country: "Australia", zone: "Australia/Perth", aliases: ["Western Australia"] },
  { city: "Adelaide", country: "Australia", zone: "Australia/Adelaide", aliases: ["South Australia"] },
  { city: "Darwin", country: "Australia", zone: "Australia/Darwin", aliases: ["Northern Territory"] },
  { city: "Hobart", country: "Australia", zone: "Australia/Hobart", aliases: ["Tasmania"] },
  { city: "Eucla", country: "Australia", zone: "Australia/Eucla" },
  { city: "Lord Howe Island", country: "Australia", zone: "Australia/Lord_Howe" },
  { city: "Auckland", country: "New Zealand", zone: "Pacific/Auckland", aliases: ["Wellington", "Christchurch", "Queenstown"] },
  { city: "Chatham Islands", country: "New Zealand", zone: "Pacific/Chatham" },
  { city: "Suva", country: "Fiji", zone: "Pacific/Fiji", aliases: ["Nadi"] },
  { city: "Port Moresby", country: "Papua New Guinea", zone: "Pacific/Port_Moresby" },
  { city: "Nouméa", country: "New Caledonia", zone: "Pacific/Noumea", aliases: ["Noumea"] },
  { city: "Apia", country: "Samoa", zone: "Pacific/Apia" },
  { city: "Nuku'alofa", country: "Tonga", zone: "Pacific/Tongatapu" },
  { city: "Hagåtña", country: "Guam", zone: "Pacific/Guam", aliases: ["Agana"] },
  { city: "Saipan", country: "Northern Mariana Islands", zone: "Pacific/Saipan" },
  { city: "Ngerulmud", country: "Palau", zone: "Pacific/Palau" },
  { city: "Majuro", country: "Marshall Islands", zone: "Pacific/Majuro" },
  { city: "Tarawa", country: "Kiribati", zone: "Pacific/Tarawa" },
  { city: "Kiritimati", country: "Kiribati", zone: "Pacific/Kiritimati", aliases: ["Christmas Island"] },
  { city: "Funafuti", country: "Tuvalu", zone: "Pacific/Funafuti" },
  { city: "Yaren", country: "Nauru", zone: "Pacific/Nauru" },
  { city: "Buka", country: "Papua New Guinea", zone: "Pacific/Bougainville" },
  { city: "Port Vila", country: "Vanuatu", zone: "Pacific/Efate" },
  { city: "Papeete", country: "French Polynesia", zone: "Pacific/Tahiti" },
  { city: "Taiohae", country: "French Polynesia", zone: "Pacific/Marquesas" },
  { city: "Rikitea", country: "French Polynesia", zone: "Pacific/Gambier" },
  { city: "Pago Pago", country: "American Samoa", zone: "Pacific/Pago_Pago" },
  { city: "Midway Atoll", country: "US Minor Outlying Islands", zone: "Pacific/Midway" },
  { city: "Alofi", country: "Niue", zone: "Pacific/Niue" },
  { city: "Kingston", country: "Norfolk Island", zone: "Pacific/Norfolk" },
  { city: "Adamstown", country: "Pitcairn Islands", zone: "Pacific/Pitcairn" },
  { city: "Mata-Utu", country: "Wallis and Futuna", zone: "Pacific/Wallis" },
  { city: "Hanga Roa", country: "Easter Island", zone: "Pacific/Easter" },
  { city: "Puerto Baquerizo Moreno", country: "Galápagos", zone: "Pacific/Galapagos" },
];

const partsFormatterCache = new Map<string, Intl.DateTimeFormat>();
const shortDateFormatterCache = new Map<string, Intl.DateTimeFormat>();
const longDateFormatterCache = new Map<string, Intl.DateTimeFormat>();
const abbreviationFormatterCache = new Map<string, Intl.DateTimeFormat>();

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getPartsFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = partsFormatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      weekday: "short",
      hourCycle: "h23",
    });
    partsFormatterCache.set(timeZone, formatter);
  }
  return formatter;
}

function getShortDateFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = shortDateFormatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    shortDateFormatterCache.set(timeZone, formatter);
  }
  return formatter;
}

function getLongDateFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = longDateFormatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    longDateFormatterCache.set(timeZone, formatter);
  }
  return formatter;
}

function getAbbreviationFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = abbreviationFormatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "short",
    });
    abbreviationFormatterCache.set(timeZone, formatter);
  }
  return formatter;
}

export function isValidTimeZone(zone: string): boolean {
  if (!zone || typeof zone !== "string") return false;
  try {
    getPartsFormatter(zone);
    return true;
  } catch {
    return false;
  }
}

/** Read wall-clock components for an instant in a time zone via Intl. */
export function getZonedClockParts(date: Date, timeZone: string): ZonedClockParts {
  const parts = getPartsFormatter(timeZone).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? "0";
  return {
    year: Number(read("year")),
    month: Number(read("month")),
    day: Number(read("day")),
    hour: Number(read("hour")) % 24,
    minute: Number(read("minute")),
    second: Number(read("second")),
    weekday: read("weekday"),
  };
}

function offsetMinutesFromParts(dateMs: number, parts: ZonedClockParts): number {
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  );
  return Math.round((asUtc - dateMs) / 60000);
}

/** UTC offset in minutes at the given instant (e.g. +330 for IST). */
export function getZoneOffsetMinutes(date: Date, timeZone: string): number {
  const parts = getZonedClockParts(date, timeZone);
  return offsetMinutesFromParts(date.getTime(), parts);
}

export function getDateKey(parts: Pick<ZonedClockParts, "year" | "month" | "day">): string {
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`;
}

export function getLocalDateKey(date: Date, timeZone: string): string {
  return getDateKey(getZonedClockParts(date, timeZone));
}

export function formatDateShortInZone(date: Date, timeZone: string): string {
  return getShortDateFormatter(timeZone).format(date);
}

export function formatDateLongInZone(date: Date, timeZone: string): string {
  return getLongDateFormatter(timeZone).format(date);
}

export function getZoneAbbreviation(date: Date, timeZone: string): string {
  const parts = getAbbreviationFormatter(timeZone).formatToParts(date);
  return parts.find((part) => part.type === "timeZoneName")?.value ?? "";
}

export function formatClockTime(
  parts: Pick<ZonedClockParts, "hour" | "minute" | "second">,
  hour12: boolean,
  includeSeconds = true
): string {
  const seconds = includeSeconds ? `:${pad2(parts.second)}` : "";
  if (!hour12) {
    return `${pad2(parts.hour)}:${pad2(parts.minute)}${seconds}`;
  }
  const hour12Value = parts.hour % 12 || 12;
  const period = parts.hour < 12 ? "AM" : "PM";
  return `${hour12Value}:${pad2(parts.minute)}${seconds} ${period}`;
}

export function formatHourTick(hour: number, minute: number, hour12: boolean): string {
  const normalizedHour = ((hour % 24) + 24) % 24;
  if (!hour12) {
    return minute === 0
      ? pad2(normalizedHour)
      : `${pad2(normalizedHour)}:${pad2(minute)}`;
  }
  const hour12Value = normalizedHour % 12 || 12;
  const suffix = normalizedHour < 12 ? "a" : "p";
  return minute === 0
    ? `${hour12Value}${suffix}`
    : `${hour12Value}:${pad2(minute)}${suffix}`;
}

export function getDayRelation(dateKey: string, localDateKey: string): DayRelation {
  const toDayNumber = (value: string): number => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return 0;
    return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / 86400000;
  };
  const diff = toDayNumber(dateKey) - toDayNumber(localDateKey);
  if (diff > 0) return "tomorrow";
  if (diff < 0) return "yesterday";
  return "today";
}

export function dayRelationLabel(relation: DayRelation): string {
  if (relation === "tomorrow") return "Tomorrow";
  if (relation === "yesterday") return "Yesterday";
  return "Today";
}

export function getDayState(parts: Pick<ZonedClockParts, "hour">): DayState {
  return parts.hour >= 6 && parts.hour < 18 ? "day" : "night";
}

export function formatOffsetDifference(diffMinutes: number): string {
  if (diffMinutes === 0) return "Same time as you";
  const absolute = Math.abs(diffMinutes);
  const hours = Math.floor(absolute / 60);
  const minutes = absolute % 60;
  const sign = diffMinutes > 0 ? "+" : "-";
  const direction = diffMinutes > 0 ? "ahead" : "behind";
  return `${sign}${hours}:${pad2(minutes)} ${direction}`;
}

/**
 * Everything a city card needs at a given instant. All zone conversions use
 * Intl.DateTimeFormat, so DST and half-hour offsets are handled by the browser.
 */
export function getCitySnapshot(
  date: Date,
  zone: string,
  localZone: string
): CitySnapshot {
  const parts = getZonedClockParts(date, zone);
  const localParts = getZonedClockParts(date, localZone);
  const dateMs = date.getTime();
  const utcOffsetMinutes = offsetMinutesFromParts(dateMs, parts);
  const localOffsetMinutes = offsetMinutesFromParts(dateMs, localParts);
  const offsetFromLocalMinutes = utcOffsetMinutes - localOffsetMinutes;
  const relation = getDayRelation(getDateKey(parts), getDateKey(localParts));
  const dayState = getDayState(parts);
  return {
    parts,
    dateShort: formatDateShortInZone(date, zone),
    dateLong: formatDateLongInZone(date, zone),
    relation,
    relationLabel: dayRelationLabel(relation),
    offsetFromLocalMinutes,
    offsetLabel: formatOffsetDifference(offsetFromLocalMinutes),
    utcOffsetMinutes,
    utcOffsetLabel: formatUtcOffset(utcOffsetMinutes),
    abbreviation: getZoneAbbreviation(date, zone),
    dayState,
    dayStateLabel: dayState === "day" ? "Day" : "Night",
  };
}

const ZONE_ALIASES: Record<string, string> = {
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Europe/Kiev": "Europe/Kyiv",
  "America/Godthab": "America/Nuuk",
  "Pacific/Ponape": "Pacific/Pohnpei",
  "Pacific/Truk": "Pacific/Chuuk",
  "Asia/Chongqing": "Asia/Shanghai",
  "Asia/Harbin": "Asia/Shanghai",
  "Asia/Kashgar": "Asia/Urumqi",
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
  "America/Cordoba": "America/Argentina/Cordoba",
};

/** Map legacy browser zone names (e.g. Asia/Calcutta) to modern IANA IDs. */
export function canonicalizeZone(zone: string): string {
  return ZONE_ALIASES[zone] ?? zone;
}

export function getLocalTimeZone(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!zone) return "UTC";
    const canonical = canonicalizeZone(zone);
    return isValidTimeZone(canonical) ? canonical : "UTC";
  } catch {
    return "UTC";
  }
}

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[_/]+/g, " ")
    .replace(/[^a-z0-9+\s-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function humanizeZone(zone: string): string {
  const last = zone.split("/").filter(Boolean).pop() ?? zone;
  return last.replace(/_/g, " ");
}

export function resolveCityForZone(rawZone: string): CityDefinition {
  const zone = canonicalizeZone(rawZone);
  const curated = CITY_DATABASE.find((entry) => entry.zone === zone);
  if (curated) {
    return { city: curated.city, country: curated.country, zone: curated.zone };
  }
  return { city: humanizeZone(zone), country: "", zone };
}

let allCityOptionsCache: CityDefinition[] | null = null;

function getAllCityOptions(): CityDefinition[] {
  if (allCityOptionsCache) return allCityOptionsCache;
  const list: CityDefinition[] = [...CITY_DATABASE];
  const knownZones = new Set(list.map((entry) => entry.zone));
  if (typeof Intl !== "undefined" && typeof Intl.supportedValuesOf === "function") {
    try {
      for (const zone of Intl.supportedValuesOf("timeZone")) {
        if (
          knownZones.has(zone) ||
          zone.startsWith("Etc/") ||
          zone.startsWith("SystemV/")
        ) {
          continue;
        }
        knownZones.add(zone);
        list.push({ city: humanizeZone(zone), country: "", zone });
      }
    } catch {
      // Older engines may not expose supportedValuesOf; curated list still works.
    }
  }
  allCityOptionsCache = list;
  return list;
}

/**
 * Search curated cities plus every IANA zone reported by Intl. Already-added
 * zones are excluded so the same time zone is never duplicated.
 */
export function searchCities(
  query: string,
  selectedZones: Iterable<string> = [],
  limit = 10
): CityDefinition[] {
  const selected = new Set(selectedZones);
  const normalizedQuery = normalizeSearch(query);
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const candidates = getAllCityOptions().filter((entry) => !selected.has(entry.zone));
  if (tokens.length === 0) return candidates.slice(0, limit);

  const scored: { entry: CityDefinition; score: number; index: number }[] = [];
  candidates.forEach((entry, index) => {
    const cityNorm = normalizeSearch(entry.city);
    const aliasNorm = normalizeSearch((entry.aliases ?? []).join(" "));
    const countryNorm = normalizeSearch(entry.country);
    const zoneNorm = normalizeSearch(entry.zone);
    const haystack = `${cityNorm} ${aliasNorm} ${countryNorm} ${zoneNorm}`;
    if (!tokens.every((token) => haystack.includes(token))) return;

    let score = 6;
    if (cityNorm === normalizedQuery) score = 0;
    else if (cityNorm.startsWith(normalizedQuery)) score = 1;
    else if (aliasNorm.split(" ").some((word) => word === normalizedQuery)) score = 2;
    else if (cityNorm.includes(normalizedQuery)) score = 3;
    else if (aliasNorm.includes(normalizedQuery)) score = 4;
    else if (zoneNorm.includes(normalizedQuery)) score = 5;
    scored.push({ entry, score, index });
  });

  scored.sort((a, b) => a.score - b.score || a.index - b.index);
  return scored.slice(0, Math.max(0, limit)).map((item) => item.entry);
}

export function parseZonesParam(
  raw: string | null | undefined,
  limit = MAX_CITY_COUNT
): string[] {
  if (!raw) return [];
  const zones: string[] = [];
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const zone = canonicalizeZone(part.trim());
    if (!zone || seen.has(zone) || !isValidTimeZone(zone)) continue;
    seen.add(zone);
    zones.push(zone);
    if (zones.length >= limit) break;
  }
  return zones;
}

export function serializeZonesParam(zones: string[]): string {
  return zones.join(",");
}

export function parseStoredCities(raw: string | null): CityDefinition[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const zoneParts: string[] = [];
    for (const entry of parsed) {
      if (typeof entry === "string") {
        zoneParts.push(entry);
      } else if (
        entry &&
        typeof entry === "object" &&
        typeof (entry as { zone?: unknown }).zone === "string"
      ) {
        zoneParts.push((entry as { zone: string }).zone);
      }
    }
    return parseZonesParam(zoneParts.join(",")).map((zone) => resolveCityForZone(zone));
  } catch {
    return [];
  }
}

export function serializeStoredCities(cities: CityDefinition[]): string {
  return JSON.stringify(cities.map((city) => city.zone));
}

export function moveCity<T>(items: T[], from: number, to: number): T[] {
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= items.length ||
    to >= items.length
  ) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

export function msUntilNextSecond(timestampMs: number): number {
  const remainder = ((timestampMs % 1000) + 1000) % 1000;
  return remainder === 0 ? 1000 : 1000 - remainder;
}

export function snapPlannerMinutes(minutes: number, step = PLANNER_SLOT_MINUTES): number {
  if (!Number.isFinite(minutes)) return 0;
  const clamped = clamp(minutes, 0, 1440);
  const snapped = Math.round(clamped / step) * step;
  return clamp(snapped, 0, 1440 - step);
}

export function normalizeWorkingHours(
  input?: Partial<WorkingHours> | null
): WorkingHours {
  const startRaw = Number(input?.start ?? DEFAULT_WORKING_HOURS.start);
  const endRaw = Number(input?.end ?? DEFAULT_WORKING_HOURS.end);
  let start = Number.isFinite(startRaw)
    ? clamp(Math.round(startRaw), 0, 23)
    : DEFAULT_WORKING_HOURS.start;
  let end = Number.isFinite(endRaw)
    ? clamp(Math.round(endRaw), 1, 24)
    : DEFAULT_WORKING_HOURS.end;
  if (end <= start) {
    end = Math.min(24, start + 1);
    if (end <= start) start = Math.max(0, end - 1);
  }
  return { start, end };
}

export function isValidDateString(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function getPlannerWindowStart(date: string, localZone: string): Date {
  if (!isValidDateString(date)) throw new Error("Choose a valid date.");
  if (!isValidTimeZone(localZone)) throw new Error("Choose a valid local time zone.");
  return zonedWallTimeToUtc(date, "00:00", localZone);
}

/**
 * Build the fixed 24-hour strip data for a selected local date: 96 quarter-hour
 * slots aligned to the user's local midnight. Each city's working hours are
 * evaluated in that city's own wall-clock time via Intl.
 */
export function buildPlannerDay(options: {
  date: string;
  localZone: string;
  cities: PlannerCityInput[];
}): PlannerDayData {
  const { date, localZone, cities } = options;
  const windowStart = getPlannerWindowStart(date, localZone);
  const windowStartMs = windowStart.getTime();
  const slotInstants = Array.from(
    { length: PLANNER_SLOT_COUNT },
    (_, index) => windowStartMs + index * PLANNER_SLOT_MINUTES * 60000
  );

  const dayCities: PlannerDayCity[] = cities.map((city) => {
    if (!isValidTimeZone(city.zone)) throw new Error("Choose a valid city time zone.");
    const workingHours = normalizeWorkingHours(city.workingHours);
    const startMinutes = workingHours.start * 60;
    const endMinutes = workingHours.end * 60;
    const workingSlots = slotInstants.map((instantMs) => {
      const parts = getZonedClockParts(new Date(instantMs), city.zone);
      const localMinutes = parts.hour * 60 + parts.minute;
      return localMinutes >= startMinutes && localMinutes < endMinutes;
    });
    return {
      city: city.city,
      zone: city.zone,
      workingHours,
      workingSlots,
    };
  });

  const overlapSlots = new Array<boolean>(PLANNER_SLOT_COUNT).fill(false);
  if (dayCities.length > 0) {
    for (let index = 0; index < PLANNER_SLOT_COUNT; index += 1) {
      overlapSlots[index] = dayCities.every((city) => city.workingSlots[index]);
    }
  }

  const overlapRanges: PlannerMinuteRange[] = [];
  let rangeStartSlot: number | null = null;
  for (let index = 0; index < PLANNER_SLOT_COUNT; index += 1) {
    if (overlapSlots[index] && rangeStartSlot === null) {
      rangeStartSlot = index;
    }
    const isLast = index === PLANNER_SLOT_COUNT - 1;
    if (rangeStartSlot !== null && (!overlapSlots[index] || isLast)) {
      const endSlot = overlapSlots[index] ? index + 1 : index;
      overlapRanges.push({
        startMinute: rangeStartSlot * PLANNER_SLOT_MINUTES,
        endMinute: endSlot * PLANNER_SLOT_MINUTES,
      });
      rangeStartSlot = null;
    }
  }

  const rulerMarks: PlannerDayData["rulerMarks"] = [];
  for (let hour = 0; hour < 24; hour += 3) {
    const minute = hour * 60;
    const parts = getZonedClockParts(
      new Date(windowStartMs + minute * 60000),
      localZone
    );
    rulerMarks.push({
      minute,
      hour: parts.hour,
      minuteOfHour: parts.minute,
    });
  }

  return {
    date,
    localZone,
    windowStartMs,
    slotCount: PLANNER_SLOT_COUNT,
    cities: dayCities,
    overlapSlots,
    overlapRanges,
    rulerMarks,
  };
}

function formatTimeAtInstant(
  ms: number,
  timeZone: string,
  hour12: boolean
): string {
  return formatClockTime(getZonedClockParts(new Date(ms), timeZone), hour12, false);
}

export function buildPlannerView(
  day: PlannerDayData,
  markerMinutes: number,
  hour12: boolean
): MeetingPlannerData {
  const marker = clamp(
    Number.isFinite(markerMinutes) ? Math.round(markerMinutes) : 0,
    0,
    1439
  );
  const markerInstantMs = day.windowStartMs + marker * 60000;
  const markerInstant = new Date(markerInstantMs);
  const localParts = getZonedClockParts(markerInstant, day.localZone);
  const localDateKey = getDateKey(localParts);
  const localOffsetMinutes = offsetMinutesFromParts(markerInstantMs, localParts);
  const localTimeAtMarker = formatClockTime(localParts, hour12, false);
  const dateLabel = formatDateLongInZone(markerInstant, day.localZone);
  const localDateShortAtMarker = formatDateShortInZone(markerInstant, day.localZone);

  const overlapRanges: PlannerOverlapRange[] = day.overlapRanges.map((range) => {
    const startMs = day.windowStartMs + range.startMinute * 60000;
    const endMs = day.windowStartMs + range.endMinute * 60000;
    const startLabel = formatTimeAtInstant(startMs, day.localZone, hour12);
    const endLabel = formatTimeAtInstant(endMs, day.localZone, hour12);
    return {
      ...range,
      label: `${startLabel}–${endLabel}`,
    };
  });

  const overlapLabel =
    day.cities.length === 0
      ? "Add cities to compare working hours"
      : overlapRanges.length > 0
        ? `${overlapRanges.map((range) => range.label).join(", ")} your time`
        : "No shared working hours";

  const strips: PlannerStrip[] = day.cities.map((city) => {
    const parts = getZonedClockParts(markerInstant, city.zone);
    const zoneOffsetMinutes = offsetMinutesFromParts(markerInstantMs, parts);
    const diff = zoneOffsetMinutes - localOffsetMinutes;
    const localMinutes = parts.hour * 60 + parts.minute;
    const isWorkingAtMarker =
      localMinutes >= city.workingHours.start * 60 &&
      localMinutes < city.workingHours.end * 60;
    const relation = getDayRelation(getDateKey(parts), localDateKey);
    return {
      city: city.city,
      zone: city.zone,
      workingHours: city.workingHours,
      workingSlots: city.workingSlots,
      localTimeAtMarker: formatClockTime(parts, hour12, false),
      localDateAtMarker: formatDateShortInZone(markerInstant, city.zone),
      relation,
      relationLabel: dayRelationLabel(relation),
      offsetFromLocalMinutes: diff,
      offsetLabel: formatOffsetDifference(diff),
      isWorkingAtMarker,
    };
  });

  const workingRange = (hours: WorkingHours) =>
    `${pad2(hours.start)}:00–${pad2(hours.end)}:00`;
  const cityLines = strips.map((strip) => {
    const relation =
      strip.relation === "today" ? "" : ` (${strip.relationLabel})`;
    return `${strip.city} (${strip.zone}): ${strip.localTimeAtMarker}, ${strip.localDateAtMarker}${relation} — ${
      strip.isWorkingAtMarker ? "working hours" : "outside working hours"
    } (${workingRange(strip.workingHours)})`;
  });

  const summary = [
    `Meeting planner — ${dateLabel}`,
    `Your time (${day.localZone}): ${localTimeAtMarker}`,
    `Overlap: ${overlapLabel}`,
    "Duration: 60 minutes",
    "",
    ...cityLines,
  ].join("\n");

  return {
    date: day.date,
    localZone: day.localZone,
    dateLabel,
    localTimeAtMarker,
    localDateShortAtMarker,
    markerMinutes: marker,
    markerInstant,
    overlapSlots: day.overlapSlots,
    overlapRanges,
    overlapLabel,
    rulerMarks: day.rulerMarks.map((mark) => ({
      minute: mark.minute,
      label: formatHourTick(mark.hour, mark.minuteOfHour, hour12),
    })),
    strips,
    summary,
  };
}

function formatIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

/** Build a standard, client-side .ics calendar invite for the selected slot. */
export function buildIcsInvite(options: IcsInviteOptions): string {
  const duration = options.durationMinutes ?? 60;
  const start = options.start;
  const end = new Date(start.getTime() + duration * 60000);
  const stamp = options.stamp ?? new Date();
  const uid =
    options.uid ??
    `tooldrop-world-clock-${formatIcsUtc(start)}@tooldrop.online`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//tooldrop//World Clock Meeting Planner//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${escapeIcsText(uid)}`,
    `DTSTAMP:${formatIcsUtc(stamp)}`,
    `DTSTART:${formatIcsUtc(start)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(options.title)}`,
    `DESCRIPTION:${escapeIcsText(options.description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.join("\r\n")}\r\n`;
}

export const DEFAULT_CITIES: CityDefinition[] = DEFAULT_ZONE_IDS.map((zone) =>
  resolveCityForZone(zone)
);

export function findDefaultCity(zone: string): CityDefinition {
  return resolveCityForZone(zone);
}
