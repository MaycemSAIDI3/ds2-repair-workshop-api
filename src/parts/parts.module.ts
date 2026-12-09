import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SparePart } from './part.entity';
import { PartsController } from './parts.controller';
@Module({ imports: [TypeOrmModule.forFeature([SparePart])], controllers: [PartsController] })
export class PartsModule {}
