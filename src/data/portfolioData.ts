import { PortfolioCategory, PortfolioProjectItem } from '../types';
import { COMPANY_INFO } from '../config/company';

export const PORTFOLIO_CATEGORIES: PortfolioCategory[] = [
  'Todos',
  'Construção civil',
  'Arquitectura',
  'Design',
  'Acabamentos e remodelações',
  'Projectos imobiliários',
  'Terrenos e loteamentos',
  'Granito e mármore',
  'Outros serviços especializados',
];

export const DEFAULT_PORTFOLIO_PROJECTS: PortfolioProjectItem[] = [
  {
    id: 'showcase-oficial-ohy-obras',
    title: 'Registo Oficial de Obras em Execução — OHY ANGOLA',
    category: 'Construção civil',
    description:
      'Painel institucional oficial com fotografias reais de intervenções da OHY ANGOLA, incluindo execução de estruturas em betão armado, armaduras de ferro, alvenarias, casas em construção e cobertura.',
    imageUrl: COMPANY_INFO.bannerUrl,
    locationNote: 'Material fotográfico oficial fornecido pela empresa',
    isOfficialShowcase: true,
    order: 1,
  },
  {
    id: 'slot-arquitectura',
    title: 'Portfólio de Arquitectura',
    category: 'Arquitectura',
    description:
      'Espaço reservado para publicação de projectos arquitectónicos, plantas e estudos 3D oficiais da OHY ANGOLA através do Painel Administrativo.',
    imageUrl: null,
    locationNote: 'Espaço reservado para actualização',
    isOfficialShowcase: false,
    order: 2,
  },
  {
    id: 'slot-design',
    title: 'Portfólio de Design de Interiores & Espaços',
    category: 'Design',
    description:
      'Espaço reservado para fotografias oficiais de projectos de design desenvolvidos pela empresa.',
    imageUrl: null,
    locationNote: 'Espaço reservado para actualização',
    isOfficialShowcase: false,
    order: 3,
  },
  {
    id: 'slot-acabamentos',
    title: 'Acabamentos e Remodelações',
    category: 'Acabamentos e remodelações',
    description:
      'Espaço reservado para fotografias reais de obras concluídas em fase de acabamentos, pintura e remodelação.',
    imageUrl: null,
    locationNote: 'Espaço reservado para actualização',
    isOfficialShowcase: false,
    order: 4,
  },
  {
    id: 'slot-imobiliarios',
    title: 'Projectos Imobiliários & Casas Inacabadas',
    category: 'Projectos imobiliários',
    description:
      'Espaço reservado para apresentação fotográfica de imóveis e casas inacabadas disponibilizadas pela OHY ANGOLA, LDA.',
    imageUrl: null,
    locationNote: 'Espaço reservado para actualização',
    isOfficialShowcase: false,
    order: 5,
  },
  {
    id: 'slot-terrenos',
    title: 'Terrenos e Loteamentos',
    category: 'Terrenos e loteamentos',
    description:
      'Espaço reservado para fotografias reais e levantamentos visuais das áreas loteadas e terrenos disponíveis.',
    imageUrl: null,
    locationNote: 'Espaço reservado para actualização',
    isOfficialShowcase: false,
    order: 6,
  },
  {
    id: 'slot-granito-marmore',
    title: 'Trabalhos em Granito e Mármore',
    category: 'Granito e mármore',
    description:
      'Espaço reservado para fotografias reais de bancadas, escadarias e revestimentos em granito e mármore executados pela equipa.',
    imageUrl: null,
    locationNote: 'Espaço reservado para actualização',
    isOfficialShowcase: false,
    order: 7,
  },
  {
    id: 'slot-outros-servicos',
    title: 'Outros Serviços Especializados',
    category: 'Outros serviços especializados',
    description:
      'Espaço reservado para registo fotográfico de fornecimento de inertes, aluguer de materiais e prestação de serviços técnicos.',
    imageUrl: null,
    locationNote: 'Espaço reservado para actualização',
    isOfficialShowcase: false,
    order: 8,
  },
];
