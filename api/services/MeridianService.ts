import { Meridian } from '../../shared/types.js';
import { MeridianRepository } from '../repositories/MeridianRepository.js';

export class MeridianService {
  private repository: MeridianRepository;

  constructor(repository: MeridianRepository) {
    this.repository = repository;
  }

  getAllMeridians(): Meridian[] {
    return this.repository.findAll();
  }

  getMeridianById(id: string): Meridian | null {
    return this.repository.findById(id);
  }
}
