import { BusinessDivision, CatalogItem, GalleryProject, SpecOption } from '../types';

export const COMPANY_INFO = {
  brandName: 'Ohy Angola, LDA',
  shortBrand: 'Ohy ANGOLA',
  tagline: 'ARQUITETURA · DESIGN · SERVIÇOS',
  nif: '5171169195',
  address: 'Palanca Nova - Edifício Cláudio Lunguêmbia, Luanda, Angola',
  phonePrimary: '+244 922 555 353',
  phoneSecondary: '+244 923 322 143',
  email: 'Ohyangola2015@gmail.com',
  facebook: 'Ohy Angola, LDA',
  logoUrl: '/assets/aistudio/524126616_122114523488952529_1201680348435568933_n_a6a71ce8.jpg',
  bannerUrl: '/assets/aistudio/515050174_1260883478747478_7978474961181161862_n_c218206b.jpg',
};

export const SPEC_OPTIONS: SpecOption[] = [
  {
    id: 'padrao-base',
    name: 'Modalidade Base / Execução Standard',
    scope: 'Especificação Técnica Ohy Angola',
    swatchHex: '#141414',
    priceMultiplier: 1.0,
    notes: 'Inclui levantamento inicial, materiais certificados de primeira linha e acompanhamento de fiscalização.',
  },
  {
    id: 'acabamento-premium',
    name: 'Acabamento Arquitetónico Superior',
    scope: 'Design de Interiores & Revestimentos',
    swatchHex: '#C8102E',
    priceMultiplier: 1.18,
    notes: 'Revestimentos cerâmicos de grande formato, caixilharia térmica e projeto luminotécnico integrado.',
  },
  {
    id: 'entrega-rapida',
    name: 'Regime Acelerado / Turno Alargado',
    scope: 'Equipa Reforçada em Obra',
    swatchHex: '#7F0909',
    priceMultiplier: 1.12,
    notes: 'Mobilização prioritária de equipa técnica e logística própria para redução de prazo até 25%.',
  },
  {
    id: 'acompanhamento-tecnico',
    name: 'Documentação & Topografia Incluída',
    scope: 'Apoio Jurídico e Técnico',
    swatchHex: '#525252',
    priceMultiplier: 1.05,
    notes: 'Inclui planta topográfica georreferenciada, memória descritiva e preparação de processo documental.',
  },
];

