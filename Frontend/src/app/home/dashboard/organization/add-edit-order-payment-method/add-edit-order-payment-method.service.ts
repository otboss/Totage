import { inject, Injectable } from '@angular/core';
import { createClient } from '@connectrpc/connect';
import { CreateDiscountCodeCommand, DeleteDiscountCodeCommand, DeleteDiscountCodeCommandSchema, GetDiscountCodesQuery, OrganizationService, ToggleBitcoinLightningSupportCommand, ToggleBitcoinSupportCommand, TogglePaypalSupportCommand } from 'src/app/shared/services/client/modules/organization/api/organization_pb';
import { UserSessionService } from 'src/app/user-session.service';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AddEditOrderPaymentMethodService {
  
  private userSessionService: UserSessionService

  constructor(){
    this.userSessionService = inject(UserSessionService)
  }

  async togglePaypalSupport(requestBody: TogglePaypalSupportCommand){
    const client = createClient(OrganizationService, environment.connectTransport)
    return await client.togglePaypalSupportHandler(requestBody,{
      headers: {
        "Authorization": `Bearer ${this.userSessionService.getAuthToken().jwtToken}`
      }
    })
  }

  async toggleBitcoinSupport(requestBody: ToggleBitcoinSupportCommand){
    const client = createClient(OrganizationService, environment.connectTransport)
    return await client.toggleBitcoinSupportHandler(requestBody,{
      headers: {
        "Authorization": `Bearer ${this.userSessionService.getAuthToken().jwtToken}`
      }
    })
  }

  async toggleBitcoinLightningSupport(requestBody: ToggleBitcoinLightningSupportCommand){
    const client = createClient(OrganizationService, environment.connectTransport)
    return await client.toggleBitcoinLightningSupportHandler(requestBody,{
      headers: {
        "Authorization": `Bearer ${this.userSessionService.getAuthToken().jwtToken}`
      }
    })
  }

  async createDiscountCode(requestBody: CreateDiscountCodeCommand){
    const client = createClient(OrganizationService, environment.connectTransport)
    return await client.createDiscountCodeHandler(requestBody,{
      headers: {
        "Authorization": `Bearer ${this.userSessionService.getAuthToken().jwtToken}`
      }
    })
  }

  async getDiscountCode(requestBody: GetDiscountCodesQuery){
    const client = createClient(OrganizationService, environment.connectTransport)
    return await client.getDiscountCodesHandler(requestBody,{
      headers: {
        "Authorization": `Bearer ${this.userSessionService.getAuthToken().jwtToken}`
      }
    })
  }

  async getDiscountCodes(requestBody: GetDiscountCodesQuery){
    const client = createClient(OrganizationService, environment.connectTransport)
    return await client.getDiscountCodesHandler(requestBody,{
      headers: {
        "Authorization": `Bearer ${this.userSessionService.getAuthToken().jwtToken}`
      }
    })
  }

  async deleteDiscountCode(requestBody: DeleteDiscountCodeCommand){
    const client = createClient(OrganizationService, environment.connectTransport)
    return await client.deleteDiscountCodeHandler(requestBody,{
      headers: {
        "Authorization": `Bearer ${this.userSessionService.getAuthToken().jwtToken}`
      }
    })
  }
}
