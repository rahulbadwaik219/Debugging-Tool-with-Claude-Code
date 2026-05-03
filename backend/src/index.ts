/**
 * Server entry point.
 *
 * This file's only responsibility is to load config, create the Express app,
 * and bind to a port.  All testable logic lives in other modules.
 */

import { loadConfig } from "./config";
import { createApp } from "./app";

// Fail fast: validate configuration before anything else.
// If the API key is missing, the process exits here with a clear message.
const config = loadConfig();
const app = createApp(config);

app.listen(config.port, () => {
  console.log(`Debugging Tool backend running on http://localhost:${config.port}`);
  console.log(`Using model: ${config.model}`);
});
