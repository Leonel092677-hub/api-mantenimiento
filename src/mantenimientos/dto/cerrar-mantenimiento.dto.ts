// Guia, paso 4: limita los datos de cierre; sin el podrian entrar importes o textos invalidos.
import { IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

// El estado y la fecha los decide el servidor, no el cliente.
export class CerrarMantenimientoDto {
  @ApiPropertyOptional({ example: 125.5, description: 'Costo real, en dolares' })
  @IsOptional()
  // El importe admite centavos, pero no una precision mayor a dos decimales.
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  costo?: number;

  @ApiPropertyOptional({ example: 'Se reemplazo la manguera principal' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}
