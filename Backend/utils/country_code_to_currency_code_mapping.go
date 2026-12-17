package utils

import (
	"fmt"
	"strings"
)

type currencyCodeMapping struct {
}

// alpha3CountryToCurrency maps ISO 3166-1 alpha-3 country codes to their primary ISO 4217 alpha-3 currency codes.
var alpha3CountryToCurrency = map[string]string{
	"ABW": "AWG", // Aruba -> Aruban Florin
	"AFG": "AFN", // Afghanistan -> Afghani
	"AGO": "AOA", // Angola -> Kwanza
	"AIA": "XCD", // Anguilla -> East Caribbean Dollar
	"ALA": "EUR", // Åland Islands -> Euro
	"ALB": "ALL", // Albania -> Lek
	"AND": "EUR", // Andorra -> Euro
	"ARE": "AED", // United Arab Emirates -> UAE Dirham
	"ARG": "ARS", // Argentina -> Argentine Peso
	"ARM": "AMD", // Armenia -> Armenian Dram
	"ASM": "USD", // American Samoa -> US Dollar
	"ATA": "",    // Antarctica -> No universal official currency
	"ATF": "EUR", // French Southern Territories -> Euro
	"ATG": "XCD", // Antigua and Barbuda -> East Caribbean Dollar
	"AUS": "AUD", // Australia -> Australian Dollar
	"AUT": "EUR", // Austria -> Euro
	"AZE": "AZN", // Azerbaijan -> Azerbaijan Manat
	"BDI": "BIF", // Burundi -> Burundi Franc
	"BEL": "EUR", // Belgium -> Euro
	"BEN": "XOF", // Benin -> CFA Franc BCEAO
	"BES": "USD", // Bonaire, Sint Eustatius and Saba -> US Dollar
	"BFA": "XOF", // Burkina Faso -> CFA Franc BCEAO
	"BGD": "BDT", // Bangladesh -> Taka
	"BGR": "BGN", // Bulgaria -> Bulgarian Lev (note: check EUR adoption status if applicable)
	"BHR": "BHD", // Bahrain -> Bahraini Dinar
	"BHS": "BSD", // Bahamas -> Bahamian Dollar
	"BIH": "BAM", // Bosnia and Herzegovina -> Convertible Mark
	"BLM": "EUR", // Saint Barthélemy -> Euro
	"BLR": "BYN", // Belarus -> Belarusian Ruble
	"BLZ": "BZD", // Belize -> Belize Dollar
	"BMU": "BMD", // Bermuda -> Bermudian Dollar
	"BOL": "BOB", // Bolivia -> Boliviano
	"BRA": "BRL", // Brazil -> Brazilian Real
	"BRB": "BBD", // Barbados -> Barbados Dollar
	"BRN": "BND", // Brunei Darussalam -> Brunei Dollar
	"BTN": "BTN", // Bhutan -> Ngultrum (INR also legal tender)
	"BVT": "NOK", // Bouvet Island -> Norwegian Krone
	"BWA": "BWP", // Botswana -> Pula
	"CAF": "XAF", // Central African Republic -> CFA Franc BEAC
	"CAN": "CAD", // Canada -> Canadian Dollar
	"CCK": "AUD", // Cocos (Keeling) Islands -> Australian Dollar
	"CHE": "CHF", // Switzerland -> Swiss Franc
	"CHL": "CLP", // Chile -> Chilean Peso
	"CHN": "CNY", // China -> Yuan Renminbi
	"CIV": "XOF", // Côte d'Ivoire -> CFA Franc BCEAO
	"CMR": "XAF", // Cameroon -> CFA Franc BEAC
	"COD": "CDF", // Congo (Democratic Republic of the) -> Congolese Franc
	"COG": "XAF", // Congo -> CFA Franc BEAC
	"COK": "NZD", // Cook Islands -> New Zealand Dollar
	"COL": "COP", // Colombia -> Colombian Peso
	"COM": "KMF", // Comoros -> Comorian Franc
	"CPV": "CVE", // Cabo Verde -> Cabo Verde Escudo
	"CRI": "CRC", // Costa Rica -> Costa Rican Colon
	"CUB": "CUP", // Cuba -> Cuban Peso
	"CUW": "XCG", // Curaçao -> Caribbean Guilder (replaced ANG in 2025)
	"CXR": "AUD", // Christmas Island -> Australian Dollar
	"CYM": "KYD", // Cayman Islands -> Cayman Islands Dollar
	"CYP": "EUR", // Cyprus -> Euro
	"CZE": "CZK", // Czechia -> Czech Koruna
	"DEU": "EUR", // Germany -> Euro
	"DJI": "DJF", // Djibouti -> Djibouti Franc
	"DMA": "XCD", // Dominica -> East Caribbean Dollar
	"DNK": "DKK", // Denmark -> Danish Krone
	"DOM": "DOP", // Dominican Republic -> Dominican Peso
	"DZA": "DZD", // Algeria -> Algerian Dinar
	"ECU": "USD", // Ecuador -> US Dollar
	"EGY": "EGP", // Egypt -> Egyptian Pound
	"ERI": "ERN", // Eritrea -> Nakfa
	"ESH": "MAD", // Western Sahara -> Moroccan Dirham
	"ESP": "EUR", // Spain -> Euro
	"EST": "EUR", // Estonia -> Euro
	"ETH": "ETB", // Ethiopia -> Ethiopian Birr
	"FIN": "EUR", // Finland -> Euro
	"FJI": "FJD", // Fiji -> Fiji Dollar
	"FLK": "FKP", // Falkland Islands (Malvinas) -> Falkland Islands Pound
	"FRA": "EUR", // France -> Euro
	"FRO": "DKK", // Faroe Islands -> Danish Krone
	"FSM": "USD", // Micronesia (Federated States of) -> US Dollar
	"GAB": "XAF", // Gabon -> CFA Franc BEAC
	"GBR": "GBP", // United Kingdom -> Pound Sterling
	"GEO": "GEL", // Georgia -> Lari
	"GGY": "GBP", // Guernsey -> Pound Sterling
	"GHA": "GHS", // Ghana -> Ghana Cedi
	"GIB": "GIP", // Gibraltar -> Gibraltar Pound
	"GIN": "GNF", // Guinea -> Guinean Franc
	"GLP": "EUR", // Guadeloupe -> Euro
	"GMB": "GMD", // Gambia -> Dalasi
	"GNB": "XOF", // Guinea-Bissau -> CFA Franc BCEAO
	"GNQ": "XAF", // Equatorial Guinea -> CFA Franc BEAC
	"GRC": "EUR", // Greece -> Euro
	"GRD": "XCD", // Grenada -> East Caribbean Dollar
	"GRL": "DKK", // Greenland -> Danish Krone
	"GTM": "GTQ", // Guatemala -> Quetzal
	"GUF": "EUR", // French Guiana -> Euro
	"GUM": "USD", // Guam -> US Dollar
	"GUY": "GYD", // Guyana -> Guyana Dollar
	"HKG": "HKD", // Hong Kong -> Hong Kong Dollar
	"HMD": "AUD", // Heard Island and McDonald Islands -> Australian Dollar
	"HND": "HNL", // Honduras -> Lempira
	"HRV": "EUR", // Croatia -> Euro
	"HTI": "HTG", // Haiti -> Gourde (USD also circulates)
	"HUN": "HUF", // Hungary -> Forint
	"IDN": "IDR", // Indonesia -> Rupiah
	"IMN": "GBP", // Isle of Man -> Pound Sterling
	"IND": "INR", // India -> Indian Rupee
	"IOT": "USD", // British Indian Ocean Territory -> US Dollar
	"IRL": "EUR", // Ireland -> Euro
	"IRN": "IRR", // Iran -> Iranian Rial
	"IRQ": "IQD", // Iraq -> Iraqi Dinar
	"ISL": "ISK", // Iceland -> Iceland Krona
	"ISR": "ILS", // Israel -> New Israeli Sheqel
	"ITA": "EUR", // Italy -> Euro
	"JAM": "JMD", // Jamaica -> Jamaican Dollar
	"JEY": "GBP", // Jersey -> Pound Sterling
	"JOR": "JOD", // Jordan -> Jordanian Dinar
	"JPN": "JPY", // Japan -> Yen
	"KAZ": "KZT", // Kazakhstan -> Tenge
	"KEN": "KES", // Kenya -> Kenyan Shilling
	"KGZ": "KGS", // Kyrgyzstan -> Som
	"KHM": "KHR", // Cambodia -> Riel
	"KIR": "AUD", // Kiribati -> Australian Dollar
	"KNA": "XCD", // Saint Kitts and Nevis -> East Caribbean Dollar
	"KOR": "KRW", // Korea, Republic of -> Won
	"KWT": "KWD", // Kuwait -> Kuwaiti Dinar
	"LAO": "LAK", // Lao People's Democratic Republic -> Lao Kip
	"LBN": "LBP", // Lebanon -> Lebanese Pound
	"LBR": "LRD", // Liberia -> Liberian Dollar
	"LBY": "LYD", // Libya -> Libyan Dinar
	"LCA": "XCD", // Saint Lucia -> East Caribbean Dollar
	"LIE": "CHF", // Liechtenstein -> Swiss Franc
	"LKA": "LKR", // Sri Lanka -> Sri Lanka Rupee
	"LSO": "LSL", // Lesotho -> Loti (ZAR also legal tender)
	"LTU": "EUR", // Lithuania -> Euro
	"LUX": "EUR", // Luxembourg -> Euro
	"LVA": "EUR", // Latvia -> Euro
	"MAC": "MOP", // Macao -> Pataca
	"MAF": "EUR", // Saint Martin (French part) -> Euro
	"MAR": "MAD", // Morocco -> Moroccan Dirham
	"MCO": "EUR", // Monaco -> Euro
	"MDA": "MDL", // Moldova -> Moldovan Leu
	"MDG": "MGA", // Madagascar -> Malagasy Ariary
	"MDV": "MVR", // Maldives -> Rufiyaa
	"MEX": "MXN", // Mexico -> Mexican Peso
	"MHL": "USD", // Marshall Islands -> US Dollar
	"MKD": "MKD", // North Macedonia -> Denar
	"MLI": "XOF", // Mali -> CFA Franc BCEAO
	"MLT": "EUR", // Malta -> Euro
	"MMR": "MMK", // Myanmar -> Kyat
	"MNE": "EUR", // Montenegro -> Euro
	"MNG": "MNT", // Mongolia -> Tugrik
	"MNP": "USD", // Northern Mariana Islands -> US Dollar
	"MOZ": "MZN", // Mozambique -> Mozambique Metical
	"MRT": "MRU", // Mauritania -> Ouguiya
	"MSR": "XCD", // Montserrat -> East Caribbean Dollar
	"MTQ": "EUR", // Martinique -> Euro
	"MUS": "MUR", // Mauritius -> Mauritius Rupee
	"MWI": "MWK", // Malawi -> Malawi Kwacha
	"MYS": "MYR", // Malaysia -> Malaysian Ringgit
	"MYT": "EUR", // Mayotte -> Euro
	"NAM": "NAD", // Namibia -> Namibia Dollar (ZAR also legal tender)
	"NCL": "XPF", // New Caledonia -> CFP Franc
	"NER": "XOF", // Niger -> CFA Franc BCEAO
	"NFK": "AUD", // Norfolk Island -> Australian Dollar
	"NGA": "NGN", // Nigeria -> Naira
	"NIC": "NIO", // Nicaragua -> Cordoba Oro
	"NIU": "NZD", // Niue -> New Zealand Dollar
	"NLD": "EUR", // Netherlands -> Euro
	"NOR": "NOK", // Norway -> Norwegian Krone
	"NPL": "NPR", // Nepal -> Nepalese Rupee
	"NRU": "AUD", // Nauru -> Australian Dollar
	"NZL": "NZD", // New Zealand -> New Zealand Dollar
	"OMN": "OMR", // Oman -> Rial Omani
	"PAK": "PKR", // Pakistan -> Pakistan Rupee
	"PAN": "PAB", // Panama -> Balboa (USD also legal tender)
	"PCN": "NZD", // Pitcairn -> New Zealand Dollar
	"PER": "PEN", // Peru -> Sol
	"PHL": "PHP", // Philippines -> Philippine Peso
	"PLW": "USD", // Palau -> US Dollar
	"PNG": "PGK", // Papua New Guinea -> Kina
	"POL": "PLN", // Poland -> Zloty
	"PRI": "USD", // Puerto Rico -> US Dollar
	"PRK": "KPW", // Korea (Democratic People's Republic of) -> North Korean Won
	"PRT": "EUR", // Portugal -> Euro
	"PRY": "PYG", // Paraguay -> Guarani
	"PSE": "ILS", // Palestine, State of -> New Israeli Sheqel (JOD also circulates)
	"PYF": "XPF", // French Polynesia -> CFP Franc
	"QAT": "QAR", // Qatar -> Qatari Rial
	"REU": "EUR", // Réunion -> Euro
	"ROU": "RON", // Romania -> Romanian Leu
	"RUS": "RUB", // Russian Federation -> Russian Ruble
	"RWA": "RWF", // Rwanda -> Rwanda Franc
	"SAU": "SAR", // Saudi Arabia -> Saudi Riyal
	"SDN": "SDG", // Sudan -> Sudanese Pound
	"SEN": "XOF", // Senegal -> CFA Franc BCEAO
	"SGP": "SGD", // Singapore -> Singapore Dollar
	"SGS": "GBP", // South Georgia and the South Sandwich Islands -> Pound Sterling
	"SHN": "SHP", // Saint Helena, Ascension and Tristan da Cunha -> Saint Helena Pound
	"SJM": "NOK", // Svalbard and Jan Mayen -> Norwegian Krone
	"SLB": "SBD", // Solomon Islands -> Solomon Islands Dollar
	"SLE": "SLE", // Sierra Leone -> Leone
	"SLV": "USD", // El Salvador -> US Dollar
	"SMR": "EUR", // San Marino -> Euro
	"SOM": "SOS", // Somalia -> Somali Shilling
	"SPM": "EUR", // Saint Pierre and Miquelon -> Euro
	"SRB": "RSD", // Serbia -> Serbian Dinar
	"SSD": "SSP", // South Sudan -> South Sudanese Pound
	"STP": "STN", // Sao Tome and Principe -> Dobra
	"SUR": "SRD", // Suriname -> Surinam Dollar
	"SVK": "EUR", // Slovakia -> Euro
	"SVN": "EUR", // Slovenia -> Euro
	"SWE": "SEK", // Sweden -> Swedish Krona
	"SWZ": "SZL", // Eswatini -> Lilangeni
	"SXM": "XCG", // Sint Maarten (Dutch part) -> Caribbean Guilder (replaced ANG in 2025)
	"SYC": "SCR", // Seychelles -> Seychelles Rupee
	"SYR": "SYP", // Syrian Arab Republic -> Syrian Pound
	"TCA": "USD", // Turks and Caicos Islands -> US Dollar
	"TCD": "XAF", // Chad -> CFA Franc BEAC
	"TGO": "XOF", // Togo -> CFA Franc BCEAO
	"THA": "THB", // Thailand -> Baht
	"TJK": "TJS", // Tajikistan -> Somoni
	"TKL": "NZD", // Tokelau -> New Zealand Dollar
	"TKM": "TMT", // Turkmenistan -> Turkmenistan New Manat
	"TLS": "USD", // Timor-Leste -> US Dollar
	"TON": "TOP", // Tonga -> Pa'anga
	"TTO": "TTD", // Trinidad and Tobago -> Trinidad and Tobago Dollar
	"TUN": "TND", // Tunisia -> Tunisian Dinar
	"TUR": "TRY", // Turkey -> Turkish Lira
	"TUV": "AUD", // Tuvalu -> Australian Dollar
	"TWN": "TWD", // Taiwan -> New Taiwan Dollar
	"TZA": "TZS", // Tanzania -> Tanzanian Shilling
	"UGA": "UGX", // Uganda -> Uganda Shilling
	"UKR": "UAH", // Ukraine -> Hryvnia
	"UMI": "USD", // United States Minor Outlying Islands -> US Dollar
	"URY": "UYU", // Uruguay -> Peso Uruguayo
	"USA": "USD", // United States of America -> US Dollar
	"UZB": "UZS", // Uzbekistan -> Uzbekistan Sum
	"VAT": "EUR", // Holy See -> Euro
	"VCT": "XCD", // Saint Vincent and the Grenadines -> East Caribbean Dollar
	"VEN": "VES", // Venezuela -> Bolívar Soberano
	"VGB": "USD", // Virgin Islands (British) -> US Dollar
	"VIR": "USD", // Virgin Islands (U.S.) -> US Dollar
	"VNM": "VND", // Viet Nam -> Dong
	"VUT": "VUV", // Vanuatu -> Vatu
	"WLF": "XPF", // Wallis and Futuna -> CFP Franc
	"WSM": "WST", // Samoa -> Tala
	"YEM": "YER", // Yemen -> Yemeni Rial
	"ZAF": "ZAR", // South Africa -> Rand
	"ZMB": "ZMW", // Zambia -> Zambian Kwacha
	"ZWE": "ZWG", // Zimbabwe -> Zimbabwe Gold
}

func (c *currencyCodeMapping) GetCurrencyByCountryCodeAlpha3(countryCode string) (string, error) {
	normalized := strings.ToUpper(strings.TrimSpace(countryCode))
	if normalized == "" {
		return "", fmt.Errorf("country code cannot be empty")
	}

	currency, exists := alpha3CountryToCurrency[normalized]
	if !exists {
		return "", fmt.Errorf("unknown alpha-3 country code: %q", countryCode)
	}

	if currency == "" {
		return "", fmt.Errorf("no official currency defined for country code: %q", normalized)
	}

	return currency, nil
}

var CurrencyCodeMapping = currencyCodeMapping{}
