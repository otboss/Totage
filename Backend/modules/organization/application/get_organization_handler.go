package application

import (
	"context"
	"errors"
	endpoints "waterordersystem/GOBACKEND/modules/organization/api"
	db_organization "waterordersystem/GOBACKEND/modules/organization/infrastructure"
	common "waterordersystem/GOBACKEND/shared/api"

	"connectrpc.com/connect"
	"github.com/jackc/pgx/v5"
)

func (s *Handlers) GetOrganizationHandler(
	ctx context.Context,
	req *connect.Request[endpoints.GetOrganizationQuery],
) (*connect.Response[endpoints.GetOrganizationResponse], error) {

	// authHeaderValue := req.Header().Get("Authorization")
	// if authHeaderValue == "" {
	// 	return nil, errors.New("authorization header is missing")
	// }

	// claims, err := utils.JWT.VerifyToken(authHeaderValue, utils.Env.ENC_KEY)
	// if err != nil {
	// 	return nil, errors.New("invalid authorization token provided")
	// }

	organization, err := db_organization.Query.GetOrganization(ctx, req.Msg.OrganizationId)
	if err == pgx.ErrNoRows {
		return nil, connect.NewError(
			connect.CodeNotFound,
			errors.New("organization not found"),
		)
	}
	if err != nil {
		return nil, connect.NewError(
			connect.CodeInternal,
			errors.New("internal server error"),
		)
	}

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

	return connect.NewResponse(&endpoints.GetOrganizationResponse{
		Id:               req.Msg.OrganizationId,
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
		IsLive:            organization.IsLive.Bool,
	}), nil
}
