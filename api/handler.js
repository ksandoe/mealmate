// AWS Lambda entry point: wraps the Express app with serverless-http.
// Deploy with `npx serverless deploy` from the api/ directory.

const serverless = require('serverless-http');
const app = require('./index');

module.exports.api = serverless(app);
