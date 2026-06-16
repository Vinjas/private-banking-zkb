import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HouseholdMember } from '../entities/household-member.entity';

@Injectable()
export class HouseholdService {
  constructor(
    @InjectRepository(HouseholdMember)
    private readonly householdMemberRepository: Repository<HouseholdMember>,
  ) {}

  async list() {
    const members = await this.householdMemberRepository.find({
      order: {
        displayName: 'ASC',
      },
    });

    return members
      .sort((a, b) => this.memberSortWeight(a) - this.memberSortWeight(b))
      .map((member) => this.toResponse(member));
  }

  async update(id: string, body: Record<string, unknown>) {
    const member = await this.householdMemberRepository.findOneBy({ id });

    if (!member) {
      throw new NotFoundException(`Household member ${id} was not found.`);
    }

    if (body.displayName !== undefined) {
      member.displayName = this.requiredString(body.displayName, 'displayName');
    }

    if (body.role !== undefined) {
      member.role = this.requiredString(body.role, 'role');
    }

    if (body.currency !== undefined) {
      member.currency = this.requiredString(body.currency, 'currency').toUpperCase();
    }

    if (body.isActive !== undefined) {
      member.isActive = this.booleanValue(body.isActive, 'isActive');
    }

    if (body.badgeColor !== undefined) {
      member.badgeColor = this.badgeColor(body.badgeColor, 'badgeColor');
    }

    if (body.notes !== undefined) {
      member.notes = this.nullableString(body.notes, 'notes');
    }

    const savedMember = await this.householdMemberRepository.save(member);
    return this.toResponse(savedMember);
  }

  private toResponse(member: HouseholdMember) {
    return {
      id: member.id,
      displayName: member.displayName,
      role: member.role,
      currency: member.currency,
      isActive: member.isActive,
      badgeColor: member.badgeColor,
      notes: member.notes,
    };
  }

  private memberSortWeight(member: HouseholdMember): number {
    const role = member.role.toLowerCase();
    if (role === 'primary') {
      return 0;
    }

    if (role === 'partner' || role === 'spouse') {
      return 1;
    }

    return 10;
  }

  private requiredString(value: unknown, fieldName: string): string {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new BadRequestException(`${fieldName} must be a non-empty string.`);
    }

    return value.trim();
  }

  private nullableString(value: unknown, fieldName: string): string | null {
    if (value === null) {
      return null;
    }

    if (typeof value !== 'string') {
      throw new BadRequestException(`${fieldName} must be a string or null.`);
    }

    return value.trim() || null;
  }

  private badgeColor(value: unknown, fieldName: string): string | null {
    const color = this.nullableString(value, fieldName);

    if (color === null) {
      return null;
    }

    if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
      throw new BadRequestException(`${fieldName} must be a hex color.`);
    }

    return color.toLowerCase();
  }

  private booleanValue(value: unknown, fieldName: string): boolean {
    if (typeof value !== 'boolean') {
      throw new BadRequestException(`${fieldName} must be a boolean.`);
    }

    return value;
  }
}