export const CATALOG_ITEMS: CatalogItem[] = [
  {
    id: 'terreno-loteado-palanca',
    name: 'Terreno Loteado Urbanizado',
    category: 'Terrenos',
    leadTimeLabel: 'Escritura imediata',
    leadTimeWeeks: 2,
    basePrice: 6500000,
    unitLabel: 'por lote',
    shortDescription:
      'Lotes demarcados com acesso viário consolidado, alinhamento topográfico e viabilidade imediata de construção.',
    fullDescription:
      'Loteamento organizado pela Ohy Angola com delimitação física por marcos, plantas cotadas e vias de acesso preparadas para circulação de camiões de obra e habitação.',
    specifications: [
      'Demarcação topográfica presencial',
      'Acesso direto à via principal',
      'Documentação preparada para transmissão',
    ],
    schematicType: 'land-plot',
    availableSpecs: ['padrao-base', 'acompanhamento-tecnico'],
    dimensionPresets: [
      { label: 'Lote Standard 15 × 20 m (300 m²)', dimensions: '15 × 20 m (300 m²)', priceDelta: 0 },
      { label: 'Lote Amplo 20 × 25 m (500 m²)', dimensions: '20 × 25 m (500 m²)', priceDelta: 4200000 },
      { label: 'Lote Comercial 20 × 30 m (600 m²)', dimensions: '20 × 30 m (600 m²)', priceDelta: 7500000 },
    ],
    availabilityNote: 'Lotes disponíveis',
  },
  {
    id: 'casa-inacabada-t3',
    name: 'Moradia T3 Inacabada (Estrutura)',
    category: 'Imóveis & Casas',
    leadTimeLabel: 'Entrega imediata',
    leadTimeWeeks: 3,
    basePrice: 18500000,
    unitLabel: 'por imóvel',
    shortDescription:
      'Casa em fase de estrutura de betão armado, alvenaria e cobertura concluída, pronta para personalização final.',
    fullDescription:
      'Solução ideal para famílias ou investidores que pretendem adquirir um imóvel já edificado com fundações, pilares, vigas, paredes de alvenaria e cobertura executadas com rigor técnico, permitindo concluir acabamentos ao seu ritmo.',
    specifications: [
      'Estrutura em betão armado e blocos vibrados',
      '3 Quartos (1 Suíte), Sala, Cozinha e Quintal',
      'Possibilidade de adjudicar acabamentos à Ohy Angola',
    ],
    schematicType: 'unfinished-house',
    availableSpecs: ['padrao-base', 'acabamento-premium', 'acompanhamento-tecnico'],
    dimensionPresets: [
      { label: 'T3 Base · 135 m² cobertos em lote 300 m²', dimensions: '135 m² / Lote 300 m²', priceDelta: 0 },
      { label: 'T3 + Anexo · 175 m² cobertos em lote 400 m²', dimensions: '175 m² / Lote 400 m²', priceDelta: 5500000 },
    ],
    availabilityNote: 'Visita presencial agendável',
  },
  {
    id: 'vivenda-t4-chave-mao',
    name: 'Vivenda T4 Arquitetura & Design',
    category: 'Imóveis & Casas',
    leadTimeLabel: '16–20 semanas',
    leadTimeWeeks: 18,
    basePrice: 46000000,
    unitLabel: 'chave na mão',
    shortDescription:
      'Projeto residencial completo com design contemporâneo, carpintaria integrada, cozinha equipada e pátio ajardinado.',
    fullDescription:
      'Concebida pela equipa de Arquitetura e Design da Ohy Angola. Inclui projeto de especialidades, construção integral, instalações hidráulicas e elétricas, caixilharia em alumínio e acabamentos interiores prontos a habitar.',
    specifications: [
      'Projeto 3D completo e acompanhamento de obra',
      '4 Suítes, Sala Dupla, Cozinha e Área Técnica',
      'Garantia estrutural e assistência pós-entrega',
    ],
    imageUrl: '/src/assets/images/hero_atelier_interior_1796988115042.jpg',
    availableSpecs: ['padrao-base', 'acabamento-premium', 'entrega-rapida'],
    dimensionPresets: [
      { label: 'Vivenda Térrea T4 · 220 m²', dimensions: '220 m² área bruta', priceDelta: 0 },
      { label: 'Vivenda Duplex T4 · 310 m²', dimensions: '310 m² área bruta', priceDelta: 14500000 },
    ],
    availabilityNote: 'Construção sob contrato',
  },
  {
    id: 'inertes-obra-m3',
    name: 'Fornecimento de Inertes & Blocos',
    category: 'Inertes',
    leadTimeLabel: '24–72 horas',
    leadTimeWeeks: 1,
    basePrice: 280000,
    unitLabel: 'por carga (16 m³)',
    shortDescription:
      'Areia lavada do rio, areia amarela, brita basáltica e blocos de betão vibrado com descarga direta em obra.',
    fullDescription:
      'Fornecimento regular de agregados selecionados para betão estrutural, rebocos e assentamentos. Garantia de cubagem exata e entrega pontual em estaleiros de Luanda e arredores.',
    specifications: [
      'Areia Lavada, Brita nº 1 / nº 2 e Burgau',
      'Blocos de 15 e 20 cm de alta resistência',
      'Descarga programada em camião basculante',
    ],
    schematicType: 'aggregates',
    availableSpecs: ['padrao-base', 'entrega-rapida'],
    dimensionPresets: [
      { label: '1 Camião Basculante (16 m³)', dimensions: '16 m³ (Areia ou Brita)', priceDelta: 0 },
      { label: 'Pack Obra (32 m³ Inertes + 1.000 Blocos)', dimensions: '32 m³ + 1.000 un.', priceDelta: 690000 },
      { label: 'Fornecimento Contínuo Mensal (80 m³)', dimensions: '80 m³ programados', priceDelta: 1100000 },
    ],
    availabilityNote: 'Stock permanente',
  },
  {
    id: 'construcao-civil-empreitada',
    name: 'Empreitada de Construção Civil',
    category: 'Construção & Serviços',
    leadTimeLabel: 'Conforme projeto',
    leadTimeWeeks: 12,
    basePrice: 295000,
    unitLabel: 'por m² de construção',
    shortDescription:
      'Execução técnica de moradias, muros de vedação, armazéns, escritórios e ampliações com gestão completa.',
    fullDescription:
      'Assumimos a execução da sua obra do alicerce à cobertura, ou por etapas (estrutura, reboco, canalização, eletricidade e pintura), com controlo de materiais e cronograma semanal transparente.',
    specifications: [
      'Direção técnica e caderno de encargos claro',
      'Mão-de-obra especializada e segurança em obra',
      'Relatórios fotográficos de evolução semanal',
    ],
    schematicType: 'civil-work',
    availableSpecs: ['padrao-base', 'acabamento-premium', 'entrega-rapida'],
    dimensionPresets: [
      { label: 'Obra Tosca / Estrutura (100 m² ref.)', dimensions: 'Referência por m²', priceDelta: 0 },
      { label: 'Construção Completa Média (150 m²)', dimensions: '150 m² executados', priceDelta: 220000 },
    ],
    availabilityNote: 'Medição gratuita em Luanda',
  },
  {
    id: 'trabalhadores-eventuais',
    name: 'Contratação de Trabalhadores Eventuais',
    category: 'Construção & Serviços',
    leadTimeLabel: 'Mobilização 48h',
    leadTimeWeeks: 1,
    basePrice: 450000,
    unitLabel: 'por equipa / semana',
    shortDescription:
      'Prestação de serviços com equipas verificadas: pedreiros, armadores de ferro, carpinteiros, pintores e serventes.',
    fullDescription:
      'Disponibilizamos trabalhadores eventuais experientes para reforçar a sua obra, remodelar espaços comerciais ou executar tarefas específicas de curta ou média duração, sem burocracia de recrutamento.',
    specifications: [
      'Equipa base: 1 Mestre Pedreiro + 2 Oficiais + 2 Ajudantes',
      'Substituição imediata em caso de ausência',
      'Faturação formal com NIF 5171169195',
    ],
    schematicType: 'workforce',
    availableSpecs: ['padrao-base', 'entrega-rapida'],
    dimensionPresets: [
      { label: 'Equipa 5 Profissionais · 1 Semana', dimensions: '5 profissionais × 6 dias', priceDelta: 0 },
      { label: 'Equipa 5 Profissionais · 1 Mês (4 Semanas)', dimensions: '5 profissionais × 24 dias', priceDelta: 1250000 },
      { label: 'Equipa Alargada 10 Profissionais · 1 Mês', dimensions: '10 profissionais × 24 dias', priceDelta: 2950000 },
    ],
    availabilityNote: 'Disponibilidade imediata',
  },
];

