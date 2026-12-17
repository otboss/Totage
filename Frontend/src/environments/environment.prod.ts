import { createConnectTransport } from "@connectrpc/connect-web";

export const environment = Object.freeze({
  production: true,
  connectTransport: createConnectTransport({
    baseUrl: "<< TODO: PRODUCTION BACKEND URL >>" 
  }),
  googleWebAuthConfig: {
    clientId: "759905824764-64f1h5kvemnivgaistfs1j4h054h7i43.apps.googleusercontent.com",
    redirectUrl: "<< TODO: PRODUCTION FRONTEND URL >>"
  }
});
