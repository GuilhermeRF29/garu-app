// Publica de novo uma versão guardada no histórico. Os aparelhos só aceitam número maior que o deles, então ela sai com um número novo; `de` guarda qual era.
// node .github/voltar.mjs             mostra as versões guardadas
// node .github/voltar.mjs anterior    volta uma versão (de novo: volta mais uma)
// node .github/voltar.mjs <número>    vai para aquela versão, mais antiga ou mais nova
import { execFileSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1e9 }).trim(), para = (t) => { console.error(t + ' Nada mudou.'); process.exit(1); };
const pedida = process.argv[2]?.trim(), atual = JSON.parse(readFileSync('arquivos.json', 'utf8')), qual = (x) => x.de ?? x.v;
const todas = git('log', '--format=%H|%ad|%s', '--date=format:%d/%m/%Y', '--', 'arquivos.json').split('\n').map((l) => { const [h, dia, ...t] = l.split('|'); return { h, dia, titulo: t.join('|'), x: JSON.parse(git('show', `${h}:arquivos.json`)) }; }).filter((c) => !c.x.de);
if (!pedida) { console.log(todas.map((c) => `${qual(c.x)}  ${c.dia}  ${c.titulo}${qual(c.x) === qual(atual) ? '  <- no ar' : ''}`).join('\n')); process.exit(); }
if (git('status', '--porcelain')) para('Há mudanças soltas nesta pasta.');
const alvo = todas.find((c) => (pedida === 'anterior' ? c.x.v < qual(atual) : String(c.x.v) === pedida)); if (!alvo) para(`Não achei a versão "${pedida}".`); if (alvo.x.v === qual(atual)) para('Essa versão já está no ar.');
rmSync('a', { recursive: true, force: true }); git('checkout', alvo.h, '--', 'a', 'arquivos.json');
const falta = Object.values(alvo.x.arquivos).filter(([h]) => { try { return createHash('sha256').update(readFileSync('a/' + h)).digest('hex') !== h; } catch { return true; } }); if (falta.length || !readdirSync('a').length) { git('reset', '-q', '--hard'); para(`A versão guardada está incompleta (${falta.length} arquivos).`); }
const v = Math.max(Math.floor(Date.now() / 1000), atual.v + 1); writeFileSync('arquivos.json', JSON.stringify({ ...alvo.x, v, de: alvo.x.v })); git('add', '-A', 'a', 'arquivos.json');
console.log(`Versão ${alvo.x.v}, de ${alvo.dia}, pronta para sair como ${v}: ${alvo.titulo}`);
