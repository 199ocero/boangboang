import path from 'node:path';
import {Config} from '@remotion/cli/config';

Config.setPublicDir('../episodes/demo'); // studio preview; `boang render` passes --public-dir per episode
Config.setChromiumOpenGlRenderer('angle'); // GPU compositing for the SVG blend modes (light pass) when rendering headless
// episodes/<slug>/components sit outside this package: let them resolve react & co. from our node_modules
Config.overrideWebpackConfig((c) => ({...c, resolve: {...c.resolve, modules: [path.join(process.cwd(), 'node_modules'), 'node_modules']}}));
