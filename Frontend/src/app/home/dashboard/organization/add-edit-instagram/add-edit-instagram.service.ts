import { inject, Injectable } from '@angular/core';
import { createClient } from '@connectrpc/connect';
import { UserSessionService } from 'src/app/user-session.service';
import { environment } from 'src/environments/environment';
import { AddInstagramHandleCommand, OrganizationService } from 'src/app/shared/services/client/modules/organization/api/organization_pb';

@Injectable({
  providedIn: 'root',
})
export class AddEditInstagramService {  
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
}
