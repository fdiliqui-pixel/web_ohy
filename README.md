# OHY ANGOLA, LDA. — Website Institucional & Gestão Empresarial

Website institucional multi-página desenvolvido em **React + TypeScript + Tailwind CSS + Express + Firebase Firestore/Authentication** para a **OHY ANGOLA, LDA.** (*Arquitectura, Design e Serviços*).

---

## Estrutura Principal de Ficheiros

```text
├── server.ts                       # Servidor Express + proxy APIs (câmbio, rotas, orçamentos, contactos)
├── index.html                      # Metadados SEO, OpenGraph, Schema.org Organization e fontes
├── firestore.rules                 # Regras de segurança Firebase Firestore (admin, quotes, contactos, CMS)
├── firebase-blueprint.json         # Esquema das colecções Firestore
├── firebase-applet-config.json     # Configuração Firebase do projecto
├── src/
│   ├── App.tsx                     # Router multi-página (History API) + sincronização Firestore
│   ├── config/company.ts           # Dados institucionais oficiais (NIF, contactos, sede Huíla)
│   ├── data/
│   │   ├── servicesData.ts         # 9 categorias oficiais de serviço
│   │   └── portfolioData.ts        # 8 categorias de portfólio + fotografia oficial
│   ├── i18n/translations.ts        # Estrutura preparada para PT (Angola) e EN
│   ├── lib/firebase.ts             # Inicialização Firebase Auth & Firestore
│   ├── services/
│   │   ├── api.ts                  # Formatação de moeda, WhatsApp e clientes HTTP das APIs
│   │   └── seo.ts                  # Actualização dinâmica de title/meta por página
│   ├── components/
│   │   ├── Navbar.tsx              # Cabeçalho responsivo com logótipo oficial
│   │   ├── Footer.tsx              # Rodapé institucional, redes sociais e acesso Admin
│   │   ├── FloatingWhatsApp.tsx    # Botão flutuante WhatsApp Business
│   │   ├── OfficialMediaFrame.tsx  # Moldura para fotografias reais ou espaços reservados
│   │   ├── ProformaView.tsx        # Vista A4 imprimível de orçamento
│   │   └── ErrorBoundary.tsx       # Tratamento global de erros
│   └── pages/
│       ├── HomePage.tsx            # Página Inicial (/)
│       ├── AboutPage.tsx           # Sobre Nós (/sobre)
│       ├── ServicesPage.tsx        # Serviços (/servicos)
│       ├── ServiceDetailPage.tsx   # Detalhe do Serviço (/servicos/:slug)
│       ├── PortfolioPage.tsx       # Portfólio com filtros e Lightbox (/portfolio)
│       ├── QuotePage.tsx           # Formulário de Orçamento (/orcamento)
│       ├── ContactPage.tsx         # Contactos e Localização (/contactos)
│       ├── NewsPage.tsx            # Novidades e Comunicados (/novidades)
│       └── AdminPage.tsx           # Painel Administrativo protegido (/admin)
```

---

## Instalação e Execução

1. **Instalar dependências**:
   ```bash
   npm install
   ```
2. **Modo de desenvolvimento** (porta `3000`):
   ```bash
   npm run dev
   ```
3. **Compilar para produção** e iniciar servidor:
   ```bash
   npm run build
   npm start
   ```

---

## Variáveis de Ambiente (`.env`)

Configure no servidor (opcional — o website grava todos os pedidos e mensagens no Firestore mesmo sem estes serviços externos):

- `RESEND_API_KEY`: Chave da API **Resend** para envio automático de cópias por e-mail para `ohyangola2015@gmail.com` e para o cliente após submissão de orçamento ou contacto.
- `QUOTE_FROM_EMAIL`: Endereço remetente verificado na Resend (ex.: `orcamentos@ohyangola.ao`).
- `QUOTE_WEBHOOK_URL`: URL HTTPS externa (Make, Zapier, CRM próprio) para receber eventos JSON sempre que entrar um pedido de orçamento ou contacto.

---

## Configuração Necessária após Publicação / Domínio Próprio

1. **Firebase Authentication — Domínios Autorizados**:
   - Na consola Firebase (`Authentication > Settings > Authorized domains`), adicione o domínio final onde o website for alojado (ex.: `ohyangola.ao` e `www.ohyangola.ao`) para que o login Google do `/admin` funcione fora do ambiente de pré-visualização.
2. **Redes Sociais e Fotografias Adicionais**:
   - Aceda a `/admin` com a conta proprietária configurada (`fdiliqui@gmail.com`), entre no separador **Institucional & Redes** para inserir os links oficiais (Facebook, Instagram, TikTok, LinkedIn) e nos separadores **Serviços** / **Portfólio & Fotos** para publicar novas fotografias reais.
3. **Envio de Anexos de Grande Dimensão**:
   - Os pedidos registam os metadados do anexo seleccionado e disponibilizam o envio imediato no botão WhatsApp; caso pretenda upload binário directo para nuvem no futuro, basta activar Firebase Storage.