export const GALLERY_PROJECTS: GalleryProject[] = [
  {
    id: 'obra-palanca-nova',
    title: 'Complexo Residencial & Obras Palanca Nova',
    category: 'Construção Civil',
    location: 'Palanca Nova, Luanda',
    year: '2026',
    areaSqm: 680,
    durationWeeks: 16,
    summary:
      'Conjunto de intervenções de construção civil, execução de cofragens, estruturas de betão armado, alvenarias e conclusão de moradias multifamiliares na zona da Palanca Nova.',
    materials: ['Betão Armado', 'Bloco Vibrado 20 cm', 'Aço Nervurado'],
    imageUrl: '/assets/aistudio/515050174_1260883478747478_7978474961181161862_n_c218206b.jpg',
    imageAlt: 'Painel institucional de obras executadas pela Ohy Angola incluindo estruturas, alvenarias e casas inacabadas',
    clientQuote: {
      text: 'A Ohy Angola assegurou desde o fornecimento dos inertes até à estrutura final da nossa moradia sem atrasos nem derrapagens no orçamento.',
      author: 'Mateus Lunguêmbia',
      role: 'Proprietário',
      organization: 'Projeto Residencial Palanca Nova',
    },
    suggestedCatalogIds: ['construcao-civil-empreitada', 'inertes-obra-m3'],
  },
  {
    id: 'vivenda-talatona-design',
    title: 'Vivenda Contemporânea · Arquitetura & Design',
    category: 'Arquitetura & Design',
    location: 'Talatona, Luanda',
    year: '2026',
    areaSqm: 310,
    durationWeeks: 20,
    summary:
      'Projeto integral de arquitetura e design de interiores com amplos vãos envidraçados, cozinha em pedra natural, marcenaria integrada e zona de refeições aberta ao jardim.',
    materials: ['Pedra Travertino', 'Madeira Tratada', 'Caixilharia Térmica'],
    imageUrl: '/src/assets/images/hero_atelier_interior_1796988115042.jpg',
    imageAlt: 'Interior de vivenda contemporânea desenhada com cozinha em pedra natural e grandes vãos luminosos',
    clientQuote: {
      text: 'Conseguiram transformar o nosso terreno num espaço luminoso e funcional. O acompanhamento técnico semanal deu-nos total tranquilidade.',
      author: 'Carla Sebastião',
      role: 'Diretora Financeira',
      organization: 'Residência Privada, Talatona',
    },
    suggestedCatalogIds: ['vivenda-t4-chave-mao', 'trabalhadores-eventuais'],
  },
  {
    id: 'loteamento-camama',
    title: 'Loteamento & Parcelamento Camama Sul',
    category: 'Loteamentos',
    location: 'Camama, Luanda',
    year: '2025',
    areaSqm: 4500,
    durationWeeks: 6,
    summary:
      'Divisão e regularização topográfica de 12 lotes residenciais e comerciais de 300 m² a 500 m², com abertura de arruamentos e demarcação por marcos de betão.',
    materials: ['Levantamento GPS', 'Marcos de Betão', 'Terraplanagem'],
    schematicType: 'land-plot',
    imageAlt: 'Planta topográfica de loteamento urbano executado pela Ohy Angola em Camama',
    clientQuote: {
      text: 'Todos os lotes foram entregues com medidas rigorosas e prontos para arranque imediato de obra.',
      author: 'Eng.º António Domingos',
      role: 'Promotor Imobiliário',
      organization: 'Investimentos Camama, Lda',
    },
    suggestedCatalogIds: ['terreno-loteado-palanca', 'inertes-obra-m3'],
  },
  {
    id: 'casas-inacabadas-viana',
    title: 'Núcleo de Casas Inacabadas T3',
    category: 'Casas Inacabadas',
    location: 'Viana, Luanda',
    year: '2025',
    areaSqm: 540,
    durationWeeks: 10,
    summary:
      'Construção de 4 moradias T3 em regime de casa inacabada com estrutura antissísmica, cobertura em placa, reboco exterior e fossa séptica executada.',
    materials: ['Alvenaria Estrutural', 'Laje Aligeirada', 'Cimento Cimangola'],
    schematicType: 'unfinished-house',
    imageAlt: 'Alçado técnico de moradia T3 inacabada em fase de alvenaria e cobertura',
    clientQuote: {
      text: 'Comprar a casa já levantada pela Ohy Angola poupou-me meses de obra pesada e permitiu-me escolher todos os acabamentos interiores.',
      author: 'Joana Pedro',
      role: 'Cliente Particular',
      organization: 'Urbanização Nova Viana',
    },
    suggestedCatalogIds: ['casa-inacabada-t3', 'trabalhadores-eventuais'],
  },
];

