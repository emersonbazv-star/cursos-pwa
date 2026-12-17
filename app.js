/* Protótipo PWA: controle de cursos operacionais.
   Tudo fica no aparelho (localStorage). Dados 100% fictícios. Nada é enviado a servidor. */
'use strict';

const VERSAO_DADOS = 3;
const CHAVE = 'cursos-pwa-proto';

/* ---------- Parâmetros (tirados da planilha-modelo do CBS; valores de exemplo) ---------- */
const PARAM = {
  gratRepPct: 0.02,
  jornada: 8,
  postos: {
    CEL: { circ: 'Of/Sgt', soldo: 12481.59, rm: 31203.98 }, TC: { circ: 'Of/Sgt', soldo: 12262.5, rm: 29920.5 },
    MJ: { circ: 'Of/Sgt', soldo: 12085.92, rm: 28764.49 }, CP: { circ: 'Of/Sgt', soldo: 9976, rm: 19814.73 },
    '1T': { circ: 'Of/Sgt', soldo: 9004, rm: 15457.73 }, '2T': { circ: 'Of/Sgt', soldo: 8179, rm: 13960.61 },
    ASP: { circ: 'Of/Sgt', soldo: 7973.35, rm: 12438.43 }, SO: { circ: 'Of/Sgt', soldo: 6737, rm: 16205.35 },
    '1S': { circ: 'Of/Sgt', soldo: 5988, rm: 13387.29 }, '2S': { circ: 'Of/Sgt', soldo: 5209, rm: 10053.37 },
    '3S': { circ: 'Of/Sgt', soldo: 4177, rm: 7046.03 }, CB: { circ: 'Cb/Sd', soldo: 2869, rm: 0 },
    S1: { circ: 'Cb/Sd', soldo: 2103, rm: 0 },
  },
  diarias: {
    'Rio, Manaus, Brasília ou SP': { 'Of/Sgt': 425, 'Cb/Sd': 355 },
    'Outras capitais': { 'Of/Sgt': 380, 'Cb/Sd': 315 },
    'Demais deslocamentos': { 'Of/Sgt': 335, 'Cb/Sd': 280 },
  },
  comiss: { acima90: 3, de16a90: 2, fatorSemDep: 0.5 },
  combustivelRef: { 'Diesel S10': 6.19, 'Gasolina': 6.39 }, // fictício
  aeronaves: { 'KC-390': 51397, 'Aeronave B (fictícia)': 18500, 'Helicóptero C (fictício)': 14200 },
};
const LISTAS = {
  categorias: ['Aluno concludente', 'Aluno desligado', 'Coordenação', 'Instrutor', 'Apoio', 'Motorista', 'Equipe de saúde'],
  catMilitar: ['Aluno', 'Coordenação', 'Instrutor', 'Apoio', 'Motorista', 'Equipe de saúde'],
  regimes: ['Grat Rep', 'Diárias', 'Comissionamento', 'Sem custo para o curso'],
  status: ['Confirmado', 'Estimado', 'A confirmar'],
  combustiveis: ['Diesel S10', 'Gasolina'],
  usos: ['Contínuo', 'Esporádico'],
  localidades: Object.keys(PARAM.diarias),
  catMaterial: ['Manutenção de instalações', 'Lubrificantes e aditivos', 'Alimentação/víveres', 'Ração operacional',
    'Distintivos e brevês', 'Material de instrução', 'Material emprestado (sem custo)', 'Passagens aéreas', 'Serviços', 'Outros'],
  recursos: ['GITE', 'COMPREP', 'OM apoiadora', 'Outro'],
  finalidades: ['Transporte de pessoal/material', 'Instrução', 'Apoio à instrução', 'Outro'],
  tiposOcorr: ['Acidente', 'Incidente', 'Saúde', 'Material', 'Viatura', 'Aeronave', 'Administrativa', 'Outra'],
  gravidade: ['Baixa', 'Média', 'Alta'],
  sitOcorr: ['Aberta', 'Em acompanhamento', 'Encerrada'],
  secaoRelfin: ['Justiça e disciplina', 'Saúde', 'Segurança de voo', 'Segurança operacional no trabalho'],
  motivosDeslig: ['A pedido', 'Inaptidão', 'Saúde', 'Disciplinar', 'Outro'],
  tiposDisc: ['Observação', 'Advertência', 'Punição', 'Elogio'],
  areasFato: ['Pessoal', 'Operações', 'Logística', 'Segurança', 'Outra'],
  tiposFato: ['Fato observado', 'Oportunidade de melhoria', 'Melhor prática', 'Sugestão de lição identificada'],
};
const MODULOS = {
  pessoal: 'Pessoal (diárias, Grat Rep)',
  comissionamento: 'Comissionamento',
  diarias: 'Diárias',
  viaturas: 'Viaturas',
  voos: 'Horas de voo',
  material: 'Material e serviços',
};

