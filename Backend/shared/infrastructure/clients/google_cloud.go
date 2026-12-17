package clients

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"waterordersystem/GOBACKEND/utils"
)

type googleCloudApi struct {
	GooglePlacesApiKey string
	OAuthClientId      string
}

var GoogleCloudApi = googleCloudApi{
	GooglePlacesApiKey: utils.Env.GOOGLE_PLACES_API_KEY,
	OAuthClientId:      utils.Env.GOOGLE_OAUTH_CLIENT_ID,
}

type distanceMatrixApiResponse struct {
	DestinationAddresses, OriginAddresses []string `json:"destination_addresses,omitempty",json:"origin_addresses,omitempty"`
	Rows                                  []struct {
		Elements []struct {
			Distance struct {
				Text  string `json:"text"`
				Value int    `json:"value"`
			} `json:"distance"`
			Duration struct {
				Text  string `json:"text"`
				Value int    `json:"value"`
			} `json:"duration"`
			Status string `json:"status"`
		} `json:"elements"`
	} `json:"rows"`
	Status string `json:"status"`
}

// geocodeApiResponse is the response structure for the Geocode API
// type GeocodeApiResponse struct {
// 	Results []struct {
// 		AddressComponents []struct {
// 			LongName, ShortName string   `json:"long_name, short_name"`
// 			Types               []string `json:"types"`
// 		} `json:"address_components"`
// 		FormattedAddress string `json:"formatted_address"`
// 		Geometry         struct {
// 			Bounds struct {
// 				Northeast struct {
// 					Lat, Lng float64 `json:"lat, lng"`
// 				} `json:"northeast"`
// 				Southwest struct {
// 					Lat, Lng float64 `json:"lat, lng"`
// 				} `json:"southwest"`
// 			} `json:"bounds"`
// 			Location struct {
// 				Lat, Lng float64 `json:"lat, lng"`
// 			} `json:"location"`
// 			LocationType string `json:"location_type"`
// 			Viewport     struct {
// 				Northeast2 struct {
// 					Lat, Lng float64 `json:"lat, lng"`
// 				} `json:"northeast"`
// 				Southwest2 struct {
// 					Lat, Lng float64 `json:"lat, lng"`
// 				} `json:"southwest"`
// 			} `json:"viewport"`
// 		} `json:"geometry"`
// 		PlaceID string   `json:"place_id"`
// 		Types   []string `json:"types"`
// 	} `json:"results"`
// 	Status string `json:"status"`
// }

type GeocodeApiResponse struct {
	Results []struct {
		AddressComponents []struct {
			LongName  string   `json:"long_name"`
			ShortName string   `json:"short_name"`
			Types     []string `json:"types"`
		} `json:"address_components"`
		FormattedAddress string `json:"formatted_address"`
		Geometry         struct {
			Bounds struct {
				Northeast struct {
					Lat float64 `json:"lat"`
					Lng float64 `json:"lng"`
				} `json:"northeast"`
				Southwest struct {
					Lat float64 `json:"lat"`
					Lng float64 `json:"lng"`
				} `json:"southwest"`
			} `json:"bounds"`
			Location struct {
				Lat float64 `json:"lat"`
				Lng float64 `json:"lng"`
			} `json:"location"`
			LocationType string `json:"location_type"`
			Viewport     struct {
				Northeast struct {
					Lat float64 `json:"lat"`
					Lng float64 `json:"lng"`
				} `json:"northeast"`
				Southwest struct {
					Lat float64 `json:"lat"`
					Lng float64 `json:"lng"`
				} `json:"southwest"`
			} `json:"viewport"`
		} `json:"geometry"`
		PlaceID string   `json:"place_id"`
		Types   []string `json:"types"`
	} `json:"results"`
	Status string `json:"status"`
}

// recaptchaEventRequest defines the request body for reCAPTCHA validation
type RecaptchaEventRequest struct {
	Event RecaptchaEvent `json:"event"`
}

type RecaptchaEvent struct {
	Token          string `json:"token"`
	ExpectedAction string `json:"expectedAction"`
	SiteKey        string `json:"siteKey"`
}

