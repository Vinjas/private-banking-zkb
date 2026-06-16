import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ImportSummaryDto } from './dto/import-summary.dto';
import { ImportsService } from './imports.service';

@Controller('imports')
export class ImportsController {
  constructor(private readonly importsService: ImportsService) {}

  @Post('bank/zkb')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  async importZkbCsv(
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<ImportSummaryDto> {
    if (!file) {
      throw new BadRequestException('CSV file is required in multipart field "file".');
    }

    return this.importsService.importZkbCsv(file);
  }
}

