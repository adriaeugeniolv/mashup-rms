"""Gera index.html e painel.js do mashup a partir do mockup (mockup/Main.dc.html).

Uso (na pasta mashup):  python build.py

O visual e a lógica dos gráficos vêm do mockup. Este script troca:
- os dados fixos (P, M, A) pelos dados do Qlik (qlik.js);
- os KPIs pelas variáveis da 3.Carga;
- a seleção local pelas seleções do Qlik.
"""
import json
import os
import re
import time

AQUI = os.path.dirname(os.path.abspath(__file__))
ORIGEM = os.path.join(AQUI, '..', 'mockup', 'Main.dc.html')

src = open(ORIGEM, encoding='utf-8').read()


def trocar(texto, antigo, novo, vezes=1):
    n = texto.count(antigo)
    if n != vezes:
        raise SystemExit('Trecho esperado %dx, achado %dx: %r' % (vezes, n, antigo[:80]))
    return texto.replace(antigo, novo)


def trocar_re(texto, padrao, novo):
    resultado, n = re.subn(padrao, lambda m: novo, texto, count=1, flags=re.S)
    if n != 1:
        raise SystemExit('Padrão não encontrado: %r' % padrao[:80])
    return resultado


# --- Partes do mockup ---------------------------------------------------------
helmet = re.search(r'<helmet>(.*?)</helmet>', src, re.S).group(1)
corpo = re.search(r'</helmet>(.*?)</x-dc>', src, re.S).group(1)
script = re.search(r'<script type="text/x-dc"[^>]*>(.*?)</script>', src, re.S).group(1)

# --- Template ------------------------------------------------------------------
corpo = re.sub(r'<sc-(for|if)\b', r'<template data-sc="\1"', corpo)
corpo = re.sub(r'</sc-(for|if)>', '</template>', corpo)
corpo = trocar(corpo, '/_blob/9d2f2f82f042d77c9dd7d10e1f3b6313', 'img/rms-logo-branco.svg')
corpo = trocar(corpo, '/_blob/d47c603a5babe5a7ffeef38b1a663e12', 'img/lawvision-branca.png')
corpo = trocar(corpo, 'Atualizado em 15/12/2026', 'Atualizado em {{atualizado}}')

index = '''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Painel Contencioso RMS</title>
%s
<style>
#status{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(247,247,247,.92);font-family:"Open Sans",system-ui,sans-serif;color:#393738}
#status[hidden]{display:none}
#status .caixa{max-width:520px;padding:24px 28px;background:#fff;border:1px solid #E3E3E6;border-radius:6px;box-shadow:0 12px 32px rgba(20,30,60,.12);font-size:14px;line-height:1.6}
#status b{display:block;font-family:Lora,Georgia,serif;font-size:19px;color:#1D4489;margin-bottom:6px}
</style>
</head>
<body>
<div id="app"></div>
<div id="status" role="status"><div class="caixa"><b>Conectando ao Qlik…</b><span id="status-msg">Abrindo o app RMS - POC.</span></div></div>
<template id="modelo">%s</template>
__SCRIPTS__
</body>
</html>
''' % (helmet.strip(), corpo)

# Versão no endereço de cada arquivo: a cada build o navegador busca tudo de novo,
# mesmo que tenha guardado uma cópia antiga. O importmap faz o mesmo com os imports
# entre módulos (todos apontam para o mesmo endereço, então qlik.js continua único).
versao = time.strftime('%Y%m%d%H%M%S')
modulos = ['app.js', 'painel.js', 'qlik.js', 'dc-runtime.js', 'config.js']
mapa = {'imports': {'./' + m: './' + m + '?v=' + versao for m in modulos}}
index = index.replace('__SCRIPTS__',
    '<script type="importmap">' + json.dumps(mapa) + '</script>\n'
    '<script type="module" src="./app.js?v=' + versao + '"></script>')

# --- Lógica --------------------------------------------------------------------
js = script

js = trocar_re(js, r"const P = \[.*?P\.forEach\(function \(p, i\) \{ p\.i = i; \}\);",
               "let P = [];\nlet A = [];")

js = trocar(js, 'class Component extends DCLogic {', 'export class Component extends DCLogic {')

