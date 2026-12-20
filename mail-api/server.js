import http from 'node:http';
import { handle } from './app.js';

const port = Number(process.env.PORT ?? 3000);
http.createServer(handle).listen(port, () => console.log(`contact-api sur :${port}`));
