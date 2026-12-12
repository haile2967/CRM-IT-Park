import api from './api';

export interface SearchHit {
  id: number;
  title: string;
  subtitle: string;
  route: string;
}

export interface GlobalSearchResults {
  accounts: SearchHit[];
  contacts: SearchHit[];
  leads: SearchHit[];
  opportunities: SearchHit[];
  tickets: SearchHit[];
  programs: SearchHit[];
  events: SearchHit[];
  activities: SearchHit[];
  users?: SearchHit[];
  roles?: SearchHit[];
}

export const searchService = {
  async search(q: string, signal?: AbortSignal): Promise<GlobalSearchResults> {
    const res = await api.get<{ success: boolean; data: GlobalSearchResults }>('/search', {
      params: { q },
      signal,
    });
    return res.data.data;
  },
};
