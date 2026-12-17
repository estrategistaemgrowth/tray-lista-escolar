/* Lista escolar -> carrinho (Tray)
 * Colar no rodape do tema (vale pra todas as paginas). Faz duas coisas:
 *  1) Onde existir <div id="lista-escolar"></div>: monta o seletor escola/serie
 *     lendo a arvore de categorias (Lista de Materiais Escolar > Escola > Serie).
 *     Essa arvore fica escondida do menu da loja.
 *  2) Na categoria da serie aberta com ?kit=1: poe a lista inteira no carrinho.
 *
 * Quantidade/variacao: na descricao da categoria da serie, numa linha so:
 *   [KIT] 1001=5 1002=3:2001 [/KIT]
 *   (produto 1001 x5 | produto 1002 x3 na variacao 2001)
 * Produto simples da categoria que nao estiver no [KIT] entra com 1 unidade.
 * Produto com variacao fora do [KIT] nao entra: aparece no fim pro cliente escolher.
 */
(function () {
  var RAIZ = 'lista-de-materiais-escolar'; // slug da categoria-mae das listas
  var html = document.documentElement;
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  // no menu fica so "Lista de Materiais Escolar" (leva ao seletor); escolas/series ficam ocultas
  var css = document.createElement('style');
  css.textContent = 'li:has(> a[href$="/' + RAIZ + '"]) ul,li:has(> a[href*="/' + RAIZ + '/"]){display:none!important}' +
    '#lista-escolar{max-width:440px;margin:20px auto}' +
    '#lista-escolar .la-campo{display:block;margin:0 0 14px;font-weight:600}' +
    '#lista-escolar select{display:block;width:100%;margin-top:6px;padding:10px;border:1px solid #ccc;border-radius:6px;font:inherit}' +
    '#lista-escolar .la-ir{width:100%;padding:12px;border:0;border-radius:8px;background:#d9534f;color:#fff;font-weight:700;cursor:pointer}' +
    '#lista-escolar .la-ir:disabled{opacity:.5;cursor:not-allowed}';
  document.head.appendChild(css);

  // ---------- 1) seletor escola/serie ----------
  async function montarSeletor(box) {
    box.textContent = 'Carregando escolas...';
    var lista = [];
    try {
      // arvore publica de categorias da Tray (vem em ISO-8859-1)
      var r = await fetch('/web_api/categories/tree', { credentials: 'same-origin' });
      var arvore = JSON.parse(new TextDecoder('iso-8859-1').decode(await r.arrayBuffer())).Category || [];
      var raiz = arvore.map(function (c) { return c.Category; }).find(function (c) { return c.slug === RAIZ; });
      lista = ((raiz && raiz.children) || []).map(function (e) {
        e = e.Category;
        return {
          nome: e.name,
          series: (e.children || []).map(function (s) {
            s = s.Category;
            return { nome: s.name, url: new URL(s.link.https).pathname };
          })
        };
      }).filter(function (e) { return e.series.length; });
    } catch (e) { /* cai no aviso abaixo */ }
    if (!lista.length) { box.textContent = 'Nenhuma lista cadastrada ainda.'; return; }

    box.innerHTML =
      '<label class="la-campo">Escolha a sua escola<select class="la-escola"></select></label>' +
      '<label class="la-campo">Selecione a s\u00e9rie<select class="la-serie" disabled></select></label>' +
      '<button type="button" class="la-ir" disabled>Colocar a lista no carrinho</button>';
    var selEscola = box.querySelector('.la-escola');
    var selSerie = box.querySelector('.la-serie');
    var btn = box.querySelector('.la-ir');

    selEscola.add(new Option('Selecione...', ''));
    lista.forEach(function (e, i) { selEscola.add(new Option(e.nome, i)); });
    selSerie.add(new Option('Escolha a escola primeiro', ''));

    selEscola.onchange = function () {
      selSerie.length = 0;
      btn.disabled = true;
      var e = lista[this.value];
      selSerie.disabled = !e;
      selSerie.add(new Option(e ? 'Selecione...' : 'Escolha a escola primeiro', ''));
      if (e) e.series.forEach(function (s) { selSerie.add(new Option(s.nome, s.url)); });
    };
    selSerie.onchange = function () { btn.disabled = !this.value; };
    btn.onclick = function () { location.href = selSerie.value + '?kit=1'; };
  }

  // ---------- 2) categoria -> carrinho ----------
  function lerConfig() {
    var m = (document.body.textContent || '').replace(/\s+/g, ' ').match(/\[KIT\](.*?)\[\/KIT\]/);
    var cfg = [];
    if (!m) return cfg;
    m[1].split(/[\s,;]+/).forEach(function (tok) {
      var t = tok.match(/^(\d+)=(\d+)(?::(\d+))?$/);
      if (t) cfg.push({ pid: t[1], qtd: parseInt(t[2], 10) || 1, vid: t[3] || 0 });
    });
    return cfg;
  }

  // esconde a linha [KIT] da descricao (roda em toda visita, nao so no ?kit=1)
  function esconderConfig() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      var el = n.parentElement;
      if (el && !el.closest('script,style') && /\[\/?KIT\]/.test(n.nodeValue)) el.style.display = 'none';
    }
  }

  function variantes(card) {
    var f = card && card.querySelector('form.list-variants');
    try { return JSON.parse((f && f.getAttribute('data-variants')) || '[]'); } catch (e) { return []; }
  }

  function estoque(card, vid) {
    if (!card) return NaN; // produto fora da pagina: tenta adicionar mesmo
    var v = vid ? (variantes(card).find(function (x) { return String(x.id) === String(vid); }) || {}).stock
                : card.getAttribute('data-stock');
    return parseInt(v, 10);
  }

  async function adicionar(sessao, job) {
    try {
      var r = await fetch('/web_api/cart/', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ Cart: {
          session_id: sessao, product_id: job.pid, quantity: String(job.qtd), variant_id: String(job.vid || 0)
        } })
      });
      if (r.ok) return '';
      var erro = await r.json().catch(function () { return {}; });
      return (erro.causes && erro.causes[0]) || 'erro ' + r.status; // ex.: "O estoque do produto \u00e9 insuficiente..."
    } catch (e) { return 'falha de conex\u00e3o'; }
  }

  function painel() {
    var o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;z-index:999999;background:rgba(0,0,0,.25);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;font:14px/1.5 system-ui,sans-serif';
    o.innerHTML = '<div style="background:#fff;color:#222;padding:20px;border-radius:10px;width:min(520px,92vw);max-height:80vh;overflow:auto">' +
      '<b class="la-titulo">Montando sua lista...</b><ul class="la-log" style="padding-left:18px;margin:10px 0"></ul><div class="la-fim"></div></div>';
    document.body.appendChild(o);
    return {
      titulo: function (t) { o.querySelector('.la-titulo').textContent = t; },
      log: function (t, cor) { var li = document.createElement('li'); li.textContent = t; if (cor) li.style.color = cor; o.querySelector('.la-log').appendChild(li); },
      fim: o.querySelector('.la-fim')
    };
  }

  function urlCarrinho() {
    var loja = html.getAttribute('data-store');
    return window.KIT_CARRINHO_URL || (loja ? '/loja/redirect_cart_service.php?loja=' + loja : '/mvc/store/cart');
  }

  async function rodarKit() {
    // tira o ?kit=1 da URL: recarregar a pagina nao duplica o carrinho
    var u = new URL(location.href); u.searchParams.delete('kit'); history.replaceState(null, '', u);

    var p = painel();
    var sessao = '';
    for (var i = 0; i < 60 && !(sessao = html.getAttribute('data-session')); i++) await sleep(250);
    if (!sessao) { p.titulo('N\u00e3o foi poss\u00edvel abrir o carrinho. Recarregue a p\u00e1gina.'); return; }

    // ponytail: so le os produtos da 1a pagina da categoria; lista maior que a paginacao -> por todos no [KIT]
    var cards = {};
    document.querySelectorAll('[data-product-id]').forEach(function (c) {
      var id = c.getAttribute('data-product-id');
      // Tema Padrao 3.0 poe o id num div interno do card; sobe ate o card
      if (!cards[id]) cards[id] = c.closest('li.item, .product') || c;
    });
    var nome = function (pid) {
      var c = cards[pid], n = c && c.querySelector('.product-name, .name, h2, h3');
      return (n && n.textContent.trim()) || 'Produto #' + pid;
    };

    var jobs = lerConfig(), noKit = {}, escolher = [];
    jobs.forEach(function (j) { noKit[j.pid] = 1; });
    Object.keys(cards).forEach(function (pid) {
      if (noKit[pid]) return;
      if (variantes(cards[pid]).length) escolher.push(pid);
      else jobs.push({ pid: pid, qtd: 1, vid: 0 });
    });

    if (!jobs.length) { p.titulo('Esta lista ainda n\u00e3o tem produtos.'); return; }

    var ok = 0, falhas = 0;
    for (var k = 0; k < jobs.length; k++) {
      var j = jobs[k];
      p.titulo('Adicionando ' + (k + 1) + ' de ' + jobs.length + '...');
      var est = estoque(cards[j.pid], j.vid);
      if (est <= 0) { p.log(nome(j.pid) + ': sem estoque, ficou de fora', '#b26a00'); continue; }
      var motivo = await adicionar(sessao, j);
      if (!motivo) { ok++; j.ok = true; p.log(nome(j.pid) + ' x' + j.qtd); }
      // tema sem estoque/variacao no card: a Tray diz o motivo (estoque, variacao...)
      else { falhas++; p.log(nome(j.pid) + ' x' + j.qtd + ': ' + motivo, '#c00'); if (cards[j.pid]) escolher.push(j.pid); }
      await sleep(200);
    }

    p.titulo(ok + ' de ' + jobs.length + ' itens no carrinho');

    // valor da lista = preco atual no carrinho x quantidade adicionada pela lista
    var total = 0;
    try {
      var itens = await (await fetch('/web_api/cart/' + sessao, { credentials: 'same-origin' })).json();
      jobs.forEach(function (j) {
        if (!j.ok) return;
        var it = itens.find(function (x) { return x.Cart.product_id == j.pid && x.Cart.variant_id == (j.vid || 0); });
        if (it) total += parseFloat(it.Cart.price) * j.qtd;
      });
    } catch (e) { /* sem total, segue */ }
    if (total) {
      p.fim.insertAdjacentHTML('beforeend', '<p style="margin:12px 0 4px;font-size:18px"><b>Total da lista: ' +
        total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) + '</b></p>');
    }

    if (escolher.length) {
      p.fim.insertAdjacentHTML('beforeend', '<p style="margin:8px 0"><b>Adicione estes itens pela p\u00e1gina do produto:</b></p>');
      escolher.forEach(function (pid) {
        var a = document.createElement('a');
        var link = cards[pid].querySelector('a[href]');
        a.href = link ? link.href : '#'; a.target = '_blank'; a.textContent = nome(pid);
        a.style.cssText = 'display:block;margin:2px 0';
        p.fim.appendChild(a);
      });
    }
    var b = document.createElement('a');
    b.href = urlCarrinho(); b.textContent = 'Comprar lista';
    b.className = 'la-ir-carrinho';
    b.style.cssText = 'display:block;margin-top:14px;padding:12px 18px;background:#d9534f;color:#fff;border-radius:8px;text-decoration:none;font-weight:700;text-align:center';
    p.fim.appendChild(b);
  }

  function iniciar() {
    var box = document.getElementById('lista-escolar');
    // a propria categoria-mae vira a pagina "Volta as aulas": seletor no lugar da vitrine
    var vitrine = document.querySelector('.showcase-catalog');
    if (!box && vitrine && location.pathname.replace(/\/+$/, '') === '/' + RAIZ) {
      box = document.createElement('div');
      box.id = 'lista-escolar';
      vitrine.parentNode.insertBefore(box, vitrine);
      vitrine.style.display = 'none';
    }
    if (box) montarSeletor(box);
    esconderConfig();
    if (new URLSearchParams(location.search).get('kit') === '1') rodarKit();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
