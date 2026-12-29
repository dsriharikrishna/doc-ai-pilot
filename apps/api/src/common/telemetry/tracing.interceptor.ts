import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';

@Injectable()
export class TracingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('OTelTrace');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<Request & { requestId?: string }>();
    const res = http.getResponse<Response>();

    const incoming = req.headers['traceparent'] as string | undefined;
    const traceId = incoming?.split('-')[1] ?? randomBytes(16).toString('hex');
    const spanId = randomBytes(8).toString('hex');
    const traceparent = `00-${traceId}-${spanId}-01`;

    res.setHeader('traceparent', traceparent);
    const startNs = process.hrtime.bigint();

    return next.handle().pipe(
      tap({
        finalize: () => {
          const durationMs =
            Number(process.hrtime.bigint() - startNs) / 1_000_000;
          if (process.env.OTEL_LOG_SPANS === 'true') {
            this.logger.log(
              JSON.stringify({
                traceId,
                spanId,
                requestId: req.requestId,
                span: `${req.method} ${req.route?.path ?? req.path}`,
                durationMs: Number(durationMs.toFixed(2)),
              }),
            );
          }
        },
      }),
    );
  }
}
