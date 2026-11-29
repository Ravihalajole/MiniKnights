import { fileURLToPath } from 'node:url';

const sharedIndex = fileURLToPath(new URL('./shared/src/index.ts', import.meta.url));

export default {
  resolve: {
    alias: {
      '@shared': sharedIndex,
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['shared/test/**/*.test.ts', 'server/test/**/*.test.ts', 'client/test/**/*.test.ts'],
    reporters: 'default',
  },
};
