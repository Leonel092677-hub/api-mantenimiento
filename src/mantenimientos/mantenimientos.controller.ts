import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { MantenimientosService } from './mantenimientos.service.js';
import { CreateMantenimientoDto } from './dto/create-mantenimiento.dto.js';
import { CerrarMantenimientoDto } from './dto/cerrar-mantenimiento.dto.js';
import { QueryMantenimientoDto } from './dto/query-mantenimiento.dto.js';

// Un mantenimiento no se edita ni se borra: es un registro historico.
// Por eso aqui no hay PUT ni DELETE, solo abrir y cerrar.
@ApiTags('Mantenimientos')
@Controller('mantenimientos')
export class MantenimientosController {
  constructor(private readonly mantenimientosService: MantenimientosService) {}

  @Post()
  @ApiOperation({
    summary: 'Abre un mantenimiento y pone el equipo EN_MANTENIMIENTO',
  })
  @ApiNotFoundResponse({ description: 'El equipo no existe' })
  @ApiConflictResponse({ description: 'El equipo ya esta en mantenimiento' })
  create(@Body() dto: CreateMantenimientoDto) {
    return this.mantenimientosService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista paginada con filtros por equipo, estado y tipo' })
  findAll(@Query() query: QueryMantenimientoDto) {
    return this.mantenimientosService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Devuelve un mantenimiento con su equipo' })
  @ApiNotFoundResponse({ description: 'El mantenimiento no existe' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.mantenimientosService.findOne(id);
  }

  @Patch(':id/cerrar')
  @ApiOperation({
    summary: 'Cierra el mantenimiento y devuelve el equipo a OPERATIVO',
  })
  @ApiConflictResponse({ description: 'El mantenimiento ya esta cerrado' })
  cerrar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CerrarMantenimientoDto,
  ) {
    return this.mantenimientosService.cerrar(id, dto);
  }
}
