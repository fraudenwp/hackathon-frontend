import packageJson from '../package.json';

// ----------------------------------------------------------------------

export type ConfigValue = {
  site: {
    name: string;
    serverUrl: string;
    webSocketUrl: string;
    assetURL: string;
    basePath: string;
    version: string;
  };
  auth: {
    method: 'jwt';
    skip: boolean;
    redirectPath?: string;
  };
};

// ----------------------------------------------------------------------

export const CONFIG: ConfigValue = {
  site: {
    name: 'resai',
    serverUrl: process.env.NEXT_PUBLIC_SERVER_URL ?? '',
    webSocketUrl: process.env.NEXT_PUBLIC_WS_URL ?? '',
    assetURL: process.env.NEXT_PUBLIC_ASSET_URL ?? '',
    basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? '',
    version: packageJson.version,
  },
  /**
   * Auth
   * @method jwt | amplify | supabase | auth0
   */
  auth: {
    method: 'jwt',
    skip: false,
    // redirectPath: paths.dashboard.root,
  },
};
