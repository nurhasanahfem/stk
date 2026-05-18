import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { MenuService } from './menu.service';
import { CreateMenuDto } from './dto/create-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { MoveMenuDto } from './dto/move-menu.dto';
import { Menu } from './entities/menu.entity';

@ApiTags('Menu')
@Controller('menus')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Get()
  @ApiOperation({ summary: 'Get the full menu tree' })
  @ApiResponse({ status: 200, description: 'Full menu tree', type: [Menu] })
  findAll(): Promise<Menu[]> {
    return this.menuService.findAll();
  }

  @Get('roots')
  @ApiOperation({ summary: 'Get root-level menu items (depth = 1)' })
  @ApiResponse({ status: 200, description: 'Root menu items', type: [Menu] })
  findRoots(): Promise<Menu[]> {
    return this.menuService.findRoots();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single menu item by ID' })
  @ApiParam({ name: 'id', description: 'Menu item UUID' })
  @ApiResponse({ status: 200, description: 'Menu item found', type: Menu })
  @ApiResponse({ status: 404, description: 'Menu item not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Menu> {
    return this.menuService.findOne(id);
  }

  @Get(':id/subtree')
  @ApiOperation({ summary: 'Get the subtree rooted at a specific menu item' })
  @ApiParam({ name: 'id', description: 'Menu item UUID' })
  @ApiResponse({ status: 200, description: 'Subtree', type: Menu })
  @ApiResponse({ status: 404, description: 'Menu item not found' })
  findSubtree(@Param('id', ParseUUIDPipe) id: string): Promise<Menu> {
    return this.menuService.findSubtree(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new menu item' })
  @ApiResponse({ status: 201, description: 'Menu item created', type: Menu })
  @ApiResponse({ status: 404, description: 'Parent not found' })
  create(@Body() dto: CreateMenuDto): Promise<Menu> {
    return this.menuService.create(dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a menu item' })
  @ApiParam({ name: 'id', description: 'Menu item UUID' })
  @ApiResponse({ status: 200, description: 'Menu item updated', type: Menu })
  @ApiResponse({ status: 404, description: 'Menu item not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMenuDto,
  ): Promise<Menu> {
    return this.menuService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a menu item and all its descendants' })
  @ApiParam({ name: 'id', description: 'Menu item UUID' })
  @ApiResponse({ status: 204, description: 'Menu item deleted' })
  @ApiResponse({ status: 404, description: 'Menu item not found' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.menuService.remove(id);
  }

  // ─── Bonus Endpoints ──────────────────────────────

  @Patch(':id/move')
  @ApiOperation({
    summary: 'Move a menu item to a different parent and/or position (BONUS)',
  })
  @ApiParam({ name: 'id', description: 'Menu item UUID' })
  @ApiResponse({ status: 200, description: 'Menu item moved', type: Menu })
  @ApiResponse({ status: 400, description: 'Invalid move (circular reference)' })
  @ApiResponse({ status: 404, description: 'Menu item not found' })
  move(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MoveMenuDto,
  ): Promise<Menu> {
    return this.menuService.move(id, dto);
  }

  @Patch(':id/reorder')
  @ApiOperation({ summary: 'Reorder a menu item within its level (BONUS)' })
  @ApiParam({ name: 'id', description: 'Menu item UUID' })
  @ApiResponse({ status: 200, description: 'Menu item reordered', type: Menu })
  @ApiResponse({ status: 404, description: 'Menu item not found' })
  reorder(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { newOrder: number },
  ): Promise<Menu> {
    return this.menuService.reorder(id, body.newOrder);
  }
}
