// Camada de dados: conecta no app "RMS - POC" e entrega ao painel
// os KPIs (variáveis da 3.Carga), a tabela por processo, os alertas,
// as movimentações por categoria e o estado das listas de seleção.

import { setDefaultHostConfig } from 'https://cdn.jsdelivr.net/npm/@qlik/api@2.34.0/auth.js';
import { openAppSession } from 'https://cdn.jsdelivr.net/npm/@qlik/api@2.34.0/qix.js';
import { CONFIG } from './config.js';

const NP = 'Não preenchido';
const CNJ_VALIDO = /^\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}$/;
// Por valor de lista: quantos CNJs válidos o têm, ignorando seleções ({1}).
// Esconde das listas os valores que só existem nas linhas padrão do modelo.
const EXPR_REAL = 'Count({1<CNJ={"???????-??.????.?.??.????"}>} DISTINCT CNJ)';
const EXPR_REAL_TIPO = "Count({1<CNJ={\"???????-??.????.?.??.????\"}, [Tipo de Alerta]-={'Não Preenchido','Inconsistente','Não se Aplica'}>} DISTINCT CNJ)";

// Campo do painel -> campo (ou expressão) no Qlik
export const CAMPOS_QLIK = {
  status: 'Status do Processo no Cliente',
  classe: 'Classe',
  assunto: 'Assunto',
  carteira: 'Carteira',
  vcjec: 'Tipo de Órgão',
  comarca: 'Comarca',
  unidade: 'Unidade Judiciária',
  grau: 'Grau Atual',
  acao: 'Tipo de Ação',
  fase: 'Fase Atual',
  ano: '=Year([Data de Distribuição])',
  final: 'Resultado Final para o Réu',
  tipo: 'Tipo de Alerta',
  cat: 'Categoria da Movimentação',
  cnj: 'CNJ'
};

// Listas exibidas no painel de filtros, na ordem do mockup
export const LISTAS_VISIVEIS = [
  ['status', 'Status'],
  ['fase', 'Fase Atual'],
  ['final', 'Resultado Final'],
  ['vcjec', 'VC / JEC'],
  ['comarca', 'Comarca'],
  ['unidade', 'Unidade Judiciária'],
  ['grau', 'Grau'],
  ['classe', 'Classe'],
  ['assunto', 'Assunto'],
  ['carteira', 'Carteira'],
  ['acao', 'Tipo de Ação']
];

// KPIs: as próprias variáveis do app
const KPIS = [
  ['qtdProcessos', '$(vQtdProcessos)'],
  ['qtdAtivos', '$(vQtdProcessosAtivosCliente)'],
  ['qtdArquivados', '$(vQtdProcessosArquivados)'],
  ['qtdMovimentacoes', '$(vQtdMovimentacoes)'],
  ['qtdAlertas', '$(vQtdAlertas)'],
  ['qtdAlertasRecentes', '$(vQtdAlertasRecentes)'],
  ['qtdSentenciados', '$(vQtdProcessosSentenciados)'],
  ['qtdExito1G', '$(vQtdExito1G)'],
  ['percExito1G', '$(vPercentualExito1G)'],
  ['qtdJulgados2G', '$(vQtdProcessosJulgados2G)'],
  ['percManutencao2G', '$(vPercentualManutencao2G)'],
  ['percReforma2G', '$(vPercentualReforma2G)'],
  ['qtdTransitados', '$(vQtdTransitados)'],
  ['percFavoravel', '$(vPercentualResultadoFavoravel)'],
  ['diasCitacao', '$(vMediaDiasCitacao)'],
  ['diasSentenca', '$(vMediaDiasSentenca)'],
  ['diasSentencaAcordao', '$(vMediaDiasSentencaAcordao)'],
  ['diasTransito', '$(vMediaDiasTransito)'],
  ['diasArquivamento', '$(vMediaDiasArquivamento)'],
  ['diasAndamento', '$(vMediaDiasEmAndamento)'],
  ['alertasTransitoFav', '$(vQtdAlertasTransitoFavoravel)'],
  ['alertasArquivamento', '$(vQtdAlertasArquivamento)'],
  ['alertasExtincao', '$(vQtdAlertasExtincaoSemMerito)'],
  ['atualizado', "=Date(ReloadTime(), 'DD/MM/YYYY')"]
];

