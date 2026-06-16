import { BadRequestException, Injectable } from '@nestjs/common';
import { parse } from 'csv-parse/sync';

export interface NormalizedZkbTransaction {
  bookingDate: string;
  valueDate: string | null;
  description: string;
  merchant: string | null;
  amountMinor: number;
  currency: string;
  balanceAfterMinor: number | null;
  externalReference: string | null;
  referenceNumber: string | null;
  paymentPurpose: string | null;
  details: string | null;
}

interface ZkbCsvRow {
  Date?: string;
  'Booking text'?: string;
  Curr?: string;
  'Amount details'?: string;
  'ZKB reference'?: string;
  'Reference number'?: string;
  'Debit CHF'?: string;
  'Credit CHF'?: string;
  'Value date'?: string;
  'Balance CHF'?: string;
  'Payment purpose'?: string;
  Details?: string;
}

const REQUIRED_HEADERS = [
  'Date',
  'Booking text',
  'ZKB reference',
  'Debit CHF',
  'Credit CHF',
  'Value date',
  'Balance CHF',
] as const;

@Injectable()
export class ZkbCsvParser {
  async parse(buffer: Buffer): Promise<NormalizedZkbTransaction[]> {
    const rows = parse(buffer, {
      bom: true,
      columns: true,
      delimiter: ';',
      relax_column_count: false,
      skip_empty_lines: true,
      trim: true,
    }) as ZkbCsvRow[];

    this.assertHeaders(rows);

    return rows.map((row, index) => this.normalizeRow(row, index + 2));
  }

  private assertHeaders(rows: ZkbCsvRow[]): void {
    if (rows.length === 0) {
      throw new BadRequestException('CSV does not contain any transaction rows.');
    }

    const headers = Object.keys(rows[0]);
    const missingHeaders = REQUIRED_HEADERS.filter(
      (header) => !headers.includes(header),
    );

    if (missingHeaders.length > 0) {
      throw new BadRequestException(
        `CSV is missing required ZKB headers: ${missingHeaders.join(', ')}.`,
      );
    }
  }

  private normalizeRow(
    row: ZkbCsvRow,
    lineNumber: number,
  ): NormalizedZkbTransaction {
    const debitMinor = this.parseOptionalMoneyMinor(row['Debit CHF']);
    const creditMinor = this.parseOptionalMoneyMinor(row['Credit CHF']);

    if (debitMinor !== null && creditMinor !== null) {
      throw new BadRequestException(
        `Line ${lineNumber}: debit and credit cannot both be populated.`,
      );
    }

    if (debitMinor === null && creditMinor === null) {
      throw new BadRequestException(
        `Line ${lineNumber}: either debit or credit must be populated.`,
      );
    }

    const amountMinor = creditMinor ?? -debitMinor!;
    const description = this.requiredString(
      row['Booking text'],
      'Booking text',
      lineNumber,
    );

    return {
      bookingDate: this.parseDate(
        this.requiredString(row.Date, 'Date', lineNumber),
        'Date',
        lineNumber,
      ),
      valueDate: row['Value date']
        ? this.parseDate(row['Value date'], 'Value date', lineNumber)
        : null,
      description,
      merchant: this.extractMerchant(description),
      amountMinor,
      currency: 'CHF',
      balanceAfterMinor: this.parseOptionalMoneyMinor(row['Balance CHF']),
      externalReference: this.optionalString(row['ZKB reference']),
      referenceNumber: this.optionalString(row['Reference number']),
      paymentPurpose: this.optionalString(row['Payment purpose']),
      details: this.optionalString(row.Details),
    };
  }

  private parseDate(value: string, fieldName: string, lineNumber: number): string {
    const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value);

    if (!match) {
      throw new BadRequestException(
        `Line ${lineNumber}: ${fieldName} must use DD.MM.YYYY format.`,
      );
    }

    const [, day, month, year] = match;
    return `${year}-${month}-${day}`;
  }

  private parseOptionalMoneyMinor(value: string | undefined): number | null {
    const normalizedValue = this.optionalString(value);

    if (!normalizedValue) {
      return null;
    }

    const parsedValue = Number(normalizedValue.replace("'", '').replace(',', '.'));

    if (!Number.isFinite(parsedValue)) {
      throw new BadRequestException(`Invalid money value: ${normalizedValue}.`);
    }

    return Math.round(parsedValue * 100);
  }

  private requiredString(
    value: string | undefined,
    fieldName: string,
    lineNumber: number,
  ): string {
    const normalizedValue = this.optionalString(value);

    if (!normalizedValue) {
      throw new BadRequestException(
        `Line ${lineNumber}: ${fieldName} is required.`,
      );
    }

    return normalizedValue;
  }

  private optionalString(value: string | undefined): string | null {
    const normalizedValue = value?.trim();
    return normalizedValue ? normalizedValue : null;
  }

  private extractMerchant(description: string): string | null {
    const twintMatch = /^Debit TWINT:\s*\d+\s*-\s*(.+)$/i.exec(description);

    if (twintMatch) {
      return twintMatch[1].trim();
    }

    const directTwintMatch = /^(?:Debit|Credit) TWINT:\s*(.+)$/i.exec(
      description,
    );

    if (directTwintMatch) {
      return directTwintMatch[1].trim();
    }

    const prefixedMerchantMatch =
      /^(?:Debit eBill|Debit eBanking Mobile|Debit Standing order|Credit salary|Credit originator):\s*([^,]+)/i.exec(
        description,
      );

    if (prefixedMerchantMatch) {
      return prefixedMerchantMatch[1].trim();
    }

    const visaMatch = /,\s*([^,]+)$/.exec(description);

    if (visaMatch) {
      return visaMatch[1].trim();
    }

    return null;
  }
}
