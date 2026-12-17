import { computed, Injectable } from '@angular/core';
import { injectPreferencesQuery } from '../../../queries/injectQueries/InjectPreferencesQuery';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  readonly preferenceQuery = injectPreferencesQuery()

  readonly userPreference = computed(() => this.preferenceQuery.data() ?? null)
}
