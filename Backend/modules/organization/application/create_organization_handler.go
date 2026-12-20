package application

import (
	"context"
	"errors"
	endpoints "waterordersystem/GOBACKEND/modules/organization/api"
	db_organization "waterordersystem/GOBACKEND/modules/organization/infrastructure"
	db_shared "waterordersystem/GOBACKEND/shared/infrastructure"
	"waterordersystem/GOBACKEND/shared/infrastructure/clients"
	"waterordersystem/GOBACKEND/utils"

	"connectrpc.com/connect"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

func (s *Handlers) CreateOrganizationHandler(
	ctx context.Context,
	req *connect.Request[endpoints.CreateOrganizationCommand],
) (*connect.Response[endpoints.CreateOrganizationResponse], error) {

	authHeaderValue := req.Header().Get("Authorization")
	if authHeaderValue == "" {
		return nil, errors.New("authorization header is missing")
	}

	claims, err := utils.JWT.VerifyToken(authHeaderValue, utils.Env.ENC_KEY)
	if err != nil {
		return nil, errors.New("invalid authorization token provided")
	}

	googleMapsVerification, err := db_organization.Query.GetGoogleMapsVerificationByUserId(ctx, claims.UserID)
	if err != nil && err != pgx.ErrNoRows {
		return nil, connect.NewError(
			connect.CodeInternal,
			errors.New("internal server error"),
		)
	}

	if err == pgx.ErrNoRows {
		verificationSession, err := db_shared.Query.CreateVerificationSession(ctx)
		if err != nil {
			return nil, connect.NewError(
				connect.CodeInternal,
				errors.New("internal server error"),
			)
		}

		_, err = db_organization.Query.CreateGoogleMapsVerification(ctx, db_organization.CreateGoogleMapsVerificationParams{
			UserID:             claims.UserID,
			VerificationCodeID: verificationSession.ID,
		})
		if err != nil {
			return nil, connect.NewError(
				connect.CodeInternal,
				errors.New("internal server error"),
			)
		}

		return connect.NewResponse(&endpoints.CreateOrganizationResponse{
			VerificationCode: verificationSession.VerificationCodeUuid.String(),
			FailedAttempts:   0,
		}), nil
	}

	if req.Msg.GooglePlaceId == nil {
		return connect.NewResponse(&endpoints.CreateOrganizationResponse{
			VerificationCode: googleMapsVerification.VerificationCodeUuid.String(),
			FailedAttempts:   int64(googleMapsVerification.FailedAttempts),
		}), nil
	}

	googleMapsVerificationResult, err := clients.GoogleCloudApi.GetPlaceDetailsHTTP(ctx, *req.Msg.GooglePlaceId)
	if err != nil {
		return nil, connect.NewError(
			connect.CodeInternal,
			errors.New("internal server error"),
		)
	}

	// TODO: UNCOMMENT BLOCK BELOW

	// if strings.Contains(strings.ToLower(googleMapsVerificationResult.WebsiteURI), strings.ToLower(googleMapsVerification.VerificationCodeUuid.String())) == false {
	// 	db_shared.Query.IsVerificationSessionSuccessful(ctx, db_shared.IsVerificationSessionSuccessfulParams{
	// 		ID: googleMapsVerification.VerificationCodeUuid,
	// 	})

	// 	return connect.NewResponse(&endpoints.CreateOrganizationResponse{
	// 		VerificationCode: googleMapsVerification.VerificationCodeUuid.String(),
	// 		FailedAttempts:   int64(googleMapsVerification.FailedAttempts) + 1,
	// 	}), nil
	// }

	// AT THIS POINT VERIFICATION IS SUCCESSFUL, create new organization

	_, countryAlpla2 := googleMapsVerificationResult.GetCountry()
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

	var phoneNumber pgtype.Text
	if googleMapsVerificationResult.InternationalPhoneNumber != nil {
		phoneNumber = pgtype.Text{
			String: *googleMapsVerificationResult.InternationalPhoneNumber,
			Valid:  true,
		}
	}

	// db_organization.Query.DeleteOrganizationVerification(ctx, googleMapsVerification.ID)

	id, err := db_organization.Query.CreateOrganization(ctx, db_organization.CreateOrganizationParams{
		OwnerUserID:       claims.UserID,
		GoogleMapsPlaceID: *req.Msg.GooglePlaceId,
		Address:           googleMapsVerificationResult.FormattedAddress,
		Phone:             phoneNumber,
		OrganizationName:  googleMapsVerificationResult.DisplayName.Text,
		AddressLongitude:  googleMapsVerificationResult.Location.Longitude,
		AddressLatitude:   googleMapsVerificationResult.Location.Latitude,
		Country:           db_organization.SharedCountryCode(countryCodeAlpla3),
		Currency:          db_organization.SharedCurrency(currencyCode),
	})
	if err != nil {
		return nil, connect.NewError(
			connect.CodeInternal,
			errors.New("internal server error"),
		)
	}

	_, err = db_organization.Query.CreateAccount(ctx, db_organization.CreateAccountParams{
		UserID:               claims.UserID,
		OrganizationID:       id,
		IsInvitationAccepted: true,
		IsAdmin:              true,
		IsCustomerSupport:    true,
		IsDriver:             true,
	})
	if err != nil {
		return nil, connect.NewError(
			connect.CodeInternal,
			errors.New("internal server error"),
		)
	}

	return connect.NewResponse(&endpoints.CreateOrganizationResponse{
		OrganizationId: &id,
	}), nil
}
