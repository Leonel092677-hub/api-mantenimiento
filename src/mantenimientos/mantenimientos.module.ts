import { Module } from '@nestjs/common';
import { MantenimientosService } from './mantenimientos.service.js';
import { MantenimientosController } from './mantenimientos.controller.js';

@Module({
  controllers: [MantenimientosController],
  providers: [MantenimientosService],
})
export class MantenimientosModule {}
