import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LiabilityValuation } from '../entities/liability-valuation.entity';
import { Liability } from '../entities/liability.entity';
import {
  optionalBoolean,
  optionalInteger,
  optionalString,
  parseMinorAmount,
  requiredString,
  toMajor,
} from './money';

@Injectable()
export class LiabilitiesService {
  constructor(
    @InjectRepository(Liability)
    private readonly liabilityRepository: Repository<Liability>,
    @InjectRepository(LiabilityValuation)
    private readonly valuationRepository: Repository<LiabilityValuation>,
  ) {}

  async list(ownerId?: string) {
    const liabilities = await this.liabilityRepository.find({
      where: ownerId ? { ownerId } : {},
      relations: {
        valuations: true,
      },
      order: {
        name: 'ASC',
      },
    });

    return liabilities.map((liability) => this.toResponse(liability));
  }

  async create(body: Record<string, unknown>) {
    const liability = this.liabilityRepository.create({
      ownerId: optionalString(body.ownerId, 'ownerId') ?? null,
      name: requiredString(body.name, 'name'),
      liabilityType: requiredString(body.liabilityType, 'liabilityType'),
      currency: (optionalString(body.currency, 'currency') ?? 'CHF').toUpperCase(),
      includeInNetWorth:
        optionalBoolean(body.includeInNetWorth, 'includeInNetWorth') ?? true,
      isActive: optionalBoolean(body.isActive, 'isActive') ?? true,
      notes: optionalString(body.notes, 'notes') ?? null,
    });

    const savedLiability = await this.liabilityRepository.save(liability);

    if (body.valueMinor !== undefined || body.value !== undefined) {
      const valuation = await this.createValuation(savedLiability.id, body);
      savedLiability.valuations = [valuation];
    }

    return this.toResponse(savedLiability);
  }

  async update(id: string, body: Record<string, unknown>) {
    const liability = await this.liabilityRepository.findOne({
      where: { id },
      relations: { valuations: true },
    });

    if (!liability) {
      throw new NotFoundException(`Liability ${id} was not found.`);
    }

    const ownerId = optionalString(body.ownerId, 'ownerId');
    const name = optionalString(body.name, 'name');
    const liabilityType = optionalString(body.liabilityType, 'liabilityType');
    const currency = optionalString(body.currency, 'currency');
    const includeInNetWorth = optionalBoolean(
      body.includeInNetWorth,
      'includeInNetWorth',
    );
    const isActive = optionalBoolean(body.isActive, 'isActive');
    const notes = optionalString(body.notes, 'notes');

    if (ownerId !== undefined) liability.ownerId = ownerId;
    if (name !== undefined) liability.name = requiredString(name, 'name');
    if (liabilityType !== undefined) {
      liability.liabilityType = requiredString(liabilityType, 'liabilityType');
    }
    if (currency !== undefined) {
      liability.currency = (currency ?? 'CHF').toUpperCase();
    }
    if (includeInNetWorth !== undefined) {
      liability.includeInNetWorth = includeInNetWorth;
    }
    if (isActive !== undefined) liability.isActive = isActive;
    if (notes !== undefined) liability.notes = notes;

    return this.toResponse(await this.liabilityRepository.save(liability));
  }

  async addValuation(id: string, body: Record<string, unknown>) {
    await this.ensureExists(id);
    const valuation = await this.createValuation(id, body);
    return this.valuationToResponse(valuation);
  }

  private async ensureExists(id: string) {
    const exists = await this.liabilityRepository.existsBy({ id });

    if (!exists) {
      throw new NotFoundException(`Liability ${id} was not found.`);
    }
  }

  private async createValuation(
    liabilityId: string,
    body: Record<string, unknown>,
  ) {
    const valuation = this.valuationRepository.create({
      liabilityId,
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

  private toResponse(liability: Liability) {
    const latestValuation = [...(liability.valuations ?? [])].sort((a, b) =>
      b.valuationDate.localeCompare(a.valuationDate),
    )[0];

    return {
      id: liability.id,
      ownerId: liability.ownerId,
      name: liability.name,
      liabilityType: liability.liabilityType,
      currency: liability.currency,
      includeInNetWorth: liability.includeInNetWorth,
      isActive: liability.isActive,
      notes: liability.notes,
      latestValuation: latestValuation
        ? this.valuationToResponse(latestValuation)
        : null,
    };
  }

  private valuationToResponse(valuation: LiabilityValuation) {
    return {
      id: valuation.id,
      liabilityId: valuation.liabilityId,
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
