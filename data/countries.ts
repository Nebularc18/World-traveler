import type { ContinentKey } from "./continents";

export interface CountryRecord {
  code: string;
  code3: string;
  name: string;
  continent: ContinentKey;
  area?: number;
  territory?: boolean;
}

export const countries: CountryRecord[] = [
  {
    "code": "ABK",
    "code3": "ABK",
    "name": "Abkhazia",
    "continent": "Asia",
    "area": 8665,
    "territory": true
  },
  {
    "code": "ABY",
    "code3": "ABY",
    "name": "Abyei",
    "continent": "Africa",
    "area": 10546,
    "territory": true
  },
  {
    "code": "AF",
    "code3": "AFG",
    "name": "Afghanistan",
    "continent": "Asia",
    "area": 652230
  },
  {
    "code": "AX",
    "code3": "ALA",
    "name": "Åland Islands",
    "continent": "Europe",
    "area": 1580,
    "territory": true
  },
  {
    "code": "AL",
    "code3": "ALB",
    "name": "Albania",
    "continent": "Europe",
    "area": 28748
  },
  {
    "code": "DZ",
    "code3": "DZA",
    "name": "Algeria",
    "continent": "Africa",
    "area": 2381741
  },
  {
    "code": "AS",
    "code3": "ASM",
    "name": "American Samoa",
    "continent": "Oceania",
    "area": 199,
    "territory": true
  },
  {
    "code": "AD",
    "code3": "AND",
    "name": "Andorra",
    "continent": "Europe",
    "area": 468
  },
  {
    "code": "AO",
    "code3": "AGO",
    "name": "Angola",
    "continent": "Africa",
    "area": 1246700
  },
  {
    "code": "AI",
    "code3": "AIA",
    "name": "Anguilla",
    "continent": "North America",
    "area": 91,
    "territory": true
  },
  {
    "code": "AQ",
    "code3": "ATA",
    "name": "Antarctica",
    "continent": "Antarctica",
    "area": 14000000
  },
  {
    "code": "AG",
    "code3": "ATG",
    "name": "Antigua and Barbuda",
    "continent": "North America",
    "area": 442
  },
  {
    "code": "AR",
    "code3": "ARG",
    "name": "Argentina",
    "continent": "South America",
    "area": 2780400
  },
  {
    "code": "AM",
    "code3": "ARM",
    "name": "Armenia",
    "continent": "Asia",
    "area": 29743
  },
  {
    "code": "AW",
    "code3": "ABW",
    "name": "Aruba",
    "continent": "North America",
    "area": 180,
    "territory": true
  },
  {
    "code": "AU",
    "code3": "AUS",
    "name": "Australia",
    "continent": "Oceania",
    "area": 7692024
  },
  {
    "code": "AT",
    "code3": "AUT",
    "name": "Austria",
    "continent": "Europe",
    "area": 83871
  },
  {
    "code": "AZ",
    "code3": "AZE",
    "name": "Azerbaijan",
    "continent": "Asia",
    "area": 86600
  },
  {
    "code": "BS",
    "code3": "BHS",
    "name": "Bahamas",
    "continent": "North America",
    "area": 13943
  },
  {
    "code": "BH",
    "code3": "BHR",
    "name": "Bahrain",
    "continent": "Asia",
    "area": 765
  },
  {
    "code": "BD",
    "code3": "BGD",
    "name": "Bangladesh",
    "continent": "Asia",
    "area": 147570
  },
  {
    "code": "BB",
    "code3": "BRB",
    "name": "Barbados",
    "continent": "North America",
    "area": 430
  },
  {
    "code": "BY",
    "code3": "BLR",
    "name": "Belarus",
    "continent": "Europe",
    "area": 207600
  },
  {
    "code": "BE",
    "code3": "BEL",
    "name": "Belgium",
    "continent": "Europe",
    "area": 30528
  },
  {
    "code": "BZ",
    "code3": "BLZ",
    "name": "Belize",
    "continent": "North America",
    "area": 22966
  },
  {
    "code": "BJ",
    "code3": "BEN",
    "name": "Benin",
    "continent": "Africa",
    "area": 112622
  },
  {
    "code": "BM",
    "code3": "BMU",
    "name": "Bermuda",
    "continent": "North America",
    "area": 54,
    "territory": true
  },
  {
    "code": "BT",
    "code3": "BTN",
    "name": "Bhutan",
    "continent": "Asia",
    "area": 38394
  },
  {
    "code": "BO",
    "code3": "BOL",
    "name": "Bolivia",
    "continent": "South America",
    "area": 1098581
  },
  {
    "code": "BA",
    "code3": "BIH",
    "name": "Bosnia and Herzegovina",
    "continent": "Europe",
    "area": 51209
  },
  {
    "code": "BW",
    "code3": "BWA",
    "name": "Botswana",
    "continent": "Africa",
    "area": 582000
  },
  {
    "code": "BR",
    "code3": "BRA",
    "name": "Brazil",
    "continent": "South America",
    "area": 8515767
  },
  {
    "code": "VG",
    "code3": "VGB",
    "name": "British Virgin Islands",
    "continent": "North America",
    "area": 151,
    "territory": true
  },
  {
    "code": "BN",
    "code3": "BRN",
    "name": "Brunei",
    "continent": "Asia",
    "area": 5765
  },
  {
    "code": "BG",
    "code3": "BGR",
    "name": "Bulgaria",
    "continent": "Europe",
    "area": 110879
  },
  {
    "code": "BF",
    "code3": "BFA",
    "name": "Burkina Faso",
    "continent": "Africa",
    "area": 272967
  },
  {
    "code": "BI",
    "code3": "BDI",
    "name": "Burundi",
    "continent": "Africa",
    "area": 27834
  },
  {
    "code": "KH",
    "code3": "KHM",
    "name": "Cambodia",
    "continent": "Asia",
    "area": 181035
  },
  {
    "code": "CM",
    "code3": "CMR",
    "name": "Cameroon",
    "continent": "Africa",
    "area": 475442
  },
  {
    "code": "CA",
    "code3": "CAN",
    "name": "Canada",
    "continent": "North America",
    "area": 9984670
  },
  {
    "code": "CV",
    "code3": "CPV",
    "name": "Cape Verde",
    "continent": "Africa",
    "area": 4033
  },
  {
    "code": "KY",
    "code3": "CYM",
    "name": "Cayman Islands",
    "continent": "North America",
    "area": 264,
    "territory": true
  },
  {
    "code": "CF",
    "code3": "CAF",
    "name": "Central African Republic",
    "continent": "Africa",
    "area": 622984
  },
  {
    "code": "TD",
    "code3": "TCD",
    "name": "Chad",
    "continent": "Africa",
    "area": 1284000
  },
  {
    "code": "CL",
    "code3": "CHL",
    "name": "Chile",
    "continent": "South America",
    "area": 756102
  },
  {
    "code": "CN",
    "code3": "CHN",
    "name": "China",
    "continent": "Asia",
    "area": 9706961
  },
  {
    "code": "CX",
    "code3": "CXR",
    "name": "Christmas Island",
    "continent": "Oceania",
    "area": 135,
    "territory": true
  },
  {
    "code": "CC",
    "code3": "CCK",
    "name": "Cocos (Keeling) Islands",
    "continent": "Oceania",
    "area": 14,
    "territory": true
  },
  {
    "code": "CO",
    "code3": "COL",
    "name": "Colombia",
    "continent": "South America",
    "area": 1141748
  },
  {
    "code": "KM",
    "code3": "COM",
    "name": "Comoros",
    "continent": "Africa",
    "area": 1862
  },
  {
    "code": "CK",
    "code3": "COK",
    "name": "Cook Islands",
    "continent": "Oceania",
    "area": 236,
    "territory": true
  },
  {
    "code": "CR",
    "code3": "CRI",
    "name": "Costa Rica",
    "continent": "North America",
    "area": 51100
  },
  {
    "code": "CRM",
    "code3": "CRM",
    "name": "Crimea",
    "continent": "Europe",
    "area": 27000,
    "territory": true
  },
  {
    "code": "HR",
    "code3": "HRV",
    "name": "Croatia",
    "continent": "Europe",
    "area": 56594
  },
  {
    "code": "CU",
    "code3": "CUB",
    "name": "Cuba",
    "continent": "North America",
    "area": 109884
  },
  {
    "code": "CW",
    "code3": "CUW",
    "name": "Curaçao",
    "continent": "North America",
    "area": 444,
    "territory": true
  },
  {
    "code": "CY",
    "code3": "CYP",
    "name": "Cyprus",
    "continent": "Europe",
    "area": 9251
  },
  {
    "code": "CZ",
    "code3": "CZE",
    "name": "Czechia",
    "continent": "Europe",
    "area": 78865
  },
  {
    "code": "DK",
    "code3": "DNK",
    "name": "Denmark",
    "continent": "Europe",
    "area": 43094
  },
  {
    "code": "DJ",
    "code3": "DJI",
    "name": "Djibouti",
    "continent": "Africa",
    "area": 23200
  },
  {
    "code": "DM",
    "code3": "DMA",
    "name": "Dominica",
    "continent": "North America",
    "area": 751
  },
  {
    "code": "DO",
    "code3": "DOM",
    "name": "Dominican Republic",
    "continent": "North America",
    "area": 48671
  },
  {
    "code": "CD",
    "code3": "COD",
    "name": "DR Congo",
    "continent": "Africa",
    "area": 2344858
  },
  {
    "code": "EC",
    "code3": "ECU",
    "name": "Ecuador",
    "continent": "South America",
    "area": 276841
  },
  {
    "code": "EG",
    "code3": "EGY",
    "name": "Egypt",
    "continent": "Africa",
    "area": 1002450
  },
  {
    "code": "SV",
    "code3": "SLV",
    "name": "El Salvador",
    "continent": "North America",
    "area": 21041
  },
  {
    "code": "GQ",
    "code3": "GNQ",
    "name": "Equatorial Guinea",
    "continent": "Africa",
    "area": 28051
  },
  {
    "code": "ER",
    "code3": "ERI",
    "name": "Eritrea",
    "continent": "Africa",
    "area": 117600
  },
  {
    "code": "EE",
    "code3": "EST",
    "name": "Estonia",
    "continent": "Europe",
    "area": 45227
  },
  {
    "code": "SZ",
    "code3": "SWZ",
    "name": "Eswatini",
    "continent": "Africa",
    "area": 17364
  },
  {
    "code": "ET",
    "code3": "ETH",
    "name": "Ethiopia",
    "continent": "Africa",
    "area": 1104300
  },
  {
    "code": "FK",
    "code3": "FLK",
    "name": "Falkland Islands",
    "continent": "South America",
    "area": 12173,
    "territory": true
  },
  {
    "code": "FO",
    "code3": "FRO",
    "name": "Faroe Islands",
    "continent": "Europe",
    "area": 1393,
    "territory": true
  },
  {
    "code": "FJ",
    "code3": "FJI",
    "name": "Fiji",
    "continent": "Oceania",
    "area": 18272
  },
  {
    "code": "FI",
    "code3": "FIN",
    "name": "Finland",
    "continent": "Europe",
    "area": 338424
  },
  {
    "code": "FR",
    "code3": "FRA",
    "name": "France",
    "continent": "Europe",
    "area": 551695
  },
  {
    "code": "GF",
    "code3": "GUF",
    "name": "French Guiana",
    "continent": "South America",
    "area": 83534,
    "territory": true
  },
  {
    "code": "PF",
    "code3": "PYF",
    "name": "French Polynesia",
    "continent": "Oceania",
    "area": 4167,
    "territory": true
  },
  {
    "code": "GA",
    "code3": "GAB",
    "name": "Gabon",
    "continent": "Africa",
    "area": 267668
  },
  {
    "code": "GM",
    "code3": "GMB",
    "name": "Gambia",
    "continent": "Africa",
    "area": 10689
  },
  {
    "code": "GE",
    "code3": "GEO",
    "name": "Georgia",
    "continent": "Asia",
    "area": 69700
  },
  {
    "code": "DE",
    "code3": "DEU",
    "name": "Germany",
    "continent": "Europe",
    "area": 357114
  },
  {
    "code": "GH",
    "code3": "GHA",
    "name": "Ghana",
    "continent": "Africa",
    "area": 238533
  },
  {
    "code": "GI",
    "code3": "GIB",
    "name": "Gibraltar",
    "continent": "Europe",
    "area": 6,
    "territory": true
  },
  {
    "code": "GOL",
    "code3": "GOL",
    "name": "Golan Heights",
    "continent": "Asia",
    "area": 1800,
    "territory": true
  },
  {
    "code": "GR",
    "code3": "GRC",
    "name": "Greece",
    "continent": "Europe",
    "area": 131990
  },
  {
    "code": "GL",
    "code3": "GRL",
    "name": "Greenland",
    "continent": "North America",
    "area": 2166086,
    "territory": true
  },
  {
    "code": "GD",
    "code3": "GRD",
    "name": "Grenada",
    "continent": "North America",
    "area": 344
  },
  {
    "code": "GP",
    "code3": "GLP",
    "name": "Guadeloupe",
    "continent": "North America",
    "area": 1628,
    "territory": true
  },
  {
    "code": "GU",
    "code3": "GUM",
    "name": "Guam",
    "continent": "Oceania",
    "area": 549,
    "territory": true
  },
  {
    "code": "GT",
    "code3": "GTM",
    "name": "Guatemala",
    "continent": "North America",
    "area": 108889
  },
  {
    "code": "GG",
    "code3": "GGY",
    "name": "Guernsey",
    "continent": "Europe",
    "area": 78,
    "territory": true
  },
  {
    "code": "GN",
    "code3": "GIN",
    "name": "Guinea",
    "continent": "Africa",
    "area": 245857
  },
  {
    "code": "GW",
    "code3": "GNB",
    "name": "Guinea-Bissau",
    "continent": "Africa",
    "area": 36125
  },
  {
    "code": "GY",
    "code3": "GUY",
    "name": "Guyana",
    "continent": "South America",
    "area": 214969
  },
  {
    "code": "HT",
    "code3": "HTI",
    "name": "Haiti",
    "continent": "North America",
    "area": 27750
  },
  {
    "code": "HN",
    "code3": "HND",
    "name": "Honduras",
    "continent": "North America",
    "area": 112492
  },
  {
    "code": "HK",
    "code3": "HKG",
    "name": "Hong Kong",
    "continent": "Asia",
    "area": 1104,
    "territory": true
  },
  {
    "code": "HU",
    "code3": "HUN",
    "name": "Hungary",
    "continent": "Europe",
    "area": 93028
  },
  {
    "code": "IS",
    "code3": "ISL",
    "name": "Iceland",
    "continent": "Europe",
    "area": 103000
  },
  {
    "code": "IN",
    "code3": "IND",
    "name": "India",
    "continent": "Asia",
    "area": 3287590
  },
  {
    "code": "ID",
    "code3": "IDN",
    "name": "Indonesia",
    "continent": "Asia",
    "area": 1904569
  },
  {
    "code": "IR",
    "code3": "IRN",
    "name": "Iran",
    "continent": "Asia",
    "area": 1648195
  },
  {
    "code": "IQ",
    "code3": "IRQ",
    "name": "Iraq",
    "continent": "Asia",
    "area": 438317
  },
  {
    "code": "IE",
    "code3": "IRL",
    "name": "Ireland",
    "continent": "Europe",
    "area": 70273
  },
  {
    "code": "IM",
    "code3": "IMN",
    "name": "Isle of Man",
    "continent": "Europe",
    "area": 572,
    "territory": true
  },
  {
    "code": "IL",
    "code3": "ISR",
    "name": "Israel",
    "continent": "Asia",
    "area": 20770
  },
  {
    "code": "IT",
    "code3": "ITA",
    "name": "Italy",
    "continent": "Europe",
    "area": 301336
  },
  {
    "code": "CI",
    "code3": "CIV",
    "name": "Ivory Coast",
    "continent": "Africa",
    "area": 322463
  },
  {
    "code": "JM",
    "code3": "JAM",
    "name": "Jamaica",
    "continent": "North America",
    "area": 10991
  },
  {
    "code": "JAK",
    "code3": "JAK",
    "name": "Jammu and Kashmir",
    "continent": "Asia",
    "area": 222236,
    "territory": true
  },
  {
    "code": "JP",
    "code3": "JPN",
    "name": "Japan",
    "continent": "Asia",
    "area": 377930
  },
  {
    "code": "JE",
    "code3": "JEY",
    "name": "Jersey",
    "continent": "Europe",
    "area": 116,
    "territory": true
  },
  {
    "code": "JO",
    "code3": "JOR",
    "name": "Jordan",
    "continent": "Asia",
    "area": 89342
  },
  {
    "code": "KZ",
    "code3": "KAZ",
    "name": "Kazakhstan",
    "continent": "Asia",
    "area": 2724900
  },
  {
    "code": "KE",
    "code3": "KEN",
    "name": "Kenya",
    "continent": "Africa",
    "area": 580367
  },
  {
    "code": "KI",
    "code3": "KIR",
    "name": "Kiribati",
    "continent": "Oceania",
    "area": 811
  },
  {
    "code": "XK",
    "code3": "XK",
    "name": "Kosovo",
    "continent": "Europe",
    "area": 10887,
    "territory": true
  },
  {
    "code": "KW",
    "code3": "KWT",
    "name": "Kuwait",
    "continent": "Asia",
    "area": 17818
  },
  {
    "code": "KG",
    "code3": "KGZ",
    "name": "Kyrgyzstan",
    "continent": "Asia",
    "area": 199951
  },
  {
    "code": "LA",
    "code3": "LAO",
    "name": "Laos",
    "continent": "Asia",
    "area": 236800
  },
  {
    "code": "LV",
    "code3": "LVA",
    "name": "Latvia",
    "continent": "Europe",
    "area": 64559
  },
  {
    "code": "LB",
    "code3": "LBN",
    "name": "Lebanon",
    "continent": "Asia",
    "area": 10452
  },
  {
    "code": "LS",
    "code3": "LSO",
    "name": "Lesotho",
    "continent": "Africa",
    "area": 30355
  },
  {
    "code": "LR",
    "code3": "LBR",
    "name": "Liberia",
    "continent": "Africa",
    "area": 111369
  },
  {
    "code": "LY",
    "code3": "LBY",
    "name": "Libya",
    "continent": "Africa",
    "area": 1759540
  },
  {
    "code": "LI",
    "code3": "LIE",
    "name": "Liechtenstein",
    "continent": "Europe",
    "area": 160
  },
  {
    "code": "LT",
    "code3": "LTU",
    "name": "Lithuania",
    "continent": "Europe",
    "area": 65300
  },
  {
    "code": "LU",
    "code3": "LUX",
    "name": "Luxembourg",
    "continent": "Europe",
    "area": 2586
  },
  {
    "code": "MO",
    "code3": "MAC",
    "name": "Macau",
    "continent": "Asia",
    "area": 30,
    "territory": true
  },
  {
    "code": "MG",
    "code3": "MDG",
    "name": "Madagascar",
    "continent": "Africa",
    "area": 587041
  },
  {
    "code": "MW",
    "code3": "MWI",
    "name": "Malawi",
    "continent": "Africa",
    "area": 118484
  },
  {
    "code": "MY",
    "code3": "MYS",
    "name": "Malaysia",
    "continent": "Asia",
    "area": 330803
  },
  {
    "code": "MV",
    "code3": "MDV",
    "name": "Maldives",
    "continent": "Asia",
    "area": 300
  },
  {
    "code": "ML",
    "code3": "MLI",
    "name": "Mali",
    "continent": "Africa",
    "area": 1240192
  },
  {
    "code": "MT",
    "code3": "MLT",
    "name": "Malta",
    "continent": "Europe",
    "area": 316
  },
  {
    "code": "MH",
    "code3": "MHL",
    "name": "Marshall Islands",
    "continent": "Oceania",
    "area": 181
  },
  {
    "code": "MQ",
    "code3": "MTQ",
    "name": "Martinique",
    "continent": "North America",
    "area": 1128,
    "territory": true
  },
  {
    "code": "MR",
    "code3": "MRT",
    "name": "Mauritania",
    "continent": "Africa",
    "area": 1030700
  },
  {
    "code": "MU",
    "code3": "MUS",
    "name": "Mauritius",
    "continent": "Africa",
    "area": 2040
  },
  {
    "code": "YT",
    "code3": "MYT",
    "name": "Mayotte",
    "continent": "Africa",
    "area": 374,
    "territory": true
  },
  {
    "code": "MX",
    "code3": "MEX",
    "name": "Mexico",
    "continent": "North America",
    "area": 1964375
  },
  {
    "code": "FM",
    "code3": "FSM",
    "name": "Micronesia",
    "continent": "Oceania",
    "area": 702
  },
  {
    "code": "MD",
    "code3": "MDA",
    "name": "Moldova",
    "continent": "Europe",
    "area": 33846
  },
  {
    "code": "MC",
    "code3": "MCO",
    "name": "Monaco",
    "continent": "Europe",
    "area": 2.02
  },
  {
    "code": "MN",
    "code3": "MNG",
    "name": "Mongolia",
    "continent": "Asia",
    "area": 1564110
  },
  {
    "code": "ME",
    "code3": "MNE",
    "name": "Montenegro",
    "continent": "Europe",
    "area": 13812
  },
  {
    "code": "MS",
    "code3": "MSR",
    "name": "Montserrat",
    "continent": "North America",
    "area": 102,
    "territory": true
  },
  {
    "code": "MA",
    "code3": "MAR",
    "name": "Morocco",
    "continent": "Africa",
    "area": 446550
  },
  {
    "code": "MZ",
    "code3": "MOZ",
    "name": "Mozambique",
    "continent": "Africa",
    "area": 801590
  },
  {
    "code": "MM",
    "code3": "MMR",
    "name": "Myanmar",
    "continent": "Asia",
    "area": 676578
  },
  {
    "code": "NA",
    "code3": "NAM",
    "name": "Namibia",
    "continent": "Africa",
    "area": 825615
  },
  {
    "code": "NR",
    "code3": "NRU",
    "name": "Nauru",
    "continent": "Oceania",
    "area": 21
  },
  {
    "code": "NP",
    "code3": "NPL",
    "name": "Nepal",
    "continent": "Asia",
    "area": 147181
  },
  {
    "code": "NL",
    "code3": "NLD",
    "name": "Netherlands",
    "continent": "Europe",
    "area": 41850
  },
  {
    "code": "NC",
    "code3": "NCL",
    "name": "New Caledonia",
    "continent": "Oceania",
    "area": 18575,
    "territory": true
  },
  {
    "code": "NZ",
    "code3": "NZL",
    "name": "New Zealand",
    "continent": "Oceania",
    "area": 270467
  },
  {
    "code": "NI",
    "code3": "NIC",
    "name": "Nicaragua",
    "continent": "North America",
    "area": 130373
  },
  {
    "code": "NE",
    "code3": "NER",
    "name": "Niger",
    "continent": "Africa",
    "area": 1267000
  },
  {
    "code": "NG",
    "code3": "NGA",
    "name": "Nigeria",
    "continent": "Africa",
    "area": 923768
  },
  {
    "code": "NU",
    "code3": "NIU",
    "name": "Niue",
    "continent": "Oceania",
    "area": 260,
    "territory": true
  },
  {
    "code": "NF",
    "code3": "NFK",
    "name": "Norfolk Island",
    "continent": "Oceania",
    "area": 36,
    "territory": true
  },
  {
    "code": "KP",
    "code3": "PRK",
    "name": "North Korea",
    "continent": "Asia",
    "area": 120538
  },
  {
    "code": "MK",
    "code3": "MKD",
    "name": "North Macedonia",
    "continent": "Europe",
    "area": 25713
  },
  {
    "code": "NCY",
    "code3": "NCY",
    "name": "Northern Cyprus",
    "continent": "Asia",
    "area": 3355,
    "territory": true
  },
  {
    "code": "MP",
    "code3": "MNP",
    "name": "Northern Mariana Islands",
    "continent": "Oceania",
    "area": 464,
    "territory": true
  },
  {
    "code": "NO",
    "code3": "NOR",
    "name": "Norway",
    "continent": "Europe",
    "area": 323802
  },
  {
    "code": "OM",
    "code3": "OMN",
    "name": "Oman",
    "continent": "Asia",
    "area": 309500
  },
  {
    "code": "PK",
    "code3": "PAK",
    "name": "Pakistan",
    "continent": "Asia",
    "area": 881912
  },
  {
    "code": "PW",
    "code3": "PLW",
    "name": "Palau",
    "continent": "Oceania",
    "area": 459
  },
  {
    "code": "PS",
    "code3": "PSE",
    "name": "Palestine",
    "continent": "Asia",
    "area": 6220
  },
  {
    "code": "PA",
    "code3": "PAN",
    "name": "Panama",
    "continent": "North America",
    "area": 75417
  },
  {
    "code": "PG",
    "code3": "PNG",
    "name": "Papua New Guinea",
    "continent": "Oceania",
    "area": 462840
  },
  {
    "code": "PY",
    "code3": "PRY",
    "name": "Paraguay",
    "continent": "South America",
    "area": 406752
  },
  {
    "code": "PE",
    "code3": "PER",
    "name": "Peru",
    "continent": "South America",
    "area": 1285216
  },
  {
    "code": "PH",
    "code3": "PHL",
    "name": "Philippines",
    "continent": "Asia",
    "area": 342353
  },
  {
    "code": "PN",
    "code3": "PCN",
    "name": "Pitcairn Islands",
    "continent": "Oceania",
    "area": 47,
    "territory": true
  },
  {
    "code": "PL",
    "code3": "POL",
    "name": "Poland",
    "continent": "Europe",
    "area": 312679
  },
  {
    "code": "PT",
    "code3": "PRT",
    "name": "Portugal",
    "continent": "Europe",
    "area": 92090
  },
  {
    "code": "PR",
    "code3": "PRI",
    "name": "Puerto Rico",
    "continent": "North America",
    "area": 8870,
    "territory": true
  },
  {
    "code": "QA",
    "code3": "QAT",
    "name": "Qatar",
    "continent": "Asia",
    "area": 11586
  },
  {
    "code": "CG",
    "code3": "COG",
    "name": "Republic of the Congo",
    "continent": "Africa",
    "area": 342000
  },
  {
    "code": "RE",
    "code3": "REU",
    "name": "Réunion",
    "continent": "Africa",
    "area": 2511,
    "territory": true
  },
  {
    "code": "RO",
    "code3": "ROU",
    "name": "Romania",
    "continent": "Europe",
    "area": 238391
  },
  {
    "code": "RU",
    "code3": "RUS",
    "name": "Russia",
    "continent": "Europe",
    "area": 17098242
  },
  {
    "code": "RW",
    "code3": "RWA",
    "name": "Rwanda",
    "continent": "Africa",
    "area": 26338
  },
  {
    "code": "BL",
    "code3": "BLM",
    "name": "Saint Barthélemy",
    "continent": "North America",
    "area": 21,
    "territory": true
  },
  {
    "code": "SH",
    "code3": "SHN",
    "name": "Saint Helena, Ascension and Tristan da Cunha",
    "continent": "Africa",
    "area": 394,
    "territory": true
  },
  {
    "code": "KN",
    "code3": "KNA",
    "name": "Saint Kitts and Nevis",
    "continent": "North America",
    "area": 261
  },
  {
    "code": "LC",
    "code3": "LCA",
    "name": "Saint Lucia",
    "continent": "North America",
    "area": 616
  },
  {
    "code": "MF",
    "code3": "MAF",
    "name": "Saint Martin",
    "continent": "North America",
    "area": 53,
    "territory": true
  },
  {
    "code": "PM",
    "code3": "SPM",
    "name": "Saint Pierre and Miquelon",
    "continent": "North America",
    "area": 242,
    "territory": true
  },
  {
    "code": "VC",
    "code3": "VCT",
    "name": "Saint Vincent and the Grenadines",
    "continent": "North America",
    "area": 389
  },
  {
    "code": "WS",
    "code3": "WSM",
    "name": "Samoa",
    "continent": "Oceania",
    "area": 2842
  },
  {
    "code": "SM",
    "code3": "SMR",
    "name": "San Marino",
    "continent": "Europe",
    "area": 61
  },
  {
    "code": "ST",
    "code3": "STP",
    "name": "São Tomé and Príncipe",
    "continent": "Africa",
    "area": 964
  },
  {
    "code": "SA",
    "code3": "SAU",
    "name": "Saudi Arabia",
    "continent": "Asia",
    "area": 2149690
  },
  {
    "code": "SN",
    "code3": "SEN",
    "name": "Senegal",
    "continent": "Africa",
    "area": 196722
  },
  {
    "code": "RS",
    "code3": "SRB",
    "name": "Serbia",
    "continent": "Europe",
    "area": 88361
  },
  {
    "code": "SC",
    "code3": "SYC",
    "name": "Seychelles",
    "continent": "Africa",
    "area": 452
  },
  {
    "code": "SL",
    "code3": "SLE",
    "name": "Sierra Leone",
    "continent": "Africa",
    "area": 71740
  },
  {
    "code": "SG",
    "code3": "SGP",
    "name": "Singapore",
    "continent": "Asia",
    "area": 710
  },
  {
    "code": "SX",
    "code3": "SXM",
    "name": "Sint Maarten",
    "continent": "North America",
    "area": 34,
    "territory": true
  },
  {
    "code": "SK",
    "code3": "SVK",
    "name": "Slovakia",
    "continent": "Europe",
    "area": 49037
  },
  {
    "code": "SI",
    "code3": "SVN",
    "name": "Slovenia",
    "continent": "Europe",
    "area": 20273
  },
  {
    "code": "SB",
    "code3": "SLB",
    "name": "Solomon Islands",
    "continent": "Oceania",
    "area": 28896
  },
  {
    "code": "SO",
    "code3": "SOM",
    "name": "Somalia",
    "continent": "Africa",
    "area": 637657
  },
  {
    "code": "SOL",
    "code3": "SOL",
    "name": "Somaliland",
    "continent": "Africa",
    "area": 176120,
    "territory": true
  },
  {
    "code": "ZA",
    "code3": "ZAF",
    "name": "South Africa",
    "continent": "Africa",
    "area": 1221037
  },
  {
    "code": "KR",
    "code3": "KOR",
    "name": "South Korea",
    "continent": "Asia",
    "area": 100210
  },
  {
    "code": "OSS",
    "code3": "OSS",
    "name": "South Ossetia",
    "continent": "Asia",
    "area": 3900,
    "territory": true
  },
  {
    "code": "SS",
    "code3": "SSD",
    "name": "South Sudan",
    "continent": "Africa",
    "area": 619745
  },
  {
    "code": "ES",
    "code3": "ESP",
    "name": "Spain",
    "continent": "Europe",
    "area": 505992
  },
  {
    "code": "LK",
    "code3": "LKA",
    "name": "Sri Lanka",
    "continent": "Asia",
    "area": 65610
  },
  {
    "code": "SD",
    "code3": "SDN",
    "name": "Sudan",
    "continent": "Africa",
    "area": 1886068
  },
  {
    "code": "SR",
    "code3": "SUR",
    "name": "Suriname",
    "continent": "South America",
    "area": 163820
  },
  {
    "code": "SJ",
    "code3": "SJM",
    "name": "Svalbard and Jan Mayen",
    "continent": "Europe",
    "area": 61399,
    "territory": true
  },
  {
    "code": "SE",
    "code3": "SWE",
    "name": "Sweden",
    "continent": "Europe",
    "area": 450295
  },
  {
    "code": "CH",
    "code3": "CHE",
    "name": "Switzerland",
    "continent": "Europe",
    "area": 41284
  },
  {
    "code": "SY",
    "code3": "SYR",
    "name": "Syria",
    "continent": "Asia",
    "area": 185180
  },
  {
    "code": "TW",
    "code3": "TWN",
    "name": "Taiwan",
    "continent": "Asia",
    "area": 36193,
    "territory": true
  },
  {
    "code": "TJ",
    "code3": "TJK",
    "name": "Tajikistan",
    "continent": "Asia",
    "area": 143100
  },
  {
    "code": "TZ",
    "code3": "TZA",
    "name": "Tanzania",
    "continent": "Africa",
    "area": 945087
  },
  {
    "code": "TH",
    "code3": "THA",
    "name": "Thailand",
    "continent": "Asia",
    "area": 513120
  },
  {
    "code": "TL",
    "code3": "TLS",
    "name": "Timor-Leste",
    "continent": "Asia",
    "area": 14874
  },
  {
    "code": "TG",
    "code3": "TGO",
    "name": "Togo",
    "continent": "Africa",
    "area": 56785
  },
  {
    "code": "TK",
    "code3": "TKL",
    "name": "Tokelau",
    "continent": "Oceania",
    "area": 12,
    "territory": true
  },
  {
    "code": "TO",
    "code3": "TON",
    "name": "Tonga",
    "continent": "Oceania",
    "area": 747
  },
  {
    "code": "TRN",
    "code3": "TRN",
    "name": "Transnistria",
    "continent": "Europe",
    "area": 4163,
    "territory": true
  },
  {
    "code": "TT",
    "code3": "TTO",
    "name": "Trinidad and Tobago",
    "continent": "North America",
    "area": 5130
  },
  {
    "code": "TN",
    "code3": "TUN",
    "name": "Tunisia",
    "continent": "Africa",
    "area": 163610
  },
  {
    "code": "TR",
    "code3": "TUR",
    "name": "Türkiye",
    "continent": "Asia",
    "area": 783562
  },
  {
    "code": "TM",
    "code3": "TKM",
    "name": "Turkmenistan",
    "continent": "Asia",
    "area": 488100
  },
  {
    "code": "TC",
    "code3": "TCA",
    "name": "Turks and Caicos Islands",
    "continent": "North America",
    "area": 948,
    "territory": true
  },
  {
    "code": "TV",
    "code3": "TUV",
    "name": "Tuvalu",
    "continent": "Oceania",
    "area": 26
  },
  {
    "code": "UG",
    "code3": "UGA",
    "name": "Uganda",
    "continent": "Africa",
    "area": 241550
  },
  {
    "code": "UA",
    "code3": "UKR",
    "name": "Ukraine",
    "continent": "Europe",
    "area": 603500
  },
  {
    "code": "AE",
    "code3": "ARE",
    "name": "United Arab Emirates",
    "continent": "Asia",
    "area": 83600
  },
  {
    "code": "GB",
    "code3": "GBR",
    "name": "United Kingdom",
    "continent": "Europe",
    "area": 242900
  },
  {
    "code": "US",
    "code3": "USA",
    "name": "United States",
    "continent": "North America",
    "area": 9372610
  },
  {
    "code": "VI",
    "code3": "VIR",
    "name": "United States Virgin Islands",
    "continent": "North America",
    "area": 347,
    "territory": true
  },
  {
    "code": "UY",
    "code3": "URY",
    "name": "Uruguay",
    "continent": "South America",
    "area": 181034
  },
  {
    "code": "UZ",
    "code3": "UZB",
    "name": "Uzbekistan",
    "continent": "Asia",
    "area": 447400
  },
  {
    "code": "VU",
    "code3": "VUT",
    "name": "Vanuatu",
    "continent": "Oceania",
    "area": 12189
  },
  {
    "code": "VA",
    "code3": "VAT",
    "name": "Vatican City",
    "continent": "Europe",
    "area": 0.44
  },
  {
    "code": "VE",
    "code3": "VEN",
    "name": "Venezuela",
    "continent": "South America",
    "area": 916445
  },
  {
    "code": "VN",
    "code3": "VNM",
    "name": "Vietnam",
    "continent": "Asia",
    "area": 331212
  },
  {
    "code": "WF",
    "code3": "WLF",
    "name": "Wallis and Futuna",
    "continent": "Oceania",
    "area": 142,
    "territory": true
  },
  {
    "code": "EH",
    "code3": "ESH",
    "name": "Western Sahara",
    "continent": "Africa",
    "area": 266000,
    "territory": true
  },
  {
    "code": "YE",
    "code3": "YEM",
    "name": "Yemen",
    "continent": "Asia",
    "area": 527968
  },
  {
    "code": "ZM",
    "code3": "ZMB",
    "name": "Zambia",
    "continent": "Africa",
    "area": 752612
  },
  {
    "code": "ZW",
    "code3": "ZWE",
    "name": "Zimbabwe",
    "continent": "Africa",
    "area": 390757
  }
];

export const countriesByCode: Record<string, CountryRecord> = Object.fromEntries(
  countries.map((country) => [country.code, country]),
);
