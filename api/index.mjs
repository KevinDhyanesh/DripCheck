// Vercel entry: every request that is not one of the prebuilt static files (see scripts/vercel-build.mjs)
// is answered by the same handler the Node server uses locally and on Render.
import { handleRequest } from '../server.mjs';

export default handleRequest;
