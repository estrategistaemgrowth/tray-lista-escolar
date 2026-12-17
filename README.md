# Lista escolar no carrinho (Tray)

Script para loja na Tray: o pai escolhe a escola e a série, clica em um botão e a lista de material inteira cai no carrinho, com as quantidades certas. É o recurso que mais vende na volta às aulas, e a Tray não tem isso pronto.

Feito para papelaria e livraria. Um arquivo só, colado no rodapé do tema, sem app pago e sem mexer no checkout.

## O que o cliente vê

1. Abre a página "Lista de Materiais Escolar" e escolhe a escola e a série.
2. Clica em **Colocar a lista no carrinho**.
3. Um painel mostra cada item entrando, avisa o que ficou de fora por falta de estoque e mostra o **total da lista**.
4. Itens com variação que você não definiu (cor, tamanho) aparecem com link para ele escolher.
5. Botão **Comprar lista** leva direto ao carrinho.

## Instalar

**1. Monte as categorias** (Produtos → Categorias):

```
Lista de Materiais Escolar        (slug: lista-de-materiais-escolar)
├── Escola Exemplo
│   ├── 1º ano
│   └── 2º ano
└── Colégio Modelo
    └── Maternal
```

Em cada série, vincule os produtos da lista. Escolas e séries ficam escondidas do menu; só a categoria principal aparece.

**2. Defina as quantidades** (opcional) na descrição da categoria da série, numa linha só:

```
[KIT] 1001=5 1002=3:2001 [/KIT]
```

Isso quer dizer: produto 1001 com 5 unidades, produto 1002 com 3 unidades na variação 2001. Produto simples que não estiver no `[KIT]` entra com 1 unidade. A linha fica invisível para o cliente.

**3. Cole o script** no rodapé do tema, pelo editor de código do tema da sua loja, dentro de `<script>...</script>`, com o conteúdo de [`lista-escolar.js`](lista-escolar.js). Faça numa cópia do tema e publique depois de testar.

O seletor aparece sozinho na página da categoria principal. Para colocar em outra página, use `<div id="lista-escolar"></div>`.

## Ajustes

- **Outro nome de categoria:** troque `RAIZ` no início do script pelo slug da sua.
- **Cor do botão:** troque `#d9534f` no CSS do script.
- **Carrinho em outro endereço:** defina `window.KIT_CARRINHO_URL` antes do script.
- O script é todo em ASCII porque o editor de tema da Tray costuma estragar acento; mantenha assim ao editar.

## Limites

- Lê os produtos da primeira página da categoria. Se a lista tiver mais itens que a paginação da loja, coloque todos no `[KIT]`.
- Testado no Tema Padrão 3.0. Em tema muito customizado, confira os seletores de card de produto (`[data-product-id]`).

## Autor

**Robson Fernandes**, estrategista em growth marketing e agentes de IA. Estruturo o comercial de empresas e coloco agentes de IA para trabalhar no time.

- Site: [estrategistaemgrowth.com](https://estrategistaemgrowth.com/)
- LinkedIn: [linkedin.com/in/estrategistaemgrowth](https://www.linkedin.com/in/estrategistaemgrowth)
- Instagram: [@estrategistaemgrowth](https://www.instagram.com/estrategistaemgrowth/)

## Licença

MIT
