import { AppController } from './app.controller';

describe('AppController', () => {
  it('returns service metadata on root', () => {
    const controller = new AppController();
    expect(controller.getRoot()).toEqual({
      service: 'doc-ai-pilot-api',
      version: 'v1',
      status: 'ok',
    });
  });
});