export const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Atendimento & Levantamento no Terreno',
    description:
      'Recebemos o seu pedido na nossa sede na Palanca Nova ou online, visitamos o lote/obra e avaliamos as necessidades técnicas reais.',
  },
  {
    step: '02',
    title: 'Projeto, Orçamento & Cronograma',
    description:
      'Apresentamos planta ou proposta detalhada em Kwanzas com discriminação de materiais, inertes, equipa necessária e prazos de entrega.',
  },
  {
    step: '03',
    title: 'Mobilização de Inertes & Equipa',
    description:
      'Fornecemos areia, brita, blocos e alocamos trabalhadores especializados sob supervisão de mestre de obras experiente.',
  },
  {
    step: '04',
    title: 'Entrega Formal & Acompanhamento',
    description:
      'Concluímos a transmissão do terreno, imóvel, casa inacabada ou empreitada com faturação oficial e suporte contínuo.',
  },
];

export const BUSINESS_DIVISIONS: BusinessDivision[] = [
  {
    slug: 'construcao-civil',
    code: '01',
    title: 'Construção Civil',
    subtitle: 'Empreitadas gerais, estruturas e obras chave na mão',
    summary:
      'Execução integral ou faseada de moradias, edifícios residenciais, muros de vedação, armazéns e ampliações com direção técnica e controlo rigoroso de materiais.',
    coverage: 'Luanda & Províncias',
    typicalTimeline: '8 a 20 semanas',
    deliverables: [
      'Implantação topográfica e fundações em betão armado',
      'Alvenaria, estrutura, reboco e cobertura completa',
      'Instalações elétricas, hidráulicas e acabamentos',
      'Relatórios semanais de obra e medição transparente',
    ],
    projectType: 'Construção Civil',
    schematicType: 'civil-work',
    imageUrl: '/assets/aistudio/515050174_1260883478747478_7978474961181161862_n_c218206b.jpg',
    catalogIds: ['construcao-civil-empreitada', 'vivenda-t4-chave-mao'],
    galleryIds: ['obra-palanca-nova', 'vivenda-talatona-design'],
  },
  {
    slug: 'loteamentos-terrenos',
    code: '02',
    title: 'Loteamento & Venda de Terrenos',
    subtitle: 'Parcelamento topográfico e lotes urbanizados',
    summary:
      'Demarcação, loteamento e venda de terrenos de 300 m² a 600 m²+ com arruamentos abertos, marcos físicos e dossiê técnico preparado para escritura.',
    coverage: 'Palanca, Camama, Viana e Belas',
    typicalTimeline: 'Escritura em 2 semanas',
    deliverables: [
      'Levantamento topográfico com coordenadas georreferenciadas',
      'Demarcação presencial com marcos de betão',
      'Acesso viário consolidado para camiões de obra',
      'Apoio documental junto da administração municipal',
    ],
    projectType: 'Compra de Terreno / Lote',
    schematicType: 'land-plot',
    catalogIds: ['terreno-loteado-palanca'],
    galleryIds: ['loteamento-camama'],
  },
  {
    slug: 'imoveis-casas-inacabadas',
    code: '03',
    title: 'Imóveis & Casas Inacabadas',
    subtitle: 'Moradias estruturadas e imóveis prontos a personalizar',
    summary:
      'Comercialização de casas inacabadas em estrutura sólida de betão armado e vivendas concluídas, com opção de adjudicar os acabamentos diretamente à Ohy Angola.',
    coverage: 'Kilamba Kiaxi, Viana e Talatona',
    typicalTimeline: 'Entrega imediata (3 semanas)',
    deliverables: [
      'Estrutura antissísmica, pilares, vigas e cobertura concluída',
      'Planta de distribuição T3/T4 com quintal murado',
      'Orçamento opcional para conclusão de acabamentos',
      'Visita presencial agendada com técnico da sede',
    ],
    projectType: 'Casa Inacabada / Imóvel',
    schematicType: 'unfinished-house',
    catalogIds: ['casa-inacabada-t3', 'vivenda-t4-chave-mao'],
    galleryIds: ['casas-inacabadas-viana', 'obra-palanca-nova'],
  },
  {
    slug: 'inertes-materiais',
    code: '04',
    title: 'Fornecimento de Inertes',
    subtitle: 'Areia lavada, brita basáltica, burgau e blocos',
    summary:
      'Abastecimento contínuo de estaleiros em camiões basculantes de 16 m³ ou packs mensais, com cubagem certificada e descarga direta na sua obra.',
    coverage: 'Toda a Província de Luanda',
    typicalTimeline: '24 a 72 horas úteis',
    deliverables: [
      'Areia lavada do rio e areia amarela peneirada',
      'Brita nº 1, brita nº 2 e burgau selecionado',
      'Blocos vibrados de 15 cm e 20 cm de alta resistência',
      'Guia de entrega com cálculo de frete a partir da Palanca Nova',
    ],
    projectType: 'Fornecimento de Inertes',
    schematicType: 'aggregates',
    catalogIds: ['inertes-obra-m3'],
    galleryIds: ['obra-palanca-nova'],
  },
  {
    slug: 'trabalhadores-eventuais',
    code: '05',
    title: 'Trabalhadores Eventuais',
    subtitle: 'Prestação de serviços com equipas verificadas em obra',
    summary:
      'Contratação ágil de equipas de pedreiros, armadores de ferro, carpinteiros, canalizadores, pintores e ajudantes por semana ou mês sob supervisão técnica.',
    coverage: 'Luanda & Obras Contratadas',
    typicalTimeline: 'Mobilização em 48 horas',
    deliverables: [
      'Equipas de 5 a 10 profissionais lideradas por mestre de obras',
      'Substituição imediata garantida em caso de ausência',
      'Flexibilidade semanal ou mensal sem encargos de recrutamento',
      'Faturação formal emitida com NIF 5171169195',
    ],
    projectType: 'Contratação de Trabalhadores',
    schematicType: 'workforce',
    catalogIds: ['trabalhadores-eventuais', 'construcao-civil-empreitada'],
    galleryIds: ['casas-inacabadas-viana', 'obra-palanca-nova'],
  },
  {
    slug: 'arquitetura-design',
    code: '06',
    title: 'Arquitetura & Design',
    subtitle: 'Projetos 3D, especialidades e design de interiores',
    summary:
      'Conceção arquitetónica contemporânea adaptada ao clima angolano, modelação 3D, design de interiores e compatibilização de especialidades para obras residenciais e comerciais.',
    coverage: 'Nacional (Presencial & Digital)',
    typicalTimeline: '3 a 6 semanas (Projeto)',
    deliverables: [
      'Estudo prévio, plantas cotadas e maquete 3D fotorrealista',
      'Projeto de arquitetura e mapa de quantidades para orçamentação',
      'Design de interiores, cozinha, marcenaria e iluminação',
      'Acompanhamento artístico durante a execução em obra',
    ],
    projectType: 'Construção Civil',
    schematicType: 'civil-work',
    imageUrl: '/src/assets/images/hero_atelier_interior_1796988115042.jpg',
    catalogIds: ['vivenda-t4-chave-mao', 'construcao-civil-empreitada'],
    galleryIds: ['vivenda-talatona-design'],
  },
];

