import { StaticRouter } from 'react-router-dom/server';
import { renderToString } from 'react-dom/server';
import { AppRoutes } from './App';
import { SiteProvider } from './context/SiteContext';

export function renderRoute(url) {
  return renderToString(
    <SiteProvider>
      <StaticRouter location={url}>
        <AppRoutes />
      </StaticRouter>
    </SiteProvider>
  );
}