// Uma linha por processo (CNJ)
const COLUNAS_PROCESSO = [
  ['vcjec', 'Only([Tipo de Órgão])', 't'],
  ['comarca', 'Only([Comarca])', 't'],
  ['unidade', 'Only([Unidade Judiciária])', 't'],
  ['grau', 'Only([Grau Atual])', 't'],
  ['acao', 'Only([Tipo de Ação])', 't'],
  ['fase', 'Only([Fase Atual])', 't'],
  ['ano', 'Only(Year([Data de Distribuição]))', 't'],
  ['ativo', "If(Only([Processo Ativo no Cliente]) = 'Sim', 1, 0)", 'n'],
  ['arq', "If(Only([Processo Arquivado]) = 'Sim', 1, 0)", 'n'],
  ['exito', 'Only([Tipo Êxito 1º Grau])', 'n'],
  ['final', 'Only([Resultado Final para o Réu])', 't'],
  ['dCit', 'Only([Quantidade Dias até Citação])', 'n'],
  ['dSen', 'Only([Quantidade Dias até Sentença])', 'n'],
  ['dTra', 'Only([Quantidade Dias até Trânsito])', 'n'],
  ['dArq', 'Only([Quantidade Dias até Arquivamento])', 'n'],
  ['dAnd', 'Only([Quantidade Dias em Andamento])', 'n'],
  ['movs', 'Only([Quantidade de Movimentações do Processo])', 'n'],
  ['pc', 'Only([Processo no Cliente])', 't'],
  ['classe', 'Only([Classe])', 't'],
  ['assunto', 'Only([Assunto])', 't'],
  ['carteira', 'Only([Carteira])', 't'],
  ['dist', 'Only([Data de Distribuição])', 'd'],
  ['ultMov', 'Only([Data da Última Movimentação])', 'd'],
  ['res1', 'Only([Resultado 1º Grau])', 't'],
  ['res2', 'Only([Resultado 2º Grau])', 't'],
  ['dtTra', 'Only([Data do Trânsito em Julgado])', 'd'],
  // Demais campos do processo, oferecidos no botão Colunas da tabela de detalhes.
  // Fora de propósito: nomes de advogados/partes (Advogado da Parte Contrária, Modelo do Agressor).
  ['xStatusCli', 'Only([Status no Cliente])', 't'],
  ['xFaseCli', 'Only([Fase no Cliente])', 't'],
  ['xTribunal', 'Only([Tribunal])', 't'],
  ['xSistema', 'Only([Sistema])', 't'],
  ['xUf', 'Only([UF])', 't'],
  ['xForo', 'Only([Foro])', 't'],
  ['xSigla', 'Only([Sigla Tipo de Órgão])', 't'],
  ['xEscritorio', 'Only([Escritório])', 't'],
  ['xProduto', 'Only([Produto da Carteira])', 't'],
  ['xCartPad', 'Only([Carteira Padrão])', 't'],
  ['xAssCausa', 'Only([Assunto da Causa])', 't'],
  ['xAssUnif', 'Only([Assunto Unificado])', 't'],
  ['xFraude', 'Only([Fraude])', 't'],
  ['xGolpe', 'Only([Tipo de Golpe])', 't'],
  ['xItaucred', 'Only([Tipo Itaucred])', 't'],
  ['xImob', 'Only([Tipo Imobiliário])', 't'],
  ['xAgressor', 'Only([Agressor])', 't'],
  ['xNivelAgr', 'Only([Nível do Agressor])', 't'],
  ['xMotivoEnc', 'Only([Motivo de Encerramento no Cliente])', 't'],
  ['xBaseOrig', 'Only([Base de Origem])', 't'],
  ['xReversao', 'Only([Reversão 2º Grau])', 't'],
  ['xDiasAco', 'Only([Quantidade Dias da Sentença até Acórdão])', 't'],
  ['xNaBase', 'Only([Processo na Base do Cliente])', 't'],
  ['xMonit', 'Only([Processo Monitorado])', 't'],
  ['xEncMax', 'Only([Processo Encontrado na Maxima])', 't'],
  ['xArqMax', 'Only([Arquivado na Maxima])', 't'],
  ['xArqProc', 'Only([Processo Arquivado])', 't'],
  ['xSusp', 'Only([Processo Teve Suspensão])', 't'],
  ['xAtivoCli', 'Only([Processo Ativo no Cliente])', 't'],
  ['xDtEnt', "Only(Date(Floor([Data de Entrada no Cliente]), 'DD/MM/YYYY'))", 't'],
  ['xDtEnc', "Only(Date(Floor([Data de Encerramento no Cliente]), 'DD/MM/YYYY'))", 't'],
  ['xDtReab', "Only(Date(Floor([Data de Reabertura no Cliente]), 'DD/MM/YYYY'))", 't'],
  ['xDtCit', "Only(Date(Floor([Data de Citação]), 'DD/MM/YYYY'))", 't'],
  ['xDtCont', "Only(Date(Floor([Data de Contestação]), 'DD/MM/YYYY'))", 't'],
  ['xDtAud', "Only(Date(Floor([Data da Primeira Audiência]), 'DD/MM/YYYY'))", 't'],
  ['xDtSen', "Only(Date(Floor([Data de Sentença]), 'DD/MM/YYYY'))", 't'],
  ['xDtAco', "Only(Date(Floor([Data de Acórdão]), 'DD/MM/YYYY'))", 't'],
  ['xDtArq', "Only(Date(Floor([Data de Arquivamento]), 'DD/MM/YYYY'))", 't'],
  ['xDtReat', "Only(Date(Floor([Data de Reativação]), 'DD/MM/YYYY'))", 't'],
  ['xDtCump', "Only(Date(Floor([Data do Cumprimento de Sentença]), 'DD/MM/YYYY'))", 't'],
  ['xDtPrim', "Only(Date(Floor([Data da Primeira Movimentação]), 'DD/MM/YYYY'))", 't']
];

