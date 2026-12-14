import { ServiceItem, ServiceName } from '../types';
import { COMPANY_INFO } from '../config/company';

export const SERVICE_NAMES: ServiceName[] = [
  'Construção civil e obras públicas',
  'Arquitectura e design',
  'Acabamentos e remodelações',
  'Loteamento de terrenos',
  'Compra e venda de terrenos e imóveis',
  'Comercialização de inertes',
  'Aluguer de materiais de construção',
  'Contratação de trabalhadores eventuais',
  'Serviços especializados',
];

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'construcao-civil',
    slug: 'construcao-civil',
    code: '01',
    name: 'Construção civil e obras públicas',
    shortDescription:
      'Execução integral de edificações residenciais, comerciais e intervenções de obra pública com rigor estrutural e acompanhamento técnico.',
    fullDescription:
      'A OHY ANGOLA, LDA. assegura o planeamento, execução e fiscalização de obras de construção civil, desde fundações e estruturas de betão armado até à entrega final da edificação ou intervenção pública.',
    solutions: [
      'Fundações, sapatas, vigas e lajes em betão armado',
      'Levantamento estrutural de moradias e edifícios',
      'Muros de vedação, drenagens e infra-estruturas locais',
      'Gestão técnica de estaleiro e cronograma de execução',
    ],
    imageUrl: COMPANY_INFO.bannerUrl,
    referencePriceAoa: 295000,
    unitLabel: 'por m² (referência base)',
    leadTimeLabel: 'Sob medição em obra',
    active: true,
    order: 1,
  },
  {
    id: 'arquitetura-design',
    slug: 'arquitetura-design',
    code: '02',
    name: 'Arquitectura e design',
    shortDescription:
      'Concepção de projectos arquitectónicos, plantas técnicas, estudos de funcionalidade e design de espaços adaptados ao contexto angolano.',
    fullDescription:
      'Desenvolvemos projectos de arquitectura e design focados no aproveitamento eficiente dos lotes, conforto térmico, estética contemporânea e compatibilidade técnica para execução em obra.',
    solutions: [
      'Estudos prévios, anteprojectos e plantas arquitectónicas',
      'Projectos de design de interiores e mobiliário fixo',
      'Organização espacial para habitações, lojas e escritórios',
      'Acompanhamento técnico de conformidade durante a obra',
    ],
    imageUrl: null,
    referencePriceAoa: null,
    unitLabel: 'Sob orçamento técnico',
    leadTimeLabel: 'Conforme complexidade',
    active: true,
    order: 2,
  },
  {
    id: 'acabamentos-remodelacoes',
    slug: 'acabamentos-remodelacoes',
    code: '03',
    name: 'Acabamentos e remodelações',
    shortDescription:
      'Conclusão de casas inacabadas, revestimentos, pintura, carpintaria, aplicação de pedra natural e renovação completa de espaços.',
    fullDescription:
      'Transformamos estruturas inacabadas ou imóveis existentes em espaços prontos a habitar ou operar comercialmente, com controlo de qualidade em cada etapa de acabamento.',
    solutions: [
      'Conclusão integral de moradias e imóveis inacabados',
      'Reboco, estuque, revestimento cerâmico e pintura',
      'Aplicação de granito, mármore e bancadas técnicas',
      'Reabilitação de cozinhas, casas de banho e fachadas',
    ],
    imageUrl: null,
    referencePriceAoa: null,
    unitLabel: 'Por vistoria no local',
    leadTimeLabel: 'Conforme área a intervir',
    active: true,
    order: 3,
  },
  {
    id: 'loteamento-terrenos',
    slug: 'loteamento-terrenos',
    code: '04',
    name: 'Loteamento de terrenos',
    shortDescription:
      'Parcelamento organizado de terrenos, demarcação física de lotes e preparação de vias de acesso para implantação segura de projectos.',
    fullDescription:
      'Realizamos loteamentos estruturados com definição clara de limites, abertura de acessos e organização espacial que valoriza o investimento fundiário e facilita a construção futura.',
    solutions: [
      'Parcelamento e demarcação de lotes residenciais e comerciais',
      'Alinhamento físico e organização de arruamentos internos',
      'Apoio técnico na verificação de dimensões de terreno',
      'Preparação inicial de áreas para implantação de obras',
    ],
    imageUrl: null,
    referencePriceAoa: null,
    unitLabel: 'Por lote / dimensão',
    leadTimeLabel: 'Disponibilidade na sede',
    active: true,
    order: 4,
  },
  {
    id: 'compra-venda-imoveis',
    slug: 'compra-venda-imoveis',
    code: '05',
    name: 'Compra e venda de terrenos e imóveis',
    shortDescription:
      'Comercialização de terrenos loteados, imóveis concluídos e casas inacabadas com atendimento transparente e acompanhamento presencial.',
    fullDescription:
      'Intermediamos e comercializamos terrenos, casas inacabadas e imóveis prontos, garantindo visitas presenciais, clareza documental e encaminhamento para eventual conclusão de obra.',
    solutions: [
      'Venda de terrenos demarcados em zonas de expansão',
      'Comercialização de casas inacabadas em fase estrutural',
      'Venda de imóveis residenciais e espaços comerciais',
      'Agendamento de visitas acompanhadas a partir da Palanca Nova',
    ],
    imageUrl: null,
    referencePriceAoa: 6500000,
    unitLabel: 'desde (lotes de referência)',
    leadTimeLabel: 'Visitas agendáveis',
    active: true,
    order: 5,
  },
  {
    id: 'comercializacao-inertes',
    slug: 'comercializacao-inertes',
    code: '06',
    name: 'Comercialização de inertes',
    shortDescription:
      'Fornecimento de areia, brita, burgau e materiais agregados essenciais para betão, alvenaria e pavimentação.',
    fullDescription:
      'Asseguramos o fornecimento regular de inertes para obras particulares e empreitadas, com controlo de quantidade e coordenação logística de descarga diretamente no estaleiro.',
    solutions: [
      'Fornecimento de areia lavada e areia para alvenaria/reboco',
      'Brita e burgau para betão estrutural e drenagens',
      'Cargas pontuais ou fornecimento programado de obra',
      'Facturação oficial emitida pela OHY ANGOLA, LDA.',
    ],
    imageUrl: null,
    referencePriceAoa: 280000,
    unitLabel: 'por carga de referência',
    leadTimeLabel: 'Entrega programada',
    active: true,
    order: 6,
  },
  {
    id: 'aluguer-materiais',
    slug: 'aluguer-materiais',
    code: '07',
    name: 'Aluguer de materiais de construção',
    shortDescription:
      'Disponibilização temporária de cofragens, andaimes, escoramentos e equipamentos auxiliares de apoio à execução de obras.',
    fullDescription:
      'Reduza custos de imobilização em obra através do aluguer de equipamentos e materiais de apoio técnico por períodos diários, semanais ou mensais mediante disponibilidade em armazém.',
    solutions: [
      'Andaimes metálicos e estruturas de apoio em altura',
      'Escoras e elementos de cofragem para lajes e vigas',
      'Equipamentos auxiliares de estaleiro sob contrato',
      'Planos de aluguer ajustados à duração da sua etapa',
    ],
    imageUrl: null,
    referencePriceAoa: null,
    unitLabel: 'Por período e equipamento',
    leadTimeLabel: 'Sob consulta de stock',
    active: true,
    order: 7,
  },
  {
    id: 'trabalhadores-eventuais',
    slug: 'trabalhadores-eventuais',
    code: '08',
    name: 'Contratação de trabalhadores eventuais',
    shortDescription:
      'Prestação de serviços com mão-de-obra operacional e técnica para reforço de obras, manutenção e execuções pontuais.',
    fullDescription:
      'Disponibilizamos trabalhadores eventuais em regime de prestação de serviços pela OHY ANGOLA, LDA. (pedreiros, armadores, serventes, pintores e oficiais), evitando burocracia de recrutamento avulso.',
    solutions: [
      'Pedreiros, armadores de ferro e carpinteiros de cofragem',
      'Pintores, canalizadores, electricistas e ladrilhadores',
      'Serventes e equipas de apoio para carga e limpeza de obra',
      'Contratação formal por tarefa, semana ou duração da obra',
    ],
    imageUrl: null,
    referencePriceAoa: 450000,
    unitLabel: 'por equipa / semana (ref.)',
    leadTimeLabel: 'Mobilização rápida',
    active: true,
    order: 8,
  },
  {
    id: 'servicos-especializados',
    slug: 'servicos-especializados',
    code: '09',
    name: 'Serviços especializados',
    shortDescription:
      'Trabalhos técnicos específicos, consultoria de obra, orçamentação técnica, aplicação de granito e mármore e soluções à medida.',
    fullDescription:
      'Prestamos serviços especializados para necessidades técnicas concretas, incluindo trabalhos em pedra natural (granito e mármore), levantamento de quantidades, vistoria técnica e assistência operacional.',
    solutions: [
      'Corte, acabamento e aplicação de granito e mármore',
      'Levantamento de medidas e elaboração de mapas de quantidades',
      'Vistorias técnicas para compra de terrenos ou imóveis',
      'Soluções personalizadas de engenharia, design e manutenção',
    ],
    imageUrl: null,
    referencePriceAoa: null,
    unitLabel: 'Sob proposta técnica',
    leadTimeLabel: 'Agendamento direto',
    active: true,
    order: 9,
  },
];
