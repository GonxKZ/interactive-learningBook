import { readdirSync } from 'node:fs';

console.log('hola, soy', readdirSync('/proc/self/task').length);