# movimentações e decisões: buscadas no Qlik só quando o nível é aberto
js = trocar_re(js, r"  movimentacoes\(tipo, F, sel\) \{.*?\n  \}\n",
               "  movimentacoes(tipo) { var self = this; return qlik.movimentacoes(tipo, function () { self.setState({}); }); }\n")

js = trocar_re(js, r"  toggle\(campo, valor\) \{.*?\n  \}\n  limpar\(campo\) \{[^\n]*\n",
               "  toggle(campo, valor) {\n"
               "    this.setState(Object.assign({ detFechado: false, detMin: false, copiado: false }, this.mudaNivel(campo)));\n"
               "    qlik.alternar(campo, valor);\n"
               "  }\n"
               "  limpar(campo) { qlik.limpar(campo); }\n")

js = trocar_re(js, r"  passa\(p, ignorar\) \{.*?\n  \}\n(?=  barras)",
               "  passa() { return true; }\n")

js = trocar(js, "var self = this, s = this.state, sel = s.sel;",
            "var self = this, s = this.state, sel = qlik.selecoes(), K = qlik.dados.kpi;\n"
            "    P = qlik.dados.processos; A = qlik.dados.alertas;")

js = trocar(js, "var FM = M.filter(function (m) { return ids.indexOf(m.p) >= 0 && (!sel.cat || sel.cat.indexOf(m.cat) >= 0); });",
            "var FM = qlik.dados.categorias;")
js = trocar(js, "var FA = A.filter(function (a) { return ids.indexOf(a.p) >= 0 && (!sel.tipo || sel.tipo.indexOf(a.tipo) >= 0); });",
            "var FA = A;")

js = trocar_re(js, r"    var listas = CAMPOS\.map\(function \(c\) \{.*?\n    \}\);\n",
               "    var listas = qlik.LISTAS_VISIVEIS.map(function (c) {\n"
               "      var f = c[0];\n"
               "      return grupo(f, c[1], (qlik.dados.listas[f] || []).map(function (v) {\n"
               "        var cls = v.estado === 'S' || v.estado === 'L' ? 'lb sel' : (v.estado === 'O' ? 'lb pos' : 'lb exc');\n"
               "        return { label: f === 'unidade' ? curta(v.texto) : v.texto, cor: f === 'fase' ? (COR_FASE[v.texto] || '') : '', cls: cls, pick: function () { self.toggle(f, v.texto); } };\n"
               "      }));\n"
               "    });\n")

js = trocar(js, "limparTudo: function () { self.setState({ sel: {}, periodo: { de: '', ate: '' } }); },",
            "limparTudo: function () { self.setState({ periodo: { de: '', ate: '' } }); qlik.limparTudo(); },")

# período: seleciona o intervalo no calendário do app ([Data Geral])
js = trocar(js, "  aplicarPeriodo(de, ate) { this.setState({ periodo: { de: de || '', ate: ate || '' }, detFechado: false, detMin: false, copiado: false }); }\n",
            "  aplicarPeriodo(de, ate) { this.setState({ periodo: { de: de || '', ate: ate || '' }, detFechado: false, detMin: false, copiado: false }); qlik.periodo(de, ate); }\n")

js = trocar_re(js, r"      kpisGeral: \[.*?\n      \],\n",
               "      kpisGeral: [\n"
               "        { l: 'Processos', v: K.qtdProcessos, s: 'na seleção' },\n"
               "        { l: 'Ativos no cliente', v: K.qtdAtivos, s: 'em andamento no cliente' },\n"
               "        { l: 'Arquivados', v: K.qtdArquivados, s: 'arquivamento definitivo' },\n"
               "        { l: 'Movimentações', v: K.qtdMovimentacoes, s: 'capturadas pela Maxima' },\n"
               "        { l: 'Alertas', v: K.qtdAlertas, s: (K.qtdAlertasRecentes || 0) + ' recentes' }\n"
               "      ],\n")