const COLUNAS_ALERTA = [
  ['cnj', 'Only([CNJ])', 't'],
  ['data', 'Only([Data do Alerta])', 'n'],
  ['tipo', 'Only([Tipo de Alerta])', 't'],
  ['mov', 'Only([Descrição da Movimentação])', 't'],
  ['det', 'Only([Data de Detecção do Alerta])', 'n'],
  ['rec', 'Only([Alerta Recente])', 't'],
  ['prim', 'Only([Primeiro Alerta do Tipo no Processo])', 't']
];

// Movimentações (nível "Movimentações" e "Decisões" da tabela de detalhes).
// Fora de propósito: Descrição Original da Movimentação (pode ter nomes de partes).
const COLUNAS_MOV = [
  ['cnj', 'Only([CNJ])', 't'],
  ['data', 'Only([Data da Movimentação])', 'n'],
  ['cat', 'Only([Categoria da Movimentação])', 't'],
  ['tipo', 'Only([Tipo de Movimentação])', 't'],
  ['desc', 'Only([Descrição da Movimentação])', 't'],
  ['grau', 'Only([Grau da Movimentação])', 't'],
  ['sist', 'Only([Sistema da Movimentação])', 't'],
  ['pol', 'Only([Polaridade para o Réu])', 't'],
  ['alerta', 'Only([Alerta da Movimentação])', 't'],
  ['marco', 'Only([Marco do Processo])', 't'],
  ['res', 'Only([Resultado da Movimentação])', 't'],
  ['seq', 'Only([Sequência da Movimentação])', 'n']
];
// Decisões: sentença, acórdão, trânsito e extinção, ou movimentação com resultado
const SET_DECISOES = "{<[Marco do Processo]={'Sentença','Acórdão','Trânsito','Extinção da execução'}>+<[Resultado da Movimentação]-={'Não Preenchido'}>}";
const DIM_NIVEL = { movs: '_MOVIMENTACAO', decisoes: '=Aggr(Only(' + SET_DECISOES + ' _MOVIMENTACAO), _MOVIMENTACAO)' };
const LIMITE_LINHAS = 5000;

export const dados = {
  pronto: false,
  kpi: {},
  processos: [],
  alertas: [],
  categorias: [],
  listas: {}
};

