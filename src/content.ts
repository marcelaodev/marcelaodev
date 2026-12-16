export interface Package {
  id: string;
  name: string;
  price: string;
  priceNote: string;
  pitch: string;
  turnaround: string;
  features: string[];
  cta: string;
  featured?: boolean;
  badge?: string;
}

export const packages: Package[] = [
  {
    id: 'spec-loop',
    name: 'Spec Loop',
    price: 'US$ 450',
    priceNote: 'fechado · valor de fundador',
    pitch: 'Teste uma mensagem afiada antes de fechar o kit completo.',
    turnaround: '4 dias úteis',
    features: [
      '1 loop 3D de 6 segundos',
      'Exportações 9:16 + 1:1',
      'Cena e tipografia cinética sob medida',
      'Sound design sintetizado',
      '1 rodada de ajustes',
      'Direitos comerciais completos',
    ],
    cta: 'Começar um Spec Loop',
  },
  {
    id: 'launch-loop',
    name: 'Launch Loop',
    price: 'US$ 950',
    priceNote: 'fechado · valor de fundador',
    pitch: 'O pacote completo para o dia do lançamento do seu produto ou feature.',
    turnaround: '7 dias úteis',
    badge: 'Mais popular',
    featured: true,
    features: [
      '1 loop principal de 6–8 segundos',
      '9:16, 1:1, 16:9 + pôsteres',
      '2 variações de copy / gancho',
      'Sound design + legendas embutidas',
      'Primeiro corte em 48h',
      '2 rodadas de ajustes',
      '3 ganchos + legendas prontas para postar',
    ],
    cta: 'Quero um Launch Loop',
  },
  {
    id: 'launch-kit',
    name: 'Launch Kit',
    price: 'US$ 1.900',
    priceNote: 'fechado · valor de fundador',
    pitch: 'Uma semana de conteúdo de lançamento a partir de um único briefing.',
    turnaround: '10 dias úteis',
    features: [
      '3 loops de 6s: gancho, recurso, CTA',
      'Todos os formatos: vertical, quadrado, horizontal',
      'Roteiro + storyboard antes da produção',
      'Sound design + legendas embutidas',
      '3 ganchos + 6 legendas prontas',
      '2 rodadas de ajustes',
      'Arquivos-fonte das cenas inclusos',
    ],
    cta: 'Quero o Launch Kit',
  },
  {
    id: 'webgl-hero',
    name: 'WebGL Hero',
    price: 'US$ 2.800',
    priceNote: 'a partir de · projeto · valor de fundador',
    pitch: 'Uma versão viva do seu loop, incorporada à sua landing page.',
    turnaround: '2–3 semanas',
    features: [
      'Hero ou seção em Three.js sob medida',
      'Interativo, responsivo e com a sua cara',
      'Orçamento de performance mobile + pôster de fallback',
      'Modo de movimento reduzido incluso',
      'PR de integração no seu repositório',
      '30 dias de correção de bugs',
    ],
    cta: 'Escopar um WebGL Hero',
  },
];

export const addOns = [
  { name: 'Variação extra de gancho', price: '+US$ 120', note: 'Nova headline + ritmo em uma cena existente.' },
  { name: 'B-roll com IA', price: '+US$ 350', note: '2–3 transições cinematográficas, com cor combinada e editadas no corte.' },
  { name: 'Entrega expressa', price: '+40%', note: 'Primeiro corte em 24h, final em 72h.' },
  { name: 'Rodada extra de ajustes', price: '+US$ 150', note: 'Para quando o escopo muda depois da segunda rodada.' },
];

export const processSteps = [
  {
    number: '01',
    title: 'Envie o briefing assíncrono',
    body: 'Dois minutos, sem reunião. Conte o que você está lançando, para quem, e a única coisa que o loop precisa comunicar.',
    meta: '2 MIN',
  },
  {
    number: '02',
    title: 'Primeiro corte em 48 horas',
    body: 'Você recebe um link privado com cena, tipografia, movimento e som. A partir daí, refinamos o rumo juntos.',
    meta: '48 H',
  },
  {
    number: '03',
    title: 'Ajustes por timestamp',
    body: 'Comentários tipo “0:02 — aumenta o logo”. Sem calls, sem pastas compartilhadas, sem status. Duas rodadas assíncronas inclusas.',
    meta: '2 RODADAS',
  },
  {
    number: '04',
    title: 'Publique tudo',
    body: 'MP4s finais em todos os formatos, pôsteres, ganchos e legendas chegam numa pasta organizada. Posta, lança, segue o jogo.',
    meta: 'DIA 4–10',
  },
];

