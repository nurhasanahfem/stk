import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsInt,
  Min,
  IsUUID,
} from 'class-validator';

export class CreateMenuDto {
  @ApiProperty({ example: 'Home', description: 'Menu item name' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'home', description: 'Optional slug/identifier' })
  @IsOptional()
  @IsString()
  slug?: string;

  @ApiPropertyOptional({
    description: 'Parent menu item ID (null for root items)',
    example: 'd3f8e1a2-4b5c-4e7d-9a1f-3c8d5e2b6a9f',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @ApiPropertyOptional({ example: 0, description: 'Sort order within the same level' })
  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;

  @ApiPropertyOptional({ example: true, description: 'Whether this menu item is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
