import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'account',
    renderMode: RenderMode.Client,
  },
  {
    path: 'my-trips/:tripId',
    renderMode: RenderMode.Client,
  },
  {
    path: 'my-trips',
    renderMode: RenderMode.Client,
  },
  {
    path: 'my-trips/draft',
    renderMode: RenderMode.Client,
  },
  {
    path: 'favourites',
    renderMode: RenderMode.Client,
  },
  {
    path: 'settings',
    renderMode: RenderMode.Client,
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
