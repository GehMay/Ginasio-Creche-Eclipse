// Crônicas da Vila Lunária. Texto original do projeto. Capítulos trancados nunca saem do servidor.
// Condições: { capturados: N } | { tipo: 'lunar' } | { insignia: true } | { estadias: N } | { todos_tipos: true } | { especial: true }
export const CAPITULOS = [
  {
    id: 'noite-partida', tipo: 'lenda', titulo: 'A noite em que a lua se partiu', condicao: {},
    dica: 'Este capítulo está sempre aberto.',
    texto: [
      'Antes da Vila Lunária ter nome, havia só uma colina e uma lua inteira. Diz a lenda que, numa noite sem vento, a lua se partiu em sete pedaços e que cada pedaço caiu num canto diferente do mundo.',
      'Onde a luz tocou o chão, algo despertou: pequenos seres feitos de luz que aprendeu a andar. Os moradores os chamaram de lumis. Nenhum é igual a outro, mas todos carregam, escondida, a cor do fragmento de onde vieram.',
      'Os anciãos dizem que a lua nunca se recompôs de verdade. Por isso ela muda de forma no céu: está sempre procurando as partes que faltam.',
    ],
    misterio: 'Se a lua procura seus pedaços, por que ela os deixaria cair?',
  },
  {
    id: 'registro-da-vila', tipo: 'lenda', titulo: 'O Registro da Vila', condicao: { capturados: 1 },
    dica: 'Capture o seu primeiro lumi.',
    texto: [
      'A primeira página do Registro da Vila é uma regra, e todo treinador a decora: nem todo lumi é igual em raridade.',
      'Os Comuns vivem perto de qualquer lampião. Os Raros só aparecem a quem espera. Acima deles ficam três ordens que nenhuma orbe prende: os Míticos, chamados de Sem-Nome; os Lendários, os Guardiões dos fragmentos; e os Divinos, os que já estavam aqui quando a lua ainda era inteira.',
      'Esses três só se deixam levar por quem Selene julgar digno. Ninguém sabe ao certo qual é o critério. O Registro diz apenas: "Eles escolhem. Ela confirma."',
    ],
    misterio: 'O Registro tem uma folha em branco depois dos Divinos. Quem a arrancou?',
  },
  {
    id: 'sete-fragmentos', tipo: 'lenda', titulo: 'Os Sete Fragmentos', condicao: { capturados: 3 },
    dica: 'Tenha 3 espécies diferentes no Lumidex.',
    texto: [
      'Lunar, Penumbra, Névoa, Cristal, Raiz, Maré e Engrenagem: sete fragmentos, sete naturezas. Quem olha com atenção percebe que cada uma se lembra de duas outras e esquece o resto.',
      'Os velhos treinadores desenham os sete num círculo e dizem que o círculo é um relógio: a hora de cada fragmento é a hora em que ele vence os dois seguintes.',
      'Mas um círculo só fecha se o último toca o primeiro. Alguém já viu a Engrenagem vencer a Lunar e a Penumbra? Já. Só que ninguém sabe quando.',
    ],
    misterio: 'Se o círculo fecha, onde começa o primeiro fragmento?',
  },
  {
    id: 'fragmento-lunar', tipo: 'lenda', titulo: 'A Primeira Luz', condicao: { tipo: 'lunar' },
    dica: 'Capture um lumi do tipo Lunar.',
    texto: ['O fragmento Lunar caiu mais manso que os outros, e por isso foi o primeiro a ser encontrado. Os lumis Lunares brilham pouco de dia e muito quando alguém está triste.', 'Dizem que a primeira lumi a andar na Vila acompanhou uma criança perdida até em casa, iluminando cada degrau com o próprio corpo.'],
    misterio: 'Ela nunca foi vista de novo, mas a casa da criança ainda tem um degrau que brilha.',
  },
  {
    id: 'fragmento-penumbra', tipo: 'lenda', titulo: 'O que dorme no avesso da lua', condicao: { tipo: 'penumbra' },
    dica: 'Capture um lumi do tipo Penumbra.',
    texto: ['Todo fragmento tem um lado voltado para o céu e outro para a terra. A Penumbra é o lado que a lua esconde. Seus lumis têm olhos dourados e dormem de dia debaixo das pedras.', 'Selene diz que a Penumbra não é o oposto da Lunar. É a mesma luz, só que cansada.'],
    misterio: 'Se for a mesma luz, por que as duas se estranham tanto?',
  },
  {
    id: 'fragmento-nevoa', tipo: 'lenda', titulo: 'O coro das neblinas', condicao: { tipo: 'nevoa' },
    dica: 'Capture um lumi do tipo Névoa.',
    texto: ['Nas manhãs frias, a névoa sobe do vale cantando baixinho. Quem se aproxima ouve o próprio nome, dito por uma voz que quase conhece.', 'Os lumis de Névoa guardam esse canto no peito. Um treinador que conseguir ouvi-lo inteiro, dizem, descobre algo que esqueceu.'],
    misterio: 'O canto tem sete notas. Só seis já foram anotadas.',
  },
  {
    id: 'fragmento-cristal', tipo: 'lenda', titulo: 'As lágrimas da lua', condicao: { tipo: 'cristal' },
    dica: 'Capture um lumi do tipo Cristal.',
    texto: ['Quando a lua se partiu, chorou. As lágrimas endureceram no ar e caíram como cristais nas montanhas. Os lumis de Cristal nasceram dentro delas.', 'Cada cristal guarda uma lembrança. Quem o segura contra a luz vê, por um instante, uma noite que não viveu.'],
    misterio: 'Um cristal da Vila mostra sempre a mesma cena: uma porta sem casa ao redor.',
  },
  {
    id: 'fragmento-raiz', tipo: 'lenda', titulo: 'A árvore que cresce para baixo', condicao: { tipo: 'raiz' },
    dica: 'Capture um lumi do tipo Raiz.',
    texto: ['No bosque atrás da creche há uma árvore cujas folhas ficam enterradas e cujas raízes tocam o céu. Os lumis de Raiz brotam ali ao amanhecer, ainda dormindo.', 'Os jardineiros da Vila juram que, nas noites de lua nova, a árvore troca de lado.'],
    misterio: 'Alguém enterrou algo entre as folhas. A terra está fofa demais.',
  },
  {
    id: 'fragmento-mare', tipo: 'lenda', titulo: 'A maré que puxa duas vezes', condicao: { tipo: 'mare' },
    dica: 'Capture um lumi do tipo Maré.',
    texto: ['A lua puxa o mar, e o mar, em troca, empresta à lua suas águas escuras. Por isso a Vila tem duas marés por dia, e as duas sobem.', 'Os lumis de Maré sentem a lua mesmo debaixo da água. Quando um deles vem à praia fora de hora, os pescadores recolhem as redes.'],
    misterio: 'Na última maré alta apareceu uma pegada molhada que sobe a colina e termina na porta da creche.',
  },
  {
    id: 'fragmento-engrenagem', tipo: 'lenda', titulo: 'O relojoeiro de marfim', condicao: { tipo: 'engrenagem' },
    dica: 'Capture um lumi do tipo Engrenagem.',
    texto: ['O sétimo fragmento não caiu: foi encontrado. Um relojoeiro da Vila, sem nome registrado, o desmontou e remontou como uma engrenagem que mede as fases da lua.', 'Os lumis de Engrenagem têm um tique-taque no lugar do coração. Eles nunca se atrasam e nunca contam quanto tempo falta.'],
    misterio: 'O relógio da praça marca uma hora que não existe nos outros relógios.',
  },
  {
    id: 'selene', tipo: 'lenda', titulo: 'Selene', condicao: { insignia: true },
    dica: 'Vença a Líder e conquiste a Insígnia Eclipse.',
    texto: [
      'Ninguém sabe quando Selene chegou à Vila Lunária. Os registros mais antigos já a citam como Líder, e os mais antigos ainda a citam como "a que acende as luzes".',
      'Ela mantém o ginásio para testar quem merece cuidar de lumis, e a creche para que nenhum lumi cansado fique sem teto. Diz que as duas coisas são a mesma lição: quem luta precisa saber descansar.',
      'A Insígnia Eclipse que ela entrega não é só um prêmio. É uma lua pequena e escura, e dizem que ela esquenta um pouco quando o dono está perto de um segredo.',
    ],
    misterio: 'A insígnia esquentou duas vezes desde que você a ganhou. Onde você estava?',
  },
  {
    id: 'diario-rasgado', tipo: 'misterio', titulo: 'O diário rasgado', condicao: { estadias: 1 },
    dica: 'Conclua uma estadia na creche.',
    texto: [
      'Toda estadia termina com uma última página no diário. Mas as equipes da creche notaram que, às vezes, o diário tem uma linha a mais, escrita de madrugada, numa letra que ninguém reconhece.',
      'As frases são curtas: "ele sonhou com a torre", "ela perguntou pelo Divino", "o terceiro degrau está quente". Quando a equipe tenta copiar, a tinta some.',
      'Selene lê as linhas a sós e depois guarda o diário numa gaveta que sempre fica trancada.',
    ],
    misterio: 'Quem escreve no diário quando a creche está vazia?',
  },
  {
    id: 'torre-sem-porta', tipo: 'misterio', titulo: 'A torre sem porta', condicao: { capturados: 10 },
    dica: 'Registre 10 espécies diferentes no Lumidex.',
    texto: [
      'Nas noites de lua cheia, quem sobe a colina vê uma torre que não existe de dia. Não tem porta, não tem janela, e a sombra dela aponta para a lua em vez de para o chão.',
      'Os treinadores mais curiosos já tentaram rodear a torre. Todos voltam sabendo uma coisa a mais e esquecendo uma coisa a menos, e nenhum consegue dizer quais.',
      'Um lumi Mítico foi visto uma única vez diante dela, imóvel, como quem espera uma chave.',
    ],
    misterio: 'Se a torre não tem porta, o que o lumi esperava que fosse aberto?',
  },
  {
    id: 'sem-nome', tipo: 'misterio', titulo: 'Os que não se capturam', condicao: { especial: true },
    dica: 'Receba um lumi Mítico, Lendário ou Divino das mãos de Selene.',
    texto: [
      'Você segura agora algo que nenhuma orbe prende. Selene não o deu por mérito de força: deu por algo que viu em você, e não disse o quê.',
      'Os Míticos, Lendários e Divinos não obedecem. Acompanham. Se um dia você os decepcionar, não vão fugir: vão apenas deixar de responder, e isso é pior.',
      'Há uma regra não escrita entre os treinadores que já receberam um deles: nunca contar de que forma foi.',
    ],
    misterio: 'Por que ela escolheu você, e não alguém mais forte?',
  },
  {
    id: 'eclipse-total', tipo: 'misterio', titulo: 'O Eclipse Total', condicao: { todos_tipos: true, insignia: true },
    dica: 'Capture um lumi de cada um dos sete tipos e conquiste a Insígnia Eclipse.',
    texto: [
      'Você reuniu os sete fragmentos e carrega a Insígnia. Pela primeira vez em muito tempo, a lua da Vila parece inteira para quem olha da colina.',
      'Selene espera por você ao pé da torre. Não traz orbe nem desafio. Traz uma pergunta: "O que você faria se a lua pudesse ser inteira de novo, mas isso apagasse todos os lumis?"',
      'Ela não espera uma resposta certa. Espera que você responda. Quem responde com sinceridade ganha o direito de pedir uma audiência, e o que acontece nela só Selene sabe.',
      'Fim do primeiro volume. As páginas seguintes ainda estão em branco.',
    ],
    misterio: 'Qual foi a sua resposta?',
  },
];
