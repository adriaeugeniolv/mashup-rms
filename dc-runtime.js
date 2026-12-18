// Interpretador mínimo do formato do mockup (Design canvas):
// {{caminho.ponto}} em texto e atributos, <template data-sc="for" list as>,
// <template data-sc="if" value> e eventos on*="{{funcao}}" (onClick, onChange, onDrop...).
// O build (build.py) já troca <sc-for>/<sc-if> por <template data-sc>,
// para o parser de HTML não tirar os laços de dentro de tabelas.

export class DCLogic {
  constructor(props) {
    this.props = props || {};
    this.state = {};
  }

  setState(parcial) {
    Object.assign(this.state, parcial);
    if (this._agendar) this._agendar();
  }
}

function buscar(escopo, caminho) {
  const c = caminho.trim();
  if (c === 'true') return true;
  if (c === 'false') return false;
  return c.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, escopo);
}

function interpolar(texto, escopo) {
  return texto.replace(/\{\{([^}]+)\}\}/g, function (_, c) {
    const v = buscar(escopo, c);
    return v == null ? '' : String(v);
  });
}

function unico(texto, escopo) {
  const m = texto.match(/^\s*\{\{([^}]+)\}\}\s*$/);
  return m ? buscar(escopo, m[1]) : undefined;
}

function filhos(no) {
  return no instanceof HTMLTemplateElement ? no.content.childNodes : no.childNodes;
}

function desenharFilhos(origem, escopo, destino) {
  filhos(origem).forEach(function (n) { desenharNo(n, escopo, destino); });
}

function desenharNo(no, escopo, destino) {
  if (no.nodeType === Node.TEXT_NODE) {
    destino.appendChild(document.createTextNode(interpolar(no.nodeValue, escopo)));
    return;
  }
  if (no.nodeType !== Node.ELEMENT_NODE) return;

  const tipo = no.getAttribute('data-sc');
  if (tipo === 'for') {
    const lista = unico(no.getAttribute('list') || '', escopo) || [];
    const nome = no.getAttribute('as');
    lista.forEach(function (item) {
      const sub = Object.create(escopo);
      sub[nome] = item;
      desenharFilhos(no, sub, destino);
    });
    return;
  }
  if (tipo === 'if') {
    if (unico(no.getAttribute('value') || '', escopo)) desenharFilhos(no, escopo, destino);
    return;
  }

  const el = document.createElementNS(no.namespaceURI, no.localName);
  Array.from(no.attributes).forEach(function (a) {
    const nome = a.name.toLowerCase();
    if (nome.indexOf('on') === 0) {
      // onClick, onChange, onDragStart, onDrop... -> addEventListener(click, change, dragstart, drop...)
      const fn = unico(a.value, escopo);
      if (typeof fn === 'function') el.addEventListener(nome.slice(2), function (e) { fn(e); });
    } else if (nome.indexOf('hint-') !== 0) {
      el.setAttribute(a.name, interpolar(a.value, escopo));
    }
  });
  desenharFilhos(no, escopo, el);
  destino.appendChild(el);
}

function caminho(el, raiz) {
  const p = [];
  while (el && el !== raiz) {
    p.push(Array.prototype.indexOf.call(el.parentNode.children, el));
    el = el.parentNode;
  }
  return p.reverse().join('.');
}

function acharPorCaminho(raiz, c) {
  return c.split('.').reduce(function (el, i) { return el ? el.children[+i] : null; }, raiz);
}

export function montar(componente, modelo, raiz) {
  let pendente = false;

  function desenhar() {
    const rolagens = Array.from(raiz.querySelectorAll('*'))
      .filter(function (el) { return el.scrollTop > 0 || el.scrollLeft > 0; })
      .map(function (el) { return [caminho(el, raiz), el.scrollTop, el.scrollLeft]; });
    const frag = document.createDocumentFragment();
    desenharFilhos(modelo, componente.renderVals(), frag);
    raiz.replaceChildren(frag);
    rolagens.forEach(function (r) {
      const el = acharPorCaminho(raiz, r[0]);
      if (el) { el.scrollTop = r[1]; el.scrollLeft = r[2]; }
    });
  }

  componente._agendar = function () {
    if (pendente) return;
    pendente = true;
    requestAnimationFrame(function () { pendente = false; desenhar(); });
  };
  desenhar();
}