export const faqs = [
  {
    q: 'Por que isso é mais barato que um estúdio tradicional?',
    a: 'Escopo fechado, um motor de cenas Three.js reutilizável e nenhum gerente de conta no meio. Você paga por craft e iteração, não por reuniões. Os valores de fundador valem para os cinco primeiros projetos; depois, sobem cerca de 30%.',
  },
  {
    q: 'O que você precisa de mim para começar?',
    a: 'Nome e URL do produto, a mensagem principal do loop, cores ou arquivos de marca (se tiver) e uma data limite, se existir. Se você só tem uma ideia na cabeça, já basta — o formulário de briefing te guia.',
  },
  {
    q: 'Você usa modelos de vídeo com IA?',
    a: 'Com seletividade. A cena principal — tipografia, ritmo, cores da marca, momentos do produto — é feita em Three.js para ser exata e editável. Quando um B-roll atmosférico deixa o corte melhor, uso modelos de vídeo nesses planos e digo exatamente onde eles entram.',
  },
  {
    q: 'Preciso entrar em uma call?',
    a: 'Não. Tudo pode acontecer de forma assíncrona pelo briefing, e-mail e comentários com timestamp. Se uma conversa de dez minutos for realmente mais rápida, eu sugiro — mas nunca é obrigatório.',
  },
  {
    q: 'Como funcionam os ajustes?',
    a: 'Mande uma lista ou uma gravação curta com timestamps. Duas rodadas estão inclusas no Launch Loop e no Launch Kit; uma no Spec Loop. Cada rodada cobre mudanças de copy, ritmo, cor e movimento dentro da direção combinada.',
  },
  {
    q: 'Quem é dono dos vídeos finais?',
    a: 'Você, com direitos comerciais completos após o pagamento final. Eu mantenho o direito de mostrar o trabalho no meu portfólio, a menos que combinemos sigilo por escrito.',
  },
  {
    q: 'E se o primeiro corte não acertar?',
    a: 'Se o primeiro corte não corresponder ao briefing, eu refaço a direção do zero uma vez, sem custo extra, antes do pagamento da segunda metade. Se você cancelar antes do primeiro corte, o sinal é devolvido ou vira crédito no estúdio.',
  },
  {
    q: 'Como funcionam os pagamentos?',
    a: '50% para reservar a sua vaga e 50% na aprovação final. Envio uma cobrança por Stripe ou PayPal, em dólar (US$). Sem mensalidades e sem renovação automática.',
  },
  {
    q: 'Consigo editar a cena depois?',
    a: 'O Launch Kit inclui os arquivos-fonte. No Spec Loop e no Launch Loop, os fontes podem ser adicionados como extra, ou você pode evoluir para um WebGL Hero e ter uma versão viva no seu site.',
  },
];

export const specimenNotes = [
  {
    scene: 'orbit' as const,
    id: 'orbit',
    index: '01',
    title: 'Orbit',
    use: 'Lançamentos e versões',
    note: 'Objeto central iridescente, anéis orbitais e tipografia display.',
  },
  {
    scene: 'kinetic' as const,
    id: 'kinetic',
    index: '02',
    title: 'Kinetic Grid',
    use: 'Promessas ousadas e features',
    note: 'Tipografia cinética empilhada, blocos de destaque e geometria flutuante.',
  },
  {
    scene: 'ribbon' as const,
    id: 'ribbon',
    index: '03',
    title: 'Ribbon',
    use: 'Momentos de marca e anúncios',
    note: 'Nós de metal líquido, serifa editorial e brilho suave.',
  },
];

export const stats = [
  { value: '48h', label: 'até o primeiro corte' },
  { value: '6s', label: 'feito para o feed' },
  { value: '3', label: 'formatos inclusos' },
  { value: '0', label: 'reuniões obrigatórias' },
];