let doc = null;
const objetos = { listas: {} };
let aoMudar = function () {};
let atualizando = null;
let deNovo = false;
let indiceCnj = {};
const niveis = {};   // 'movs' | 'decisoes' -> { obj, estado: { linhas, total, carregando, erro } }

function numero(c) {
  return c && typeof c.qNum === 'number' && !isNaN(c.qNum) ? c.qNum : null;
}

function texto(c) {
  if (!c || c.qIsNull || c.qText == null || c.qText === '-' || c.qText === '') return null;
  return c.qText;
}

function iso(serial) {
  if (serial == null) return null;
  const d = new Date(Date.UTC(1899, 11, 30) + Math.round(serial) * 864e5);
  return d.toISOString().slice(0, 10);
}

function cuboDeMedidas(tipo, dimensao, colunas) {
  return {
    qInfo: { qType: tipo },
    qHyperCubeDef: {
      qDimensions: [{ qDef: { qFieldDefs: [dimensao] }, qNullSuppression: true }],
      qMeasures: colunas.map(function (c) { return { qDef: { qDef: c[1] } }; }),
      qInitialDataFetch: [],
      qSuppressZero: false,
      qSuppressMissing: false
    }
  };
}

async function todasAsLinhas(obj, largura) {
  const layout = await obj.getLayout();
  const total = layout.qHyperCube.qSize.qcy;
  const porPagina = Math.max(1, Math.floor(10000 / largura));
  const pedidos = [];
  for (let topo = 0; topo < total; topo += porPagina) {
    pedidos.push(obj.getHyperCubeData('/qHyperCubeDef', [
      { qTop: topo, qLeft: 0, qWidth: largura, qHeight: Math.min(porPagina, total - topo) }
    ]));
  }
  const paginas = await Promise.all(pedidos);
  const linhas = [];
  paginas.forEach(function (pg) { pg[0].qMatrix.forEach(function (l) { linhas.push(l); }); });
  return linhas;
}

async function criarObjetos() {
  const defs = {
    kpi: {
      qInfo: { qType: 'rms-kpis' },
      qHyperCubeDef: {
        qDimensions: [],
        qMeasures: KPIS.map(function (k) { return { qDef: { qDef: k[1] } }; }),
        qInitialDataFetch: [{ qTop: 0, qLeft: 0, qWidth: KPIS.length, qHeight: 1 }]
      }
    },
    processos: cuboDeMedidas('rms-processos', 'CNJ', COLUNAS_PROCESSO),
    alertas: cuboDeMedidas('rms-alertas', '_ALERTA', COLUNAS_ALERTA),
    categorias: {
      qInfo: { qType: 'rms-categorias' },
      qHyperCubeDef: {
        qDimensions: [{ qDef: { qFieldDefs: ['Categoria da Movimentação'] }, qNullSuppression: true }],
        qMeasures: [{ qDef: { qDef: '$(vQtdMovimentacoes)' } }],
        qSuppressZero: true,
        qInitialDataFetch: [{ qTop: 0, qLeft: 0, qWidth: 2, qHeight: 500 }]
      }
    }
  };
  const campos = Object.keys(CAMPOS_QLIK);
  const nomes = Object.keys(defs);
  const criados = await Promise.all(
    nomes.map(function (n) { return doc.createSessionObject(defs[n]); }).concat(campos.map(function (campo) {
      return doc.createSessionObject({
        qInfo: { qType: 'rms-lista' },
        qListObjectDef: {
          qDef: {
            qFieldDefs: [CAMPOS_QLIK[campo]],
            qSortCriterias: [{ qSortByState: 0, qSortByNumeric: 1, qSortByAscii: 1 }]
          },
          qShowAlternatives: true,
          qExpressions: [{ qExpr: campo === 'tipo' ? EXPR_REAL_TIPO : EXPR_REAL }],
          qInitialDataFetch: [{ qTop: 0, qLeft: 0, qWidth: 2, qHeight: 5000 }]
        }
      });
    }))
  );
  nomes.forEach(function (n, i) { objetos[n] = criados[i]; });
  campos.forEach(function (campo, i) { objetos.listas[campo] = criados[nomes.length + i]; });
}

