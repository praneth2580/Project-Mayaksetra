// Crew conversations from every act. Each one checks its own act in `when`.
import { CONVERSATIONS as ACT1 } from './act1.js';
import { CONVERSATIONS as ACT2 } from './act2.js';
import { CONVERSATIONS as ACT3 } from './act3.js';
import { CONVERSATIONS as ACT4 } from './act4.js';

export const CONVERSATIONS = [...ACT1.map((c) => ({ act: 1, ...c })), ...ACT2.map((c) => ({ act: 2, ...c })), ...ACT3.map((c) => ({ act: 3, ...c })), ...ACT4.map((c) => ({ act: 4, ...c }))];
