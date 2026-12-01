import {Config} from '@remotion/cli/config';

Config.setPublicDir('../episodes/demo'); // studio preview; `boang render` passes --public-dir per episode
Config.setChromiumOpenGlRenderer('angle'); // three.js needs real GL when rendering headless