/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { if (v === '' || v == null) return null; const n = Number(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const brl = v => (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const brl2 = v => (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2));
const iso = d => { const z = new Date(d); z.setMinutes(z.getMinutes() - z.getTimezoneOffset()); return z.toISOString().slice(0, 10); };
const hoje = () => iso(new Date());
const somaDias = (n, base = new Date()) => { const d = new Date(base); d.setDate(d.getDate() + n); return iso(d); };
const dataBR = s => s ? s.slice(0, 10).split('-').reverse().join('/') : '';
const horaBR = s => s && s.length > 10 ? s.slice(11, 16) : '';
const diasEntre = (a, b) => (a && b) ? Math.round((new Date(b) - new Date(a)) / 86400000) + 1 : null;
const hmParaDec = s => { const m = /^(\d{1,3}):([0-5]\d)$/.exec(String(s || '').trim()); return m ? Number(m[1]) + Number(m[2]) / 60 : null; };

/* ---------- Dados fictícios ---------- */
function semente() {
  const t = new Date();
  const fasesCBS = [
    { nome: 'Planejamento', ini: somaDias(-40, t), fim: somaDias(-38, t), local: 'OM Alfa', bloco: 'Reuniões de planejamento' },
    { nome: 'Mobilização', ini: somaDias(-10, t), fim: somaDias(-8, t), local: 'OM Alfa', bloco: 'Mobilização e desmobilização' },
    { nome: 'Fase 1', ini: somaDias(-7, t), fim: somaDias(7, t), local: 'Campo de instrução Norte', bloco: 'Operação' },
    { nome: 'Fase 2', ini: somaDias(8, t), fim: somaDias(20, t), local: 'Campo de instrução Sul', bloco: 'Operação' },
    { nome: 'Fase 3', ini: somaDias(21, t), fim: somaDias(33, t), local: 'Área de selva (fictícia)', bloco: 'Operação' },
    { nome: 'Fase 4', ini: somaDias(34, t), fim: somaDias(45, t), local: 'Campo de instrução Norte', bloco: 'Operação' },
    { nome: 'Desmobilização', ini: somaDias(46, t), fim: somaDias(48, t), local: 'OM Alfa', bloco: 'Mobilização e desmobilização' },
    { nome: 'Curso inteiro', ini: '', fim: '', local: 'Todas as fases', bloco: 'Operação' },
  ];
  const fasesCIO = [
    { nome: 'Mobilização', ini: somaDias(-3, t), fim: somaDias(-2, t), local: 'OM Bravo', bloco: 'Mobilização e desmobilização' },
    { nome: 'Fase única', ini: somaDias(-1, t), fim: somaDias(12, t), local: 'OM Bravo', bloco: 'Operação' },
    { nome: 'Desmobilização', ini: somaDias(13, t), fim: somaDias(13, t), local: 'OM Bravo', bloco: 'Mobilização e desmobilização' },
    { nome: 'Curso inteiro', ini: '', fim: '', local: 'Todas as fases', bloco: 'Operação' },
  ];
  const edicoes = [
    { id: 'cbs-2027', curso: 'CBS', nome: 'CBS 2027', om: 'OM Alfa', fases: fasesCBS,
      modulos: { pessoal: true, comissionamento: true, diarias: true, viaturas: true, voos: true, material: true } },
    { id: 'cfo-2027', curso: 'CFO', nome: 'Curso Fictício de Operações 2027', om: 'OM Bravo', fases: fasesCIO,
      modulos: { pessoal: true, comissionamento: false, diarias: true, viaturas: true, voos: false, material: true } },
  ];
  const guerra = ['Albuquerque', 'Barros', 'Cardoso', 'Dantas', 'Esteves', 'Fagundes', 'Gusmão', 'Henriques', 'Ibiapina',
    'Jardim', 'Lacerda', 'Macedo', 'Nogueira', 'Otoni', 'Paiva', 'Queiroz', 'Rezende', 'Sampaio', 'Teles', 'Uchoa',
    'Valadares', 'Xavier', 'Zanetti', 'Moura'];
  const postosAl = ['2T', '1T', '3S', '2S', '1T', '3S'];
  const oms = ['OM Alfa', 'OM Bravo', 'OM Charlie', 'OM Delta'];
  const militares = [];
  guerra.forEach((g, i) => militares.push({
    id: 'm' + (i + 1), edicao: 'cbs-2027', cat: 'Aluno', posto: postosAl[i % postosAl.length], guerra: g,
    nome: 'Fulano ' + g + ' (fictício)', om: oms[i % oms.length], situacao: 'Ativo', dependente: i % 3 !== 0, numero: String(i + 1).padStart(2, '0'),
  }));
  [['MJ', 'Coordenação', 'Pereira'], ['CP', 'Coordenação', 'Lins'], ['SO', 'Coordenação', 'Furtado'],
   ['CP', 'Instrutor', 'Bastos'], ['1T', 'Instrutor', 'Coutinho'], ['1S', 'Instrutor', 'Arruda'],
   ['3S', 'Motorista', 'Brandão'], ['CB', 'Motorista', 'Vieira'], ['2S', 'Equipe de saúde', 'Amaral']]
    .forEach(([p, c, g], i) => militares.push({ id: 's' + (i + 1), edicao: 'cbs-2027', cat: c, posto: p, guerra: g,
      nome: 'Beltrano ' + g + ' (fictício)', om: 'OM Alfa', situacao: 'Ativo', dependente: true }));
  ['Lopes', 'Matos', 'Neves', 'Pinto', 'Rocha', 'Serra', 'Tavares', 'Veloso'].forEach((g, i) => militares.push({
    id: 'c' + (i + 1), edicao: 'cfo-2027', cat: 'Aluno', posto: i % 2 ? '3S' : '2S', guerra: g, nome: 'Sicrano ' + g + ' (fictício)',
    om: 'OM Bravo', situacao: 'Ativo', dependente: false, numero: String(i + 1).padStart(2, '0') }));
  militares.push({ id: 'cs1', edicao: 'cfo-2027', cat: 'Coordenação', posto: 'CP', guerra: 'Fontes', nome: 'Beltrano Fontes (fictício)', om: 'OM Bravo', situacao: 'Ativo', dependente: true });

  const R = [];
  const reg = (o) => R.push(Object.assign({ id: uid(), sync: 'enviado', criadoEm: new Date().toISOString(), autor: 'coord.cbs@exemplo' }, o));
  // Pessoal
  reg({ edicao: 'cbs-2027', tipo: 'pessoal', fase: 'Fase 1', categoria: 'Aluno concludente', posto: '2T', descricao: 'Alunos 2T/1T (grupo)', om: 'Diversas', qtd: 12, ini: somaDias(-7), fim: somaDias(7), regime: 'Grat Rep', status: 'Estimado', documento: '', obs: '' });
  reg({ edicao: 'cbs-2027', tipo: 'pessoal', fase: 'Fase 1', categoria: 'Aluno concludente', posto: '3S', descricao: 'Alunos 3S/2S (grupo)', om: 'Diversas', qtd: 11, ini: somaDias(-7), fim: somaDias(7), regime: 'Grat Rep', status: 'Estimado', documento: '', obs: '' });
  reg({ edicao: 'cbs-2027', tipo: 'pessoal', fase: 'Curso inteiro', categoria: 'Coordenação', posto: 'MJ', descricao: 'MJ Pereira', militar: 's1', om: 'OM Alfa', qtd: 1, ini: somaDias(-10), fim: somaDias(48), regime: 'Comissionamento', dependente: 'Sim', status: 'Confirmado', documento: 'BI 012 (fictício)', obs: '' });
  reg({ edicao: 'cbs-2027', tipo: 'pessoal', fase: 'Mobilização', categoria: 'Motorista', posto: 'CB', descricao: 'CB Vieira', militar: 's8', om: 'OM Alfa', qtd: 1, ini: somaDias(-10), fim: somaDias(-8), regime: 'Diárias', localidade: 'Demais deslocamentos', status: 'A confirmar', documento: '', obs: '' });
  // Viaturas
  reg({ edicao: 'cbs-2027', tipo: 'viatura', fase: 'Fase 1', data: somaDias(-3), om: 'OM Alfa', vtrTipo: 'Caminhão-tropa', vtrId: 'VTR 0101', uso: 'Contínuo', kmIni: 38917, kmFim: 39067, combustivel: 'Diesel S10', litros: 45.5, consumo: 3.3, preco: 6.29, manPrev: 0, manCorr: 0, status: 'Confirmado', documento: 'NF 9870 (fictícia)', obs: '' });
  reg({ edicao: 'cbs-2027', tipo: 'viatura', fase: 'Fase 1', data: somaDias(-1), om: 'OM Alfa', vtrTipo: 'Viatura leve', vtrId: 'VTR 0207', uso: 'Esporádico', kmInf: 120, combustivel: 'Gasolina', consumo: 8, status: 'Estimado', documento: '', obs: 'Sem cupom' });
  // Voos
  reg({ edicao: 'cbs-2027', tipo: 'voo', fase: 'Mobilização', data: somaDias(-9), aeronave: 'KC-390', unidade: 'Unidade Aérea X', finalidade: 'Transporte de pessoal/material', trecho: 'Origem–Destino (fictício)', pax: 22, carga: 1785, horas: '4:15', contar: 'Sim', status: 'Confirmado', documento: 'Rel. missão 01 (fictício)', obs: '' });
  reg({ edicao: 'cbs-2027', tipo: 'voo', fase: 'Fase 1', data: somaDias(-2), aeronave: 'Helicóptero C (fictício)', unidade: 'Unidade Aérea Y', finalidade: 'Instrução', trecho: 'Infiltração helitransportada', pax: 10, carga: null, horas: '1:30', contar: 'Sim', status: 'A confirmar', documento: '', obs: '' });
  // Material
  reg({ edicao: 'cbs-2027', tipo: 'material', fase: 'Fase 1', categoria: 'Ração operacional', item: 'Ração operacional R2', qtd: 300, unidade: 'un', unit: 38.9, total: null, recurso: 'GITE', status: 'Confirmado', documento: 'NE 0042 (fictícia)', obs: '' });
  reg({ edicao: 'cbs-2027', tipo: 'material', fase: 'Mobilização', categoria: 'Lubrificantes e aditivos', item: 'ARLA 32', qtd: 20, unidade: 'litro', unit: 28.5, total: 570, recurso: 'GITE', status: 'Confirmado', documento: 'NF 123 (fictícia)', obs: '' });
  reg({ edicao: 'cbs-2027', tipo: 'material', fase: 'Fase 1', categoria: 'Material de instrução', item: 'Pilhas e lanternas químicas', qtd: 1, unidade: 'lote', unit: null, total: 1850, recurso: 'COMPREP', status: 'A confirmar', documento: '', obs: '' });
  // Eventos de aluno
  reg({ edicao: 'cbs-2027', tipo: 'evento', sub: 'baixa', aluno: 'm4', data: somaDias(-2), fase: 'Fase 1', prevRetorno: somaDias(2), retorno: '', motivo: 'Entorse de tornozelo (fictício)' });
  reg({ edicao: 'cbs-2027', tipo: 'evento', sub: 'baixa', aluno: 'm11', data: somaDias(-5), fase: 'Fase 1', prevRetorno: somaDias(-3), retorno: somaDias(-3), motivo: 'Desidratação (fictício)' });
  reg({ edicao: 'cbs-2027', tipo: 'evento', sub: 'desligamento', aluno: 'm17', data: somaDias(-4), fase: 'Fase 1', motivo: 'A pedido', documento: 'BI 015 (fictício)' });
  reg({ edicao: 'cbs-2027', tipo: 'evento', sub: 'avaliacao', aluno: 'm1', data: somaDias(-1), fase: 'Fase 1', disciplina: 'Navegação terrestre', nota: '8,5', apto: 'Apto', obs: '' });
  reg({ edicao: 'cbs-2027', tipo: 'evento', sub: 'avaliacao', aluno: 'm2', data: somaDias(-1), fase: 'Fase 1', disciplina: 'Navegação terrestre', nota: '6,0', apto: 'Apto', obs: '' });
  reg({ edicao: 'cbs-2027', tipo: 'evento', sub: 'disciplinar', aluno: 'm9', data: somaDias(-3), fase: 'Fase 1', tipoDisc: 'Advertência', documento: '', descricao: 'Atraso na formatura (fictício)' });
  reg({ edicao: 'cbs-2027', tipo: 'evento', sub: 'disciplinar', aluno: 'm5', data: somaDias(-2), fase: 'Fase 1', tipoDisc: 'Elogio', documento: 'BI 016 (fictício)', descricao: 'Liderança na pista de obstáculos (fictício)' });
  // Ocorrências
  reg({ edicao: 'cbs-2027', tipo: 'ocorrencia', dataHora: somaDias(-2) + 'T14:20', fase: 'Fase 1', local: 'Pista de cordas', tipoOcorr: 'Saúde', gravidade: 'Média', envolvidos: ['m4'], descricao: 'Aluno torceu o tornozelo na descida (fictício).', providencias: 'Atendido pela equipe de saúde; baixa de 4 dias.', situacao: 'Em acompanhamento', secao: 'Saúde' });
  reg({ edicao: 'cbs-2027', tipo: 'ocorrencia', dataHora: somaDias(-1) + 'T07:05', fase: 'Fase 1', local: 'Estrada de acesso', tipoOcorr: 'Viatura', gravidade: 'Baixa', envolvidos: ['s7'], descricao: 'Pneu furado no caminhão-tropa (fictício).', providencias: 'Troca no local.', situacao: 'Encerrada', secao: 'Segurança operacional no trabalho' });
  // CFO (curso simples, sem voos)
  reg({ edicao: 'cfo-2027', tipo: 'pessoal', fase: 'Fase única', categoria: 'Aluno concludente', posto: '3S', descricao: 'Alunos (grupo)', om: 'OM Bravo', qtd: 8, ini: somaDias(-1), fim: somaDias(12), regime: 'Grat Rep', status: 'Estimado', documento: '', obs: '', autor: 'coord.cfo@exemplo' });
  reg({ edicao: 'cfo-2027', tipo: 'material', fase: 'Fase única', categoria: 'Alimentação/víveres', item: 'Lanches de campanha', qtd: 120, unidade: 'un', unit: 12, total: null, recurso: 'OM apoiadora', status: 'Confirmado', documento: 'NF 55 (fictícia)', obs: '', autor: 'coord.cfo@exemplo' });
  reg({ edicao: 'cfo-2027', tipo: 'ocorrencia', dataHora: somaDias(-1) + 'T16:40', fase: 'Fase única', local: 'Estande', tipoOcorr: 'Material', gravidade: 'Baixa', envolvidos: [], descricao: 'Pane em equipamento de instrução (fictício).', providencias: 'Substituído.', situacao: 'Aberta', secao: 'Segurança operacional no trabalho', autor: 'coord.cfo@exemplo' });

  // Situação dos alunos conforme eventos
  militares.find(m => m.id === 'm4').situacao = 'Baixado';
  militares.find(m => m.id === 'm17').situacao = 'Desligado';
  return { v: VERSAO_DADOS, perfil: 'coord', edicaoId: 'cbs-2027', edicoes, militares, registros: R, ultimo: {}, ultimaSync: new Date().toISOString() };
}

/* ---------- Estado ---------- */
let S;
function carregar() {
  try { S = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { S = null; }
  if (!S || S.v !== VERSAO_DADOS) { S = semente(); salvar(); }
}
function salvar() { localStorage.setItem(CHAVE, JSON.stringify(S)); }
const ED = () => S.edicoes.find(e => e.id === S.edicaoId) || S.edicoes[0];
const MIL = id => S.militares.find(m => m.id === id);
const regsEd = (tipo) => S.registros.filter(r => r.edicao === S.edicaoId && (!tipo || r.tipo === tipo));
const modOn = k => ED().modulos[k] !== false;
const nomeMil = m => m ? `${m.posto} ${m.guerra}` : '(removido)';
const usuario = () => S.perfil === 'admin' ? 'admin.qg@exemplo' : 'coord.' + ED().curso.toLowerCase() + '@exemplo';

function faseAtual(ed = ED()) {
  const h = hoje();
  const f = ed.fases.find(f => f.ini && f.fim && f.ini <= h && h <= f.fim);
  if (f) return f.nome;
  const prox = ed.fases.filter(f => f.ini && f.ini > h).sort((a, b) => a.ini.localeCompare(b.ini))[0];
  return prox ? prox.nome : ed.fases[0].nome;
}

/* ---------- Cálculos (mesmas regras da planilha) ---------- */
function calc(r) {
  const out = { valor: 0, det: '' };
  if (r.tipo === 'pessoal') {
    const p = PARAM.postos[r.posto] || {};
    const dias = num(r.diasInf) ?? diasEntre(r.ini, r.fim) ?? 0;
    const qtd = num(r.qtd) || 1;
    out.dias = dias;
    out.hd = dias * qtd;
    out.hh = out.hd * (num(r.horasDia) || PARAM.jornada);
    if (r.regime === 'Grat Rep') {
      out.valor = (p.soldo || 0) * PARAM.gratRepPct * dias * qtd;
      out.det = `${qtd} × ${dias} dias × 2% do soldo (${brl2(p.soldo)})`;
    } else if (r.regime === 'Diárias') {
      const tab = PARAM.diarias[r.localidade];
      const d = tab ? tab[p.circ || 'Of/Sgt'] : 0;
      out.valor = d * Math.max(dias - 0.5, 0) * qtd;
      out.det = tab ? `${qtd} × (${dias} − ½) dias × ${brl2(d)}` : 'Informe a localidade';
    } else if (r.regime === 'Comissionamento') {
      if (dias <= 15) { out.valor = 0; out.det = 'Até 15 dias não há comissionamento'; }
      else {
        let n = dias > 90 ? PARAM.comiss.acima90 : PARAM.comiss.de16a90;
        if (r.dependente !== 'Sim') n *= PARAM.comiss.fatorSemDep;
        out.valor = (p.rm || 0) * n * qtd;
        out.det = `${qtd} × ${n} RM (${brl2(p.rm)})${r.dependente !== 'Sim' ? ', sem dependente' : ''}`;
      }
    } else { out.det = 'Sem custo para o curso'; }
  } else if (r.tipo === 'viatura') {
    const km = (num(r.kmFim) != null && num(r.kmIni) != null) ? num(r.kmFim) - num(r.kmIni) : (num(r.kmInf) || 0);
    const litros = num(r.litros) ?? (num(r.consumo) ? km / num(r.consumo) : 0);
    const preco = num(r.preco) ?? PARAM.combustivelRef[r.combustivel] ?? 0;
    const comb = litros * preco;
    out.km = km; out.litros = litros;
    out.valor = comb + (num(r.manPrev) || 0) + (num(r.manCorr) || 0);
    out.det = `${km} km · ${litros.toFixed(1)} L${num(r.litros) == null ? ' (estimado pelo consumo)' : ''} × ${brl2(preco)}${num(r.preco) == null ? ' (preço de referência)' : ''}`;
  } else if (r.tipo === 'voo') {
    const h = hmParaDec(r.horas) || 0;
    const rh = PARAM.aeronaves[r.aeronave] || 0;
    out.horas = h;
    out.valor = r.contar === 'Não' ? 0 : h * rh;
    out.det = r.contar === 'Não' ? 'Não conta neste curso' : `${r.horas || '0:00'} h × ${brl2(rh)}/h (estimado)`;
  } else if (r.tipo === 'material') {
    const t = num(r.total);
    out.valor = r.categoria === 'Material emprestado (sem custo)' ? 0 : (t ?? (num(r.qtd) || 0) * (num(r.unit) || 0));
    out.det = t != null ? 'Valor total informado' : `${r.qtd || 0} × ${brl2(num(r.unit))}`;
  }
  const doc = num(r.valorDoc);
  out.calculado = out.valor;
  if (doc != null) { out.valor = doc; out.det += ' · adotado o valor do documento'; }
  return out;
}
const TIPOS_CUSTO = ['pessoal', 'viatura', 'voo', 'material'];
const MOD_DE_TIPO = { pessoal: 'pessoal', viatura: 'viaturas', voo: 'voos', material: 'material' };
const custosEd = () => regsEd().filter(r => TIPOS_CUSTO.includes(r.tipo) && modOn(MOD_DE_TIPO[r.tipo]));

/* ---------- Interface: toast, sheet, sync ---------- */
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('vis');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('vis'), 2600);
}
function sheet(html, onMount) {
  const f = document.createElement('div');
  f.className = 'sheet-fundo';
  f.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  f.addEventListener('click', e => { if (e.target === f) f.remove(); });
  document.body.appendChild(f);
  onMount && onMount(f, () => f.remove());
}
function atualizarTopo() {
  const ed = ED();
  $('#edicaoNome').textContent = ed.nome;
  $('#edicaoFase').textContent = `${faseAtual()} · ${S.perfil === 'admin' ? 'Administrador (QG)' : 'Coordenação Técnica'}`;
  const pend = S.registros.filter(r => r.sync === 'pendente').length;
  const b = $('#syncBtn');
  b.classList.toggle('pendente', pend > 0);
  b.classList.toggle('offline', !navigator.onLine);
  $('#syncTxt').textContent = !navigator.onLine ? `Sem sinal${pend ? ' · ' + pend : ''}` : pend ? `${pend} a enviar` : 'Enviado';
}
let sincronizando = false;
function sincronizar(manual) {
  const pend = S.registros.filter(r => r.sync === 'pendente');
  if (!navigator.onLine) { if (manual) toast(`Sem sinal. ${pend.length} lançamento(s) guardado(s) no aparelho.`); return; }
  if (!pend.length) { if (manual) toast('Tudo enviado.'); return; }
  if (sincronizando) return;
  sincronizando = true;
  $('#syncTxt').textContent = 'Enviando…';
  // Simulação: no app real, cada lançamento vai ao Apps Script com seu código único (evita gravar duas vezes).
  setTimeout(() => {
    pend.forEach(r => { r.sync = 'enviado'; });
    S.ultimaSync = new Date().toISOString();
    salvar(); sincronizando = false; atualizarTopo();
    toast(`${pend.length} lançamento(s) enviado(s) (simulado).`);
    if (location.hash.startsWith('#/painel') || location.hash === '') render();
  }, 1200);
}

/* ---------- Componentes ---------- */
const seloStatus = s => s === 'Confirmado' ? '<span class="selo ok">Confirmado</span>'
  : s === 'Estimado' ? '<span class="selo est">Estimado</span>'
  : s === 'A confirmar' ? '<span class="selo conf">A confirmar</span>' : '<span class="selo conf">Sem status</span>';
const seloSync = r => r.sync === 'pendente' ? ' <span class="selo pend">a enviar</span>' : '';
const opts = (arr, sel, vazio) => (vazio ? `<option value="">${esc(vazio)}</option>` : '') +
  arr.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(v) === String(sel ?? '') ? ' selected' : ''}>${esc(t)}</option>`; }).join('');
const seg = (name, arr, sel) => `<div class="seg" role="radiogroup">` + arr.map((o, i) => {
  const id = `${name}-${i}`;
  return `<input type="radio" id="${id}" name="${name}" value="${esc(o)}"${o === sel ? ' checked' : ''}><label for="${id}">${esc(o)}</label>`;
}).join('') + '</div>';
const campo = (rot, html, ajuda) => `<div class="campo"><label>${rot}</label>${html}${ajuda ? `<div class="ajuda">${ajuda}</div>` : ''}</div>`;
const naToggle = (name, marcado) => `<label class="na-toggle"><input type="checkbox" name="${name}__na"${marcado ? ' checked' : ''}> Não se aplica</label>`;
const fasesOpts = sel => opts(ED().fases.map(f => f.nome), sel);
function tituloReg(r) {
  if (r.tipo === 'pessoal') return `${r.descricao || r.categoria}`;
  if (r.tipo === 'viatura') return `${r.vtrTipo || 'Viatura'} ${r.vtrId || ''}`;
  if (r.tipo === 'voo') return `Voo ${r.aeronave} · ${r.horas} h`;
  if (r.tipo === 'material') return r.item;
  return '';
}
const ICO = { pessoal: '👥', viatura: '🚚', voo: '✈️', material: '📦', ocorrencia: '⚠️', evento: '🎓', fato: '📝' };

/* ---------- Telas ---------- */
const view = () => $('#view');

function telaPainel() {
  if (S.perfil === 'admin' && telaPainel.consolidado) return telaConsolidado();
  const ed = ED();
  const alunos = S.militares.filter(m => m.edicao === ed.id && m.cat === 'Aluno');
  const ativos = alunos.filter(a => a.situacao === 'Ativo').length;
  const baix = alunos.filter(a => a.situacao === 'Baixado').length;
  const desl = alunos.filter(a => a.situacao === 'Desligado').length;
  const cs = custosEd().map(r => ({ r, c: calc(r) }));
  const total = cs.reduce((s, x) => s + x.c.valor, 0);
  const conf = cs.filter(x => x.r.status === 'Confirmado').reduce((s, x) => s + x.c.valor, 0);
  const pct = total ? Math.round(conf / total * 100) : 0;
  const pend = cs.filter(x => x.r.status !== 'Confirmado');
  const abertas = regsEd('ocorrencia').filter(o => o.situacao !== 'Encerrada');
  const aEnviar = regsEd().filter(r => r.sync === 'pendente').length;
  const f = ed.fases.find(x => x.nome === faseAtual());
  const pendPorTipo = {};
  pend.forEach(x => { pendPorTipo[x.r.tipo] = (pendPorTipo[x.r.tipo] || 0) + 1; });
  const nomesTipo = { pessoal: 'Pessoal', viatura: 'Viaturas', voo: 'Voos', material: 'Material' };

  view().innerHTML = `
    ${S.perfil === 'admin' ? `<div class="pilulas"><button class="pilula" data-cons="1">Todos os cursos</button><button class="pilula ativa">${esc(ed.nome)}</button></div>` : ''}
    <h1>${esc(f ? f.nome : faseAtual())}${f && f.fim ? ` <span style="font-weight:500;font-size:.9rem;color:var(--texto-2)">até ${dataBR(f.fim)} · ${esc(f.local)}</span>` : ''}</h1>
    <div class="kpis">
      <a class="kpi" href="#/efetivo" style="text-decoration:none;color:inherit">
        <div class="rot">Alunos presentes</div><div class="val">${ativos}<span style="font-size:1rem;font-weight:600"> / ${alunos.length}</span></div>
        <div class="sub">${baix} baixado(s) · ${desl} desligado(s)</div></a>
      <a class="kpi" href="#/custos" style="text-decoration:none;color:inherit">
        <div class="rot">Custo lançado</div><div class="val">${brl(total)}</div>
        <div class="sub">${pct}% confirmado</div><div class="barra"><i style="width:${pct}%"></i></div></a>
      <a class="kpi ${pend.length ? 'alerta' : ''}" href="#/custos?status=pend" style="text-decoration:none;color:inherit">
        <div class="rot">Pendências</div><div class="val">${pend.length}</div><div class="sub">estimados ou a confirmar</div></a>
      <a class="kpi ${abertas.length ? 'alerta' : ''}" href="#/ocorrencias" style="text-decoration:none;color:inherit">
        <div class="rot">Ocorrências abertas</div><div class="val">${abertas.length}</div><div class="sub">${regsEd('ocorrencia').length} no total</div></a>
    </div>
    ${aEnviar ? `<div class="cartao" style="margin-top:10px;border-color:#000;background:#fff8d6"><b>${aEnviar} lançamento(s) a enviar.</b> Ficam guardados no aparelho e vão quando houver sinal.</div>` : ''}
    <h2>Pendências por tipo</h2>
    ${pend.length ? `<ul class="lista">${Object.entries(pendPorTipo).map(([t, n]) => `
      <li><a class="item" href="#/custos?tipo=${t}&status=pend"><span style="font-size:1.4rem">${ICO[t]}</span>
      <span class="corpo"><span class="tit">${nomesTipo[t]}</span><div class="det">falta documento ou confirmação</div></span>
      <span class="dir">${n}</span><span class="seta">›</span></a></li>`).join('')}</ul>` : '<div class="vazio">Nenhuma pendência. 👍</div>'}
    <h2>Últimos lançamentos</h2>
    <ul class="lista">${regsEd().slice().sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).slice(0, 5).map(itemReg).join('')}</ul>
    <h2>Módulos que não se aplicam</h2>
    <div class="cartao">${Object.entries(MODULOS).filter(([k]) => !modOn(k)).map(([, n]) => esc(n)).join(', ') || '<span class="nil">Nenhum: todos os módulos estão ativos.</span>'}
      <div class="ajuda" style="font-size:.8rem;color:var(--texto-2);margin-top:6px">Aparecem como “NIL” no RELFIN. Ajuste em Configurações.</div></div>
    <a class="btn sec" href="#/config" style="margin-top:16px">Configurações do protótipo</a>
  `;
  $$('[data-cons]').forEach(b => b.onclick = () => { telaPainel.consolidado = true; render(); });
}

function telaConsolidado() {
  const linhas = S.edicoes.map(ed => {
    const regs = S.registros.filter(r => r.edicao === ed.id && TIPOS_CUSTO.includes(r.tipo) && ed.modulos[MOD_DE_TIPO[r.tipo]] !== false);
    const cs = regs.map(r => ({ r, c: calc(r) }));
    const total = cs.reduce((s, x) => s + x.c.valor, 0);
    const conf = cs.filter(x => x.r.status === 'Confirmado').reduce((s, x) => s + x.c.valor, 0);
    const alunos = S.militares.filter(m => m.edicao === ed.id && m.cat === 'Aluno');
    const desl = alunos.filter(a => a.situacao === 'Desligado').length;
    const concl = alunos.length - desl;
    const abertas = S.registros.filter(r => r.edicao === ed.id && r.tipo === 'ocorrencia' && r.situacao !== 'Encerrada').length;
    return { ed, total, pct: total ? Math.round(conf / total * 100) : 0, porAluno: concl ? total / concl : 0, desl, abertas };
  });
  const tot = linhas.reduce((s, l) => s + l.total, 0);
  view().innerHTML = `
    <div class="pilulas"><button class="pilula ativa">Todos os cursos</button>${S.edicoes.map(e => `<button class="pilula" data-ed="${e.id}">${esc(e.nome)}</button>`).join('')}</div>
    <h1>Painel consolidado (QG)</h1>
    <div class="kpis"><div class="kpi"><div class="rot">Cursos em andamento</div><div class="val">${S.edicoes.length}</div></div>
      <div class="kpi"><div class="rot">Custo total lançado</div><div class="val">${brl(tot)}</div></div></div>
    <h2>Por edição</h2>
    <ul class="lista">${linhas.map(l => `<li><button class="item" data-ed="${l.ed.id}">
      <span class="corpo"><span class="tit">${esc(l.ed.nome)}</span>
      <div class="det quebra">${brl(l.porAluno)} por aluno · ${l.pct}% confirmado</div>
      <div class="det quebra">${l.desl} desligado(s) · ${l.abertas} ocorrência(s) aberta(s)</div></span>
      <span class="dir">${brl(l.total)}</span><span class="seta">›</span></button></li>`).join('')}</ul>
    <a class="btn sec" href="#/config" style="margin-top:16px">Configurações do protótipo</a>`;
  $$('[data-ed]').forEach(b => b.onclick = () => { S.edicaoId = b.dataset.ed; salvar(); telaPainel.consolidado = false; atualizarTopo(); render(); });
}

function itemReg(r) {
  if (r.tipo === 'ocorrencia') return itemOcorr(r);
  if (r.tipo === 'evento') {
    const m = MIL(r.aluno);
    return `<li><a class="item" href="#/aluno/${r.aluno}"><span style="font-size:1.4rem">${ICO.evento}</span>
      <span class="corpo"><span class="tit">${esc(nomeEvento(r))} · ${esc(nomeMil(m))}</span><div class="det">${dataBR(r.data)} · ${esc(r.fase)}${seloSync(r)}</div></span><span class="seta">›</span></a></li>`;
  }
  if (r.tipo === 'fato') return `<li><a class="item" href="#/editar/${r.id}"><span style="font-size:1.4rem">${ICO.fato}</span>
      <span class="corpo"><span class="tit">${esc(r.tipoFato)}</span><div class="det">${dataBR(r.data)} · ${esc(r.descricao)}</div></span><span class="seta">›</span></a></li>`;
  const c = calc(r);
  return `<li><a class="item" href="#/editar/${r.id}"><span style="font-size:1.4rem">${ICO[r.tipo]}</span>
    <span class="corpo"><span class="tit">${esc(tituloReg(r))}</span>
    <div class="det">${esc(r.fase)} · ${seloStatus(r.status)}${seloSync(r)}</div></span>
    <span class="dir">${brl(c.valor)}</span></a></li>`;
}
function itemOcorr(o) {
  const cor = o.situacao === 'Encerrada' ? 'neutro' : o.gravidade === 'Alta' ? 'conf' : 'est';
  return `<li><a class="item" href="#/editar/${o.id}"><span style="font-size:1.4rem">${ICO.ocorrencia}</span>
    <span class="corpo"><span class="tit">${esc(o.tipoOcorr)} · ${esc(o.local)}</span>
    <div class="det">${dataBR(o.dataHora)} ${horaBR(o.dataHora)} · <span class="selo ${cor}">${esc(o.situacao)}</span>${seloSync(o)}</div></span><span class="seta">›</span></a></li>`;
}
function nomeEvento(r) {
  return { baixa: r.retorno ? 'Baixa (retornou)' : 'Baixa', desligamento: 'Desligamento', avaliacao: 'Avaliação', disciplinar: r.tipoDisc || 'Disciplinar' }[r.sub] || 'Evento';
}

function telaEfetivo(q) {
  const filtro = q.get('f') || 'Aluno';
  const sit = q.get('s') || 'Todos';
  const mil = S.militares.filter(m => m.edicao === S.edicaoId);
  let lista = filtro === 'Aluno' ? mil.filter(m => m.cat === 'Aluno') : mil.filter(m => m.cat !== 'Aluno');
  if (filtro === 'Aluno' && sit !== 'Todos') lista = lista.filter(m => m.situacao === sit);
  const busca = q.get('b') || '';
  if (busca) lista = lista.filter(m => (m.guerra + ' ' + m.nome + ' ' + m.posto).toLowerCase().includes(busca.toLowerCase()));
  const cont = s => mil.filter(m => m.cat === 'Aluno' && (s === 'Todos' || m.situacao === s)).length;
  view().innerHTML = `
    <h1>Efetivo</h1>
    <div class="pilulas">
      <a class="pilula ${filtro === 'Aluno' ? 'ativa' : ''}" href="#/efetivo?f=Aluno" style="display:flex;align-items:center;text-decoration:none">Alunos</a>
      <a class="pilula ${filtro !== 'Aluno' ? 'ativa' : ''}" href="#/efetivo?f=Equipe" style="display:flex;align-items:center;text-decoration:none">Coordenação e apoio</a>
    </div>
    ${filtro === 'Aluno' ? `<div class="pilulas">${['Todos', 'Ativo', 'Baixado', 'Desligado'].map(s =>
      `<a class="pilula ${s === sit ? 'ativa' : ''}" style="display:flex;align-items:center;text-decoration:none" href="#/efetivo?f=Aluno&s=${s}">${s} (${cont(s)})</a>`).join('')}</div>` : ''}
    <div class="campo"><input type="text" id="busca" placeholder="Buscar por nome ou posto" value="${esc(busca)}" aria-label="Buscar"></div>
    <ul class="lista">${lista.map(m => `<li><a class="item" href="#/aluno/${m.id}">
      <span class="corpo"><span class="tit">${m.numero ? m.numero + ' · ' : ''}${esc(nomeMil(m))}</span><div class="det">${esc(m.cat)} · ${esc(m.om)}</div></span>
      ${m.situacao !== 'Ativo' ? `<span class="selo ${m.situacao === 'Desligado' ? 'conf' : 'est'}">${m.situacao}</span>` : ''}
      <span class="seta">›</span></a></li>`).join('') || '<div class="vazio">Ninguém encontrado.</div>'}</ul>`;
  const b = $('#busca');
  b.addEventListener('change', () => { const p = new URLSearchParams(q); p.set('b', b.value); location.hash = '#/efetivo?' + p; });
}

function telaAluno(id) {
  const m = MIL(id);
  if (!m) { view().innerHTML = '<div class="vazio">Militar não encontrado.</div>'; return; }
  const ev = S.registros.filter(r => r.tipo === 'evento' && r.aluno === id).sort((a, b) => b.data.localeCompare(a.data));
  const oc = S.registros.filter(r => r.tipo === 'ocorrencia' && (r.envolvidos || []).includes(id));
  const baixaAberta = ev.find(e => e.sub === 'baixa' && !e.retorno);
  const ehAluno = m.cat === 'Aluno';
  const det = e => e.sub === 'baixa' ? `${esc(e.motivo)} · retorno ${e.retorno ? 'em ' + dataBR(e.retorno) : 'previsto ' + dataBR(e.prevRetorno)}`
    : e.sub === 'desligamento' ? `${esc(e.motivo)}${e.documento ? ' · ' + esc(e.documento) : ''}`
    : e.sub === 'avaliacao' ? `${esc(e.disciplina)} · ${esc(e.nota || '')} · ${esc(e.apto)}`
    : `${esc(e.descricao)}${e.documento ? ' · ' + esc(e.documento) : ''}`;
  view().innerHTML = `
    <button class="voltar" onclick="history.back()">‹ Voltar</button>
    <div class="cartao">
      <div style="font-size:1.3rem;font-weight:800">${esc(nomeMil(m))}</div>
      <div>${esc(m.nome)}</div>
      <div class="det" style="color:var(--texto-2);font-size:.9rem;margin-top:4px">${esc(m.cat)} · ${esc(m.om)} · Dependente: ${m.dependente ? 'Sim' : 'Não'}</div>
      <div style="margin-top:8px"><span class="selo ${m.situacao === 'Ativo' ? 'ok' : m.situacao === 'Desligado' ? 'conf' : 'est'}">${esc(m.situacao)}</span></div>
    </div>
    ${ehAluno && m.situacao !== 'Desligado' ? `
    <div class="atalhos">
      ${baixaAberta ? `<button class="atalho" id="retorno"><span class="ico">↩️</span>Registrar retorno</button>`
        : `<a class="atalho" href="#/novo/evento?sub=baixa&aluno=${id}"><span class="ico">🩹</span>Baixa</a>`}
      <a class="atalho" href="#/novo/evento?sub=avaliacao&aluno=${id}"><span class="ico">📋</span>Avaliação</a>
      <a class="atalho" href="#/novo/evento?sub=disciplinar&aluno=${id}"><span class="ico">⚖️</span>Disciplinar</a>
      <a class="atalho" href="#/novo/evento?sub=desligamento&aluno=${id}"><span class="ico">🚪</span>Desligamento</a>
    </div>` : ''}
    <h2>Linha do tempo</h2>
    ${ev.length ? `<ul class="timeline">${ev.map(e => `<li class="${e.sub === 'baixa' ? 'baixa' : e.sub === 'desligamento' ? 'deslig' : ''}">
      <div class="q">${dataBR(e.data)} · ${esc(e.fase)}${seloSync(e)}</div><b>${esc(nomeEvento(e))}</b><div>${det(e)}</div></li>`).join('')}</ul>`
      : '<div class="vazio">Sem eventos registrados.</div>'}
    ${oc.length ? `<h2>Ocorrências em que aparece</h2><ul class="lista">${oc.map(itemOcorr).join('')}</ul>` : ''}`;
  const rb = $('#retorno');
  if (rb) rb.onclick = () => {
    baixaAberta.retorno = hoje(); baixaAberta.sync = 'pendente';
    m.situacao = 'Ativo';
    salvar(); atualizarTopo(); toast('Retorno registrado hoje.'); sincronizar(); render();
  };
}

function telaLancar() {
  const a = (href, ico, txt) => `<a class="atalho" href="${href}"><span class="ico">${ico}</span>${txt}</a>`;
  view().innerHTML = `
    <h1>Lançar</h1>
    <p style="margin-top:-6px;color:var(--texto-2)">Fase <b>${esc(faseAtual())}</b> e data de hoje já vêm preenchidas.</p>
    <div class="atalhos">
      ${modOn('viaturas') ? a('#/novo/viatura', ICO.viatura, 'Abastecimento ou km de viatura') : ''}
      ${modOn('voos') ? a('#/novo/voo', ICO.voo, 'Voo') : ''}
      ${modOn('material') ? a('#/novo/material', ICO.material, 'Compra ou material') : ''}
      ${a('#/novo/ocorrencia', ICO.ocorrencia, 'Ocorrência')}
      ${a('#/escolher-aluno', ICO.evento, 'Evento de aluno')}
      ${modOn('pessoal') ? a('#/novo/pessoal', ICO.pessoal, 'Pessoal (diárias, Grat Rep)') : ''}
      ${a('#/novo/fato', ICO.fato, 'Fato observado')}
    </div>
    ${Object.keys(MODULOS).some(k => !modOn(k)) ? `<p class="nil" style="margin-top:14px">Ocultos por “Não se aplica”: ${Object.entries(MODULOS).filter(([k]) => !modOn(k)).map(([, n]) => esc(n)).join(', ')}.</p>` : ''}`;
}

function telaEscolherAluno() {
  const al = S.militares.filter(m => m.edicao === S.edicaoId && m.cat === 'Aluno' && m.situacao !== 'Desligado');
  view().innerHTML = `<button class="voltar" onclick="history.back()">‹ Voltar</button><h1>Qual aluno?</h1>
    <div class="campo"><input type="text" id="filtroAl" placeholder="Digite nome ou número" aria-label="Filtrar alunos"></div>
    <ul class="lista" id="lstAl">${al.map(m => `<li data-txt="${esc((m.numero + ' ' + m.guerra + ' ' + m.posto).toLowerCase())}"><a class="item" href="#/aluno/${m.id}">
      <span class="corpo"><span class="tit">${m.numero} · ${esc(nomeMil(m))}</span><div class="det">${esc(m.situacao)}</div></span><span class="seta">›</span></a></li>`).join('')}</ul>`;
  $('#filtroAl').addEventListener('input', e => {
    const v = e.target.value.toLowerCase();
    $$('#lstAl li').forEach(li => { li.style.display = li.dataset.txt.includes(v) ? '' : 'none'; });
  });
}

function telaCustos(q) {
  const tipo = q.get('tipo') || 'todos';
  const st = q.get('status') || 'todos';
  const fase = q.get('fase') || '';
  let regs = custosEd();
  if (tipo !== 'todos') regs = regs.filter(r => r.tipo === tipo);
  if (st === 'pend') regs = regs.filter(r => r.status !== 'Confirmado');
  if (fase) regs = regs.filter(r => r.fase === fase);
  regs.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  const total = regs.reduce((s, r) => s + calc(r).valor, 0);
  const tipos = [['todos', 'Todos'], ['pessoal', 'Pessoal'], ['viatura', 'Viaturas'], ['voo', 'Voos'], ['material', 'Material']]
    .filter(([t]) => t === 'todos' || modOn(MOD_DE_TIPO[t]));
  const link = (k, v) => { const p = new URLSearchParams(q); p.set(k, v); return '#/custos?' + p; };
  view().innerHTML = `
    <h1>Custos</h1>
    <div class="pilulas">${tipos.map(([t, n]) => `<a class="pilula ${t === tipo ? 'ativa' : ''}" style="display:flex;align-items:center;text-decoration:none" href="${link('tipo', t)}">${n}</a>`).join('')}</div>
    <div class="linha2">
      <select id="fFase" aria-label="Fase">${opts(ED().fases.map(f => f.nome), fase, 'Todas as fases')}</select>
      <select id="fSt" aria-label="Status">${opts([['todos', 'Todos os status'], ['pend', 'Só pendentes']], st)}</select>
    </div>
    <div class="cartao" style="margin-top:10px;display:flex;justify-content:space-between;align-items:center">
      <span>${regs.length} lançamento(s)</span><b style="font-size:1.2rem">${brl(total)}</b></div>
    <ul class="lista">${regs.map(itemReg).join('') || '<div class="vazio">Nada com esses filtros.</div>'}</ul>`;
  $('#fFase').onchange = e => location.hash = link('fase', e.target.value);
  $('#fSt').onchange = e => location.hash = link('status', e.target.value);
}

function telaOcorrencias(q) {
  const sit = q.get('s') || 'Abertas';
  let l = regsEd('ocorrencia');
  if (sit === 'Abertas') l = l.filter(o => o.situacao !== 'Encerrada');
  l.sort((a, b) => b.dataHora.localeCompare(a.dataHora));
  const fatos = regsEd('fato');
  view().innerHTML = `
    <h1>Ocorrências</h1>
    <div class="pilulas">${['Abertas', 'Todas'].map(s => `<a class="pilula ${s === sit ? 'ativa' : ''}" style="display:flex;align-items:center;text-decoration:none" href="#/ocorrencias?s=${s}">${s}</a>`).join('')}</div>
    <ul class="lista">${l.map(itemOcorr).join('') || '<div class="vazio">Nenhuma ocorrência aberta.</div>'}</ul>
    <a class="btn" href="#/novo/ocorrencia">+ Nova ocorrência</a>
    <h2>Fatos observados (para o RELFIN)</h2>
    <ul class="lista">${fatos.map(itemReg).join('') || '<div class="vazio">Nenhum fato registrado ainda.</div>'}</ul>
    <a class="btn sec" href="#/novo/fato">+ Fato observado</a>`;
}

function telaConfig() {
  const ed = ED();
  view().innerHTML = `
    <button class="voltar" onclick="history.back()">‹ Voltar</button>
    <h1>Configurações do protótipo</h1>
    <h2>Perfil (simulação)</h2>
    ${seg('perfil', ['Coordenação Técnica', 'Administrador (QG)'], S.perfil === 'admin' ? 'Administrador (QG)' : 'Coordenação Técnica')}
    <p class="ajuda" style="font-size:.85rem;color:var(--texto-2)">No app real o perfil vem do login. A coordenação só vê as edições atribuídas a ela.</p>
    <h2>Não se aplica nesta edição (${esc(ed.nome)})</h2>
    <div class="cartao">${Object.entries(MODULOS).map(([k, n]) => `
      <label class="na-toggle" style="min-height:44px;font-size:1rem"><input type="checkbox" data-mod="${k}"${modOn(k) ? '' : ' checked'}> ${esc(n)}</label>`).join('')}
      <div class="ajuda" style="font-size:.8rem;color:var(--texto-2);margin-top:6px">Marcado = o curso não contempla. Some do menu e dos formulários e vai como “NIL” no relatório.</div></div>
    <h2>Fases</h2>
    <ul class="lista">${ed.fases.map(f => `<li class="item" style="min-height:0"><span class="corpo"><span class="tit">${esc(f.nome)}</span>
      <div class="det">${f.ini ? dataBR(f.ini) + ' a ' + dataBR(f.fim) + ' · ' : ''}${esc(f.local)}</div></span></li>`).join('')}</ul>
    <h2>Dados de teste</h2>
    <button class="btn sec" id="offSim">Simular envio agora</button>
    <button class="btn perigo" id="reset">Apagar e recarregar dados fictícios</button>
    <p style="font-size:.8rem;color:var(--texto-2);margin-top:16px">Os dados ficam só neste aparelho. Para testar sem sinal, ative o modo avião e continue lançando: o contador “a enviar” sobe e zera quando a conexão volta.</p>`;
  $$('input[name=perfil]').forEach(i => i.onchange = () => {
    S.perfil = i.value.startsWith('Admin') ? 'admin' : 'coord';
    if (S.perfil === 'coord') S.edicaoId = 'cbs-2027';
    telaPainel.consolidado = S.perfil === 'admin';
    salvar(); atualizarTopo(); toast('Perfil: ' + i.value);
  });
  $$('[data-mod]').forEach(c => c.onchange = () => { ed.modulos[c.dataset.mod] = !c.checked; salvar(); toast(c.checked ? 'Marcado como não se aplica' : 'Módulo reativado'); });
  $('#offSim').onclick = () => sincronizar(true);
  $('#reset').onclick = () => { if (confirm('Apagar tudo e recarregar os dados fictícios?')) { localStorage.removeItem(CHAVE); carregar(); atualizarTopo(); location.hash = '#/painel'; toast('Dados fictícios recarregados.'); } };
}

/* ---------- Formulários ---------- */
function formulario(tipo, r, q) {
  const novo = !r;
  const ed = ED();
  const ult = S.ultimo[tipo] || {};
  r = r || { tipo, fase: faseAtual(), data: hoje(), status: 'Confirmado' };
  let titulo = '', corpo = '';
  const docCampos = () => `
    ${campo('Status', seg('status', LISTAS.status, r.status))}
    ${campo('Documento', `<input type="text" name="documento" value="${esc(r.documento)}" placeholder="NF, SILOMS, boletim, OS">`, 'Sem documento, deixe “Estimado” ou “A confirmar”: entra nas pendências.')}
    ${campo('Valor pago ou previsto em documento (R$)', `<input type="number" inputmode="decimal" step="0.01" name="valorDoc" value="${esc(r.valorDoc)}">`, 'Se preenchido, é o valor adotado.')}
    ${campo('Observação', `<textarea name="obs" rows="2">${esc(r.obs)}</textarea>`)}`;
  const faseData = (comData = true) => `<div class="linha2">${campo('Fase', `<select name="fase">${fasesOpts(r.fase)}</select>`)}
    ${comData ? campo('Data', `<input type="date" name="data" value="${esc(r.data)}">`) : '<div></div>'}</div>`;

  if (tipo === 'viatura') {
    titulo = 'Viatura';
    const v = novo ? Object.assign({ om: ed.om, combustivel: 'Diesel S10', uso: 'Contínuo' }, ult) : r;
    corpo = `${faseData()}
      <div class="linha2">${campo('Viatura', `<input type="text" name="vtrId" value="${esc(v.vtrId)}" placeholder="VTR 0101" required>`)}
      ${campo('Tipo', `<input type="text" name="vtrTipo" value="${esc(v.vtrTipo)}" placeholder="Caminhão-tropa" list="dlVtr">`)}</div>
      <datalist id="dlVtr"><option>Caminhão-tropa</option><option>Viatura leve</option><option>Ambulância</option><option>Micro-ônibus</option></datalist>
      ${campo('OM dona', `<input type="text" name="om" value="${esc(v.om)}">`)}
      ${campo('Uso', seg('uso', LISTAS.usos, v.uso))}
      <div class="linha2">${campo('Km inicial', `<input type="number" inputmode="numeric" name="kmIni" value="${esc(novo ? (ult.kmFim ?? '') : r.kmIni)}">`)}
      ${campo('Km final', `<input type="number" inputmode="numeric" name="kmFim" value="${esc(novo ? '' : r.kmFim)}">`)}</div>
      ${campo('Ou km informado (sem hodômetro)', `<input type="number" inputmode="numeric" name="kmInf" value="${esc(novo ? '' : r.kmInf)}">`)}
      ${campo('Combustível', seg('combustivel', LISTAS.combustiveis, v.combustivel))}
      <div class="linha2">${campo('Litros (nota)', `<input type="number" inputmode="decimal" step="0.1" name="litros" value="${esc(novo ? '' : r.litros)}">`)}
      ${campo('Preço pago R$/L', `<input type="number" inputmode="decimal" step="0.01" name="preco" value="${esc(novo ? '' : r.preco)}">`)}</div>
      ${campo('Consumo de referência (km/L)', `<input type="number" inputmode="decimal" step="0.1" name="consumo" value="${esc(v.consumo)}">`, 'Usado para estimar os litros quando não há nota.')}
      <div class="linha2">${campo('Manut. preventiva R$', `<input type="number" inputmode="decimal" name="manPrev" value="${esc(novo ? '' : r.manPrev)}">`)}
      ${campo('Manut. corretiva R$', `<input type="number" inputmode="decimal" name="manCorr" value="${esc(novo ? '' : r.manCorr)}">`)}</div>
      <div class="calc" id="calc"></div>${docCampos()}`;
  } else if (tipo === 'voo') {
    titulo = 'Voo';
    const v = novo ? Object.assign({ finalidade: 'Transporte de pessoal/material', contar: 'Sim' }, ult) : r;
    corpo = `${faseData()}
      ${campo('Aeronave', `<select name="aeronave">${opts(Object.keys(PARAM.aeronaves), v.aeronave)}</select>`)}
      ${campo('Unidade aérea', `<input type="text" name="unidade" value="${esc(v.unidade)}">`)}
      ${campo('Finalidade', `<select name="finalidade">${opts(LISTAS.finalidades, v.finalidade)}</select>`)}
      ${campo('Trecho ou missão', `<input type="text" name="trecho" value="${esc(novo ? '' : r.trecho)}">`)}
      <div class="linha2">${campo('Horas voadas', `<input type="text" inputmode="numeric" name="horas" value="${esc(novo ? '' : r.horas)}" placeholder="2:35" pattern="\\d{1,3}:[0-5]\\d" required>`, 'Formato h:mm')}
      ${campo('PAX', `<input type="number" inputmode="numeric" name="pax" value="${esc(novo ? '' : r.pax)}">`)}</div>
      ${campo('Carga (kg)', `<input type="number" inputmode="numeric" name="carga" value="${esc(novo ? '' : r.carga)}"${r.carga__na ? ' disabled' : ''}>${naToggle('carga', r.carga__na)}`)}
      ${campo('Contar neste curso?', seg('contar', ['Sim', 'Não'], v.contar))}
      <div class="calc" id="calc"></div>${docCampos()}`;
  } else if (tipo === 'material') {
    titulo = 'Compra ou material';
    const v = novo ? Object.assign({ recurso: 'GITE', unidade: 'un', categoria: 'Outros' }, ult) : r;
    corpo = `${faseData(false)}
      ${campo('Item', `<input type="text" name="item" value="${esc(novo ? '' : r.item)}" required>`)}
      ${campo('Categoria', `<select name="categoria">${opts(LISTAS.catMaterial, v.categoria)}</select>`)}
      <div class="linha2">${campo('Quantidade', `<input type="number" inputmode="decimal" name="qtd" value="${esc(novo ? 1 : r.qtd)}">`)}
      ${campo('Unidade', `<input type="text" name="unidade" value="${esc(v.unidade)}">`)}</div>
      <div class="linha2">${campo('Valor unitário R$', `<input type="number" inputmode="decimal" step="0.01" name="unit" value="${esc(novo ? '' : r.unit)}">`)}
      ${campo('Ou valor total R$', `<input type="number" inputmode="decimal" step="0.01" name="total" value="${esc(novo ? '' : r.total)}">`)}</div>
      ${campo('Fonte do recurso', seg('recurso', LISTAS.recursos, v.recurso))}
      <div class="calc" id="calc"></div>${docCampos()}`;
  } else if (tipo === 'pessoal') {
    titulo = 'Pessoal';
    const regimes = LISTAS.regimes.filter(x => !(x === 'Diárias' && !modOn('diarias')) && !(x === 'Comissionamento' && !modOn('comissionamento')));
    const mils = S.militares.filter(m => m.edicao === ed.id);
    const v = novo ? { regime: 'Grat Rep', categoria: 'Coordenação', qtd: 1, ini: faseIni(), fim: faseFim(), dependente: 'Sim' } : r;
    corpo = `${faseData(false)}
      ${campo('Militar', `<select name="militar">${opts([['', '— Grupo ou não cadastrado —'], ...mils.map(m => [m.id, nomeMil(m) + ' · ' + m.cat])], v.militar)}</select>`)}
      <div id="grupo">
      ${campo('Descrição do grupo', `<input type="text" name="descricao" value="${esc(v.descricao)}" placeholder="Ex.: Alunos 3S (grupo)">`)}
      <div class="linha2">${campo('Posto/Grad', `<select name="posto">${opts(Object.keys(PARAM.postos), v.posto || '3S')}</select>`)}
      ${campo('Quantidade', `<input type="number" inputmode="numeric" name="qtd" value="${esc(v.qtd)}">`)}</div></div>
      ${campo('Categoria', `<select name="categoria">${opts(LISTAS.categorias, v.categoria)}</select>`)}
      <div class="linha2">${campo('Início', `<input type="date" name="ini" value="${esc(v.ini)}">`)}${campo('Fim', `<input type="date" name="fim" value="${esc(v.fim)}">`)}</div>
      ${campo('Regime de pagamento', seg('regime', regimes, v.regime))}
      <div id="cLocal">${campo('Localidade (diárias)', `<select name="localidade">${opts(LISTAS.localidades, v.localidade)}</select>`)}</div>
      <div id="cDep">${campo('Dependente?', seg('dependente', ['Sim', 'Não'], v.dependente))}</div>
      <div class="calc" id="calc"></div>${docCampos()}`;
  } else if (tipo === 'ocorrencia') {
    titulo = 'Ocorrência';
    const agora = new Date(); agora.setMinutes(agora.getMinutes() - agora.getTimezoneOffset());
    const v = novo ? { dataHora: agora.toISOString().slice(0, 16), gravidade: 'Baixa', situacao: 'Aberta', envolvidos: [], fase: faseAtual(), local: (ed.fases.find(f => f.nome === faseAtual()) || {}).local } : r;
    const mils = S.militares.filter(m => m.edicao === ed.id && m.situacao !== 'Desligado');
    corpo = `<div class="linha2">${campo('Fase', `<select name="fase">${fasesOpts(v.fase)}</select>`)}
      ${campo('Data e hora', `<input type="datetime-local" name="dataHora" value="${esc(v.dataHora)}">`)}</div>
      ${campo('Local', `<input type="text" name="local" value="${esc(v.local)}">`)}
      ${campo('Tipo', seg('tipoOcorr', LISTAS.tiposOcorr, v.tipoOcorr))}
      ${campo('Gravidade', seg('gravidade', LISTAS.gravidade, v.gravidade))}
      ${campo('Envolvidos', `<select name="envolvidos" multiple size="5" style="min-height:140px">${mils.map(m => `<option value="${m.id}"${(v.envolvidos || []).includes(m.id) ? ' selected' : ''}>${esc(nomeMil(m))} · ${esc(m.cat)}</option>`).join('')}</select>`, 'Toque para marcar um ou mais.')}
      ${campo('Descrição', `<textarea name="descricao" required>${esc(v.descricao)}</textarea>`)}
      ${campo('Providências', `<textarea name="providencias" rows="2">${esc(v.providencias)}</textarea>`)}
      ${campo('Situação', seg('situacao', LISTAS.sitOcorr, v.situacao))}
      ${campo('Seção do RELFIN', `<select name="secao">${opts(LISTAS.secaoRelfin, v.secao, 'Escolher…')}</select>`)}`;
  } else if (tipo === 'fato') {
    titulo = 'Fato observado';
    const v = novo ? { area: 'Operações', tipoFato: 'Fato observado' } : r;
    corpo = `${faseData()}
      ${campo('Tipo', seg('tipoFato', LISTAS.tiposFato, v.tipoFato))}
      ${campo('Área', seg('area', LISTAS.areasFato, v.area))}
      ${campo('Descrição', `<textarea name="descricao" required>${esc(v.descricao)}</textarea>`)}`;
  } else if (tipo === 'evento') {
    const sub = r.sub || q.get('sub');
    const alunoId = r.aluno || q.get('aluno');
    const m = MIL(alunoId);
    r.sub = sub; r.aluno = alunoId;
    titulo = { baixa: 'Baixa', desligamento: 'Desligamento', avaliacao: 'Avaliação', disciplinar: 'Situação disciplinar' }[sub] + ' · ' + nomeMil(m);
    const base = `${faseData()}`;
    if (sub === 'baixa') corpo = base + `
      ${campo('Previsão de retorno', `<input type="date" name="prevRetorno" value="${esc(r.prevRetorno || somaDias(1))}">`)}
      ${campo('Motivo resumido', `<input type="text" name="motivo" value="${esc(r.motivo)}" placeholder="Sem detalhes clínicos">`, 'Dado sensível: registre só o necessário.')}`;
    if (sub === 'desligamento') corpo = base + `
      ${campo('Motivo', seg('motivo', LISTAS.motivosDeslig, r.motivo))}
      ${campo('Documento', `<input type="text" name="documento" value="${esc(r.documento)}" placeholder="Boletim">`)}
      ${novo ? `<label class="na-toggle" style="font-size:1rem"><input type="checkbox" name="criarCusto" checked> Criar a participação de custo do desligado (Grat Rep, dias que ficou)</label>` : ''}`;
    if (sub === 'avaliacao') corpo = base + `
      ${campo('Instrução ou disciplina', `<input type="text" name="disciplina" value="${esc(r.disciplina || ult.disciplina)}" list="dlDisc">`)}
      <datalist id="dlDisc"><option>Navegação terrestre</option><option>Tiro</option><option>Sobrevivência</option><option>Primeiros socorros</option><option>Patrulha</option></datalist>
      ${campo('Nota ou conceito', `<input type="text" inputmode="decimal" name="nota" value="${esc(r.nota)}">`)}
      ${campo('Resultado', seg('apto', ['Apto', 'Inapto'], r.apto || 'Apto'))}
      ${campo('Observação', `<input type="text" name="obs" value="${esc(r.obs)}">`)}`;
    if (sub === 'disciplinar') corpo = base + `
      ${campo('Tipo', seg('tipoDisc', LISTAS.tiposDisc, r.tipoDisc || 'Observação'))}
      ${campo('Documento (boletim)', `<input type="text" name="documento" value="${esc(r.documento)}">${naToggle('documento', r.documento__na)}`)}
      ${campo('Descrição', `<textarea name="descricao" rows="2">${esc(r.descricao)}</textarea>`)}`;
  }

  view().innerHTML = `
    <button class="voltar" onclick="history.back()">‹ Voltar</button>
    <h1>${novo ? 'Novo: ' : 'Editar: '}${esc(titulo)}</h1>
    ${!novo && r.sync ? `<p style="margin-top:-6px">${r.sync === 'pendente' ? '<span class="selo pend">a enviar</span>' : '<span class="selo ok">enviado</span>'} <span style="font-size:.8rem;color:var(--texto-2)">por ${esc(r.autor || '')}</span></p>` : ''}
    <form id="frm" novalidate>${corpo}
      <button class="btn" type="submit">${novo ? 'Salvar' : 'Salvar alterações'}</button>
      ${!novo ? '<button class="btn perigo" type="button" id="excluir">Excluir</button>' : ''}
    </form>`;

  const frm = $('#frm');
  const ler = () => {
    const o = {};
    const fd = new FormData(frm);
    for (const [k, v] of fd.entries()) {
      if (k === 'envolvidos') { (o.envolvidos = o.envolvidos || []).push(v); continue; }
      if (k.endsWith('__na')) { o[k] = true; continue; }
      o[k] = v;
    }
    if (tipo === 'ocorrencia' && !o.envolvidos) o.envolvidos = [];
    return o;
  };
  const atualizar = () => {
    $$('.na-toggle input[name$="__na"]', frm).forEach(c => {
      const alvo = frm.elements[c.name.replace('__na', '')];
      if (alvo) { alvo.disabled = c.checked; if (c.checked) alvo.value = ''; }
    });
    if (tipo === 'pessoal') {
      const o = ler();
      $('#grupo').style.display = o.militar ? 'none' : '';
      $('#cLocal').style.display = o.regime === 'Diárias' ? '' : 'none';
      $('#cDep').style.display = o.regime === 'Comissionamento' ? '' : 'none';
    }
    const el = $('#calc');
    if (el) {
      const o = Object.assign({ tipo }, ler());
      if (tipo === 'pessoal' && o.militar) { const m = MIL(o.militar); o.posto = m.posto; o.qtd = 1; }
      const c = calc(o);
      el.innerHTML = `<div class="d">Valor calculado pelas regras da planilha</div><div class="v">${brl2(c.valor)}</div><div class="d">${esc(c.det)}</div>`;
    }
  };
  frm.addEventListener('input', atualizar);
  frm.addEventListener('change', atualizar);
  atualizar();

  frm.addEventListener('submit', e => {
    e.preventDefault();
    const o = ler();
    // Validação simples
    if (tipo === 'voo' && hmParaDec(o.horas) == null) { toast('Horas no formato h:mm, por exemplo 2:35'); frm.elements.horas.focus(); return; }
    if (tipo === 'viatura' && !o.vtrId) { toast('Informe a viatura'); return; }
    if (tipo === 'material' && !o.item) { toast('Informe o item'); return; }
    if ((tipo === 'ocorrencia' || tipo === 'fato') && !o.descricao) { toast('Escreva a descrição'); return; }
    if (tipo === 'ocorrencia' && !o.tipoOcorr) { toast('Escolha o tipo da ocorrência'); return; }
    if (tipo === 'pessoal' && o.militar) { const m = MIL(o.militar); Object.assign(o, { posto: m.posto, descricao: nomeMil(m), om: m.om, qtd: 1 }); }
    ['carga', 'documento'].forEach(k => { if (!o[k + '__na']) delete r[k + '__na']; });
    const criarCusto = o.criarCusto; delete o.criarCusto;
    Object.assign(r, o, { edicao: r.edicao || S.edicaoId, sync: 'pendente', autor: usuario() });
    if (novo) { r.id = uid(); r.criadoEm = new Date().toISOString(); S.registros.push(r); }
    // Últimos valores usados (sugestão no próximo lançamento)
    if (tipo === 'viatura') S.ultimo.viatura = { vtrId: r.vtrId, vtrTipo: r.vtrTipo, om: r.om, uso: r.uso, combustivel: r.combustivel, consumo: r.consumo, kmFim: r.kmFim };
    if (tipo === 'voo') S.ultimo.voo = { aeronave: r.aeronave, unidade: r.unidade, finalidade: r.finalidade };
    if (tipo === 'material') S.ultimo.material = { recurso: r.recurso, categoria: r.categoria };
    if (tipo === 'evento' && r.sub === 'avaliacao') S.ultimo.evento = { disciplina: r.disciplina };
    // Efeitos na situação do aluno
    if (tipo === 'evento') {
      const m = MIL(r.aluno);
      if (r.sub === 'baixa' && !r.retorno) m.situacao = 'Baixado';
      if (r.sub === 'desligamento') {
        m.situacao = 'Desligado';
        if (novo && criarCusto && modOn('pessoal')) {
          const ini = ED().fases.find(f => f.nome === 'Mobilização')?.ini || r.data;
          S.registros.push({ id: uid(), edicao: S.edicaoId, tipo: 'pessoal', fase: r.fase, categoria: 'Aluno desligado', militar: m.id, posto: m.posto,
            descricao: nomeMil(m), om: m.om, qtd: 1, ini, fim: r.data, regime: 'Grat Rep', status: 'Estimado', documento: '', obs: 'Criado ao registrar o desligamento',
            sync: 'pendente', criadoEm: new Date().toISOString(), autor: usuario() });
        }
      }
    }
    salvar(); atualizarTopo();
    toast(navigator.onLine ? 'Salvo. Enviando…' : 'Salvo no aparelho. Vai quando houver sinal.');
    sincronizar();
    if (tipo === 'evento') location.hash = '#/aluno/' + r.aluno;
    else if (tipo === 'ocorrencia' || tipo === 'fato') location.hash = '#/ocorrencias';
    else history.length > 1 && !novo ? history.back() : (location.hash = '#/custos?tipo=' + tipo);
  });
  const ex = $('#excluir');
  if (ex) ex.onclick = () => {
    if (!confirm('Excluir este lançamento? (No app real fica no histórico.)')) return;
    S.registros = S.registros.filter(x => x.id !== r.id);
    salvar(); toast('Excluído.'); history.back();
  };
}
function faseIni() { const f = ED().fases.find(f => f.nome === faseAtual()); return f ? f.ini : hoje(); }
function faseFim() { const f = ED().fases.find(f => f.nome === faseAtual()); return f ? f.fim : hoje(); }

/* ---------- Roteador ---------- */
function render() {
  const h = location.hash || '#/painel';
  const [path, qs] = h.slice(1).split('?');
  const q = new URLSearchParams(qs || '');
  const p = path.split('/').filter(Boolean);
  const aba = { painel: 'painel', efetivo: 'efetivo', aluno: 'efetivo', 'escolher-aluno': 'lancar', lancar: 'lancar', novo: 'lancar', custos: 'custos', ocorrencias: 'ocorrencias', editar: '' }[p[0]] || '';
  $$('#tabbar a').forEach(a => a.classList.toggle('ativo', a.dataset.tab === aba));
  switch (p[0]) {
    case 'efetivo': telaEfetivo(q); break;
    case 'aluno': telaAluno(p[1]); break;
    case 'lancar': telaLancar(); break;
    case 'escolher-aluno': telaEscolherAluno(); break;
    case 'novo': formulario(p[1], null, q); break;
    case 'editar': {
      const r = S.registros.find(x => x.id === p[1]);
      if (r) formulario(r.tipo, r, q); else view().innerHTML = '<div class="vazio">Lançamento não encontrado.</div>';
      break;
    }
    case 'custos': telaCustos(q); break;
    case 'ocorrencias': telaOcorrencias(q); break;
    case 'config': telaConfig(); break;
    default: telaPainel();
  }
  window.scrollTo(0, 0);
}

function trocarEdicao() {
  const lista = S.perfil === 'admin' ? S.edicoes : S.edicoes.filter(e => e.id === 'cbs-2027');
  sheet(`<h1>Edição do curso</h1>
    <ul class="lista">${lista.map(e => `<li><button class="item" data-ed="${e.id}"><span class="corpo"><span class="tit">${esc(e.nome)}</span>
      <div class="det">${esc(e.om)} · fase atual: ${esc(faseAtual(e))}</div></span>${e.id === S.edicaoId ? '<span class="selo ok">atual</span>' : ''}</button></li>`).join('')}</ul>
    ${S.perfil === 'coord' ? '<p style="font-size:.85rem;color:var(--texto-2)">Coordenação vê só as edições atribuídas a ela. Troque o perfil em Configurações para ver como o QG vê.</p>' : ''}
    <button class="btn sec" data-fechar>Fechar</button>`, (f, fechar) => {
    $$('[data-ed]', f).forEach(b => b.onclick = () => { S.edicaoId = b.dataset.ed; telaPainel.consolidado = false; salvar(); atualizarTopo(); fechar(); location.hash = '#/painel'; render(); });
    $('[data-fechar]', f).onclick = fechar;
  });
}

/* ---------- Início ---------- */
carregar();
telaPainel.consolidado = S.perfil === 'admin';
atualizarTopo();
render();
window.addEventListener('hashchange', render);
window.addEventListener('online', () => { atualizarTopo(); sincronizar(); });
window.addEventListener('offline', atualizarTopo);
$('#syncBtn').onclick = () => sincronizar(true);
$('#edicaoBtn').onclick = trocarEdicao;
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
