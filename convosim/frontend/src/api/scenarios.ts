import { api } from './client';
import { Scenario, Persona } from '../types';

export const scenariosApi = {
  list: () => api.get<{ success: boolean; data: Scenario[] }>('/scenarios'),
  get: (id: string) => api.get<{ success: boolean; data: Scenario }>(`/scenarios/${id}`),
  getPersonas: (id: string) => api.get<{ success: boolean; data: Persona[] }>(`/scenarios/${id}/personas`),
};