async function ler() {
  // Pede tudo ao Qlik de uma vez: cada pedido é uma ida e volta pela rede
  const camposLista = Object.keys(objetos.listas);
  const respostas = await Promise.all([
    objetos.kpi.getLayout(),
    todasAsLinhas(objetos.processos, COLUNAS_PROCESSO.length + 1),
    todasAsLinhas(objetos.alertas, COLUNAS_ALERTA.length + 1),
    objetos.categorias.getLayout()
  ].concat(camposLista.map(function (campo) { return objetos.listas[campo].getLayout(); })));
  const kpiLayout = respostas[0];
  const linhaKpi = (kpiLayout.qHyperCube.qDataPages[0] || { qMatrix: [[]] }).qMatrix[0] || [];
  const kpi = {};
  KPIS.forEach(function (k, i) {
    const c = linhaKpi[i];
    kpi[k[0]] = c && c.qText != null && c.qText !== '-' ? c.qText : '—';
  });

  // Só CNJs reais: o modelo traz linhas padrão "Não Preenchido" e "Inconsistente"
  const linhasProc = respostas[1]
    .filter(function (l) { return CNJ_VALIDO.test(l[0].qText || ''); });
  const processos = linhasProc.map(function (l, i) {
    const p = { i: i, cnj: l[0].qText };
    COLUNAS_PROCESSO.forEach(function (c, j) {
      const cel = l[j + 1];
      p[c[0]] = c[2] === 'n' ? numero(cel) : (c[2] === 'd' ? iso(numero(cel)) : texto(cel));
    });
    ['vcjec', 'comarca', 'unidade', 'grau', 'acao', 'fase', 'ano'].forEach(function (k) { if (p[k] == null) p[k] = NP; });
    if (p.exito !== 0 && p.exito !== 1) p.exito = null;
    if (p.ativo !== 1) p.ativo = 0;
    if (p.arq !== 1) p.arq = 0;
    if (p.movs == null) p.movs = 0;
    return p;
  });
  const indice = {};
  processos.forEach(function (p) { indice[p.cnj] = p.i; });
  indiceCnj = indice;

  const linhasAl = respostas[2];
  const alertas = [];
  linhasAl.forEach(function (l) {
    const cnj = texto(l[1]);
    if (cnj == null || indice[cnj] == null) return;
    alertas.push({ p: indice[cnj], iso: iso(numero(l[2])) || '1900-01-01', tipo: texto(l[3]) || 'Outro', mov: texto(l[4]) || '—', det: iso(numero(l[5])), rec: texto(l[6]), prim: texto(l[7]) });
  });

  const catLayout = respostas[3];
  const categorias = ((catLayout.qHyperCube.qDataPages[0] || {}).qMatrix || []).map(function (l) {
    return { cat: l[0].qText, n: numero(l[1]) || 0 };
  });

  const listas = {};
  camposLista.forEach(function (campo, n) {
    const lay = respostas[4 + n];
    const pagina = lay.qListObject.qDataPages[0] || { qMatrix: [] };
    listas[campo] = pagina.qMatrix
      .map(function (l) { return { texto: l[0].qText, elem: l[0].qElemNumber, estado: l[0].qState, real: l[1] ? numero(l[1]) : null }; })
      .filter(function (v) {
        if (v.texto == null) return false;
        return v.estado === 'S' || campo === 'cat' || v.real == null || v.real > 0;
      });
  });

  Object.assign(dados, { pronto: true, kpi: kpi, processos: processos, alertas: alertas, categorias: categorias, listas: listas });
}

async function atualizar() {
  if (atualizando) { deNovo = true; return atualizando; }
  atualizando = (async function () {
    do {
      deNovo = false;
      await ler();
      await Promise.all(Object.keys(niveis).filter(function (t) { return niveis[t].obj; }).map(lerNivel));
    } while (deNovo);
  })();
  try {
    await atualizando;
    aoMudar(null);
  } catch (e) {
    aoMudar(e);
  } finally {
    atualizando = null;
  }
}

