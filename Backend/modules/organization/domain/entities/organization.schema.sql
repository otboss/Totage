CREATE SCHEMA IF NOT EXISTS organization;
CREATE TYPE organization.bank_account_ownership AS ENUM ('PERSONAL', 'BUSINESS');
CREATE TYPE organization.banK_account_type AS ENUM ('SAVINGS', 'CHEQUING');
CREATE TYPE organization.preferred_liquid_unit AS ENUM ('GALLON', 'LITRE');
CREATE TYPE organization.preferred_solid_unit AS ENUM ('EACH', 'DOZEN', 'KILOGRAM');


-- CREATE TABLE IF NOT EXISTS organization.organizations_draft
-- (
--     id BIGSERIAL PRIMARY KEY,
--     user_id BIGSERIAL NOT NULL UNIQUE,
--     google_maps_place_id TEXT NOT NULL,
--     email TEXT,
--     instagram_handle TEXT,
--     CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES _user.users(id) ON DELETE CASCADE
-- );

CREATE TABLE IF NOT EXISTS organization.organizations
(
    id BIGSERIAL PRIMARY KEY,
    owner_user_id BIGSERIAL NOT NULL,  
    avatar BYTEA,
    avatar_mime_type TEXT,
    instagram_handle TEXT UNIQUE,
    google_maps_place_id TEXT NOT NULL UNIQUE, 
    address TEXT NOT NULL, 
    address_geog GEOGRAPHY(POINT, 4326) NOT NULL, 
    phone TEXT, 
    organization_name TEXT NOT NULL, 
    country shared.country_code NOT NULL, 
    currency shared.currency NOT NULL,
    duty_free_km FLOAT NOT NULL DEFAULT 0,
    rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5) DEFAULT 5,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    is_live BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_user FOREIGN KEY (owner_user_id) REFERENCES _user.users(id) ON DELETE CASCADE
);
CREATE INDEX idx_organization_address_geog ON organization.organizations USING GIST(address_geog);

CREATE TABLE IF NOT EXISTS organization.discount_codes
(
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL,
    code CHARACTER(16) UNIQUE NOT NULL,
    discount_code_type _order.disconut_code_type NOT NULL,
    value FLOAT NOT NULL CHECK (
        (discount_code_type = 'PERCENT' AND value > 0 AND value < 1)
        OR
        (discount_code_type = 'FIXED' AND value > 0)
    ),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE
);

-- CREATE TABLE IF NOT EXISTS organization.email_address_verification
-- (
--     id BIGSERIAL PRIMARY KEY,
--     user_id BIGSERIAL NOT NULL UNIQUE,
--     verification_code_id UUID NOT NULL UNIQUE,
--     CONSTRAINT fk_verification_code FOREIGN KEY (verification_code_id) REFERENCES shared.verification_codes(id) ON DELETE CASCADE,
--     CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES _user.users(id) ON DELETE CASCADE
-- );

