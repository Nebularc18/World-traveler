import type { ContinentKey } from "./continents";

export interface CountryRecord {
  code: string;
  code3: string;
  name: string;
  continent: ContinentKey;
  territory?: boolean;
}

export const countries: CountryRecord[] = [
  {
    "code": "ABK",
    "code3": "ABK",
    "name": "Abkhazia",
    "continent": "Asia",
    "territory": true
  },
  {
    "code": "ABY",
    "code3": "ABY",
    "name": "Abyei",
    "continent": "Africa",
    "territory": true
  },
  {
    "code": "AF",
    "code3": "AFG",
    "name": "Afghanistan",
    "continent": "Asia"
  },
  {
    "code": "AX",
    "code3": "ALA",
    "name": "Åland Islands",
    "continent": "Europe",
    "territory": true
  },
  {
    "code": "AL",
    "code3": "ALB",
    "name": "Albania",
    "continent": "Europe"
  },
  {
    "code": "DZ",
    "code3": "DZA",
    "name": "Algeria",
    "continent": "Africa"
  },
  {
    "code": "AS",
    "code3": "ASM",
    "name": "American Samoa",
    "continent": "Oceania",
    "territory": true
  },
  {
    "code": "AD",
    "code3": "AND",
    "name": "Andorra",
    "continent": "Europe"
  },
  {
    "code": "AO",
    "code3": "AGO",
    "name": "Angola",
    "continent": "Africa"
  },
  {
    "code": "AI",
    "code3": "AIA",
    "name": "Anguilla",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "AQ",
    "code3": "ATA",
    "name": "Antarctica",
    "continent": "Antarctica"
  },
  {
    "code": "AG",
    "code3": "ATG",
    "name": "Antigua and Barbuda",
    "continent": "North America"
  },
  {
    "code": "AR",
    "code3": "ARG",
    "name": "Argentina",
    "continent": "South America"
  },
  {
    "code": "AM",
    "code3": "ARM",
    "name": "Armenia",
    "continent": "Asia"
  },
  {
    "code": "AW",
    "code3": "ABW",
    "name": "Aruba",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "AU",
    "code3": "AUS",
    "name": "Australia",
    "continent": "Oceania"
  },
  {
    "code": "AT",
    "code3": "AUT",
    "name": "Austria",
    "continent": "Europe"
  },
  {
    "code": "AZ",
    "code3": "AZE",
    "name": "Azerbaijan",
    "continent": "Asia"
  },
  {
    "code": "BS",
    "code3": "BHS",
    "name": "Bahamas",
    "continent": "North America"
  },
  {
    "code": "BH",
    "code3": "BHR",
    "name": "Bahrain",
    "continent": "Asia"
  },
  {
    "code": "BD",
    "code3": "BGD",
    "name": "Bangladesh",
    "continent": "Asia"
  },
  {
    "code": "BB",
    "code3": "BRB",
    "name": "Barbados",
    "continent": "North America"
  },
  {
    "code": "BY",
    "code3": "BLR",
    "name": "Belarus",
    "continent": "Europe"
  },
  {
    "code": "BE",
    "code3": "BEL",
    "name": "Belgium",
    "continent": "Europe"
  },
  {
    "code": "BZ",
    "code3": "BLZ",
    "name": "Belize",
    "continent": "North America"
  },
  {
    "code": "BJ",
    "code3": "BEN",
    "name": "Benin",
    "continent": "Africa"
  },
  {
    "code": "BM",
    "code3": "BMU",
    "name": "Bermuda",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "BT",
    "code3": "BTN",
    "name": "Bhutan",
    "continent": "Asia"
  },
  {
    "code": "BO",
    "code3": "BOL",
    "name": "Bolivia",
    "continent": "South America"
  },
  {
    "code": "BA",
    "code3": "BIH",
    "name": "Bosnia and Herzegovina",
    "continent": "Europe"
  },
  {
    "code": "BW",
    "code3": "BWA",
    "name": "Botswana",
    "continent": "Africa"
  },
  {
    "code": "BR",
    "code3": "BRA",
    "name": "Brazil",
    "continent": "South America"
  },
  {
    "code": "VG",
    "code3": "VGB",
    "name": "British Virgin Islands",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "BN",
    "code3": "BRN",
    "name": "Brunei",
    "continent": "Asia"
  },
  {
    "code": "BG",
    "code3": "BGR",
    "name": "Bulgaria",
    "continent": "Europe"
  },
  {
    "code": "BF",
    "code3": "BFA",
    "name": "Burkina Faso",
    "continent": "Africa"
  },
  {
    "code": "BI",
    "code3": "BDI",
    "name": "Burundi",
    "continent": "Africa"
  },
  {
    "code": "KH",
    "code3": "KHM",
    "name": "Cambodia",
    "continent": "Asia"
  },
  {
    "code": "CM",
    "code3": "CMR",
    "name": "Cameroon",
    "continent": "Africa"
  },
  {
    "code": "CA",
    "code3": "CAN",
    "name": "Canada",
    "continent": "North America"
  },
  {
    "code": "CV",
    "code3": "CPV",
    "name": "Cape Verde",
    "continent": "Africa"
  },
  {
    "code": "KY",
    "code3": "CYM",
    "name": "Cayman Islands",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "CF",
    "code3": "CAF",
    "name": "Central African Republic",
    "continent": "Africa"
  },
  {
    "code": "TD",
    "code3": "TCD",
    "name": "Chad",
    "continent": "Africa"
  },
  {
    "code": "CL",
    "code3": "CHL",
    "name": "Chile",
    "continent": "South America"
  },
  {
    "code": "CN",
    "code3": "CHN",
    "name": "China",
    "continent": "Asia"
  },
  {
    "code": "CX",
    "code3": "CXR",
    "name": "Christmas Island",
    "continent": "Oceania",
    "territory": true
  },
  {
    "code": "CC",
    "code3": "CCK",
    "name": "Cocos (Keeling) Islands",
    "continent": "Oceania",
    "territory": true
  },
  {
    "code": "CO",
    "code3": "COL",
    "name": "Colombia",
    "continent": "South America"
  },
  {
    "code": "KM",
    "code3": "COM",
    "name": "Comoros",
    "continent": "Africa"
  },
  {
    "code": "CK",
    "code3": "COK",
    "name": "Cook Islands",
    "continent": "Oceania",
    "territory": true
  },
  {
    "code": "CR",
    "code3": "CRI",
    "name": "Costa Rica",
    "continent": "North America"
  },
  {
    "code": "CRM",
    "code3": "CRM",
    "name": "Crimea",
    "continent": "Europe",
    "territory": true
  },
  {
    "code": "HR",
    "code3": "HRV",
    "name": "Croatia",
    "continent": "Europe"
  },
  {
    "code": "CU",
    "code3": "CUB",
    "name": "Cuba",
    "continent": "North America"
  },
  {
    "code": "CW",
    "code3": "CUW",
    "name": "Curaçao",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "CY",
    "code3": "CYP",
    "name": "Cyprus",
    "continent": "Europe"
  },
  {
    "code": "CZ",
    "code3": "CZE",
    "name": "Czechia",
    "continent": "Europe"
  },
  {
    "code": "DK",
    "code3": "DNK",
    "name": "Denmark",
    "continent": "Europe"
  },
  {
    "code": "DJ",
    "code3": "DJI",
    "name": "Djibouti",
    "continent": "Africa"
  },
  {
    "code": "DM",
    "code3": "DMA",
    "name": "Dominica",
    "continent": "North America"
  },
  {
    "code": "DO",
    "code3": "DOM",
    "name": "Dominican Republic",
    "continent": "North America"
  },
  {
    "code": "CD",
    "code3": "COD",
    "name": "DR Congo",
    "continent": "Africa"
  },
  {
    "code": "EC",
    "code3": "ECU",
    "name": "Ecuador",
    "continent": "South America"
  },
  {
    "code": "EG",
    "code3": "EGY",
    "name": "Egypt",
    "continent": "Africa"
  },
  {
    "code": "SV",
    "code3": "SLV",
    "name": "El Salvador",
    "continent": "North America"
  },
  {
    "code": "GQ",
    "code3": "GNQ",
    "name": "Equatorial Guinea",
    "continent": "Africa"
  },
  {
    "code": "ER",
    "code3": "ERI",
    "name": "Eritrea",
    "continent": "Africa"
  },
  {
    "code": "EE",
    "code3": "EST",
    "name": "Estonia",
    "continent": "Europe"
  },
  {
    "code": "SZ",
    "code3": "SWZ",
    "name": "Eswatini",
    "continent": "Africa"
  },
  {
    "code": "ET",
    "code3": "ETH",
    "name": "Ethiopia",
    "continent": "Africa"
  },
  {
    "code": "FK",
    "code3": "FLK",
    "name": "Falkland Islands",
    "continent": "South America",
    "territory": true
  },
  {
    "code": "FO",
    "code3": "FRO",
    "name": "Faroe Islands",
    "continent": "Europe",
    "territory": true
  },
  {
    "code": "FJ",
    "code3": "FJI",
    "name": "Fiji",
    "continent": "Oceania"
  },
  {
    "code": "FI",
    "code3": "FIN",
    "name": "Finland",
    "continent": "Europe"
  },
  {
    "code": "FR",
    "code3": "FRA",
    "name": "France",
    "continent": "Europe"
  },
  {
    "code": "GF",
    "code3": "GUF",
    "name": "French Guiana",
    "continent": "South America",
    "territory": true
  },
  {
    "code": "PF",
    "code3": "PYF",
    "name": "French Polynesia",
    "continent": "Oceania",
    "territory": true
  },
  {
    "code": "GA",
    "code3": "GAB",
    "name": "Gabon",
    "continent": "Africa"
  },
  {
    "code": "GM",
    "code3": "GMB",
    "name": "Gambia",
    "continent": "Africa"
  },
  {
    "code": "GE",
    "code3": "GEO",
    "name": "Georgia",
    "continent": "Asia"
  },
  {
    "code": "DE",
    "code3": "DEU",
    "name": "Germany",
    "continent": "Europe"
  },
  {
    "code": "GH",
    "code3": "GHA",
    "name": "Ghana",
    "continent": "Africa"
  },
  {
    "code": "GI",
    "code3": "GIB",
    "name": "Gibraltar",
    "continent": "Europe",
    "territory": true
  },
  {
    "code": "GOL",
    "code3": "GOL",
    "name": "Golan Heights",
    "continent": "Asia",
    "territory": true
  },
  {
    "code": "GR",
    "code3": "GRC",
    "name": "Greece",
    "continent": "Europe"
  },
  {
    "code": "GL",
    "code3": "GRL",
    "name": "Greenland",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "GD",
    "code3": "GRD",
    "name": "Grenada",
    "continent": "North America"
  },
  {
    "code": "GP",
    "code3": "GLP",
    "name": "Guadeloupe",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "GU",
    "code3": "GUM",
    "name": "Guam",
    "continent": "Oceania",
    "territory": true
  },
  {
    "code": "GT",
    "code3": "GTM",
    "name": "Guatemala",
    "continent": "North America"
  },
  {
    "code": "GG",
    "code3": "GGY",
    "name": "Guernsey",
    "continent": "Europe",
    "territory": true
  },
  {
    "code": "GN",
    "code3": "GIN",
    "name": "Guinea",
    "continent": "Africa"
  },
  {
    "code": "GW",
    "code3": "GNB",
    "name": "Guinea-Bissau",
    "continent": "Africa"
  },
  {
    "code": "GY",
    "code3": "GUY",
    "name": "Guyana",
    "continent": "South America"
  },
  {
    "code": "HT",
    "code3": "HTI",
    "name": "Haiti",
    "continent": "North America"
  },
  {
    "code": "HN",
    "code3": "HND",
    "name": "Honduras",
    "continent": "North America"
  },
  {
    "code": "HK",
    "code3": "HKG",
    "name": "Hong Kong",
    "continent": "Asia",
    "territory": true
  },
  {
    "code": "HU",
    "code3": "HUN",
    "name": "Hungary",
    "continent": "Europe"
  },
  {
    "code": "IS",
    "code3": "ISL",
    "name": "Iceland",
    "continent": "Europe"
  },
  {
    "code": "IN",
    "code3": "IND",
    "name": "India",
    "continent": "Asia"
  },
  {
    "code": "ID",
    "code3": "IDN",
    "name": "Indonesia",
    "continent": "Asia"
  },
  {
    "code": "IR",
    "code3": "IRN",
    "name": "Iran",
    "continent": "Asia"
  },
  {
    "code": "IQ",
    "code3": "IRQ",
    "name": "Iraq",
    "continent": "Asia"
  },
  {
    "code": "IE",
    "code3": "IRL",
    "name": "Ireland",
    "continent": "Europe"
  },
  {
    "code": "IM",
    "code3": "IMN",
    "name": "Isle of Man",
    "continent": "Europe",
    "territory": true
  },
  {
    "code": "IL",
    "code3": "ISR",
    "name": "Israel",
    "continent": "Asia"
  },
  {
    "code": "IT",
    "code3": "ITA",
    "name": "Italy",
    "continent": "Europe"
  },
  {
    "code": "CI",
    "code3": "CIV",
    "name": "Ivory Coast",
    "continent": "Africa"
  },
  {
    "code": "JM",
    "code3": "JAM",
    "name": "Jamaica",
    "continent": "North America"
  },
  {
    "code": "JAK",
    "code3": "JAK",
    "name": "Jammu and Kashmir",
    "continent": "Asia",
    "territory": true
  },
  {
    "code": "JP",
    "code3": "JPN",
    "name": "Japan",
    "continent": "Asia"
  },
  {
    "code": "JE",
    "code3": "JEY",
    "name": "Jersey",
    "continent": "Europe",
    "territory": true
  },
  {
    "code": "JO",
    "code3": "JOR",
    "name": "Jordan",
    "continent": "Asia"
  },
  {
    "code": "KZ",
    "code3": "KAZ",
    "name": "Kazakhstan",
    "continent": "Asia"
  },
  {
    "code": "KE",
    "code3": "KEN",
    "name": "Kenya",
    "continent": "Africa"
  },
  {
    "code": "KI",
    "code3": "KIR",
    "name": "Kiribati",
    "continent": "Oceania"
  },
  {
    "code": "XK",
    "code3": "XK",
    "name": "Kosovo",
    "continent": "Europe",
    "territory": true
  },
  {
    "code": "KW",
    "code3": "KWT",
    "name": "Kuwait",
    "continent": "Asia"
  },
  {
    "code": "KG",
    "code3": "KGZ",
    "name": "Kyrgyzstan",
    "continent": "Asia"
  },
  {
    "code": "LA",
    "code3": "LAO",
    "name": "Laos",
    "continent": "Asia"
  },
  {
    "code": "LV",
    "code3": "LVA",
    "name": "Latvia",
    "continent": "Europe"
  },
  {
    "code": "LB",
    "code3": "LBN",
    "name": "Lebanon",
    "continent": "Asia"
  },
  {
    "code": "LS",
    "code3": "LSO",
    "name": "Lesotho",
    "continent": "Africa"
  },
  {
    "code": "LR",
    "code3": "LBR",
    "name": "Liberia",
    "continent": "Africa"
  },
  {
    "code": "LY",
    "code3": "LBY",
    "name": "Libya",
    "continent": "Africa"
  },
  {
    "code": "LI",
    "code3": "LIE",
    "name": "Liechtenstein",
    "continent": "Europe"
  },
  {
    "code": "LT",
    "code3": "LTU",
    "name": "Lithuania",
    "continent": "Europe"
  },
  {
    "code": "LU",
    "code3": "LUX",
    "name": "Luxembourg",
    "continent": "Europe"
  },
  {
    "code": "MO",
    "code3": "MAC",
    "name": "Macau",
    "continent": "Asia",
    "territory": true
  },
  {
    "code": "MG",
    "code3": "MDG",
    "name": "Madagascar",
    "continent": "Africa"
  },
  {
    "code": "MW",
    "code3": "MWI",
    "name": "Malawi",
    "continent": "Africa"
  },
  {
    "code": "MY",
    "code3": "MYS",
    "name": "Malaysia",
    "continent": "Asia"
  },
  {
    "code": "MV",
    "code3": "MDV",
    "name": "Maldives",
    "continent": "Asia"
  },
  {
    "code": "ML",
    "code3": "MLI",
    "name": "Mali",
    "continent": "Africa"
  },
  {
    "code": "MT",
    "code3": "MLT",
    "name": "Malta",
    "continent": "Europe"
  },
  {
    "code": "MH",
    "code3": "MHL",
    "name": "Marshall Islands",
    "continent": "Oceania"
  },
  {
    "code": "MQ",
    "code3": "MTQ",
    "name": "Martinique",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "MR",
    "code3": "MRT",
    "name": "Mauritania",
    "continent": "Africa"
  },
  {
    "code": "MU",
    "code3": "MUS",
    "name": "Mauritius",
    "continent": "Africa"
  },
  {
    "code": "YT",
    "code3": "MYT",
    "name": "Mayotte",
    "continent": "Africa",
    "territory": true
  },
  {
    "code": "MX",
    "code3": "MEX",
    "name": "Mexico",
    "continent": "North America"
  },
  {
    "code": "FM",
    "code3": "FSM",
    "name": "Micronesia",
    "continent": "Oceania"
  },
  {
    "code": "MD",
    "code3": "MDA",
    "name": "Moldova",
    "continent": "Europe"
  },
  {
    "code": "MC",
    "code3": "MCO",
    "name": "Monaco",
    "continent": "Europe"
  },
  {
    "code": "MN",
    "code3": "MNG",
    "name": "Mongolia",
    "continent": "Asia"
  },
  {
    "code": "ME",
    "code3": "MNE",
    "name": "Montenegro",
    "continent": "Europe"
  },
  {
    "code": "MS",
    "code3": "MSR",
    "name": "Montserrat",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "MA",
    "code3": "MAR",
    "name": "Morocco",
    "continent": "Africa"
  },
  {
    "code": "MZ",
    "code3": "MOZ",
    "name": "Mozambique",
    "continent": "Africa"
  },
  {
    "code": "MM",
    "code3": "MMR",
    "name": "Myanmar",
    "continent": "Asia"
  },
  {
    "code": "NA",
    "code3": "NAM",
    "name": "Namibia",
    "continent": "Africa"
  },
  {
    "code": "NR",
    "code3": "NRU",
    "name": "Nauru",
    "continent": "Oceania"
  },
  {
    "code": "NP",
    "code3": "NPL",
    "name": "Nepal",
    "continent": "Asia"
  },
  {
    "code": "NL",
    "code3": "NLD",
    "name": "Netherlands",
    "continent": "Europe"
  },
  {
    "code": "NC",
    "code3": "NCL",
    "name": "New Caledonia",
    "continent": "Oceania",
    "territory": true
  },
  {
    "code": "NZ",
    "code3": "NZL",
    "name": "New Zealand",
    "continent": "Oceania"
  },
  {
    "code": "NI",
    "code3": "NIC",
    "name": "Nicaragua",
    "continent": "North America"
  },
  {
    "code": "NE",
    "code3": "NER",
    "name": "Niger",
    "continent": "Africa"
  },
  {
    "code": "NG",
    "code3": "NGA",
    "name": "Nigeria",
    "continent": "Africa"
  },
  {
    "code": "NU",
    "code3": "NIU",
    "name": "Niue",
    "continent": "Oceania",
    "territory": true
  },
  {
    "code": "NF",
    "code3": "NFK",
    "name": "Norfolk Island",
    "continent": "Oceania",
    "territory": true
  },
  {
    "code": "KP",
    "code3": "PRK",
    "name": "North Korea",
    "continent": "Asia"
  },
  {
    "code": "MK",
    "code3": "MKD",
    "name": "North Macedonia",
    "continent": "Europe"
  },
  {
    "code": "NCY",
    "code3": "NCY",
    "name": "Northern Cyprus",
    "continent": "Asia",
    "territory": true
  },
  {
    "code": "MP",
    "code3": "MNP",
    "name": "Northern Mariana Islands",
    "continent": "Oceania",
    "territory": true
  },
  {
    "code": "NO",
    "code3": "NOR",
    "name": "Norway",
    "continent": "Europe"
  },
  {
    "code": "OM",
    "code3": "OMN",
    "name": "Oman",
    "continent": "Asia"
  },
  {
    "code": "PK",
    "code3": "PAK",
    "name": "Pakistan",
    "continent": "Asia"
  },
  {
    "code": "PW",
    "code3": "PLW",
    "name": "Palau",
    "continent": "Oceania"
  },
  {
    "code": "PS",
    "code3": "PSE",
    "name": "Palestine",
    "continent": "Asia"
  },
  {
    "code": "PA",
    "code3": "PAN",
    "name": "Panama",
    "continent": "North America"
  },
  {
    "code": "PG",
    "code3": "PNG",
    "name": "Papua New Guinea",
    "continent": "Oceania"
  },
  {
    "code": "PY",
    "code3": "PRY",
    "name": "Paraguay",
    "continent": "South America"
  },
  {
    "code": "PE",
    "code3": "PER",
    "name": "Peru",
    "continent": "South America"
  },
  {
    "code": "PH",
    "code3": "PHL",
    "name": "Philippines",
    "continent": "Asia"
  },
  {
    "code": "PN",
    "code3": "PCN",
    "name": "Pitcairn Islands",
    "continent": "Oceania",
    "territory": true
  },
  {
    "code": "PL",
    "code3": "POL",
    "name": "Poland",
    "continent": "Europe"
  },
  {
    "code": "PT",
    "code3": "PRT",
    "name": "Portugal",
    "continent": "Europe"
  },
  {
    "code": "PR",
    "code3": "PRI",
    "name": "Puerto Rico",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "QA",
    "code3": "QAT",
    "name": "Qatar",
    "continent": "Asia"
  },
  {
    "code": "CG",
    "code3": "COG",
    "name": "Republic of the Congo",
    "continent": "Africa"
  },
  {
    "code": "RE",
    "code3": "REU",
    "name": "Réunion",
    "continent": "Africa",
    "territory": true
  },
  {
    "code": "RO",
    "code3": "ROU",
    "name": "Romania",
    "continent": "Europe"
  },
  {
    "code": "RU",
    "code3": "RUS",
    "name": "Russia",
    "continent": "Europe"
  },
  {
    "code": "RW",
    "code3": "RWA",
    "name": "Rwanda",
    "continent": "Africa"
  },
  {
    "code": "BL",
    "code3": "BLM",
    "name": "Saint Barthélemy",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "SH",
    "code3": "SHN",
    "name": "Saint Helena, Ascension and Tristan da Cunha",
    "continent": "Africa",
    "territory": true
  },
  {
    "code": "KN",
    "code3": "KNA",
    "name": "Saint Kitts and Nevis",
    "continent": "North America"
  },
  {
    "code": "LC",
    "code3": "LCA",
    "name": "Saint Lucia",
    "continent": "North America"
  },
  {
    "code": "MF",
    "code3": "MAF",
    "name": "Saint Martin",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "PM",
    "code3": "SPM",
    "name": "Saint Pierre and Miquelon",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "VC",
    "code3": "VCT",
    "name": "Saint Vincent and the Grenadines",
    "continent": "North America"
  },
  {
    "code": "WS",
    "code3": "WSM",
    "name": "Samoa",
    "continent": "Oceania"
  },
  {
    "code": "SM",
    "code3": "SMR",
    "name": "San Marino",
    "continent": "Europe"
  },
  {
    "code": "ST",
    "code3": "STP",
    "name": "São Tomé and Príncipe",
    "continent": "Africa"
  },
  {
    "code": "SA",
    "code3": "SAU",
    "name": "Saudi Arabia",
    "continent": "Asia"
  },
  {
    "code": "SN",
    "code3": "SEN",
    "name": "Senegal",
    "continent": "Africa"
  },
  {
    "code": "RS",
    "code3": "SRB",
    "name": "Serbia",
    "continent": "Europe"
  },
  {
    "code": "SC",
    "code3": "SYC",
    "name": "Seychelles",
    "continent": "Africa"
  },
  {
    "code": "SL",
    "code3": "SLE",
    "name": "Sierra Leone",
    "continent": "Africa"
  },
  {
    "code": "SG",
    "code3": "SGP",
    "name": "Singapore",
    "continent": "Asia"
  },
  {
    "code": "SX",
    "code3": "SXM",
    "name": "Sint Maarten",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "SK",
    "code3": "SVK",
    "name": "Slovakia",
    "continent": "Europe"
  },
  {
    "code": "SI",
    "code3": "SVN",
    "name": "Slovenia",
    "continent": "Europe"
  },
  {
    "code": "SB",
    "code3": "SLB",
    "name": "Solomon Islands",
    "continent": "Oceania"
  },
  {
    "code": "SO",
    "code3": "SOM",
    "name": "Somalia",
    "continent": "Africa"
  },
  {
    "code": "SOL",
    "code3": "SOL",
    "name": "Somaliland",
    "continent": "Africa",
    "territory": true
  },
  {
    "code": "ZA",
    "code3": "ZAF",
    "name": "South Africa",
    "continent": "Africa"
  },
  {
    "code": "KR",
    "code3": "KOR",
    "name": "South Korea",
    "continent": "Asia"
  },
  {
    "code": "OSS",
    "code3": "OSS",
    "name": "South Ossetia",
    "continent": "Asia",
    "territory": true
  },
  {
    "code": "SS",
    "code3": "SSD",
    "name": "South Sudan",
    "continent": "Africa"
  },
  {
    "code": "ES",
    "code3": "ESP",
    "name": "Spain",
    "continent": "Europe"
  },
  {
    "code": "LK",
    "code3": "LKA",
    "name": "Sri Lanka",
    "continent": "Asia"
  },
  {
    "code": "SD",
    "code3": "SDN",
    "name": "Sudan",
    "continent": "Africa"
  },
  {
    "code": "SR",
    "code3": "SUR",
    "name": "Suriname",
    "continent": "South America"
  },
  {
    "code": "SJ",
    "code3": "SJM",
    "name": "Svalbard and Jan Mayen",
    "continent": "Europe",
    "territory": true
  },
  {
    "code": "SE",
    "code3": "SWE",
    "name": "Sweden",
    "continent": "Europe"
  },
  {
    "code": "CH",
    "code3": "CHE",
    "name": "Switzerland",
    "continent": "Europe"
  },
  {
    "code": "SY",
    "code3": "SYR",
    "name": "Syria",
    "continent": "Asia"
  },
  {
    "code": "TW",
    "code3": "TWN",
    "name": "Taiwan",
    "continent": "Asia",
    "territory": true
  },
  {
    "code": "TJ",
    "code3": "TJK",
    "name": "Tajikistan",
    "continent": "Asia"
  },
  {
    "code": "TZ",
    "code3": "TZA",
    "name": "Tanzania",
    "continent": "Africa"
  },
  {
    "code": "TH",
    "code3": "THA",
    "name": "Thailand",
    "continent": "Asia"
  },
  {
    "code": "TL",
    "code3": "TLS",
    "name": "Timor-Leste",
    "continent": "Asia"
  },
  {
    "code": "TG",
    "code3": "TGO",
    "name": "Togo",
    "continent": "Africa"
  },
  {
    "code": "TK",
    "code3": "TKL",
    "name": "Tokelau",
    "continent": "Oceania",
    "territory": true
  },
  {
    "code": "TO",
    "code3": "TON",
    "name": "Tonga",
    "continent": "Oceania"
  },
  {
    "code": "TRN",
    "code3": "TRN",
    "name": "Transnistria",
    "continent": "Europe",
    "territory": true
  },
  {
    "code": "TT",
    "code3": "TTO",
    "name": "Trinidad and Tobago",
    "continent": "North America"
  },
  {
    "code": "TN",
    "code3": "TUN",
    "name": "Tunisia",
    "continent": "Africa"
  },
  {
    "code": "TR",
    "code3": "TUR",
    "name": "Türkiye",
    "continent": "Asia"
  },
  {
    "code": "TM",
    "code3": "TKM",
    "name": "Turkmenistan",
    "continent": "Asia"
  },
  {
    "code": "TC",
    "code3": "TCA",
    "name": "Turks and Caicos Islands",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "TV",
    "code3": "TUV",
    "name": "Tuvalu",
    "continent": "Oceania"
  },
  {
    "code": "UG",
    "code3": "UGA",
    "name": "Uganda",
    "continent": "Africa"
  },
  {
    "code": "UA",
    "code3": "UKR",
    "name": "Ukraine",
    "continent": "Europe"
  },
  {
    "code": "AE",
    "code3": "ARE",
    "name": "United Arab Emirates",
    "continent": "Asia"
  },
  {
    "code": "GB",
    "code3": "GBR",
    "name": "United Kingdom",
    "continent": "Europe"
  },
  {
    "code": "US",
    "code3": "USA",
    "name": "United States",
    "continent": "North America"
  },
  {
    "code": "VI",
    "code3": "VIR",
    "name": "United States Virgin Islands",
    "continent": "North America",
    "territory": true
  },
  {
    "code": "UY",
    "code3": "URY",
    "name": "Uruguay",
    "continent": "South America"
  },
  {
    "code": "UZ",
    "code3": "UZB",
    "name": "Uzbekistan",
    "continent": "Asia"
  },
  {
    "code": "VU",
    "code3": "VUT",
    "name": "Vanuatu",
    "continent": "Oceania"
  },
  {
    "code": "VA",
    "code3": "VAT",
    "name": "Vatican City",
    "continent": "Europe"
  },
  {
    "code": "VE",
    "code3": "VEN",
    "name": "Venezuela",
    "continent": "South America"
  },
  {
    "code": "VN",
    "code3": "VNM",
    "name": "Vietnam",
    "continent": "Asia"
  },
  {
    "code": "WF",
    "code3": "WLF",
    "name": "Wallis and Futuna",
    "continent": "Oceania",
    "territory": true
  },
  {
    "code": "EH",
    "code3": "ESH",
    "name": "Western Sahara",
    "continent": "Africa",
    "territory": true
  },
  {
    "code": "YE",
    "code3": "YEM",
    "name": "Yemen",
    "continent": "Asia"
  },
  {
    "code": "ZM",
    "code3": "ZMB",
    "name": "Zambia",
    "continent": "Africa"
  },
  {
    "code": "ZW",
    "code3": "ZWE",
    "name": "Zimbabwe",
    "continent": "Africa"
  }
];

export const countriesByCode: Record<string, CountryRecord> = Object.fromEntries(
  countries.map((country) => [country.code, country]),
);
