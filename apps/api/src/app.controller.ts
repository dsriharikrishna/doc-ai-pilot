import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  getRoot() {
    return {
      service: 'doc-ai-pilot-api',
      version: 'v1',
      status: 'ok',
    };
  }
}
