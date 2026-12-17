package application

import (
	"context"
	"errors"
	"time"
	endpoints "waterordersystem/GOBACKEND/modules/organization/api"
	db_organization "waterordersystem/GOBACKEND/modules/organization/infrastructure"
	"waterordersystem/GOBACKEND/shared/infrastructure/clients"
	"waterordersystem/GOBACKEND/utils"

	"connectrpc.com/connect"
	"github.com/jackc/pgx/v5/pgtype"
)

func (s *Handlers) UpdateOrganizationHandler(
	ctx context.Context,
	req *connect.Request[endpoints.UpdateOrganizationCommand],
) (*connect.Response[endpoints.UpdateOrganizationResponse], error) {
	authHeaderValue := req.Header().Get("Authorization")
	if authHeaderValue == "" {
		return nil, errors.New("authorization header is missing")
	}

	claims, err := utils.JWT.VerifyToken(authHeaderValue, utils.Env.ENC_KEY)
	if err != nil {
		return nil, errors.New("invalid authorization token provided")
	}

	account, err := db_organization.Query.GetAccountByUserIdAndOrganizationId(ctx, db_organization.GetAccountByUserIdAndOrganizationIdParams{
		UserID:         claims.UserID,
		OrganizationID: req.Msg.OrganizationId,
	})
	if err != nil {
		return nil, errors.New("account not found")
	}

	if account.IsAdmin == false {
		return nil, errors.New("insufficient account permission")
	}

	organization, err := db_organization.Query.GetOrganization(ctx, req.Msg.OrganizationId)
	if err != nil {
		return nil, connect.NewError(
			connect.CodeInternal,
			errors.New("internal server error"),
		)
	}

	if time.Since(organization.UpdatedAt.Time) < 24*time.Hour {
		return nil, connect.NewError(
			connect.CodeResourceExhausted,
			errors.New("organization details can only be updated once every 24 hours"),
		)
	}

	// Refresh google maps info

	googlePlaceInfo, err := clients.GoogleCloudApi.GetPlaceDetailsHTTP(ctx, organization.GoogleMapsPlaceID)
	if err != nil {
		return nil, connect.NewError(
			connect.CodeInternal,
			errors.New("internal server error"),
		)
	}

	if googlePlaceInfo.InternationalPhoneNumber == nil {
		return nil, connect.NewError(
			connect.CodeFailedPrecondition,
			errors.New("place is missing a required international phone number"),
		)
	}

	_, countryAlpla2 := googlePlaceInfo.GetCountry()
	if err != nil {
		return nil, connect.NewError(
			connect.CodeInternal,
			errors.New("internal server error"),
		)
	}

	if countryAlpla2 == "" {
		return nil, connect.NewError(
			connect.CodeFailedPrecondition,
			errors.New("place country code could not be found"),
		)
	}

	countryCodeAlpla3, ok := utils.CountryCodeMapping.ToAlpha3(countryAlpla2)
	if ok == false {
		return nil, connect.NewError(
			connect.CodeFailedPrecondition,
			errors.New("place country code is not supported"),
		)
	}

	currencyCode, err := utils.CurrencyCodeMapping.GetCurrencyByCountryCodeAlpha3(countryCodeAlpla3)
	if ok == false {
		return nil, connect.NewError(
			connect.CodeFailedPrecondition,
			errors.New("place country code is not supported"),
		)
	}

	// Refresh instagram info

	var avatar []byte = nil
	var avatarMimeType pgtype.Text

	if organization.InstagramHandle.Valid == true {
		instagramPageInfo, err := clients.MetaGraphApi.GetInstagramProfileHTTP(ctx, organization.InstagramHandle.String)
		if err != nil {
			return nil, connect.NewError(
				connect.CodeInternal,
				errors.New("internal server error"),
			)
		}

		if instagramPageInfo != nil && len(instagramPageInfo.ProfilePictureBytes) > 0 && instagramPageInfo.ProfilePictureMimeType != nil {
			avatar = instagramPageInfo.ProfilePictureBytes

			avatarMimeType = pgtype.Text{
				String: *instagramPageInfo.ProfilePictureMimeType,
				Valid:  true,
			}
		}
	}

	var phoneNumber pgtype.Text
	if googlePlaceInfo.InternationalPhoneNumber != nil {
		phoneNumber = pgtype.Text{
			String: *googlePlaceInfo.InternationalPhoneNumber,
			Valid:  true,
		}
	}

	// Update records to db including dutyFreeKM if provided in request body

	err = db_organization.Query.UpdateOrganization(ctx, db_organization.UpdateOrganizationParams{
		ID:                organization.ID,
		Avatar:            avatar,
		AvatarMimeType:    avatarMimeType,
		InstagramHandle:   organization.InstagramHandle,
		GoogleMapsPlaceID: organization.GoogleMapsPlaceID,
		Address:           googlePlaceInfo.FormattedAddress,
		AddressLatitude:   googlePlaceInfo.Location.Latitude,
		AddressLongitude:  googlePlaceInfo.Location.Longitude,
		Phone:             phoneNumber,
		OrganizationName:  googlePlaceInfo.DisplayName.Text,
		Country:           db_organization.SharedCountryCode(countryCodeAlpla3),
		Currency:          db_organization.SharedCurrency(currencyCode),
		DutyFreeKm:        *req.Msg.DutyFreeKm,
	})
	if err != nil {
		return nil, connect.NewError(
			connect.CodeInternal,
			errors.New("internal server error"),
		)
	}

	return connect.NewResponse(&endpoints.UpdateOrganizationResponse{}), nil
}
