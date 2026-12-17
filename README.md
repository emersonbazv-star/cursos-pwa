# Cursos Operacionais: protótipo PWA (passo 1)

Protótipo mobile-first das telas de lançamento da coordenação: custos (pessoal, viaturas, voos, material), efetivo (baixas, desligamentos, avaliações, disciplinar) e ocorrências.

- **Só dados fictícios.** Tudo fica no próprio aparelho (localStorage); nada é enviado a servidor. O botão de envio apenas simula a sincronização.
- Funciona sem sinal (service worker). Para testar: abra uma vez com internet, ative o modo avião e continue lançando.
- Perfis simulados (Coordenação Técnica e Administrador/QG) e "Não se aplica" por módulo em *Configurações do protótipo*.
- Cálculos seguem as regras da planilha-modelo do CBS (Grat Rep, diárias, comissionamento, combustível, hora de voo). Preços de combustível e R$/h de aeronaves (exceto KC-390) são fictícios.

Sem build: HTML, CSS e JavaScript puros. Para rodar localmente: `python3 -m http.server` nesta pasta.
Publicado pelo GitHub Pages a partir da branch `main` (pasta raiz).
