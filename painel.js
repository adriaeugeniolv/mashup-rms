// GERADO por build.py a partir de mockup/Main.dc.html. Não edite à mão:
// mude o mockup ou o build.py e rode de novo.
import { DCLogic } from './dc-runtime.js';
import * as qlik from './qlik.js';

const NP = 'Não preenchido';
let P = [];
let A = [];
P.forEach(function (p) { if (p.status == null) p.status = p.ativo === 1 ? 'ATIVO' : 'ENCERRADO'; });
const CAMPOS = [['status','Status'],['fase','Fase Atual'],['final','Resultado Final'],['vcjec','VC / JEC'],['comarca','Comarca'],['unidade','Unidade Judiciária'],['grau','Grau'],['classe','Classe'],['assunto','Assunto'],['carteira','Carteira'],['acao','Tipo de Ação']];
const ROTULO = { status: 'Status', classe: 'Classe', assunto: 'Assunto', carteira: 'Carteira', vcjec: 'VC / JEC', comarca: 'Comarca', unidade: 'Unidade', grau: 'Grau', acao: 'Tipo de Ação', fase: 'Fase', ano: 'Ano', final: 'Resultado final', cnj: 'CNJ', tipo: 'Tipo de alerta', cat: 'Categoria' };
// Fases: azul RMS + quatro tons terrosos/frios, validados para daltonismo e contraste (barras).
// Na dispersão a forma do ponto também muda por fase, porque 5 cores não se separam em todos os pares.
const COR_FASE = { 'Citação': '#00909A', 'Instrução': '#B27A0E', 'Sentenciado': '#2A55A3', 'Cumprimento de sentença': '#B84E36', 'Arquivado': '#7B58A8' };
const FORMA_FASE = { 'Citação': ['50%', 'none'], 'Instrução': ['1px', 'none'], 'Sentenciado': ['0', 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)'], 'Cumprimento de sentença': ['0', 'polygon(50% 0, 100% 100%, 0 100%)'], 'Arquivado': ['0', 'polygon(50% 0, 100% 38%, 82% 100%, 18% 100%, 0 38%)'] };
function formaFase(f) { return FORMA_FASE[f] || ['50%', 'none']; }
// Marcos do processo (funil e tempos) reaproveitam a cor da fase correspondente
const COR_DISTRIBUIDO = '#122C5C', COR_TRANSITO = '#5A5A5F';
function mediana(xs) { var v = xs.filter(function (x) { return x != null; }).sort(function (a, b) { return a - b; }); var n = v.length; if (!n) return null; return n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2; }
function teto(x) { var p = x > 400 ? 100 : 50; return Math.max(p, Math.ceil(x / p) * p); }
function wilson(k, n) { var z = 1.96, z2 = z * z, ph = k / n, d = 1 + z2 / n, c = (ph + z2 / (2 * n)) / d, m = z * Math.sqrt(ph * (1 - ph) / n + z2 / (4 * n * n)) / d; return [Math.max(0, c - m), Math.min(1, c + m)]; }
function num(x, d) { return x.toFixed(d).replace('.', ','); }
const COR_FINAL = { 'Favorável': '#1F7A4D', 'Parcial': '#4F6FAE', 'Desfavorável': '#8A8C90' };
// mesmas cores do status em todo o painel: trânsito = resultado final (COR_FINAL), arquivamento = fase Arquivado (COR_FASE)
const COR_ALERTA = { 'Trânsito favorável': [COR_FINAL['Favorável'],'#E3F1E9','#17603C'], 'Trânsito parcial': [COR_FINAL['Parcial'],'#E6EBF5','#2B4A85'], 'Arquivamento': [COR_FASE['Arquivado'],'#EFEAF5','#5B3F80'], 'Extinção sem mérito': ['#A63D6B','#F5E6EC','#7E2D51'] };
const ICONE_ALERTA = { 'Trânsito favorável': 'M5 12.5l4.5 4.5L19 7', 'Trânsito parcial': 'M5 12h14', 'Arquivamento': 'M4 7h16v13H4zM2 4h20v3H2zM10 11h4', 'Extinção sem mérito': 'M6 6l12 12M18 6L6 18' };
const ABAS = [['geral','Visão Geral','Visão Geral da Carteira','Volume, fase atual e distribuição dos processos acompanhados'],['resultado','Resultado','Resultado para o Réu','Êxito em 1º grau, manutenção ou reforma em 2º grau e resultado final'],['tempo','Tempo por Fase','Tempo Médio por Fase','Média de dias desde a distribuição até cada marco do processo'],['alertas','Alertas','Alertas','Eventos que pedem ação: trânsito em julgado, arquivamento e extinção sem mérito']];
function curta(u) { return u.replace('Unidade do Juizado Especial Cível e Criminal da Comarca de', 'Unid. JECC ·').replace('Unidade do Juizado Especial Cível da Comarca de', 'Unid. JEC ·').replace('Vara Cível da Comarca de', 'Vara Cível ·'); }
function pct(a, b) { return b ? (a / b * 100).toFixed(1).replace('.', ',') + '%' : '—'; }
function media(xs) { var v = xs.filter(function (x) { return x != null; }); return v.length ? Math.round(v.reduce(function (s, x) { return s + x; }, 0) / v.length) : null; }
function dias(x) { return x == null ? '—' : x + ' dias'; }
function br(iso) { var d = iso.split('-'); return d[2] + '/' + d[1] + '/' + d[0]; }
// Nível de detalhe da tabela em cada tela: o primeiro é o padrão da tela
const NIVEIS = { geral: ['processos', 'movs'], resultado: ['processos', 'decisoes'], tempo: ['processos', 'etapas'], alertas: ['alertas', 'movs', 'processos'] };
const NOME_NIVEL = { processos: ['Processos', 'processo', 'processos'], alertas: ['Alertas', 'alerta', 'alertas'], movs: ['Movimentações', 'movimentação', 'movimentações'], decisoes: ['Decisões', 'decisão', 'decisões'], etapas: ['Etapas', 'etapa', 'etapas'] };
const MARCOS_DECISAO = ['Sentença', 'Acórdão', 'Trânsito', 'Extinção da execução'];
function ehDecisao(m) { return MARCOS_DECISAO.indexOf(m.marco) >= 0 || (!!m.res && m.res !== 'Não Preenchido'); }

function kpiNum(t) {
  if (t == null || t === '—' || t === '') return null;
  var n = Number(String(t).replace(/\./g, '').replace(',', '.'));
  return isNaN(n) ? null : n;
}
// quantidade do nível pelo KPI do Qlik; sem KPI, a contagem local
function qtdNivel(K, nivel, local) {
  var v = { processos: K.qtdProcessos, alertas: K.qtdAlertas, movs: K.qtdMovimentacoes }[nivel];
  var n = kpiNum(v);
  return n == null ? local : n;
}
// avisa quando a tabela lista uma quantidade diferente do indicador
function difNivel(K, nivel, linhas, info) {
  if (info.erro || info.carregando || (nivel !== 'processos' && nivel !== 'alertas')) return '';
  var q = qtdNivel(K, nivel, linhas);
  if (q === linhas) return '';
  return 'O indicador do Qlik conta ' + q.toLocaleString('pt-BR') + ' ' + NOME_NIVEL[nivel][2] + '; a tabela lista ' + linhas.toLocaleString('pt-BR') + ' (registros sem processo identificado ficam de fora).';
}
function tipoAlerta(t) {
  if (COR_ALERTA[t]) return t;
  if (/desfavor/i.test(t)) return null;
  if (/favor/i.test(t)) return 'Trânsito favorável';
  if (/parcial/i.test(t)) return 'Trânsito parcial';
  if (/arquiv/i.test(t)) return 'Arquivamento';
  if (/extin/i.test(t)) return 'Extinção sem mérito';
  return null;
}
function corAlerta(t) { var k = tipoAlerta(t); return k ? COR_ALERTA[k] : ['#393738', '#EBEBEB', '#393738']; }
function iconeAlerta(t) { var k = tipoAlerta(t); return k ? ICONE_ALERTA[k] : 'M12 6v8M12 18h.01'; }
function diasK(v) { return v == null || v === '—' ? '—' : v + ' dias'; }

export class Component extends DCLogic {
  constructor(props) { super(props); this.state = { aba: 'geral', sel: {}, dimRes: 'unidade', dimTempo: 'comarca', modoFiltro: 'flutuante', filtrosAbertos: false, detFechado: true, detMin: false, copiado: false, ordCol: 0, ordAsc: true, agrupAlerta: 'processo', gruposFechados: {}, listaAberta: { status: true }, periodo: { de: '', ate: '' }, colCfg: {}, colPainel: false, nivelDet: {} }; }
  toggle(campo, valor) {
    this.setState(Object.assign({ detFechado: false, detMin: false, copiado: false }, this.mudaNivel(campo)));
    qlik.alternar(campo, valor);
  }
  limpar(campo) { qlik.limpar(campo); }
  mudaNivel(campo) {
    var n = { cat: 'movs', tipo: 'alertas' }[campo], aba = this.state.aba;
    if (!n || NIVEIS[aba].indexOf(n) < 0 || (this.state.nivelDet || {})[aba] === n) return {};
    var nd = Object.assign({}, this.state.nivelDet); nd[aba] = n;
    return { nivelDet: nd, ordCol: 0, ordAsc: false };
  }
  movimentacoes(tipo) { var self = this; return qlik.movimentacoes(tipo, function () { self.setState({}); }); }
  aplicarPeriodo(de, ate) { this.setState({ periodo: { de: de || '', ate: ate || '' }, detFechado: false, detMin: false, copiado: false }); qlik.periodo(de, ate); }
  passa() { return true; }
  barras(lista, chave, campo, valorFn) {
    var self = this, g = {};
    lista.forEach(function (x) { var k = chave(x); g[k] = (g[k] || 0) + (valorFn ? valorFn(x) : 1); });
    var itens = Object.keys(g).map(function (k) { return { label: k, n: g[k] }; }).sort(function (a, b) { return b.n - a.n; });
    var max = itens.length ? itens[0].n : 1;
    return itens.map(function (b) { return Object.assign(b, { w: (b.n / max * 100).toFixed(1) + '%', pick: function () { self.toggle(campo, b.label); } }); });
  }
  estatisticas(F, sel, s) {
    var self = this, n = F.length;
    var selCnj = sel.cnj || [];
    var pickCnj = function (p) { return function () { self.toggle('cnj', p.cnj); }; };
    var marcado = function (p) { return selCnj.indexOf(p.cnj) >= 0; };
    // D. Funil
    var etapas = [
      ['Distribuídos', function () { return true; }, null],
      ['Citação', function (p) { return p.dCit != null || p.dSen != null || p.dTra != null || p.dArq != null; }, 'dCit'],
      ['Sentença', function (p) { return p.dSen != null || p.dTra != null; }, 'dSen'],
      ['Trânsito em julgado', function (p) { return p.dTra != null; }, 'dTra'],
      ['Arquivamento', function (p) { return p.dArq != null; }, 'dArq']
    ];
    var tons = [[COR_DISTRIBUIDO, '#fff'], [COR_FASE['Citação'], '#fff'], [COR_FASE['Sentenciado'], '#fff'], [COR_TRANSITO, '#fff'], [COR_FASE['Arquivado'], '#fff']];
    var ant = n;
    var funil = etapas.map(function (e, i) {
      var q = F.filter(e[1]).length, md = e[2] ? mediana(F.map(function (p) { return p[e[2]]; })) : null;
      var r = { label: e[0], n: q, pct: n ? Math.round(q / n * 100) + '%' : '0%', w: n ? (q / n * 100).toFixed(1) + '%' : '0%', cor: tons[i][0], txt: tons[i][1],
        med: e[2] ? (md == null ? '—' : Math.round(md) + ' dias') : 'início', conv: i === 0 ? n + ' na seleção' : (ant ? Math.round(q / ant * 100) + '% da etapa anterior' : '—') };
      ant = q; return r;
    });
    // C. Intervalo de confiança (Wilson)
    var dimLbl = { unidade: 'unidade', comarca: 'comarca', vcjec: 'vcjec' };
    var campo = s.dimRes, comEx = F.filter(function (p) { return p.exito != null; });
    var grupos = [['Total', comEx, null]];
    comEx.forEach(function (p) { var v = campo === 'unidade' ? curta(p.unidade) : p[campo]; var g = grupos.filter(function (x) { return x[0] === v; })[0]; if (!g) { g = [v, [], p[campo]]; grupos.push(g); } g[1].push(p); });
    var ic = grupos.map(function (g, i) {
      var k = g[1].filter(function (p) { return p.exito === 1; }).length, t = g[1].length;
      if (!t) return { label: g[0], base: 'sem processos sentenciados', lo: '0%', larg: '0%', p: '0%', pTxt: '—', faixa: '', cor: '#8A8C90', bg: 'transparent', pick: function () {} };
      var w = wilson(k, t), cor = i === 0 ? '#1D4489' : '#4F6FAE', on = g[2] != null && (sel[campo] || []).indexOf(g[2]) >= 0;
      return { label: g[0], base: k + ' de ' + t + (t === 1 ? ' sentenciado' : ' sentenciados'), lo: (w[0] * 100).toFixed(1) + '%', larg: ((w[1] - w[0]) * 100).toFixed(1) + '%', p: (k / t * 100).toFixed(1) + '%',
        pTxt: Math.round(k / t * 100) + '%', faixa: Math.round(w[0] * 100) + '% a ' + Math.round(w[1] * 100) + '%', cor: cor, bg: on ? '#E6F7F2' : 'transparent',
        pick: g[2] == null ? function () {} : function () { self.toggle(campo, g[2]); } };
    });
    // E. Dispersão
    var pts = F.filter(function (p) { return p.dAnd != null; });
    var xMax = teto(Math.max.apply(null, pts.map(function (p) { return p.dAnd; }).concat([1])));
    var yMax = teto(Math.max.apply(null, pts.map(function (p) { return p.movs; }).concat([1])) * 1.1);
    var disp = { pontos: [], legenda: [], r: '—', forca: 'poucos dados', ritmo: '—', x1: 0, y1: 0, x2: 0, y2: 0, xMax: xMax, xMeio: xMax / 2, yMax: yMax, yMeio: yMax / 2 };
    disp.pontos = pts.map(function (p) { var on = marcado(p); return { x: (p.dAnd / xMax * 100).toFixed(1) + '%', y: (100 - p.movs / yMax * 100).toFixed(1) + '%', cor: COR_FASE[p.fase] || '#393738', raio: formaFase(p.fase)[0], clip: formaFase(p.fase)[1], borda: on ? '3px solid #062A22' : '2px solid #fff', dica: p.cnj + ' · ' + p.dAnd + ' dias · ' + p.movs + ' movimentações · ' + p.fase, pick: pickCnj(p) }; });
    var fasesV = []; pts.forEach(function (p) { if (fasesV.indexOf(p.fase) < 0) fasesV.push(p.fase); });
    disp.legenda = fasesV.map(function (f) { return { label: f, cor: COR_FASE[f] || '#393738', raio: formaFase(f)[0], clip: formaFase(f)[1], pick: function () { self.toggle('fase', f); } }; });
    if (pts.length >= 3) {
      var mx = pts.reduce(function (a, p) { return a + p.dAnd; }, 0) / pts.length, my = pts.reduce(function (a, p) { return a + p.movs; }, 0) / pts.length;
      var sxy = 0, sxx = 0, syy = 0; pts.forEach(function (p) { sxy += (p.dAnd - mx) * (p.movs - my); sxx += (p.dAnd - mx) * (p.dAnd - mx); syy += (p.movs - my) * (p.movs - my); });
      if (sxx > 0 && syy > 0) {
        var r = sxy / Math.sqrt(sxx * syy), b = sxy / sxx, a = my - b * mx, ar = Math.abs(r);
        disp.r = 'r = ' + num(r, 2); disp.forca = ar >= .7 ? 'forte' : ar >= .4 ? 'moderada' : 'fraca'; disp.ritmo = '≈ ' + num(b * 30, 1);
        var Y = function (x) { return Math.min(200, Math.max(0, 200 - (a + b * x) / yMax * 200)); };
        disp.x1 = 0; disp.y1 = Y(0).toFixed(1); disp.x2 = 300; disp.y2 = Y(xMax).toFixed(1);
      }
    }
    // A. Kaplan-Meier até a sentença
    var obs = F.map(function (p) { return p.dSen != null ? { t: p.dSen, e: 1, p: p } : { t: p.dArq != null ? p.dArq : p.dAnd, e: 0, p: p }; }).filter(function (o) { return o.t != null; }).sort(function (a, b) { return a.t - b.t || b.e - a.e; });
    var kmMax = teto(Math.max.apply(null, obs.map(function (o) { return o.t; }).concat([1])));
    var X = function (t) { return (t / kmMax * 300).toFixed(1); }, Yk = function (v) { return (200 - v * 200).toFixed(1); };
    var S = 1, risco = obs.length, d = 'M0 0', censuras = [], med = null;
    var tempos = []; obs.forEach(function (o) { if (tempos.indexOf(o.t) < 0) tempos.push(o.t); });
    tempos.forEach(function (t) {
      var aqui = obs.filter(function (o) { return o.t === t; }), ev = aqui.filter(function (o) { return o.e; }).length;
      if (ev && risco) { S = S * (1 - ev / risco); d += ' H' + X(t) + ' V' + Yk(S); if (med == null && S <= .5) med = t; }
      aqui.filter(function (o) { return !o.e; }).forEach(function (o) { censuras.push({ x: (o.t / kmMax * 100).toFixed(1) + '%', y: ((1 - S) * 100).toFixed(1) + '%', dica: o.p.cnj + ' · ' + o.t + ' dias sem sentença' }); });
      risco -= aqui.length;
    });
    d += ' H' + X(obs.length ? obs[obs.length - 1].t : 0);
    var evs = obs.filter(function (o) { return o.e; }).length;
    var km = { d: d, censuras: censuras, xMax: kmMax, xMeio: kmMax / 2, mediana: med == null ? 'não atingida' : med + ' dias',
      guia: med == null ? 'M0 0' : 'M0 100 H' + X(med) + ' V200', base: obs.length + (obs.length === 1 ? ' processo: ' : ' processos: ') + evs + (evs === 1 ? ' sentenciado e ' : ' sentenciados e ') + (obs.length - evs) + ' ainda em aberto.' };
    // B. Boxplot por dimensão de tempo
    var cTempo = s.dimTempo, todos = F.filter(function (p) { return p.dAnd != null; });
    var bMax = teto(Math.max.apply(null, todos.map(function (p) { return p.dAnd; }).concat([1])));
    var gruposB = [['Todos', todos, null]];
    todos.forEach(function (p) { var v = cTempo === 'unidade' ? curta(p.unidade) : p[cTempo]; var g = gruposB.filter(function (x) { return x[0] === v; })[0]; if (!g) { g = [v, [], p[cTempo]]; gruposB.push(g); } g[1].push(p); });
    var pc = function (v) { return (v / bMax * 100).toFixed(1) + '%'; };
    var boxes = gruposB.map(function (g) {
      var v = g[1].map(function (p) { return p.dAnd; }).sort(function (a, b) { return a - b; }), k = v.length, h = Math.floor(k / 2);
      var q1 = k > 1 ? mediana(v.slice(0, h)) : v[0], q3 = k > 1 ? mediana(v.slice(k - h)) : v[0], md = mediana(v), iqr = q3 - q1;
      var lim0 = q1 - 1.5 * iqr, lim1 = q3 + 1.5 * iqr, dentro = v.filter(function (x) { return x >= lim0 && x <= lim1; });
      var w0 = Math.min.apply(null, dentro), w1 = Math.max.apply(null, dentro), on = g[2] != null && (sel[cTempo] || []).indexOf(g[2]) >= 0;
      return { label: g[0], base: k + (k === 1 ? ' processo' : ' processos'), q1: pc(q1), iqr: pc(iqr), med: pc(md), medTxt: Math.round(md), wLo: pc(w0), wLarg: pc(w1 - w0),
        pick: g[2] == null ? function () {} : function () { self.toggle(cTempo, g[2]); },
        pontos: g[1].map(function (p) { var fora = p.dAnd < lim0 || p.dAnd > lim1, m = marcado(p);
          return { x: pc(p.dAnd), tam: fora ? '14px' : '9px', cor: fora ? '#fff' : (on ? '#00AD83' : '#1D4489'), borda: fora ? '2.5px solid #122C5C' : (m ? '2px solid #062A22' : '1.5px solid #fff'), dica: p.cnj + ' · ' + p.dAnd + ' dias' + (fora ? ' · fora do padrão' : ''), pick: pickCnj(p) }; }) };
    });
    return { funil: funil, ic: ic, disp: disp, km: km, boxes: boxes, boxXMax: bMax, boxXMeio: bMax / 2 };
  }
  renderVals() {
    var self = this, s = this.state, sel = qlik.selecoes(), K = qlik.dados.kpi;
    P = qlik.dados.processos; A = qlik.dados.alertas;
    var F = P.filter(function (p) { return self.passa(p); });
    var ids = F.map(function (p) { return p.i; });
    var FM = qlik.dados.categorias;
    var FA = A;
    var aba = ABAS.filter(function (a) { return a[0] === s.aba; })[0];
    var grupo = function (f, titulo, itens) {
      var ab = !!s.listaAberta[f], n = (sel[f] || []).length;
      return { campo: f, titulo: titulo, itens: itens, aberto: ab, abertoLista: ab, abertoPeriodo: false, seta: ab ? '▾' : '▸',
        resumo: n ? n + (n === 1 ? ' selecionado' : ' selecionados') : '',
        abrir: function () { var o = Object.assign({}, s.listaAberta); o[f] = !ab; self.setState({ listaAberta: o }); } };
    };
    var listas = qlik.LISTAS_VISIVEIS.map(function (c) {
      var f = c[0];
      return grupo(f, c[1], (qlik.dados.listas[f] || []).map(function (v) {
        var cls = v.estado === 'S' || v.estado === 'L' ? 'lb sel' : (v.estado === 'O' ? 'lb pos' : 'lb exc');
        return { label: f === 'unidade' ? curta(v.texto) : v.texto, cor: f === 'fase' ? (COR_FASE[v.texto] || '') : '', cls: cls, pick: function () { self.toggle(f, v.texto); } };
      }));
    });
    var pe = s.periodo, hoje = new Date();
    var isoD = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
    var antes = function (dias) { var d = new Date(hoje); d.setDate(d.getDate() - dias); return isoD(d); };
    var ano = hoje.getFullYear();
    var opcoesPer = [['Este ano', ano + '-01-01', isoD(hoje)], ['Ano anterior', (ano - 1) + '-01-01', (ano - 1) + '-12-31'], ['Últimos 12 meses', antes(365), isoD(hoje)], ['Últimos 90 dias', antes(90), isoD(hoje)], ['Últimos 30 dias', antes(30), isoD(hoje)]];
    var abPer = !!s.listaAberta.periodo;
    var txtPer = pe.de || pe.ate ? (pe.de ? br(pe.de) : 'início') + ' a ' + (pe.ate ? br(pe.ate) : 'hoje') : '';
    listas.splice(1, 0, { campo: 'periodo', titulo: 'Período', itens: [], aberto: abPer, abertoLista: false, abertoPeriodo: abPer, seta: abPer ? '▾' : '▸', resumo: txtPer,
      abrir: function () { var o = Object.assign({}, s.listaAberta); o.periodo = !abPer; self.setState({ listaAberta: o }); },
      de: pe.de, ate: pe.ate,
      mudaDe: function (e) { self.aplicarPeriodo(e.target.value, pe.ate); },
      mudaAte: function (e) { self.aplicarPeriodo(pe.de, e.target.value); },
      opcoes: opcoesPer.map(function (o) { return { label: o[0], cls: pe.de === o[1] && pe.ate === o[2] ? 'op on' : 'op', pick: function () { self.aplicarPeriodo(o[1], o[2]); } }; })
        .concat(pe.de || pe.ate ? [{ label: 'Limpar período', cls: 'op', pick: function () { self.aplicarPeriodo('', ''); } }] : []) });
    var chips = Object.keys(sel).map(function (f) { return { label: (ROTULO[f] || f) + ': ' + sel[f].map(function (v) { return f === 'unidade' ? curta(v) : v; }).join(', '), clear: function () { self.limpar(f); } }; });
    if (txtPer) chips.unshift({ label: 'Período: ' + txtPer, clear: function () { self.aplicarPeriodo('', ''); } });
    var sent = F.filter(function (p) { return p.exito === 0 || p.exito === 1; });
    var trans = F.filter(function (p) { return p.dTra != null && COR_FINAL[p.final]; });
    var fav = trans.filter(function (p) { return p.final === 'Favorável'; }).length;
    var ac = 0, partes = [];
    var legenda = ['Favorável', 'Parcial', 'Desfavorável'].map(function (k) {
      var n = trans.filter(function (p) { return p.final === k; }).length;
      if (trans.length && n) { var fim = ac + n / trans.length * 100; partes.push(COR_FINAL[k] + ' ' + ac.toFixed(1) + '% ' + fim.toFixed(1) + '%'); ac = fim; }
      return { label: k, n: n, cor: COR_FINAL[k], w: trans.length ? (n / trans.length * 100).toFixed(1) + '%' : '0%', pctTxt: pct(n, trans.length), pick: function () { self.toggle('final', k); } };
    });
    var dimLbl = { unidade: 'Unidade', comarca: 'Comarca', vcjec: 'VC / JEC' };
    function opts(atual, chave) { return ['unidade', 'comarca', 'vcjec'].map(function (d) { return { label: dimLbl[d], cls: d === atual ? 'seg on' : 'seg', pick: function () { var o = {}; o[chave] = d; self.setState(o); } }; }); }
    var gr = {};
    sent.forEach(function (p) { var k = p[s.dimRes] == null ? NP : p[s.dimRes]; gr[k] = gr[k] || { n: 0, e: 0 }; gr[k].n++; gr[k].e += p.exito; });
    var exitoPor = Object.keys(gr).map(function (k) { var r = gr[k].e / gr[k].n; return { label: s.dimRes === 'unidade' ? curta(k) : k, r: r, w: (r * 100).toFixed(1) + '%', txt: pct(gr[k].e, gr[k].n), pick: function () { self.toggle(s.dimRes, k); } }; }).sort(function (a, b) { return b.r - a.r; });
    var seg = {};
    F.forEach(function (p) { var k = [p.vcjec, p.comarca, p.acao].join('|'); seg[k] = seg[k] || []; seg[k].push(p); });
    var segmentos = Object.keys(seg).map(function (k) {
      var ps = seg[k], se = ps.filter(function (p) { return p.exito === 0 || p.exito === 1; }), tr = ps.filter(function (p) { return p.dTra != null && COR_FINAL[p.final]; });
      return { vcjec: ps[0].vcjec, comarca: ps[0].comarca, acao: ps[0].acao, n: ps.length, sent: se.length, exito: pct(se.filter(function (p) { return p.exito === 1; }).length, se.length), fav: pct(tr.filter(function (p) { return p.final === 'Favorável'; }).length, tr.length), pick: function () { self.toggle('comarca', ps[0].comarca); } };
    }).sort(function (a, b) { return b.n - a.n; });
    var ativos = F.filter(function (p) { return p.ativo === 1; });
    var mCit = media(F.map(function (p) { return p.dCit; })), mSen = media(F.map(function (p) { return p.dSen; })), mTra = media(F.map(function (p) { return p.dTra; })), mArq = media(F.map(function (p) { return p.dArq; })), mAnd = media(ativos.map(function (p) { return p.dAnd; }));
    var tg = {};
    F.forEach(function (p) { var k = p[s.dimTempo] == null ? NP : p[s.dimTempo]; tg[k] = tg[k] || []; tg[k].push(p); });
    var maxT = 1;
    var tempoGrupos = Object.keys(tg).map(function (k) {
      var ps = tg[k];
      var vals = [['dCit', COR_FASE['Citação']], ['dSen', COR_FASE['Sentenciado']], ['dTra', COR_TRANSITO], ['dArq', COR_FASE['Arquivado']]].map(function (c) { var m = media(ps.map(function (p) { return p[c[0]]; })); if (m != null && m > maxT) maxT = m; return [m, c[1]]; });
      return { k: k, label: s.dimTempo === 'unidade' ? curta(k) : k, vals: vals, pick: function () { self.toggle(s.dimTempo, k); } };
    });
    tempoGrupos.forEach(function (g) { g.barras = g.vals.filter(function (v) { return v[0] != null; }).map(function (v) { return { w: (v[0] / maxT * 100).toFixed(1) + '%', cor: v[1] || (self.props.marca || '#1D4489'), txt: v[0] + ' d' }; }); });
    var anos = this.barras(F, function (p) { return p.ano; }, 'ano').sort(function (a, b) { return a.label < b.label ? -1 : 1; });
    var anoSemData = anos.filter(function (a) { return a.label === NP; })[0] || null;
    anos = anos.filter(function (a) { return a.label !== NP; });
    var maxAno = Math.max.apply(null, anos.map(function (a) { return a.n; }).concat([1]));
    anos.forEach(function (a) { a.h = Math.round(a.n / maxAno * 150) + 'px'; });
    var cats = this.barras(FM, function (m) { return m.cat; }, 'cat', function (m) { return m.n; });
    var unid = {}; P.forEach(function (p) { unid[p.i] = curta(p.unidade); });
    var porTipo = function (t) { return FA.filter(function (a) { return a.tipo === t; }).length; };
    var sn = function (v) { return v == null ? '—' : v; };
    var tx = function (v) { return v == null || v === '' || v === NP ? '—' : v; };
    var dt = function (v) { return v ? br(v) : '—'; };
    // Todos os campos do processo que o cliente pode ligar no botão Colunas (fora nomes de advogados/partes)
    var CATALOGO = [
      ['CNJ', 'left', function (p) { return p.cnj; }],
      ['Processo no cliente', 'left', function (p) { return tx(p.pc); }],
      ['Status no cliente', 'left', function (p) { return tx(p.status); }],
      ['Situação no cliente', 'left', function (p) { return tx(p.xStatusCli); }],
      ['Ativo no cliente', 'left', function (p) { return tx(p.xAtivoCli); }],
      ['Fase atual', 'left', function (p) { return p.fase; }],
      ['Fase no cliente', 'left', function (p) { return tx(p.xFaseCli); }],
      ['Grau atual', 'left', function (p) { return tx(p.grau); }],
      ['Tribunal', 'left', function (p) { return tx(p.xTribunal); }],
      ['Sistema', 'left', function (p) { return tx(p.xSistema); }],
      ['UF', 'left', function (p) { return tx(p.xUf); }],
      ['Comarca', 'left', function (p) { return p.comarca; }],
      ['Foro', 'left', function (p) { return tx(p.xForo); }],
      ['VC / JEC', 'left', function (p) { return p.vcjec; }],
      ['Sigla do órgão', 'left', function (p) { return tx(p.xSigla); }],
      ['Unidade judiciária', 'left', function (p) { return curta(p.unidade); }],
      ['Classe', 'left', function (p) { return tx(p.classe); }],
      ['Assunto', 'left', function (p) { return tx(p.assunto); }],
      ['Assunto da causa', 'left', function (p) { return tx(p.xAssCausa); }],
      ['Assunto unificado', 'left', function (p) { return tx(p.xAssUnif); }],
      ['Tipo de ação', 'left', function (p) { return tx(p.acao); }],
      ['Carteira', 'left', function (p) { return tx(p.carteira); }],
      ['Carteira padrão', 'left', function (p) { return tx(p.xCartPad); }],
      ['Produto da carteira', 'left', function (p) { return tx(p.xProduto); }],
      ['Escritório', 'left', function (p) { return tx(p.xEscritorio); }],
      ['Base de origem', 'left', function (p) { return tx(p.xBaseOrig); }],
      ['Fraude', 'left', function (p) { return tx(p.xFraude); }],
      ['Tipo de golpe', 'left', function (p) { return tx(p.xGolpe); }],
      ['Tipo Itaucred', 'left', function (p) { return tx(p.xItaucred); }],
      ['Tipo imobiliário', 'left', function (p) { return tx(p.xImob); }],
      ['Agressor', 'left', function (p) { return tx(p.xAgressor); }],
      ['Nível do agressor', 'left', function (p) { return tx(p.xNivelAgr); }],
      ['Motivo de encerramento', 'left', function (p) { return tx(p.xMotivoEnc); }],
      ['Entrada no cliente', 'left', function (p) { return tx(p.xDtEnt); }],
      ['Distribuição', 'left', function (p) { return dt(p.dist); }],
      ['Citação', 'left', function (p) { return tx(p.xDtCit); }],
      ['Contestação', 'left', function (p) { return tx(p.xDtCont); }],
      ['Primeira audiência', 'left', function (p) { return tx(p.xDtAud); }],
      ['Sentença', 'left', function (p) { return tx(p.xDtSen); }],
      ['Acórdão', 'left', function (p) { return tx(p.xDtAco); }],
      ['Trânsito em julgado', 'left', function (p) { return p.dtTra ? br(p.dtTra) : (p.dTra != null ? 'Sim' : 'Não'); }],
      ['Cumprimento de sentença', 'left', function (p) { return tx(p.xDtCump); }],
      ['Arquivamento', 'left', function (p) { return tx(p.xDtArq); }],
      ['Reativação', 'left', function (p) { return tx(p.xDtReat); }],
      ['Encerramento no cliente', 'left', function (p) { return tx(p.xDtEnc); }],
      ['Reabertura no cliente', 'left', function (p) { return tx(p.xDtReab); }],
      ['Primeira movim.', 'left', function (p) { return tx(p.xDtPrim); }],
      ['Última movim.', 'left', function (p) { return dt(p.ultMov); }],
      ['Movim.', 'right', function (p) { return p.movs; }],
      ['Resultado 1º grau', 'left', function (p) { return tx(p.res1); }],
      ['Êxito 1º grau', 'left', function (p) { return p.exito === 1 ? 'Sim' : (p.exito === 0 ? 'Não' : '—'); }],
      ['Resultado 2º grau', 'left', function (p) { return tx(p.res2); }],
      ['Reversão 2º grau', 'left', function (p) { return tx(p.xReversao); }],
      ['Resultado final', 'left', function (p) { return p.final || '—'; }],
      ['Até citação', 'right', function (p) { return sn(p.dCit); }],
      ['Até sentença', 'right', function (p) { return sn(p.dSen); }],
      ['Sentença até acórdão', 'right', function (p) { return tx(p.xDiasAco); }],
      ['Até trânsito', 'right', function (p) { return sn(p.dTra); }],
      ['Até arquiv.', 'right', function (p) { return sn(p.dArq); }],
      ['Em andamento', 'right', function (p) { return p.ativo === 1 ? p.dAnd : '—'; }],
      ['Na base do cliente', 'left', function (p) { return tx(p.xNaBase); }],
      ['Monitorado', 'left', function (p) { return tx(p.xMonit); }],
      ['Encontrado na Maxima', 'left', function (p) { return tx(p.xEncMax); }],
      ['Arquivado na Maxima', 'left', function (p) { return tx(p.xArqMax); }],
      ['Arquivado', 'left', function (p) { return tx(p.xArqProc); }],
      ['Teve suspensão', 'left', function (p) { return tx(p.xSusp); }]
    ];
    var colsPorAba = {
      geral: [['CNJ','left'],['Processo no cliente','left'],['VC / JEC','left'],['Comarca','left'],['Unidade judiciária','left'],['Classe','left'],['Assunto','left'],['Carteira','left'],['Fase atual','left'],['Distribuição','left'],['Última movim.','left'],['Movim.','right']],
      resultado: [['CNJ','left'],['Processo no cliente','left'],['Comarca','left'],['Unidade judiciária','left'],['Fase atual','left'],['Resultado 1º grau','left'],['Êxito 1º grau','left'],['Resultado 2º grau','left'],['Resultado final','left'],['Trânsito em julgado','left']],
      tempo: [['CNJ','left'],['Comarca','left'],['Fase atual','left'],['Distribuição','left'],['Até citação','right'],['Até sentença','right'],['Até trânsito','right'],['Até arquiv.','right'],['Em andamento','right'],['Última movim.','left']],
      alertas: [['CNJ','left'],['Processo no cliente','left'],['Comarca','left'],['Unidade judiciária','left'],['Fase atual','left'],['Alertas','right'],['Tipos de alerta','left'],['Último alerta','left']]
    };
    var linhaPorAba = function (p) {
      var al = FA.filter(function (a) { return a.p === p.i; });
      var ult = al.map(function (a) { return a.iso; }).sort().pop();
      if (s.aba === 'geral') return [p.cnj, tx(p.pc), p.vcjec, p.comarca, curta(p.unidade), tx(p.classe), tx(p.assunto), tx(p.carteira), p.fase, dt(p.dist), dt(p.ultMov), p.movs];
      if (s.aba === 'resultado') return [p.cnj, tx(p.pc), p.comarca, curta(p.unidade), p.fase, tx(p.res1), p.exito === 1 ? 'Sim' : (p.exito === 0 ? 'Não' : '—'), tx(p.res2), p.final || '—', p.dtTra ? br(p.dtTra) : (p.dTra != null ? 'Sim' : 'Não')];
      if (s.aba === 'tempo') return [p.cnj, p.comarca, p.fase, dt(p.dist), sn(p.dCit), sn(p.dSen), sn(p.dTra), sn(p.dArq), p.ativo === 1 ? p.dAnd : '—', dt(p.ultMov)];
      return [p.cnj, tx(p.pc), p.comarca, curta(p.unidade), p.fase, al.length, al.map(function (a) { return a.tipo; }).filter(function (t, i, arr) { return arr.indexOf(t) === i; }).join(', ') || '—', ult ? br(ult) : '—'];
    };
    var baseDet = s.aba === 'alertas' ? F.filter(function (p) { return FA.some(function (a) { return a.p === p.i; }); }) : F;
    var niveis = NIVEIS[s.aba], nivel = (s.nivelDet || {})[s.aba];
    if (niveis.indexOf(nivel) < 0) nivel = niveis[0];
    var chaveCfg = s.aba + ':' + nivel, infoNivel = { carregando: false, total: 0 };
    var porRotulo = function (rot) { return CATALOGO.filter(function (c) { return c[0] === rot; })[0]; };
    // colunas de processo usadas nos outros níveis: [rótulo, alinhamento, função(registro, processo)]
    var doProc = function (rot) { var c = porRotulo(rot); return [c[0], c[1], function (r, p) { return c[2](p); }]; };
    var dataBr = function (v) { return v ? br(v) : '—'; };
    var regs, padrao, extras;
    if (nivel === 'processos') {
      padrao = colsPorAba[s.aba];
      var rotPadrao = padrao.map(function (c) { return c[0]; });
      extras = CATALOGO.filter(function (c) { return rotPadrao.indexOf(c[0]) < 0; });
      regs = baseDet.map(function (p) { return { p: p, v: linhaPorAba(p).concat(extras.map(function (c) { var v = c[2](p); return v == null || v === '' ? '—' : v; })) }; });
    } else {
      var proprias, fonte;
      if (nivel === 'alertas') {
        proprias = [['Data do alerta', 'left', function (r) { return dataBr(r.iso); }, 1], ['Tipo de alerta', 'left', function (r) { return r.tipo; }, 1], ['Recente', 'left', function (r) { return tx(r.rec); }, 1],
          ['Movimentação', 'left', function (r) { return r.mov; }, 1], ['Detectado em', 'left', function (r) { return dataBr(r.det); }, 0], ['Primeiro do tipo no processo', 'left', function (r) { return tx(r.prim); }, 0]];
        fonte = FA.map(function (a) { return { r: a, p: P[a.p] }; });
      } else if (nivel === 'etapas') {
        proprias = [['Etapa', 'left', function (r) { return r.etapa; }, 1], ['Data', 'left', function (r) { return r.data; }, 1],
          ['Dias desde a distribuição', 'right', function (r) { return sn(r.dias); }, 1], ['Dias desde a etapa anterior', 'right', function (r) { return sn(r.passo); }, 1]];
        fonte = [];
        F.forEach(function (p) {
          var ant = 0;
          [['Distribuição', dataBr(p.dist), 0], ['Citação', tx(p.xDtCit), p.dCit], ['Sentença', tx(p.xDtSen), p.dSen], ['Trânsito em julgado', dataBr(p.dtTra), p.dTra], ['Arquivamento', tx(p.xDtArq), p.dArq]].forEach(function (e, k) {
            if (k > 0 && e[2] == null && e[1] === '—') return;
            fonte.push({ p: p, r: { etapa: e[0], data: e[1], dias: e[2], passo: k === 0 || e[2] == null ? null : e[2] - ant } });
            if (e[2] != null) ant = e[2];
          });
        });
      } else {
        var mv = this.movimentacoes(nivel, F, sel);
        infoNivel = mv;
        var dec = nivel === 'decisoes';
        proprias = [['Data', 'left', function (r) { return dataBr(r.iso); }, 1], ['Categoria', 'left', function (r) { return tx(r.cat); }, dec ? 0 : 1],
          ['Marco do processo', 'left', function (r) { return tx(r.marco); }, dec ? 1 : 0], ['Tipo de movimentação', 'left', function (r) { return tx(r.tipo); }, 1],
          ['Resultado da movimentação', 'left', function (r) { return tx(r.res); }, dec ? 1 : 0], ['Descrição', 'left', function (r) { return tx(r.desc); }, 1],
          ['Grau', 'left', function (r) { return tx(r.grau); }, 1], ['Polaridade para o réu', 'left', function (r) { return tx(r.pol); }, 1],
          ['Gerou alerta', 'left', function (r) { return tx(r.alerta); }, dec ? 0 : 1], ['Sistema', 'left', function (r) { return tx(r.sist); }, 0],
          ['Sequência', 'right', function (r) { return sn(r.seq); }, 0]];
        fonte = mv.linhas.map(function (r) { return { r: r, p: P[r.p] }; });
      }
      // processo: CNJ sempre; os demais conforme o nível
      var procPadrao = { alertas: ['CNJ', 'Processo no cliente', 'Comarca', 'Unidade judiciária', 'Fase atual'], etapas: ['CNJ', 'Processo no cliente', 'Fase atual', 'Comarca'], movs: ['CNJ'], decisoes: ['CNJ', 'Processo no cliente'] }[nivel];
      var frente = nivel === 'alertas' ? 2 : 1;
      var cols = proprias.slice(0, frente).concat(procPadrao.map(function (r) { return doProc(r).concat([1]); })).concat(proprias.slice(frente));
      if (nivel === 'etapas') cols = procPadrao.slice(0, 2).map(function (r) { return doProc(r).concat([1]); }).concat(proprias).concat(procPadrao.slice(2).map(function (r) { return doProc(r).concat([1]); }));
      var usados = cols.map(function (c) { return c[0]; });
      cols = cols.concat(CATALOGO.filter(function (c) { return usados.indexOf(c[0]) < 0 && c[0] !== 'Movim.'; }).map(function (c) { return doProc(c[0]).concat([0]); }));
      padrao = cols.filter(function (c) { return c[3]; });
      extras = cols.filter(function (c) { return !c[3]; });
      var todasCols = padrao.concat(extras);
      regs = fonte.filter(function (x) { return x.p; }).map(function (x) { return { p: x.p, v: todasCols.map(function (c) { var v = c[2](x.r, x.p); return v == null || v === '' ? '—' : v; }) }; });
    }
    var det = { cols: padrao.map(function (c) { return [c[0], c[1]]; }).concat(extras.map(function (c) { return [c[0], c[1]]; })) };
    var cfg = s.colCfg[chaveCfg] || {}, nCols = det.cols.length;
    var ocultasPadrao = {}; extras.forEach(function (c, k) { ocultasPadrao[padrao.length + k] = true; });
    var ordem = cfg.ordem && cfg.ordem.length === nCols ? cfg.ordem : det.cols.map(function (c, i) { return i; });
    var ocultas = cfg.ocultas || ocultasPadrao;
    var vis = ordem.filter(function (i) { return !ocultas[i]; });
    var salvarCol = function (o, h) { var todas = Object.assign({}, s.colCfg); todas[chaveCfg] = { ordem: o, ocultas: h }; self.setState({ colCfg: todas }); };
    var mover = function (pos, d) { var o = ordem.slice(), x = o[pos]; o[pos] = o[pos + d]; o[pos + d] = x; salvarCol(o, ocultas); };
    var colLista = ordem.map(function (i, pos) {
      var on = !ocultas[i], ultima = on && vis.length === 1;
      return { label: det.cols[i][0], bx: on ? 'bx on' : 'bx', marca: on ? '✓' : '', on: on ? 'true' : 'false',
        alternar: function () { if (ultima) return; var h = Object.assign({}, ocultas); if (on) h[i] = true; else delete h[i]; salvarCol(ordem, h); },
        clsSobe: pos === 0 ? 'mv off' : 'mv', clsDesce: pos === nCols - 1 ? 'mv off' : 'mv',
        sobe: function () { if (pos > 0) mover(pos, -1); }, desce: function () { if (pos < nCols - 1) mover(pos, 1); } };
    });
    var oc = s.ordCol < det.cols.length ? s.ordCol : 0;
    var cnjSel = sel.cnj || [];
    var brutas = regs;
    brutas.sort(function (a, b) {
      var x = a.v[oc], y = b.v[oc];
      if (typeof x === 'string' && /^\d{2}\/\d{2}\/\d{4}$/.test(x)) x = x.split('/').reverse().join('');
      if (typeof y === 'string' && /^\d{2}\/\d{2}\/\d{4}$/.test(y)) y = y.split('/').reverse().join('');
      if (x === '—') return 1; if (y === '—') return -1;
      var r = (typeof x === 'number' && typeof y === 'number') ? x - y : String(x).localeCompare(String(y), 'pt-BR');
      return s.ordAsc ? r : -r;
    });
    det.linhas = brutas.map(function (b) { return { bg: cnjSel.indexOf(b.p.cnj) >= 0 ? '#E6F7F2' : '#fff', pick: function () { self.toggle('cnj', b.p.cnj); }, cel: vis.map(function (i) { var t = b.v[i]; return { t: t, cor: det.cols[i][0] === 'Fase atual' ? (COR_FASE[t] || '') : '', al: det.cols[i][1], ws: i === 0 ? 'nowrap' : 'normal' }; }) }; });
    var est = this.estatisticas(F, sel, s);
    return {
      marca: this.props.marca ?? '#1D4489',
      funil: est.funil, icLinhas: est.ic, disp: est.disp, km: est.km, boxes: est.boxes, boxXMax: est.boxXMax, boxXMeio: est.boxXMeio,
      botaoDetalhe: s.detFechado, detQtd: qtdNivel(K, nivel, brutas.length).toLocaleString('pt-BR'),
      abrirDetalhe: function () { self.setState({ detFechado: false, detMin: false }); },
      mostrarDetalhe: !s.detFechado,
      detAberto: !s.detMin,
      rotuloMin: s.detMin ? 'Expandir' : 'Minimizar',
      minimizarDetalhe: function () { self.setState({ detMin: !s.detMin }); },
      fecharDetalhe: function () { self.setState({ detFechado: true }); },
      detLargura: s.detMin ? '420px' : 'min(860px, 62vw)',
      detAltura: s.detMin ? 'auto' : '100vh',
      rotuloCopiar: s.copiado ? 'Copiado ✓' : 'Copiar',
      exportar: function () {
        var csv = '\ufeff' + [vis.map(function (i) { return det.cols[i][0]; })].concat(brutas.map(function (b) { return vis.map(function (i) { return b.v[i]; }); })).map(function (l) { return l.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        a.download = 'detalhes_' + s.aba + '_' + nivel + '.csv';
        document.body.appendChild(a); a.click(); a.remove();
      },
      copiar: function () {
        var tsv = [vis.map(function (i) { return det.cols[i][0]; })].concat(brutas.map(function (b) { return vis.map(function (i) { return b.v[i]; }); })).map(function (l) { return l.join('\t'); }).join('\n');
        navigator.clipboard.writeText(tsv).then(function () { self.setState({ copiado: true }); });
      },
      detTitulo: 'Detalhes · ' + (infoNivel.carregando ? 'carregando ' + NOME_NIVEL[nivel][2] + '…' : brutas.length.toLocaleString('pt-BR') + ' ' + NOME_NIVEL[nivel][brutas.length === 1 ? 1 : 2]),
      detSub: chips.length ? 'Seleção: ' + chips.map(function (c) { return c.label; }).join(' · ') : 'Nenhuma seleção (carteira completa)',
      niveisDet: niveis.map(function (n) { return { label: NOME_NIVEL[n][0], cls: n === nivel ? 'seg on' : 'seg', pick: function () { if (n === nivel) return; var nd = Object.assign({}, s.nivelDet); nd[s.aba] = n; self.setState({ nivelDet: nd, ordCol: 0, ordAsc: n === 'processos' || n === 'etapas', colPainel: false }); } }; }),
      avisoNivel: difNivel(K, nivel, brutas.length, infoNivel) || (infoNivel.erro ? infoNivel.erro : (infoNivel.carregando ? 'Buscando no Qlik…' : (infoNivel.total > brutas.length && nivel !== 'processos' && nivel !== 'alertas' && nivel !== 'etapas' ? 'Mostrando ' + brutas.length.toLocaleString('pt-BR') + ' de ' + infoNivel.total.toLocaleString('pt-BR') + ' · use os filtros para ver o restante' : ''))),
      detCols: vis.map(function (i) { var c = det.cols[i]; return { i: i, label: c[0], al: c[1], seta: oc === i ? (s.ordAsc ? ' ▲' : ' ▼') : '',
        pick: function () { if (self._semClique) return; self.setState({ ordCol: i, ordAsc: oc === i ? !s.ordAsc : true }); },
        // arrastar o título muda a posição da coluna; sem redesenhar durante o arrasto
        pegar: function (e) {
          if (e.button !== 0) return;
          var th = e.currentTarget, x0 = e.clientX, y0 = e.clientY, ativo = false, alvo = null;
          var marcar = function (t) { if (alvo && alvo !== t) alvo.style.boxShadow = ''; alvo = t; if (!t) return; var j = +t.getAttribute('data-col'); t.style.boxShadow = j === i ? '' : (ordem.indexOf(i) < ordem.indexOf(j) ? 'inset -3px 0 0 #00AD83' : 'inset 3px 0 0 #00AD83'); };
          var mover = function (ev) {
            if (!ativo && Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 6) return;
            if (!ativo) { ativo = true; th.style.opacity = '.45'; document.body.style.cursor = 'grabbing'; }
            var el = document.elementFromPoint(ev.clientX, ev.clientY);
            marcar(el && el.closest ? el.closest('th[data-col]') : null);
          };
          var soltar = function () {
            document.removeEventListener('pointermove', mover); document.removeEventListener('pointerup', soltar);
            document.body.style.cursor = ''; th.style.opacity = '';
            var t = alvo; marcar(null);
            if (!ativo) return;
            self._semClique = true; setTimeout(function () { self._semClique = false; }, 0);
            if (!t) return;
            var j = +t.getAttribute('data-col'); if (j === i) return;
            var dir = ordem.indexOf(i) < ordem.indexOf(j) ? 1 : 0, o = ordem.filter(function (x) { return x !== i; });
            o.splice(o.indexOf(j) + dir, 0, i); salvarCol(o, ocultas);
          };
          document.addEventListener('pointermove', mover); document.addEventListener('pointerup', soltar);
        } }; }),
      colPainel: s.colPainel, colLista: colLista, colResumo: vis.length + ' de ' + nCols + ' campos na tabela', rotuloColunas: vis.length < nCols ? 'Colunas (' + vis.length + ' de ' + nCols + ')' : 'Colunas',
      abrirColunas: function () { self.setState({ colPainel: !s.colPainel }); },
      restaurarColunas: function () { var todas = Object.assign({}, s.colCfg); delete todas[chaveCfg]; self.setState({ colCfg: todas }); },
      detLinhas: det.linhas,
      botaoFiltros: s.modoFiltro === 'flutuante',
      filtroFixo: s.modoFiltro === 'fixo',
      filtroFlutuante: s.modoFiltro === 'flutuante' && s.filtrosAbertos,
      rotuloFiltros: chips.length ? 'Filtros (' + chips.length + ')' : 'Filtros',
      abrirFiltros: function () { self.setState({ filtrosAbertos: !s.filtrosAbertos }); },
      fecharFiltros: function () { self.setState({ filtrosAbertos: false }); },
      fixarFiltros: function () { self.setState({ modoFiltro: 'fixo', filtrosAbertos: false }); },
      soltarFiltros: function () { self.setState({ modoFiltro: 'flutuante', filtrosAbertos: true }); },
      titulo: aba[2], subtitulo: aba[3],
      tabs: ABAS.map(function (a) { return { label: a[1], cls: a[0] === s.aba ? 'nav on' : 'nav', pick: function () { self.setState({ aba: a[0] }); } }; }),
      abaGeral: s.aba === 'geral', abaResultado: s.aba === 'resultado', abaTempo: s.aba === 'tempo', abaAlertas: s.aba === 'alertas',
      temSel: chips.length > 0, semSel: chips.length === 0, chips: chips, limparTudo: function () { self.setState({ periodo: { de: '', ate: '' } }); qlik.limparTudo(); },
      listas: listas,
      kpisGeral: [
        { l: 'Processos', v: K.qtdProcessos, s: 'na seleção' },
        { l: 'Ativos no cliente', v: K.qtdAtivos, s: 'em andamento no cliente' },
        { l: 'Arquivados', v: K.qtdArquivados, s: 'arquivamento definitivo' },
        { l: 'Movimentações', v: K.qtdMovimentacoes, s: 'capturadas pela Maxima' },
        { l: 'Alertas', v: K.qtdAlertas, s: (K.qtdAlertasRecentes || 0) + ' recentes' }
      ],
      fases: (function () {
        // ordem do fluxo processual (a de COR_FASE); fases fora dela vão ao fim
        var ordemF = Object.keys(COR_FASE), tot = F.length || 1;
        return self.barras(F, function (p) { return p.fase; }, 'fase').sort(function (a, b) {
          var ia = ordemF.indexOf(a.label), ib = ordemF.indexOf(b.label);
          return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || b.n - a.n;
        }).map(function (b) { var pc = b.n / tot * 100; b.cor = COR_FASE[b.label] || '#8A8C90'; b.pct = pct(b.n, tot); b.pctCurto = pc >= 8 ? Math.round(pc) + '%' : ''; return b; });
      })(),
      fasesOrdem: Object.keys(COR_FASE).join(' → '),
      fasesResumo: 'Composição da carteira por fase: ' + this.barras(F, function (p) { return p.fase; }, 'fase').map(function (b) { return b.label + ' ' + pct(b.n, F.length); }).join(', '),
      anos: anos,
      anoSemData: anoSemData,
      kpisRes: [
        { l: 'Êxito em 1º grau', v: K.percExito1G, s: K.qtdExito1G + ' de ' + K.qtdSentenciados + ' sentenciados' },
        { l: 'Manutenção em 2º grau', v: K.percManutencao2G, s: K.qtdJulgados2G + ' julgados em 2º grau' },
        { l: 'Reforma em 2º grau', v: K.percReforma2G, s: K.qtdJulgados2G + ' julgados em 2º grau' },
        { l: 'Resultado final favorável', v: K.percFavoravel, s: K.qtdTransitados + ' transitados' }
      ],
      pizza: trans.length ? 'conic-gradient(' + partes.join(', ') + ')' : '#F1F1F4',
      medidor: (function () {
        var f = trans.length ? fav / trans.length : 0, ang = Math.PI * f;
        var x = (100 - 80 * Math.cos(ang)).toFixed(2), y = (100 - 80 * Math.sin(ang)).toFixed(2);
        return { d: f > 0 ? 'M20 100 A80 80 0 0 1 ' + x + ' ' + y : 'M20 100', pct: trans.length ? pct(fav, trans.length) : '—', base: fav + ' de ' + trans.length + ' transitados' };
      })(),
      transitados: trans.length, legenda: legenda,
      dimResLabel: dimLbl[s.dimRes].toLowerCase(), dimResOpts: opts(s.dimRes, 'dimRes'), exitoPor: exitoPor,
      segmentos: segmentos,
      kpisTempo: [
        { l: 'Até a citação', v: diasK(K.diasCitacao), s: 'desde a distribuição' },
        { l: 'Até a sentença', v: diasK(K.diasSentenca), s: 'desde a distribuição' },
        { l: 'Sentença → acórdão', v: diasK(K.diasSentencaAcordao), s: 'da sentença ao acórdão' },
        { l: 'Até o trânsito', v: diasK(K.diasTransito), s: 'desde a distribuição' },
        { l: 'Até o arquivamento', v: diasK(K.diasArquivamento), s: 'desde a distribuição' },
        { l: 'Em andamento', v: diasK(K.diasAndamento), s: 'idade média dos ativos' }
      ],
      dimTempoLabel: dimLbl[s.dimTempo].toLowerCase(), dimTempoOpts: opts(s.dimTempo, 'dimTempo'), tempoGrupos: tempoGrupos,
      kpisAlertas: [
        { l: 'Alertas', v: K.qtdAlertas, s: (K.qtdAlertasRecentes || 0) + ' recentes' },
        { l: 'Trânsito favorável', v: K.alertasTransitoFav, s: 'trânsito a favor do réu' },
        { l: 'Arquivamento', v: K.alertasArquivamento, s: 'arquivados definitivamente' },
        { l: 'Extinção sem mérito', v: K.alertasExtincao, s: 'sem resolução do mérito' }
      ],
      atualizado: K.atualizado || '—',
      totalAlertas: qtdNivel(K, 'alertas', FA.length),
      procsAlertas: FA.map(function (a) { return a.p; }).filter(function (p, i, arr) { return arr.indexOf(p) === i; }).length,
      alertasTipo: this.barras(FA, function (a) { return a.tipo; }, 'tipo').map(function (b) {
        var c = corAlerta(b.label), doTipo = FA.filter(function (a) { return a.tipo === b.label; });
        var np = doTipo.map(function (a) { return a.p; }).filter(function (p, i, arr) { return arr.indexOf(p) === i; }).length;
        var ult = doTipo.map(function (a) { return a.iso; }).sort().pop();
        var marcado = (sel.tipo || []).indexOf(b.label) >= 0;
        b.cor = c[0]; b.claro = c[1]; b.escuro = c[2];
        b.pct = (b.n / (qtdNivel(K, 'alertas', FA.length) || 1) * 100).toFixed(1) + '%'; b.pctTxt = Math.round(b.n / (qtdNivel(K, 'alertas', FA.length) || 1) * 100) + '%';
        b.detalhe = np + (np === 1 ? ' processo' : ' processos') + ' · último em ' + br(ult);
        b.borda = marcado ? '#00AD83' : '#E3E3E6'; b.fundo = marcado ? '#E6F7F2' : '#fff';
        b.icone = iconeAlerta(b.label);
        return b;
      }),
      categorias: cats,
      agrupOpts: [['processo','Processo'],['tipo','Tipo'],['unidade','Unidade'],['nenhum','Nenhum']].map(function (o) { return { label: o[1], cls: o[0] === s.agrupAlerta ? 'seg on' : 'seg', pick: function () { self.setState({ agrupAlerta: o[0], gruposFechados: {} }); } }; }),
      linhasAlerta: (function () {
        var itens = FA.slice().sort(function (a, b) { return a.iso < b.iso ? 1 : -1; }).map(function (a) { var c = corAlerta(a.tipo); return { item: true, cab: false, data: br(a.iso), tipo: a.tipo, cnj: P[a.p].cnj, unidade: unid[a.p], mov: a.mov, bg: c[1], fg: c[2], pick: function () { self.toggle('cnj', P[a.p].cnj); } }; });
        var g = s.agrupAlerta;
        if (g === 'nenhum') return itens;
        var chave = function (r) { return g === 'processo' ? r.cnj : g === 'tipo' ? r.tipo : r.unidade; };
        var ordem = [], grupos = {};
        itens.forEach(function (r) { var k = chave(r); if (!grupos[k]) { grupos[k] = []; ordem.push(k); } grupos[k].push(r); });
        var linhas = [];
        ordem.forEach(function (k) {
          var rs = grupos[k], fechado = !!s.gruposFechados[k];
          var titulo = g === 'processo' ? k + ' · ' + rs[0].unidade : k;
          linhas.push({ cab: true, item: false, seta: fechado ? '▸' : '▾', titulo: titulo, qt: rs.length + (rs.length === 1 ? ' alerta' : ' alertas') + ' · último em ' + rs[0].data, pick: function () { var f = Object.assign({}, s.gruposFechados); if (f[k]) delete f[k]; else f[k] = true; self.setState({ gruposFechados: f }); } });
          if (!fechado) linhas = linhas.concat(rs);
        });
        return linhas;
      })()
    };
  }
}
