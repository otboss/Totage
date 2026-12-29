package application

import (
	"context"
	"errors"
	endpoints "waterordersystem/GOBACKEND/modules/organization/api"
	db_organization "waterordersystem/GOBACKEND/modules/organization/infrastructure"
	common "waterordersystem/GOBACKEND/shared/api"
	"waterordersystem/GOBACKEND/utils"

	"connectrpc.com/connect"
	"github.com/jackc/pgx/v5"
)

func (s *Handlers) GetEnabledOrderTypesHandler(
	ctx context.Context,
	req *connect.Request[endpoints.GetEnabledOrderTypesQuery],
) (*connect.Response[endpoints.GetEnabledOrderTypesResponse], error) {

	authHeaderValue := req.Header().Get("Authorization")
	if authHeaderValue == "" {
		return nil, errors.New("authorization header is missing")
	}

	_, err := utils.JWT.VerifyToken(authHeaderValue, utils.Env.ENC_KEY)
	if err != nil {
		return nil, errors.New("invalid authorization token provided")
	}

	var enabledPaymentMethods []common.PaymentMethod

	_, err = db_organization.Query.GetBitcoinCredentialByOrganizationID(ctx, req.Msg.OrganizationId)
	if err == nil {
		enabledPaymentMethods = append(enabledPaymentMethods, common.PaymentMethod_BITCOIN)
	}
	if err != nil && err != pgx.ErrNoRows {
		return nil, connect.NewError(
			connect.CodeInternal,
			errors.New("internal server error"),
		)
	}

	_, err = db_organization.Query.GetPayPalCredentialByOrganizationID(ctx, req.Msg.OrganizationId)
	if err == nil {
		enabledPaymentMethods = append(enabledPaymentMethods, common.PaymentMethod_PAYPAL)
	}
	if err != nil && err != pgx.ErrNoRows {
		return nil, connect.NewError(
			connect.CodeInternal,
			errors.New("internal server error"),
		)
	}

	_, err = db_organization.Query.GetBitcoinLightningCredentialByOrganizationID(ctx, req.Msg.OrganizationId)
	if err == nil {
		enabledPaymentMethods = append(enabledPaymentMethods, common.PaymentMethod_BITCOIN_LIGHTNING)
	}
	if err != nil && err != pgx.ErrNoRows {
		return nil, connect.NewError(
			connect.CodeInternal,
			errors.New("internal server error"),
		)
	}

	var enabledOrderTypes []common.OrderType

	freightConfig, err := db_organization.Query.GetFreightConfig(ctx, req.Msg.OrganizationId)
	if err != pgx.ErrNoRows && freightConfig.IsEnabled.Bool {
		enabledOrderTypes = append(enabledOrderTypes, common.OrderType_FREIGHT)
	}

	potableWaterConf, err := db_organization.Query.GetPotableWaterSalesConfig(ctx, req.Msg.OrganizationId)
	if err != pgx.ErrNoRows && potableWaterConf.IsEnabled.Bool {
		enabledOrderTypes = append(enabledOrderTypes, common.OrderType_WATER_PURIFIED)
	}

	// TODO: Complete the rest

	return connect.NewResponse(&endpoints.GetEnabledOrderTypesResponse{
		OrderTypes: enabledOrderTypes,
	}), nil
}
