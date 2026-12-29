import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { IdentityController } from './identity.controller';
import { IdentityService } from './identity.service';

@Global()
@Module({
  imports: [JwtModule.register({})],
  controllers: [IdentityController],
  providers: [IdentityService],
  exports: [JwtModule, IdentityService],
})
export class IdentityModule {}
