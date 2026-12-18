// Configuração do mashup RMS.
// clientId: cliente OAuth "Mashup RMS" (Single-page app) no tenant go4capacitynfr. Não é segredo.
// Ao publicar em outro endereço, cadastre o novo endereço no cliente OAuth
// (URL de redirecionamento e origem permitida).

export const CONFIG = {
  host: 'https://go4capacitynfr.us.qlikcloud.com',
  clientId: '01a27c47da99a053ab1e0082b610c445',
  appId: 'dec3c03e-8557-48a2-b854-287d53cbd8a2',
  redirectUri: window.location.origin + '/oauth-callback.html'
};
