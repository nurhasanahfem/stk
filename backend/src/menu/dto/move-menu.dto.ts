import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsUUID, IsOptional, IsInt, Min } from 'class-validator';

export class MoveMenuDto {
  @ApiPropertyOptional({
    description: 'New parent menu item ID (null to make it a root item)',
    example: 'd3f8e1a2-4b5c-4e7d-9a1f-3c8d5e2b6a9f',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  newParentId?: string | null;

  @ApiProperty({
    description: 'New position (0-based order) within the target level',
    example: 2,
  })
  @IsInt()
  @Min(0)
  newOrder: number;
}
