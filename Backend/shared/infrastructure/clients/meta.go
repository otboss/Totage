package clients

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
	"waterordersystem/GOBACKEND/utils"
)

type metaGraphAPI struct {
	AccessToken         string
	IGBusinessAccountID string
}

var MetaGraphApi = metaGraphAPI{
	AccessToken:         utils.Env.META_GRAPH_ACCESS_TOKEN,
	IGBusinessAccountID: utils.Env.IG_BUSINESS_ACCOUNT_ID,
}

var defaultHTTPClient = &http.Client{
	Timeout: 10 * time.Second,
}

type instagramProfile struct {
	ID                     string  `json:"id"`
	Username               string  `json:"username"`
	Name                   string  `json:"name"`
	Biography              *string `json:"biography"`
	Website                *string `json:"website"`
	ProfilePictureURL      *string `json:"profile_picture_url"`
	ProfilePictureBytes    []byte  `json:"-"` // Maps to Postgres BYTEA
	ProfilePictureMimeType *string `json:"-"` // Maps to Postgres nullable TEXT/VARCHAR (e.g., "image/jpeg")
	FollowersCount         int     `json:"followers_count"`
	MediaCount             int     `json:"media_count"`
}

type businessDiscoveryResponse struct {
	BusinessDiscovery *instagramProfile `json:"business_discovery"`
	Error             *struct {
		Message      string `json:"message"`
		Type         string `json:"type"`
		Code         int    `json:"code"`
		ErrorSubcode int    `json:"error_subcode"`
	} `json:"error"`
}

// GetInstagramProfileHTTP fetches public profile details and downloads the profile picture bytes and MIME type.

func (m metaGraphAPI) GetInstagramProfileHTTP(ctx context.Context, username string) (*instagramProfile, error) {
	if m.AccessToken == "" || m.IGBusinessAccountID == "" {
		return nil, fmt.Errorf("meta graph API credentials are not configured")
	}

	cleanUsername := strings.TrimPrefix(strings.TrimSpace(username), "@")
	if cleanUsername == "" {
		return nil, fmt.Errorf("instagram username cannot be empty")
	}
	if strings.ContainsAny(cleanUsername, "{}(),") {
		return nil, fmt.Errorf("invalid characters in instagram username")
	}

	endpoint := fmt.Sprintf("https://facebook.com", url.PathEscape(m.IGBusinessAccountID))

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}

	q := req.URL.Query()
	fields := fmt.Sprintf(
		"business_discovery.username(%s){id,username,name,biography,website,profile_picture_url,followers_count,media_count}",
		cleanUsername,
	)
	q.Set("fields", fields)
	q.Set("access_token", m.AccessToken)
	req.URL.RawQuery = q.Encode()

	resp, err := defaultHTTPClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("instagram graph API request failed: %w", err)
	}
	defer resp.Body.Close()

	bodyBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read response body: %w", err)
	}

	var result businessDiscoveryResponse
	if err := json.Unmarshal(bodyBytes, &result); err != nil {
		return nil, fmt.Errorf("failed to decode response (status %d): %w", resp.StatusCode, err)
	}

	if resp.StatusCode != http.StatusOK || result.Error != nil {
		if result.Error != nil {
			return nil, fmt.Errorf("instagram graph API error (code %d, subcode %d): %s",
				result.Error.Code, result.Error.ErrorSubcode, result.Error.Message)
		}
		return nil, fmt.Errorf("instagram graph API error (status %d): %s", resp.StatusCode, string(bodyBytes))
	}

	if result.BusinessDiscovery == nil {
		return nil, fmt.Errorf("no business discovery data returned for username %q", cleanUsername)
	}

	profile := result.BusinessDiscovery

	if profile.ProfilePictureURL != nil && strings.TrimSpace(*profile.ProfilePictureURL) != "" {
		imgBytes, mimeType, err := downloadImageBytes(ctx, defaultHTTPClient, *profile.ProfilePictureURL)
		if err != nil {
			return nil, fmt.Errorf("failed to download profile picture: %w", err)
		}
		profile.ProfilePictureBytes = imgBytes
		profile.ProfilePictureMimeType = &mimeType
	}

	return profile, nil
}

// downloadImageBytes fetches raw image bytes and detects the MIME type (e.g., "image/jpeg").
func downloadImageBytes(ctx context.Context, client *http.Client, imageURL string) ([]byte, string, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, imageURL, nil)
	if err != nil {
		return nil, "", err
	}

	resp, err := client.Do(req)
	if err != nil {
		return nil, "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, "", fmt.Errorf("unexpected status code %d downloading image", resp.StatusCode)
	}

	const maxImageSize = 5 << 20 // 5 MB cap
	data, err := io.ReadAll(io.LimitReader(resp.Body, maxImageSize+1))
	if err != nil {
		return nil, "", err
	}
	if len(data) > maxImageSize {
		return nil, "", fmt.Errorf("image exceeds maximum allowed size of 5 MB")
	}
	if len(data) == 0 {
		return nil, "", fmt.Errorf("downloaded image is empty")
	}

	// Sniff MIME type from the first 512 bytes (supports JPEG, PNG, GIF, WebP, etc.)
	mimeType := http.DetectContentType(data)
	if !strings.HasPrefix(mimeType, "image/") {
		return nil, "", fmt.Errorf("downloaded content is not a valid image (detected %s)", mimeType)
	}

	return data, mimeType, nil
}
