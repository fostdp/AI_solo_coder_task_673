/**
 * local server entry file, for local development
 */
import app from './app.js';
import { saveDatabase } from './db/index.js';

function startServer(port: number, maxRetries = 10): void {
  const server = app.listen(port, () => {
    console.log(`Server ready on port ${port}`);
    if (process.send) {
      process.send({ type: 'server-ready', port });
    }
  });

  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE' && maxRetries > 0) {
      console.log(`Port ${port} in use, trying ${port + 1}...`);
      server.close();
      setTimeout(() => startServer(port + 1, maxRetries - 1), 100);
    } else {
      console.error('Server error:', err);
      process.exit(1);
    }
  });

  process.on('SIGTERM', () => {
    console.log('SIGTERM signal received');
    saveDatabase();
    server.close(() => {
      console.log('Server closed');
      process.exit(0);
    });
  });

  process.on('SIGINT', () => {
    console.log('SIGINT signal received');
    saveDatabase();
    server.close(() => {
      console.log('Server closed');
      process.exit(0);
    });
  });
}

const START_PORT = parseInt(process.env.PORT || '4000');
startServer(START_PORT);

export default app;