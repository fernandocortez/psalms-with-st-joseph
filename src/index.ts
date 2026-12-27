import { Hono } from 'hono';
import { deviceMiddleware, type AppVariables } from './middleware/device';
import { apiRoutes } from './routes/api';
import { pageRoutes } from './routes/pages';
import { handleScheduled } from './scheduled';
import type { AppBindings } from './types';

const app = new Hono<{
  Bindings: AppBindings;
  Variables: AppVariables;
}>();

app.use('*', deviceMiddleware);

app.route('/', pageRoutes);
app.route('/api', apiRoutes);

export default {
  fetch: app.fetch,
  scheduled(controller: ScheduledController, env: AppBindings, ctx: ExecutionContext) {
    ctx.waitUntil(handleScheduled(controller, env));
  },
};
