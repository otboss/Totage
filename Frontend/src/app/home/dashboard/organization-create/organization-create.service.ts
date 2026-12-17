import { inject, Injectable } from '@angular/core';
import { createClient } from '@connectrpc/connect';
import { AddInstagramHandleCommand, CreateOrganizationCommand, OrganizationService, SearchPlacesQuery } from 'src/app/shared/services/client/modules/organization/api/organization_pb';
import { UserSessionService } from 'src/app/user-session.service';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class OrganizationCreateService {
  
  private userSessionService: UserSessionService

  constructor(){
    this.userSessionService = inject(UserSessionService)
  }

  async addInstagram(requestBody: AddInstagramHandleCommand){
    const client = createClient(OrganizationService, environment.connectTransport)
    return await client.addInstagramHandleHandler(requestBody,{
      headers: {
        "Authorization": `Bearer ${this.userSessionService.getAuthToken().jwtToken}`
      }
    })
  }

  async searchPlaces(requestBody: SearchPlacesQuery){
    const client = createClient(OrganizationService, environment.connectTransport)
    return await client.searchPlacesHandler(requestBody,{
      headers: {
        "Authorization": `Bearer ${this.userSessionService.getAuthToken().jwtToken}`
      }
    })
  }

  async createOrganization(requestBody: CreateOrganizationCommand){
    const client = createClient(OrganizationService, environment.connectTransport)
    return await client.createOrganizationHandler(requestBody,{
      headers: {
        "Authorization": `Bearer ${this.userSessionService.getAuthToken().jwtToken}`
      }
    })
  }
}
