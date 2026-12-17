package application

import (
	"context"
	"errors"
	endpoints "waterordersystem/GOBACKEND/modules/organization/api"
	db_organization "waterordersystem/GOBACKEND/modules/organization/infrastructure"
	common "waterordersystem/GOBACKEND/shared/api"
	"waterordersystem/GOBACKEND/utils"

	"connectrpc.com/connect"
)

func (s *Handlers) GetOrganizationsHandler(
	ctx context.Context,
	req *connect.Request[endpoints.GetOrganizationsQuery],
) (*connect.Response[endpoints.GetOrganizationsResponse], error) {

	authHeaderValue := req.Header().Get("Authorization")
	if authHeaderValue == "" {
		return nil, errors.New("authorization header is missing")
	}

	claims, err := utils.JWT.VerifyToken(authHeaderValue, utils.Env.ENC_KEY)
	if err != nil {
		return nil, errors.New("invalid authorization token provided")
	}

	var offsetId int64 = 0
	if req.Msg.Pagination.OffsetId != nil {
		offsetId = *req.Msg.Pagination.OffsetId
	}

	filterText := ""
	if req.Msg.Pagination.FilterText != nil {
		filterText = *req.Msg.Pagination.FilterText
	}

	organizations, err := db_organization.Query.GetOrganizationsForUser(ctx, db_organization.GetOrganizationsForUserParams{
		OffsetID:   offsetId,
		Limitation: req.Msg.Pagination.Limit,
		FilterText: filterText,
		UserID:     claims.UserID,
	})
	if err != nil {
		return nil, connect.NewError(
			connect.CodeInternal,
			errors.New("internal server error"),
		)
	}

	var responseBody []*endpoints.GetOrganizationResponse

	for _, organization := range organizations {
		// var avatarUrl *string
		// memberCount, err := db_organization.Query.GetAccountsCount(ctx, organization.ID)
		// if err != nil {
		// 	return nil, connect.NewError(
		// 		connect.CodeInternal,
		// 		errors.New("internal server error"),
		// 	)
		// }
		// responseBody = append(responseBody, &endpoints.GetOrganizationsResponse_Organization{
		// 	OrganizationId:   organization.ID,
		// 	OrganizationName: organization.OrganizationName,
		// 	AvatarUrl:        avatarUrl,
		// 	Rating:           int64(organization.Rating),
		// 	MemberCount:      memberCount,
		// 	IsApproved:       organization.IsApproved,
		// })

		country, exists := common.CountryCodeAlpha3_value[string(organization.Country)]
		if exists == false {
			return nil, connect.NewError(
				connect.CodeInternal,
				errors.New("internal server error"),
			)
		}

		currency, exists := common.Currency_value[string(organization.Currency)]
		if exists == false {
			return nil, connect.NewError(
				connect.CodeInternal,
				errors.New("internal server error"),
			)
		}

		countryCode := common.CountryCodeAlpha3(country)
		currencyCode := common.Currency(currency)

		var instagramHandle *string
		if organization.InstagramHandle.Valid {
			instagramHandle = &organization.InstagramHandle.String
		}

		var avaterImage *endpoints.AvaterImage
		if len(organization.Avatar) > 0 && organization.AvatarMimeType.Valid {
			avaterImage = &endpoints.AvaterImage{
				ImageData: organization.Avatar,
				MimeType:  organization.AvatarMimeType.String,
			}
		}

		var phoneNumber *string = nil
		if organization.Phone.Valid {
			phoneNumber = &organization.Phone.String
		}

		responseBody = append(responseBody, &endpoints.GetOrganizationResponse{
			Id:               organization.ID,
			OrganizationName: organization.OrganizationName,
			Address: &endpoints.GetOrganizationResponse_Address{
				RawAddress: organization.Address,
				Latitude:   organization.AddressLatitude,
				Longitude:  organization.AddressLongitude,
			},
			Phone:             phoneNumber,
			Country:           countryCode,
			Currency:          currencyCode,
			DutyFreeKm:        organization.DutyFreeKm,
			GoogleMapsPlaceId: organization.GoogleMapsPlaceID,
			InstagramHandle:   instagramHandle,
			Avatar:            avaterImage,
			Rating:            int64(organization.Rating),
		})
	}

	return connect.NewResponse(&endpoints.GetOrganizationsResponse{
		Organizations: responseBody,
	}), nil
}
