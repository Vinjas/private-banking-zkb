import { Controller, Get } from '@nestjs/common';
import { CatalogService } from './catalog.service';

@Controller()
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('categories')
  async categories() {
    return this.catalogService.categories();
  }

  @Get('tags')
  async tags() {
    return this.catalogService.tags();
  }
}
