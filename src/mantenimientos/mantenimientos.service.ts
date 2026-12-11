// Guia, paso 5: coordina historial y equipo; sin las transacciones podrian quedar
// estados incompatibles (un equipo operativo con un trabajo abierto, por ejemplo).
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  EstadoEquipo,
  EstadoMantenimiento,
  Prisma,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CerrarMantenimientoDto } from './dto/cerrar-mantenimiento.dto.js';
import { CreateMantenimientoDto } from './dto/create-mantenimiento.dto.js';
import { QueryMantenimientoDto } from './dto/query-mantenimiento.dto.js';

// Seleccionar los campos necesarios evita repetir todo el equipo en cada resultado.
const INCLUIR_EQUIPO = {
  equipo: { select: { id: true, codigo: true, nombre: true, estado: true } },
};

@Injectable()
export class MantenimientosService {
  constructor(private readonly prisma: PrismaService) {}

  // Abrir un mantenimiento: crea el registro Y deja el equipo EN_MANTENIMIENTO.
  // Dentro del callback se usa tx; this.prisma dejaria consultas fuera de la transaccion.
  create(dto: CreateMantenimientoDto) {
    return this.prisma.$transaction(async (tx) => {
      // Solo cambia el equipo si sigue OPERATIVO. Asi, si llegan dos peticiones
      // a la vez, la base deja pasar solo una.
      const { count } = await tx.equipo.updateMany({
        where: { id: dto.equipoId, estado: EstadoEquipo.OPERATIVO },
        data: { estado: EstadoEquipo.EN_MANTENIMIENTO },
      });

      // Distinguir ausencia de conflicto permite devolver 404 o 409 segun el caso.
      if (count === 0) {
        const equipo = await tx.equipo.findUnique({
          where: { id: dto.equipoId },
        });
        if (!equipo) {
          throw new NotFoundException(`El equipo ${dto.equipoId} no existe`);
        }
        throw new ConflictException('El equipo ya esta en mantenimiento');
      }

      // Si crear falla, tambien se revierte el cambio de estado del equipo.
      return tx.mantenimiento.create({ data: dto, include: INCLUIR_EQUIPO });
    });
  }

  // Cerrar: lo marca CERRADO Y devuelve el equipo a OPERATIVO, como una sola unidad.
  cerrar(id: number, dto: CerrarMantenimientoDto) {
    return this.prisma.$transaction(async (tx) => {
      // Primero necesitamos la referencia al equipo para liberarlo al cerrar.
      const mantenimiento = await tx.mantenimiento.findUnique({ where: { id } });
      if (!mantenimiento) {
        throw new NotFoundException(`El mantenimiento ${id} no existe`);
      }

      // La condicion ABIERTO en la escritura protege frente a dos cierres simultaneos.
      const { count } = await tx.mantenimiento.updateMany({
        where: { id, estado: EstadoMantenimiento.ABIERTO },
        data: {
          costo: dto.costo,
          observaciones: dto.observaciones,
          estado: EstadoMantenimiento.CERRADO,
          fechaCierre: new Date(),
        },
      });
      if (count === 0) {
        throw new ConflictException('El mantenimiento ya esta cerrado');
      }

      // Si liberar el equipo falla, se revierte tambien el cierre del mantenimiento.
      await tx.equipo.update({
        where: { id: mantenimiento.equipoId },
        data: { estado: EstadoEquipo.OPERATIVO },
      });

      // Consultar al final devuelve el equipo con el estado ya actualizado.
      return tx.mantenimiento.findUniqueOrThrow({
        where: { id },
        include: INCLUIR_EQUIPO,
      });
    });
  }

  // Paginar evita cargar todo el historial en memoria.
  async findAll(query: QueryMantenimientoDto) {
    const { page = 1, limit = 10, equipoId, estado, tipo } = query;

    // Compartir el filtro mantiene el total referido a la misma busqueda.
    const where: Prisma.MantenimientoWhereInput = {
      ...(equipoId && { equipoId }),
      ...(estado && { estado }),
      ...(tipo && { tipo }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.mantenimiento.findMany({
        where,
        include: INCLUIR_EQUIPO,
        // Mostrar primero los mas recientes ayuda al seguimiento del trabajo.
        orderBy: { id: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.mantenimiento.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // Un 404 explicito distingue un identificador ausente de una lista vacia.
  async findOne(id: number) {
    const mantenimiento = await this.prisma.mantenimiento.findUnique({
      where: { id },
      include: INCLUIR_EQUIPO,
    });
    if (!mantenimiento) {
      throw new NotFoundException(`El mantenimiento ${id} no existe`);
    }
    return mantenimiento;
  }
}