js = trocar_re(js, r"      kpisRes: \[.*?\n      \],\n",
               "      kpisRes: [\n"
               "        { l: 'Êxito em 1º grau', v: K.percExito1G, s: K.qtdExito1G + ' de ' + K.qtdSentenciados + ' sentenciados' },\n"
               "        { l: 'Manutenção em 2º grau', v: K.percManutencao2G, s: K.qtdJulgados2G + ' julgados em 2º grau' },\n"
               "        { l: 'Reforma em 2º grau', v: K.percReforma2G, s: K.qtdJulgados2G + ' julgados em 2º grau' },\n"
               "        { l: 'Resultado final favorável', v: K.percFavoravel, s: K.qtdTransitados + ' transitados' }\n"
               "      ],\n")
js = trocar_re(js, r"      kpisTempo: \[.*?\n      \],\n",
               "      kpisTempo: [\n"
               "        { l: 'Até a citação', v: diasK(K.diasCitacao), s: 'desde a distribuição' },\n"
               "        { l: 'Até a sentença', v: diasK(K.diasSentenca), s: 'desde a distribuição' },\n"
               "        { l: 'Sentença → acórdão', v: diasK(K.diasSentencaAcordao), s: 'da sentença ao acórdão' },\n"
               "        { l: 'Até o trânsito', v: diasK(K.diasTransito), s: 'desde a distribuição' },\n"
               "        { l: 'Até o arquivamento', v: diasK(K.diasArquivamento), s: 'desde a distribuição' },\n"
               "        { l: 'Em andamento', v: diasK(K.diasAndamento), s: 'idade média dos ativos' }\n"
               "      ],\n")
js = trocar_re(js, r"      kpisAlertas: \[.*?\n      \],\n",
               "      kpisAlertas: [\n"
               "        { l: 'Alertas', v: K.qtdAlertas, s: (K.qtdAlertasRecentes || 0) + ' recentes' },\n"
               "        { l: 'Trânsito favorável', v: K.alertasTransitoFav, s: 'trânsito a favor do réu' },\n"
               "        { l: 'Arquivamento', v: K.alertasArquivamento, s: 'arquivados definitivamente' },\n"
               "        { l: 'Extinção sem mérito', v: K.alertasExtincao, s: 'sem resolução do mérito' }\n"
               "      ],\n"
               "      atualizado: K.atualizado || '—',\n")

js = trocar(js, "var c = COR_ALERTA[b.label], doTipo", "var c = corAlerta(b.label), doTipo")
js = trocar(js, "b.icone = ICONE_ALERTA[b.label];", "b.icone = iconeAlerta(b.label);")
js = trocar(js, "var c = COR_ALERTA[a.tipo]; return", "var c = corAlerta(a.tipo); return")

# Contagens: sempre a quantidade do KPI do Qlik (a mesma variável dos cartões).
# A contagem local das linhas só entra quando o nível não tem KPI (decisões, etapas).
js = trocar(js, "detQtd: brutas.length.toLocaleString('pt-BR')",
            "detQtd: qtdNivel(K, nivel, brutas.length).toLocaleString('pt-BR')")
js = trocar(js, "      avisoNivel: infoNivel.erro ? ",
            "      avisoNivel: difNivel(K, nivel, brutas.length, infoNivel) || (infoNivel.erro ? ")
js = trocar(js, "' · use os filtros para ver o restante' : '')),", "' · use os filtros para ver o restante' : ''))),")
js = trocar(js, "      totalAlertas: FA.length,", "      totalAlertas: qtdNivel(K, 'alertas', FA.length),")
js = trocar(js, "(b.n / FA.length * 100)", "(b.n / (qtdNivel(K, 'alertas', FA.length) || 1) * 100)", 2)

auxiliares = r'''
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
'''

cabecalho = ("// GERADO por build.py a partir de mockup/Main.dc.html. Não edite à mão:\n"
             "// mude o mockup ou o build.py e rode de novo.\n"
             "import { DCLogic } from './dc-runtime.js';\n"
             "import * as qlik from './qlik.js';\n")

painel = cabecalho + js.replace('export class Component', auxiliares + '\nexport class Component', 1)

open(os.path.join(AQUI, 'index.html'), 'w', encoding='utf-8').write(index)
open(os.path.join(AQUI, 'painel.js'), 'w', encoding='utf-8').write(painel)
print('index.html e painel.js gerados.')
