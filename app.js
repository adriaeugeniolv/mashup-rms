import { montar } from './dc-runtime.js';
import { Component } from './painel.js';
import * as qlik from './qlik.js';

const status = document.getElementById('status');
const statusMsg = document.getElementById('status-msg');
const componente = new Component({});

function mostrarErro(e) {
  console.error(e);
  status.hidden = false;
  status.querySelector('b').textContent = 'Não foi possível carregar os dados do Qlik';
  statusMsg.textContent = (e && e.message ? e.message : String(e)) + ' Recarregue a página para tentar de novo.';
}

montar(componente, document.getElementById('modelo').content, document.getElementById('app'));

qlik.iniciar(function (erro) {
  if (erro) { mostrarErro(erro); return; }
  status.hidden = true;
  componente.setState({});
}).catch(mostrarErro);
