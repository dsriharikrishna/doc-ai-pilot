import { ArgumentsHost, BadRequestException, HttpStatus } from '@nestjs/common';
import { GlobalHttpExceptionFilter } from './http-exception.filter';

describe('GlobalHttpExceptionFilter', () => {
  const filter = new GlobalHttpExceptionFilter();

  function createMockHost(requestId = 'req-123') {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({ requestId, url: '/api/v1/test' }),
      }),
    } as unknown as ArgumentsHost;

    return { host, status, json };
  }

  it('formats validation array errors into standardized envelope', () => {
    const { host, status, json } = createMockHost('req-val');
    const exception = new BadRequestException(['email must be an email']);

    filter.catch(exception, host);

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith({
      code: 'BAD_REQUEST',
      message: 'Validation failed',
      details: ['email must be an email'],
      requestId: 'req-val',
    });
  });

  it('formats unexpected errors as 500 without leaking internals', () => {
    const { host, status, json } = createMockHost('req-err');
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});

    filter.catch(new Error('Sensitive DB string'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.',
      details: [],
      requestId: 'req-err',
    });
    spy.mockRestore();
  });
});