CREATE TABLE IF NOT EXISTS organization.google_maps_verification
(
    id BIGSERIAL PRIMARY KEY,
    user_id BIGSERIAL NOT NULL UNIQUE,
    verification_code_id UUID NOT NULL UNIQUE,
    CONSTRAINT fk_verification_code FOREIGN KEY (verification_code_id) REFERENCES shared.verification_codes(id) ON DELETE CASCADE,
    CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES _user.users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS organization.instagram_handle_verification
(
    id BIGSERIAL PRIMARY KEY,
    user_id BIGSERIAL NOT NULL UNIQUE,
    verification_code_id UUID NOT NULL UNIQUE,
    CONSTRAINT fk_verification_code FOREIGN KEY (verification_code_id) REFERENCES shared.verification_codes(id) ON DELETE CASCADE,
    CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES _user.users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS organization.organization_approvals (
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL,
    system_administrator_id BIGSERIAL NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_sys_admin FOREIGN KEY (system_administrator_id) REFERENCES _user.system_administrators(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS organization.accounts 
(
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id BIGSERIAL NOT NULL,
    organization_id BIGSERIAL NOT NULL,
    is_invitation_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    is_admin BOOLEAN NOT NULL,
    is_customer_support BOOLEAN NOT NULL,
    is_driver BOOLEAN NOT NULL,
    CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES _user.users(id) ON DELETE CASCADE,
    CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE,
    UNIQUE (user_id, organization_id)
);

CREATE TABLE IF NOT EXISTS organization.organization_mail_list
(
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL,
    email TEXT NOT NULL,
    CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE,
    CONSTRAINT unique_organization_email_pair UNIQUE (organization_id, email)
);

-- CREATE TABLE IF NOT EXISTS organization.account_verification_tokens
-- (
--     id BIGSERIAL PRIMARY KEY,
--     account_id BIGSERIAL NOT NULL UNIQUE,
--     verification_token VARCHAR(255) NOT NULL UNIQUE,
--     created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
-- );

-- CREATE TABLE IF NOT EXISTS organization.timeslots
-- (
--     id BIGSERIAL PRIMARY KEY,
--     organization_id BIGSERIAL NOT NULL,
--     start_hh   SMALLINT NOT NULL CHECK (start_hh BETWEEN 0 AND 23),
--     start_mm SMALLINT NOT NULL CHECK (start_mm = 0 OR start_mm = 30),
--     end_hh   SMALLINT NOT NULL CHECK (end_hh BETWEEN 0 AND 23),
--     end_mm SMALLINT NOT NULL CHECK (end_mm = 0 OR end_mm = 30),
--     wkdays shared.weekday[] NOT NULL CHECK ( array_length(wkdays, 1) > 0 ),
--     average_job_duration BIGINT NOT NULL,
--     order_type shared.order_type NOT NULL,
--     UNIQUE(organization_id, order_type),
--     CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE
-- );

CREATE TABLE IF NOT EXISTS organization.potable_water_sales_config
(
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL UNIQUE,
    preferred_unit organization.preferred_liquid_unit NOT NULL DEFAULT 'GALLON',
    water_price_min FLOAT NOT NULL,
    water_price_per_km FLOAT NOT NULL,
    water_price FLOAT NOT NULL,
    bottle_cost FLOAT,
    available_supply FLOAT NOT NULL,
    min_order_quantity FLOAT,
    is_enabled boolean DEFAULT true,
    CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS organization.irrigation_water_sales_config
(
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL UNIQUE,
    preferred_unit organization.preferred_liquid_unit NOT NULL DEFAULT 'GALLON',
    water_price_min FLOAT NOT NULL,
    water_price_per_km FLOAT NOT NULL,
    water_price FLOAT NOT NULL,
    barrel_cost FLOAT,
    available_supply FLOAT NOT NULL,
    min_order_quantity FLOAT,
    is_enabled boolean DEFAULT true,
    CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS organization.block_sales_config
(
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL UNIQUE,
    preferred_unit organization.preferred_solid_unit NOT NULL DEFAULT 'EACH',
    block_price_min FLOAT NOT NULL,
    block_price FLOAT NOT NULL,
    block_price_per_km FLOAT NOT NULL,
    available_supply FLOAT NOT NULL,
    min_order_quantity FLOAT,
    is_enabled boolean DEFAULT true,
    CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS organization.ice_sales_config
(
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL UNIQUE,
    preferred_unit organization.preferred_solid_unit NOT NULL DEFAULT 'KILOGRAM',
    ice_price_min FLOAT NOT NULL,
    ice_price FLOAT NOT NULL,
    ice_price_per_km FLOAT NOT NULL,
    available_supply FLOAT NOT NULL,
    min_order_quantity FLOAT,
    is_enabled boolean DEFAULT true,
    CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS organization.coconut_sales_config
(
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL UNIQUE,
    preferred_unit organization.preferred_solid_unit NOT NULL DEFAULT 'EACH',
    coconut_price_min FLOAT NOT NULL,
    coconut_price FLOAT NOT NULL,
    coconut_price_per_km  FLOAT NOT NULL,
    available_supply FLOAT NOT NULL,
    min_order_quantity FLOAT,
    is_enabled boolean DEFAULT true,
    CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS organization.egg_sales_config
(
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL UNIQUE,
    preferred_unit organization.preferred_solid_unit NOT NULL DEFAULT 'EACH',
    egg_price_min FLOAT NOT NULL,
    egg_price FLOAT NOT NULL,
    egg_price_per_km FLOAT NOT NULL,
    available_supply FLOAT NOT NULL,
    min_order_quantity FLOAT,
    is_enabled boolean DEFAULT true,
    CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS organization.freight_config
(
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL UNIQUE,
    solid_waste_dump_site_geog GEOGRAPHY(POINT, 4326),
    liquid_waste_dump_site_geog GEOGRAPHY(POINT, 4326),
    is_enabled boolean DEFAULT true,
    CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS organization.charcoal_sales_config
(
    -- TODO:
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL UNIQUE,
    preferred_unit organization.preferred_solid_unit NOT NULL DEFAULT 'EACH',
    charcoal_price_min FLOAT NOT NULL,
    charcoal_price FLOAT NOT NULL,
    charcoal_price_per_km  FLOAT NOT NULL,
    available_supply FLOAT NOT NULL,
    min_order_quantity FLOAT,
    is_enabled boolean DEFAULT true,
    CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS organization.honey_sales_config
(
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL UNIQUE,
    preferred_unit organization.preferred_liquid_unit NOT NULL DEFAULT 'LITRE',
    honey_price_min FLOAT NOT NULL,
    honey_price FLOAT NOT NULL,
    honey_price_per_km  FLOAT NOT NULL,
    available_supply FLOAT NOT NULL,
    min_order_quantity FLOAT,
    is_enabled boolean DEFAULT true,
    CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE
);

-- CREATE TABLE IF NOT EXISTS organization.sales_units
-- (
--     id BIGSERIAL PRIMARY KEY,
--     organization_id BIGSERIAL NOT NULL,
--     order_type shared.order_type NOT NULL,
--     quantity SMALLINT NOT NULL,
--     CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE
-- );

CREATE TABLE IF NOT EXISTS organization.paypal_credentials
(
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL UNIQUE,
    email TEXT NOT NULL, -- TODO: Investigate if required
    subscription_id TEXT NOT NULL,
    rest_sdk_client_id_encrypted TEXT,
    rest_sdk_secret_encrypted TEXT,
    CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE,
    CHECK (
        (rest_sdk_client_id_encrypted IS NULL AND rest_sdk_secret_encrypted IS NULL) OR
        (rest_sdk_client_id_encrypted IS NOT NULL AND rest_sdk_secret_encrypted IS NOT NULL)
    )
);

CREATE TABLE IF NOT EXISTS organization.bitcoin_credentials
(
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS organization.bitcoin_lightning_credentials
(
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL UNIQUE,
    lightning_address_encrypted TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS organization.bank_accounts 
(
    id BIGSERIAL PRIMARY KEY,
    organization_id BIGSERIAL NOT NULL,
    bank TEXT NOT NULL,
    bank_branch TEXT NOT NULL,
    account_name TEXT NOT NULL,
    type organization.banK_account_type NOT NULL,
    ownership organization.bank_account_ownership NOT NULL,
    account_number TEXT NOT NULL,
    swift_code TEXT NOT NULL,
    routing_number TEXT,
    recipient_address TEXT,
    CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organization.organizations(id) ON DELETE CASCADE
);