export async function iniciar(callback) {
  aoMudar = callback;
  setDefaultHostConfig({
    host: CONFIG.host,
    authType: 'Oauth2',
    clientId: CONFIG.clientId,
    redirectUri: CONFIG.redirectUri,
    accessTokenStorage: 'session',
    scope: 'user_default'
  });
  const sessao = openAppSession({ appId: CONFIG.appId });
  doc = await sessao.getDoc();
  await criarObjetos();
  await atualizar();
}

// Níveis "Movimentações" e "Decisões": criados só quando abertos; depois seguem as seleções

async function lerNivel(tipo) {
  const n = niveis[tipo];
  const layout = await n.obj.getLayout();
  const total = layout.qHyperCube.qSize.qcy;
  const largura = COLUNAS_MOV.length + 1;
  const porPagina = Math.max(1, Math.floor(10000 / largura));
  const ate = Math.min(total, LIMITE_LINHAS);
  const pedidos = [];
  for (let topo = 0; topo < ate; topo += porPagina) {
    pedidos.push(n.obj.getHyperCubeData('/qHyperCubeDef', [{ qTop: topo, qLeft: 0, qWidth: largura, qHeight: Math.min(porPagina, ate - topo) }]));
  }
  const paginas = await Promise.all(pedidos);
  const linhas = [];
  paginas.forEach(function (pg) {
    pg[0].qMatrix.forEach(function (l) {
      const r = {};
      COLUNAS_MOV.forEach(function (c, j) { const cel = l[j + 1]; r[c[0]] = c[2] === 'n' ? numero(cel) : texto(cel); });
      r.p = indiceCnj[r.cnj];
      if (r.p == null) return;
      r.iso = iso(r.data);
      linhas.push(r);
    });
  });
  n.estado = { linhas: linhas, total: total, carregando: false };
}

export function movimentacoes(tipo, aoCarregar) {
  if (!doc || !DIM_NIVEL[tipo]) return { linhas: [], total: 0, carregando: true };
  if (!niveis[tipo]) {
    niveis[tipo] = { obj: null, estado: { linhas: [], total: 0, carregando: true } };
    (async function () {
      try {
        niveis[tipo].obj = await doc.createSessionObject(cuboDeMedidas('rms-' + tipo, DIM_NIVEL[tipo], COLUNAS_MOV));
        await lerNivel(tipo);
      } catch (e) {
        console.error(e);
        niveis[tipo].estado = { linhas: [], total: 0, carregando: false, erro: 'Não foi possível buscar no Qlik: ' + (e && e.message ? e.message : e) };
      }
      aoCarregar();
    })();
  }
  return niveis[tipo].estado;
}

// Seleções

export function selecoes() {
  const sel = {};
  Object.keys(dados.listas).forEach(function (campo) {
    const s = dados.listas[campo].filter(function (v) { return v.estado === 'S'; }).map(function (v) { return v.texto; });
    if (s.length) sel[campo] = s;
  });
  return sel;
}

export async function alternar(campo, valor) {
  const obj = objetos.listas[campo];
  const item = (dados.listas[campo] || []).filter(function (v) { return v.texto === String(valor); })[0];
  if (!obj || !item) return;
  await obj.selectListObjectValues('/qListObjectDef', [item.elem], true);
  await atualizar();
}

export async function limpar(campo) {
  const obj = objetos.listas[campo];
  if (!obj) return;
  await obj.clearSelections('/qListObjectDef');
  await atualizar();
}

export async function limparTudo() {
  if (!doc) return;
  await doc.clearAll(false);
  await atualizar();
}

// Período: intervalo no calendário do app ([Data Geral], ligado a cada
// indicador pela Data Bridge). de/ate em AAAA-MM-DD; vazios limpam.
const CAMPO_CALENDARIO = 'Data Geral';
function dataBr(isoTxt) { const d = isoTxt.split('-'); return d[2] + '/' + d[1] + '/' + d[0]; }

export async function periodo(de, ate) {
  if (!doc) return;
  const campo = await doc.getField(CAMPO_CALENDARIO);
  if (!de && !ate) {
    await campo.clear();
  } else {
    await campo.select((de ? '>=' + dataBr(de) : '') + (ate ? '<=' + dataBr(ate) : ''), false, 0);
  }
  await atualizar();
}
