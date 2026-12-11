// Guia, paso 4: contrato de apertura; sin estas reglas no se filtran entradas invalidas.
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { TipoMantenimiento } from '../../generated/prisma/client.js';

// Solo expone los datos que se piden para abrir un trabajo.
export class CreateMantenimientoDto {
  // Un entero positivo no garantiza existencia; el servicio comprueba el equipo.
  @ApiProperty({ example: 3, description: 'Equipo que entra a mantenimiento' })
  @IsInt()
  @Min(1)
  equipoId: number;

  // Reusar el enum mantiene la entrada alineada con los valores de la base.
  @ApiProperty({ enum: TipoMantenimiento, example: 'PREVENTIVO' })
  @IsEnum(TipoMantenimiento)
  tipo: TipoMantenimiento;

  @ApiProperty({ example: 'Cambio de aceite y revision de mangueras' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  descripcion: string;
}
