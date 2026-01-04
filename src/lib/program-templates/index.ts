import { ProgramTemplate } from '@/lib/types';
import { FAT_LOSS_PROGRAM } from './fat-loss-12-week';
import { RECOMP_PROGRAM } from './recomp-12-week';
import { BULK_PROGRAM } from './bulk-12-week';

// All available program templates
export const PROGRAM_TEMPLATES: Record<string, ProgramTemplate> = {
  'fat-loss-12-week': FAT_LOSS_PROGRAM,
  'recomp-12-week': RECOMP_PROGRAM,
  'bulk-12-week': BULK_PROGRAM,
};

// Get all active templates (for template selection)
export function getActiveTemplates(): ProgramTemplate[] {
  return Object.values(PROGRAM_TEMPLATES);
}

// Get a specific template by ID
export function getTemplateById(id: string): ProgramTemplate | null {
  return PROGRAM_TEMPLATES[id] || null;
}

export { FAT_LOSS_PROGRAM, RECOMP_PROGRAM, BULK_PROGRAM };
