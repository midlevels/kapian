import express from 'express';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const clientDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '../client');

app.use(express.static(clientDirectory));

export function startServer(): ReturnType<typeof app.listen> {
  const port = process.env.PORT ? Number(process.env.PORT) : 3000;

  return app.listen(port, () => {
    console.log(`Kapian is running at http://localhost:${port}`);
  });
}
