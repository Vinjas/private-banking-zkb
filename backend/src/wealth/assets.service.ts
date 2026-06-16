import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AssetValuation } from '../entities/asset-valuation.entity';
import { Asset } from '../entities/asset.entity';
import {
  optionalBoolean,
  optionalInteger,
  optionalString,
  parseMinorAmount,
  requiredString,
  toMajor,
} from './money';

@Injectable()
export class AssetsService {
  constructor(
    @InjectRepository(Asset)
    private readonly assetRepository: Repository<Asset>,
    @InjectRepository(AssetValuation)
    private readonly valuationRepository: Repository<AssetValuation>,
  ) {}

  async list(ownerId?: string) {
    const assets = await this.assetRepository.find({
      where: ownerId ? { ownerId } : {},
      relations: {
        valuations: true,
      },
      order: {
        name: 'ASC',
      },
    });

    return assets.map((asset) => this.toResponse(asset));
  }

  async create(body: Record<string, unknown>) {
    const asset = this.assetRepository.create({
      ownerId: optionalString(body.ownerId, 'ownerId') ?? null,
      name: requiredString(body.name, 'name'),
      assetType: requiredString(body.assetType, 'assetType'),
      currency: (optionalString(body.currency, 'currency') ?? 'CHF').toUpperCase(),
      includeInNetWorth:
        optionalBoolean(body.includeInNetWorth, 'includeInNetWorth') ?? true,
      isActive: optionalBoolean(body.isActive, 'isActive') ?? true,
      notes: optionalString(body.notes, 'notes') ?? null,
    });

    const savedAsset = await this.assetRepository.save(asset);

    if (body.valueMinor !== undefined || body.value !== undefined) {
      const valuation = await this.createValuation(savedAsset.id, body);
      savedAsset.valuations = [valuation];
    }

    return this.toResponse(savedAsset);
  }

  async update(id: string, body: Record<string, unknown>) {
    const asset = await this.assetRepository.findOne({
      where: { id },
      relations: { valuations: true },
    });

    if (!asset) {
      throw new NotFoundException(`Asset ${id} was not found.`);
    }

    const ownerId = optionalString(body.ownerId, 'ownerId');
    const name = optionalString(body.name, 'name');
    const assetType = optionalString(body.assetType, 'assetType');
    const currency = optionalString(body.currency, 'currency');
    const includeInNetWorth = optionalBoolean(
      body.includeInNetWorth,
      'includeInNetWorth',
    );
    const isActive = optionalBoolean(body.isActive, 'isActive');
    const notes = optionalString(body.notes, 'notes');

    if (ownerId !== undefined) asset.ownerId = ownerId;
    if (name !== undefined) asset.name = requiredString(name, 'name');
    if (assetType !== undefined) {
      asset.assetType = requiredString(assetType, 'assetType');
    }
    if (currency !== undefined) asset.currency = (currency ?? 'CHF').toUpperCase();
    if (includeInNetWorth !== undefined) {
      asset.includeInNetWorth = includeInNetWorth;
    }
    if (isActive !== undefined) asset.isActive = isActive;
    if (notes !== undefined) asset.notes = notes;

    return this.toResponse(await this.assetRepository.save(asset));
  }

  async addValuation(id: string, body: Record<string, unknown>) {
    await this.ensureExists(id);
    const valuation = await this.createValuation(id, body);
    return this.valuationToResponse(valuation);
  }

  private async ensureExists(id: string) {
    const exists = await this.assetRepository.existsBy({ id });

    if (!exists) {
      throw new NotFoundException(`Asset ${id} was not found.`);
    }
  }

  private async createValuation(assetId: string, body: Record<string, unknown>) {
    const valuation = this.valuationRepository.create({
      assetId,
      valuationDate: requiredString(body.valuationDate, 'valuationDate'),
      valueMinor: parseMinorAmount(body),
      currency: (optionalString(body.currency, 'currency') ?? 'CHF').toUpperCase(),
      valuationMethod:
        optionalString(body.valuationMethod, 'valuationMethod') ?? 'manual',
      confidenceBps: optionalInteger(body.confidenceBps, 'confidenceBps') ?? null,
      notes: optionalString(body.notes, 'notes') ?? null,
    });

    return this.valuationRepository.save(valuation);
  }

  private toResponse(asset: Asset) {
    const latestValuation = [...(asset.valuations ?? [])].sort((a, b) =>
      b.valuationDate.localeCompare(a.valuationDate),
    )[0];

    return {
      id: asset.id,
      ownerId: asset.ownerId,
      name: asset.name,
      assetType: asset.assetType,
      currency: asset.currency,
      includeInNetWorth: asset.includeInNetWorth,
      isActive: asset.isActive,
      notes: asset.notes,
      latestValuation: latestValuation
        ? this.valuationToResponse(latestValuation)
        : null,
    };
  }

  private valuationToResponse(valuation: AssetValuation) {
    return {
      id: valuation.id,
      assetId: valuation.assetId,
      valuationDate: valuation.valuationDate,
      valueMinor: valuation.valueMinor,
      value: toMajor(valuation.valueMinor),
      currency: valuation.currency,
      valuationMethod: valuation.valuationMethod,
      confidenceBps: valuation.confidenceBps,
      notes: valuation.notes,
    };
  }
}
