export namespace AppRoutes {
    
    export const Home = (): string => {
        return ""
    }
    
    export const Login = (): string => {
        return "login"
    }

    // export const Portal = (): string => {
    //     return "portal"
    // }

    export const Dashboard = (): string => {
        return `dashboard`
    }

    export const Organization = (organizationId: string | null): string => {
        return `${Dashboard()}/organization/${organizationId ?? ':organizationId'}`
    }

    // export const OrganizationAccount = (): string => {
    //     return `${Dashboard()}/organization/:id/accounts/:accountId`
    // }

    export const OrganizationCreateAccount = (organizationId: string | null): string => {
        return `${Organization(organizationId)}/accounts/create`
    }

    export const OrganizationEditAccount = (organizationId: string | null, accountId: string | null): string => {
        return `${Organization(organizationId)}/accounts/${accountId ? accountId : ':accountId'}`
    }

    export const OrderType = (organizationId: string | null): string => {
        return `${Organization(organizationId)}/order-type`
    }

    export const OrganizationSettings = (organizationId: string | null): string => {
        return `${Organization(organizationId)}/settings`
    }

    export const OrganizationsCreate = (): string => {
        return `${Dashboard()}/organizations/create`
    }

    export const AddEditDiscountCode = (organizationId: string | null): string => {
        return `${Organization(organizationId)}/discount-codes`
    }

    export const GoLive = (organizationId: string | null): string => {
        return `${Organization(organizationId)}/go-live`
    }

    export const AddEditInstagram = (organizationId: string | null): string => {
        return `${Organization(organizationId)}/instagram`
    }

        export const OrganizationAddEditOrderType = (organizationId: string | null): string => {
        return `${Organization(organizationId)}/order-type`
    }

    export const Orders = (): string => {
        return `${Home()}/orders`
    }

    export const OrderDetails = (orderId?: string): string => {
        return `${Home()}/orders/${orderId?.toString() ?? `:id`}`
    }

    export const Vehicles = (organizationId: string | null): string => {
        return `${Organization(organizationId)}/vehicles`
    }

    export const VehiclesCreate = (organizationId: string | null): string => {
        return `${Organization(organizationId)}/vehicles/create`
    }

    export const VehiclesEdit = (organizationId: string | null, vehicleId: BigInt | null): string => {
        return `${Organization(organizationId)}/vehicles/${vehicleId?.toString() ?? ':vehicleId'}`
    }

    export const PaymentMethodEditPaypal = (organizationId: string | null): string => {
        return `${Organization(organizationId)}/payment-methods/paypal`
    }

    export const PaymentMethodEditBitcoin = (organizationId: string | null): string => {
        return `${Organization(organizationId)}/payment-methods/bitcoin`
    }

    export const PaymentMethodEditBitcoinLightning = (organizationId: string | null): string => {
        return `${Organization(organizationId)}/payment-methods/bitcoin-lightning`
    }

    export const Register = (): string => {
        return `register`
    }

    export const TermsOfService = (): string => {
        return `terms-of-service`
    }

    export const PrivacyPolicy = (): string => {
        return `privacy-policy`
    }
    
    export const LocationSelector = (): string => {
        return "shared/location-selector"
    }
}