// RecaptchaEventResponseDto defines the response for reCAPTCHA validation
type recaptchaEventResponseDto struct {
	Name  string `json:"name"`
	Event struct {
		Token                    string   `json:"token"`
		SiteKey                  string   `json:"siteKey"`
		UserAgent                string   `json:"userAgent"`
		UserIpAddress            string   `json:"userIpAddress"`
		ExpectedAction           string   `json:"expectedAction"`
		HashedAccountId          string   `json:"hashedAccountId"`
		Express                  bool     `json:"express"`
		RequestedUri             string   `json:"requestedUri"`
		WafTokenAssessment       bool     `json:"wafTokenAssessment"`
		Ja3                      string   `json:"ja3"`
		Headers                  []string `json:"headers"`
		FirewallPolicyEvaluation bool     `json:"firewallPolicyEvaluation"`
		FraudPrevention          string   `json:"fraudPrevention"`
	} `json:"event"`
	RiskAnalysis struct {
		Score                  float64       `json:"score"`
		Reasons                []interface{} `json:"reasons"`
		ExtendedVerdictReasons []interface{} `json:"extendedVerdictReasons"`
	} `json:"riskAnalysis"`
	TokenProperties struct {
		Valid              bool   `json:"valid"`
		InvalidReason      string `json:"invalidReason"`
		Hostname           string `json:"hostname"`
		AndroidPackageName string `json:"androidPackageName"`
		IosBundleId        string `json:"iosBundleId"`
		Action             string `json:"action"`
		CreateTime         string `json:"createTime"`
	} `json:"tokenProperties"`
}

func (g googleCloudApi) ReverseGeocoding(latitude float64, longitude float64) (*reverseGeocodingResponse, error) {
	// TODO:
	// https://maps.googleapis.com/maps/api/geocode/json?latlng=17.971,-76.792&key=YOUR_API_KEY
	return &reverseGeocodingResponse{}, nil
}

// distanceBetweenLocations gets the distance between two locations using the Distance Matrix API
func (g googleCloudApi) DistanceBetweenLocations(origin, destination Location) (*distanceMatrixApiResponse, error) {
	origin.Address = url.QueryEscape(origin.Address)
	destination.Address = url.QueryEscape(destination.Address)

	originCoordinates := origin.Address
	destinationCoordinates := destination.Address

	if origin.Coordinates != nil {
		originCoordinates = fmt.Sprintf("%.7f,%.7f", origin.Coordinates.Longitude, origin.Coordinates.Latitude)
	}

	if destination.Coordinates != nil {
		destinationCoordinates = fmt.Sprintf("%.7f,%.7f", destination.Coordinates.Longitude, destination.Coordinates.Latitude)
	}

	apiURL := fmt.Sprintf("https://maps.googleapis.com/maps/api/distancematrix/json?origins=%s&destinations=%s&units=imperial&key=%s", originCoordinates, destinationCoordinates, utils.Env.GOOGLE_CLOUD_API_KEY)

	// Send the GET request
	resp, err := http.Get(apiURL)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	// Parse the response
	var response distanceMatrixApiResponse
	if err := json.NewDecoder(resp.Body).Decode(&response); err != nil {
		return nil, err
	}

	return &response, nil
}

type Location struct {
	Address     string
	Coordinates *Coordinates
}

type Coordinates struct {
	Latitude  float64
	Longitude float64
}

// geocodeAddress geocodes an address using the Geocoding API
func (g googleCloudApi) GeocodeAddress(address string) (*GeocodeApiResponse, error) {
	address = url.QueryEscape(address)

	apiURL := fmt.Sprintf("https://maps.googleapis.com/maps/api/geocode/json?address=%s&key=%s", address, utils.Env.GOOGLE_CLOUD_API_KEY)

	// Send the GET request
	resp, err := http.Get(apiURL)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}

	var response GeocodeApiResponse
	if err := json.Unmarshal(body, &response); err != nil {
		return nil, err
	}

	return &response, nil
}

// func (g googleCloudApi) OAuthTokenInfo() (*tokenInfo, error) {
// 	apiURL := fmt.Sprintf("https://oauth2.googleapis.com/tokeninfo?access_token=%s", g.AccessToken)

// 	// Send the GET request
// 	resp, err := http.Get(apiURL)
// 	if err != nil {
// 		return nil, err
// 	}
// 	defer resp.Body.Close()

// 	body, err := io.ReadAll(resp.Body)
// 	if err != nil {
// 		return nil, err
// 	}

// 	var response tokenInfo
// 	if err := json.Unmarshal(body, &response); err != nil {
// 		return nil, err
// 	}

// 	return &response, nil
// }

// func (g googleCloudApi) OAuthTokenInfo() (*tokenInfo, error) {
// 	if g.AccessToken == "" {
// 		return nil, fmt.Errorf("access token is empty")
// 	}

// 	apiURL := fmt.Sprintf("https://oauth2.googleapis.com/tokeninfo?access_token=%s", url.QueryEscape(g.AccessToken))

// 	resp, err := http.Get(apiURL)
// 	if err != nil {
// 		return nil, err
// 	}
// 	defer resp.Body.Close()

// 	body, err := io.ReadAll(resp.Body)
// 	if err != nil {
// 		return nil, err
// 	}

// 	// Catch 400/401 errors before unmarshaling
// 	if resp.StatusCode != http.StatusOK {
// 		return nil, fmt.Errorf("tokeninfo API failed (status %d): %s", resp.StatusCode, string(body))
// 	}

