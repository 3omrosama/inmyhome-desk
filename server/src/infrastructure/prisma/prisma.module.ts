import { Global, Module } from '@nestjs/common';
import { PrismaService, PrismaTenantService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService, PrismaTenantService],
  exports: [PrismaService, PrismaTenantService],
})
export class PrismaModule {}
