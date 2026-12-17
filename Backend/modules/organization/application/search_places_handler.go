package application

import (
	"context"
	"errors"
	endpoints "waterordersystem/GOBACKEND/modules/organization/api"
	db_user "waterordersystem/GOBACKEND/modules/user/infrastructure"
	"waterordersystem/GOBACKEND/shared/infrastructure/clients"
	"waterordersystem/GOBACKEND/utils"

	"connectrpc.com/connect"
)

func (s *Handlers) SearchPlacesHandler(
	ctx context.Context,
	req *connect.Request[endpoints.SearchPlacesQuery],
) (*connect.Response[endpoints.SearchPlacesResponse], error) {

	authHeaderValue := req.Header().Get("Authorization")
	if authHeaderValue == "" {
		return nil, errors.New("authorization header is missing")
	}

	claims, err := utils.JWT.VerifyToken(authHeaderValue, utils.Env.ENC_KEY)
	if err != nil {
		return nil, errors.New("invalid authorization token provided")
	}

	_, err = db_user.Query.GetUser(ctx, claims.UserID)
	if err != nil {
		return nil, connect.NewError(
			connect.CodeInternal,
			errors.New("internal server error"),
		)
	}

	searchResults, err := clients.GoogleCloudApi.SearchPlacesHTTP(ctx, req.Msg.SearchQuery, 5)
	if err != nil {
		return nil, connect.NewError(
			connect.CodeInternal,
			errors.New("internal server error"),
		)
	}

	var result []*endpoints.SearchPlacesResponse_PlacesResult

	for _, searchResult := range searchResults {
		result = append(result, &endpoints.SearchPlacesResponse_PlacesResult{
			Id:               searchResult.ID,
			DisplayName:      searchResult.DisplayName.Text,
			Address:          searchResult.FormattedAddress,
			AddressLatitude:  searchResult.Location.Latitude,
			AddressLongitude: searchResult.Location.Longitude,
			WebsiteUrl:       searchResult.WebsiteURI,
		})
	}

	return connect.NewResponse(&endpoints.SearchPlacesResponse{
		PlacesResults: result,
	}), nil
}