// 	var response tokenInfo
// 	if err := json.Unmarshal(body, &response); err != nil {
// 		return nil, err
// 	}

// 	return &response, nil
// }

func (g googleCloudApi) OAuthTokenInfo(accessToken string) (*tokenInfo, error) {
	if accessToken == "" {
		return nil, fmt.Errorf("access token is empty")
	}

	clientID := g.OAuthClientId
	if clientID == "" {
		return nil, fmt.Errorf("GOOGLE_CLIENT_ID is not set")
	}

	// Build the URL using url.URL struct so host and path stay intact
	q := url.Values{}
	q.Set("access_token", accessToken)

	u := url.URL{
		Scheme:   "https",
		Host:     "oauth2." + "googleapis.com",
		Path:     "/tokeninfo",
		RawQuery: q.Encode(),
	}

	resp, err := http.Get(u.String())
	if err != nil {
		return nil, fmt.Errorf("failed to reach Google tokeninfo API: %w", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read response body: %w", err)
	}

	// Catch 400/401 errors before unmarshaling
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("tokeninfo API failed (status %d): %s", resp.StatusCode, string(body))
	}

	var response tokenInfo
	if err := json.Unmarshal(body, &response); err != nil {
		return nil, fmt.Errorf("failed to parse tokeninfo response: %w", err)
	}

	// Security check: Confirm the token was issued specifically for your app
	if response.Aud != clientID {
		return nil, fmt.Errorf("token audience mismatch: expected %s, got %s", clientID, response.Aud)
	}

	return &response, nil
}

// func (g googleCloudApi) OAuthUserInfo() (*googleUserInfo, error) {
// 	apiURL := fmt.Sprintf("https://www.googleapis.com/oauth2/v2/userinfo?access_token=%s", g.AccessToken)

// 	// Send the GET request
// 	resp, err := http.Get(apiURL)
// 	if err != nil {
// 		return nil, err
// 	}
// 	defer resp.Body.Close()

// 	body, err := io.ReadAll(resp.Body)
// 	if err != nil {
// 		return nil, err
// 	}

// 	var response googleUserInfo
// 	if err := json.Unmarshal(body, &response); err != nil {
// 		return nil, err
// 	}

// 	return &response, nil
// }

func (g googleCloudApi) OAuthUserInfo(accessToken string) (*googleUserInfo, error) {
	apiURL := fmt.Sprintf("https://www.googleapis.com/oauth2/v2/userinfo?access_token=%s", accessToken)

	// Send the GET request
	resp, err := http.Get(apiURL)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}

	var response googleUserInfo
	if err := json.Unmarshal(body, &response); err != nil {
		return nil, err
	}

	return &response, nil
}

type tokenInfo struct {
	Azp           string `json:"azp"`
	Aud           string `json:"aud"`
	Sub           string `json:"sub"`
	Scope         string `json:"scope"`
	Exp           string `json:"exp"`
	ExpiresIn     string `json:"expires_in"`
	Email         string `json:"email"`
	EmailVerified string `json:"email_verified"`
	AccessType    string `json:"access_type"`
}

type googleUserInfo struct {
	ID            string `json:"id"`
	Email         string `json:"email"`
	VerifiedEmail bool   `json:"verified_email"`
	Name          string `json:"name"`
	GivenName     string `json:"given_name"`
	FamilyName    string `json:"family_name"`
	Picture       string `json:"picture"`
}

// recaptchaValidation validates the reCAPTCHA event using the reCAPTCHA API
func (g googleCloudApi) RecaptchaValidation(recaptchaEvent RecaptchaEventRequest) (*recaptchaEventResponseDto, error) {
	// Convert recaptchaEvent to JSON
	eventBody, err := json.Marshal(recaptchaEvent)
	if err != nil {
		return nil, err
	}

	apiURL := fmt.Sprintf("https://recaptchaenterprise.googleapis.com/v1/projects/waterordersystem-425218/assessments?key=%s", utils.Env.GOOGLE_CLOUD_API_KEY)

	// Send the POST request
	resp, err := http.Post(apiURL, "application/json", bytes.NewBuffer(eventBody))
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	// Parse the response
	var response recaptchaEventResponseDto
	if err := json.NewDecoder(resp.Body).Decode(&response); err != nil {
		return nil, err
	}

	return &response, nil
}

func (g googleCloudApi) OAuth(google_oauth_authorization_code string) (string, error) {
	// TODO: Complete OAUTH function
	return "", nil
}

