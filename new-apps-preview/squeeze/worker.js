import { check, help } from './planner.js';
let last = 0;
onmessage = ({ data: { n, p, kind, t } }) => {
  last = n; const r = check(p, kind, t); postMessage({ n, r });
  setTimeout(() => { if (last === n) postMessage({ n, h: help(p, kind, t, r.ok) }); }, 60);
};