type reverseGeocodingResponse struct {
	Status  string `json:"status"`
	Results []struct {
		AddressComponents []struct {
			LongName  string   `json:"long_name"`
			ShortName string   `json:"short_name"` // <--- This field holds the Country Code (e.g., "US")
			Types     []string `json:"types"`
		} `json:"address_components"`
		FormattedAddress string `json:"formatted_address"`
		Geometry         struct {
			Location struct {
				Lat float64 `json:"lat"`
				Lng float64 `json:"lng"`
			} `json:"location"`
			LocationType string `json:"location_type"`
		} `json:"geometry"`
		PlaceID string   `json:"place_id"`
		Types   []string `json:"types"`
	} `json:"results"`
}

type localizedText struct {
	Text         string `json:"text"`
	LanguageCode string `json:"languageCode"`
}

type addressComponent struct {
	LongText     string   `json:"longText"`
	ShortText    string   `json:"shortText"`
	Types        []string `json:"types"`
	LanguageCode string   `json:"languageCode"`
}

type latLng struct {
	Latitude  float64 `json:"latitude"`
	Longitude float64 `json:"longitude"`
}

type placeDetails struct {
	ID                       string             `json:"id"`
	DisplayName              localizedText      `json:"displayName"`
	FormattedAddress         string             `json:"formattedAddress"`
	Location                 latLng             `json:"location"`
	Rating                   float64            `json:"rating"`
	EditorialSummary         localizedText      `json:"editorialSummary"`
	NationalPhoneNumber      *string            `json:"nationalPhoneNumber"`
	InternationalPhoneNumber *string            `json:"internationalPhoneNumber"`
	AddressComponents        []addressComponent `json:"addressComponents"`
	WebsiteURI               string             `json:"websiteUri"`
}

// GetCountry extracts the country name (e.g., "Jamaica") and ISO 3166-1 alpha-2 country code (e.g., "JM").
func (p placeDetails) GetCountry() (name string, code string) {
	for _, comp := range p.AddressComponents {
		for _, t := range comp.Types {
			if t == "country" {
				return comp.LongText, comp.ShortText
			}
		}
	}
	return "", ""
}

func (g googleCloudApi) GetPlaceDetailsHTTP(ctx context.Context, placeID string) (*placeDetails, error) {
	// Include "places." subdomain, "/v1/places/", and the "%s" placeholder
	u := url.URL{
		Scheme: "https",
		Host:   "places" + ".googleapis.com",
		Path:   "/v1/places/" + url.PathEscape(placeID),
	}
	endpoint := u.String()

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}

	fields := []string{
		"id",
		"displayName",
		"formattedAddress",
		"location",
		"rating",
		"editorialSummary",
		"nationalPhoneNumber",
		"internationalPhoneNumber",
		"addressComponents",
		"websiteUri",
	}

	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Goog-Api-Key", g.GooglePlacesApiKey)
	req.Header.Set("X-Goog-FieldMask", strings.Join(fields, ","))

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		bodyBytes, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("places API error (status %d): %s", resp.StatusCode, string(bodyBytes))
	}

	var place placeDetails
	if err := json.NewDecoder(resp.Body).Decode(&place); err != nil {
		return nil, fmt.Errorf("failed to decode response: %w", err)
	}

	return &place, nil
}

type searchTextRequest struct {
	TextQuery      string `json:"textQuery"`
	MaxResultCount int    `json:"maxResultCount,omitempty"` // Optional: 1 to 20 (default 20)
}

type searchTextResponse struct {
	Places []placeDetails `json:"places"`
}

// SearchPlacesHTTP searches for places matching a free-form text query (e.g., "coffee shops in Kingston").
func (g googleCloudApi) SearchPlacesHTTP(ctx context.Context, textQuery string, maxResults int) ([]placeDetails, error) {
	if strings.TrimSpace(textQuery) == "" {
		return nil, fmt.Errorf("text query cannot be empty")
	}

	endpoint := "https://places.googleapis.com/v1/places:searchText"

	payload := searchTextRequest{
		TextQuery:      textQuery,
		MaxResultCount: maxResults,
	}

	bodyBytes, err := json.Marshal(payload)
	if err != nil {
		return nil, fmt.Errorf("failed to marshal search request: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(bodyBytes))
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}

	// Note: searchText requires the "places." prefix on all requested fields
	fields := []string{
		"places.id",
		"places.displayName",
		"places.formattedAddress",
		"places.location",
		"places.rating",
		"places.editorialSummary",
		"places.nationalPhoneNumber",
		"places.internationalPhoneNumber",
		"places.addressComponents",
		"places.websiteUri",
	}

	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Goog-Api-Key", g.GooglePlacesApiKey)
	req.Header.Set("X-Goog-FieldMask", strings.Join(fields, ","))

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		errBody, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("places search API error (status %d): %s", resp.StatusCode, string(errBody))
	}

	var result searchTextResponse
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, fmt.Errorf("failed to decode response: %w", err)
	}

	// Returns an empty slice (not an error) if Google finds zero matching places
	return result.Places, nil
}
