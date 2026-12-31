import type { PieceColor } from './chess-engine';
import type { AppLanguage } from './i18n';
import type { OpeningTierMeta } from './opening-curriculum';

const LEARN_CATEGORY_ES: Record<string, string> = {
    'CHESS PIECES': 'PIEZAS DE AJEDREZ',
    FUNDAMENTALS: 'FUNDAMENTOS',
    INTERMEDIATE: 'INTERMEDIO',
    ADVANCED: 'AVANZADO',
    CHECKMATES: 'JAQUES MATE',
    'TACTICAL MOTIFS': 'MOTIVOS TÁCTICOS',
    ENDGAMES: 'FINALES',
};

const LEARN_CATEGORY_PT: Record<string, string> = {
    'CHESS PIECES': 'PEÇAS DE XADREZ',
    FUNDAMENTALS: 'FUNDAMENTOS',
    INTERMEDIATE: 'INTERMEDIÁRIO',
    ADVANCED: 'AVANÇADO',
    CHECKMATES: 'XEQUES-MATE',
    'TACTICAL MOTIFS': 'MOTIVOS TÁTICOS',
    ENDGAMES: 'FINAIS',
};

const LEARN_MODULE_ES: Record<string, { title: string; subtitle: string }> = {
    rook: { title: 'La torre', subtitle: 'Se mueve en líneas rectas' },
    bishop: { title: 'El alfil', subtitle: 'Se mueve en diagonal' },
    queen: { title: 'La dama', subtitle: 'Dama = torre + alfil' },
    king: { title: 'El rey', subtitle: 'La pieza más importante' },
    knight: { title: 'El caballo', subtitle: 'Se mueve en forma de L' },
    pawn: { title: 'El peón', subtitle: 'Solo avanza hacia adelante' },
    capture: { title: 'Capturar', subtitle: 'Captura las piezas rivales' },
    protection: { title: 'Protección', subtitle: 'Mantén tus piezas a salvo' },
    combat: { title: 'Combate', subtitle: 'Captura y defiende piezas' },
    'check-in-one': { title: 'Jaque en una', subtitle: 'Ataca al rey rival' },
    'out-of-check': { title: 'Salir del jaque', subtitle: 'Defiende a tu rey' },
    'mate-in-one': { title: 'Mate en una', subtitle: 'Derrota al rey rival' },
    'board-setup': { title: 'Colocación inicial', subtitle: 'Cómo comienza la partida' },
    castling: { title: 'Enroque', subtitle: 'La jugada especial del rey' },
    'en-passant': { title: 'Captura al paso', subtitle: 'La jugada especial del peón' },
    stalemate: { title: 'Ahogado', subtitle: 'La partida termina en tablas' },
    'piece-value': { title: 'Valor de las piezas', subtitle: 'Evalúa la fuerza de cada pieza' },
    'check-in-two': { title: 'Jaque en dos', subtitle: 'Dos jugadas para dar jaque' },
    'practice-checkmates-1': {
        title: 'Mates con piezas I',
        subtitle: 'Mates con dama, torre y escalera',
    },
    'practice-patterns': {
        title: 'Patrones de jaque mate',
        subtitle: 'Mate de la coz, árabe y de Boden',
    },
    'practice-fork': { title: 'El tenedor', subtitle: 'Ataca dos piezas a la vez' },
    'practice-pin': { title: 'La clavada', subtitle: 'Inmoviliza a un defensor rival' },
    'practice-skewer': {
        title: 'Rayos X / Enfilada',
        subtitle: 'Atraviesa una pieza de alto valor',
    },
    'practice-discovered': {
        title: 'Ataque descubierto',
        subtitle: 'Libera a un atacante oculto',
    },
    'practice-endgames': {
        title: 'Finales de rey y peones',
        subtitle: 'Oposición y coronación de peones',
    },
};

const LEARN_MODULE_PT: Record<string, { title: string; subtitle: string }> = {
    rook: { title: 'A torre', subtitle: 'Move-se em linhas retas' },
    bishop: { title: 'O bispo', subtitle: 'Move-se na diagonal' },
    queen: { title: 'A dama', subtitle: 'Dama = torre + bispo' },
    king: { title: 'O rei', subtitle: 'A peça mais importante' },
    knight: { title: 'O cavalo', subtitle: 'Move-se em forma de L' },
    pawn: { title: 'O peão', subtitle: 'Só avança para a frente' },
    capture: { title: 'Capturar', subtitle: 'Capture as peças adversárias' },
    protection: { title: 'Proteção', subtitle: 'Mantenha suas peças seguras' },
    combat: { title: 'Combate', subtitle: 'Capture e defenda peças' },
    'check-in-one': { title: 'Xeque em um', subtitle: 'Ataque o rei adversário' },
    'out-of-check': { title: 'Sair do xeque', subtitle: 'Defenda o seu rei' },
    'mate-in-one': { title: 'Mate em um', subtitle: 'Derrote o rei adversário' },
    'board-setup': { title: 'Posição inicial', subtitle: 'Como a partida começa' },
    castling: { title: 'Roque', subtitle: 'O lance especial do rei' },
    'en-passant': { title: 'En passant', subtitle: 'O lance especial do peão' },
    stalemate: { title: 'Afogamento', subtitle: 'A partida termina em empate' },
    'piece-value': { title: 'Valor das peças', subtitle: 'Avalie a força de cada peça' },
    'check-in-two': { title: 'Xeque em dois', subtitle: 'Dois lances para dar xeque' },
    'practice-checkmates-1': {
        title: 'Mates com peças I',
        subtitle: 'Mates de dama, torre e escadinha',
    },
    'practice-patterns': {
        title: 'Padrões de xeque-mate',
        subtitle: 'Mate sufocado, árabe e de Boden',
    },
    'practice-fork': { title: 'O garfo', subtitle: 'Ataque duas peças ao mesmo tempo' },
    'practice-pin': { title: 'A cravada', subtitle: 'Imobilize um defensor adversário' },
    'practice-skewer': {
        title: 'Espeto / Raio-X',
        subtitle: 'Atravesse uma peça de alto valor',
    },
    'practice-discovered': {
        title: 'Ataque descoberto',
        subtitle: 'Libere um atacante oculto',
    },
    'practice-endgames': {
        title: 'Finais de rei e peões',
        subtitle: 'Oposição e promoção de peões',
    },
};

const TIER_ES: Record<string, { name: string; tagline: string; focusDescription: string }> = {
    starter: {
        name: 'Inicial',
        tagline: 'Jugadas clave y esquema',
        focusDescription:
            'Domina las jugadas esenciales de la apertura, el control del centro y la armonía de piezas.',
    },
    beginner: {
        name: 'Principiante',
        tagline: 'Desarrollo temprano',
        focusDescription:
            'Corrige errores iniciales y desarrolla tus piezas hacia casillas activas.',
    },
    novice: {
        name: 'Novato',
        tagline: 'Centro y estructura de peones',
        focusDescription:
            'Controla casillas centrales clave y calcula el momento de tus rupturas de peón.',
    },
    apprentice: {
        name: 'Aprendiz',
        tagline: 'Puntos de inflexión tácticos',
        focusDescription:
            'Detecta tácticas agudas tempranas y castiga las imprecisiones de tus rivales.',
    },
    adept: {
        name: 'Competente',
        tagline: 'Líneas secundarias y variantes',
        focusDescription:
            'Responde con seguridad frente a esquemas poco comunes y subvariantes.',
    },
    graduate: {
        name: 'Graduado',
        tagline: 'Transiciones al medio juego',
        focusDescription:
            'Conecta la armonía de la apertura con planes coherentes de medio juego.',
    },
    expert: {
        name: 'Experto',
        tagline: 'Batallas tácticas agudas',
        focusDescription:
            'Complicaciones críticas de nivel magistral, sacrificios y contrajuego.',
    },
    master: {
        name: 'Maestro',
        tagline: 'Matices posicionales profundos',
        focusDescription:
            'Sutilezas en el orden de jugadas e ideas profilácticas en estructuras clave.',
    },
    grandmaster: {
        name: 'Gran Maestro',
        tagline: 'Conversión de finales',
        focusDescription:
            'Convierte ventajas estructurales desde posiciones profundas de esta apertura.',
    },
    legend: {
        name: 'Leyenda',
        tagline: 'Dominio total del repertorio',
        focusDescription:
            'Desafíos de precisión nivel jefe en tus líneas más exigentes.',
    },
};

const TIER_PT: Record<string, { name: string; tagline: string; focusDescription: string }> = {
    starter: {
        name: 'Inicial',
        tagline: 'Lances-chave e estrutura',
        focusDescription:
            'Domine os lances essenciais da abertura, o controle do centro e a harmonia das peças.',
    },
    beginner: {
        name: 'Iniciante',
        tagline: 'Desenvolvimento inicial',
        focusDescription:
            'Corrija erros iniciais e desenvolva suas peças para casas ativas.',
    },
    novice: {
        name: 'Novato',
        tagline: 'Centro e estrutura de peões',
        focusDescription:
            'Controle casas centrais decisivas e calcule o momento certo das rupturas de peão.',
    },
    apprentice: {
        name: 'Aprendiz',
        tagline: 'Pontos de virada táticos',
        focusDescription:
            'Encontre táticas agudas desde cedo e puna as imprecisões dos adversários.',
    },
    adept: {
        name: 'Competente',
        tagline: 'Linhas secundárias e variantes',
        focusDescription:
            'Responda com confiança a esquemas incomuns e subvariantes.',
    },
    graduate: {
        name: 'Graduado',
        tagline: 'Transições para o meio-jogo',
        focusDescription:
            'Conecte a harmonia da abertura a planos coerentes de meio-jogo.',
    },
    expert: {
        name: 'Especialista',
        tagline: 'Batalhas táticas agudas',
        focusDescription:
            'Complicações críticas de nível magistral, sacrifícios e contrajogo.',
    },
    master: {
        name: 'Mestre',
        tagline: 'Nuances posicionais profundas',
        focusDescription:
            'Sutilezas na ordem de lances e ideias profiláticas em estruturas-chave.',
    },
    grandmaster: {
        name: 'Grande Mestre',
        tagline: 'Conversão de finais',
        focusDescription:
            'Converta vantagens estruturais a partir de posições profundas desta abertura.',
    },
    legend: {
        name: 'Lenda',
        tagline: 'Domínio total do repertório',
        focusDescription:
            'Desafios de precisão nível chefe nas suas linhas mais exigentes.',
    },
};

const OPENING_NAME_ES: Record<string, string> = {
    'sicilian defense': 'Defensa Siciliana',
    'french defense': 'Defensa Francesa',
    'caro-kann defense': 'Defensa Caro-Kann',
    'italian game': 'Apertura Italiana',
    'ruy lopez': 'Apertura Española (Ruy López)',
    'spanish game': 'Apertura Española',
    'scotch game': 'Apertura Escocesa',
    'vienna game': 'Apertura Vienesa',
    'petrov defense': 'Defensa Petrov',
    "petrov's defense": 'Defensa Petrov',
    'petroff defense': 'Defensa Petrov',
    'philidor defense': 'Defensa Philidor',
    'scandinavian defense': 'Defensa Escandinava',
    'pirc defense': 'Defensa Pirc',
    'pirc / modern defense': 'Defensa Pirc / Moderna',
    'modern defense': 'Defensa Moderna',
    'alekhine defense': 'Defensa Alekhine',
    "alekhine's defense": 'Defensa Alekhine',
    'four knights game': 'Apertura de los Cuatro Caballos',
    'two knights defense': 'Defensa de los Dos Caballos',
    'evans gambit': 'Gambito Evans',
    "king's gambit": 'Gambito de Rey',
    "bishop's opening": 'Apertura del Alfil',
    'ponziani opening': 'Apertura Ponziani',
    'center game': 'Apertura del Centro',
    'danish gambit': 'Gambito Danés',
    "queen's gambit": 'Gambito de Dama',
    "queen's gambit declined": 'Gambito de Dama Declinado',
    "queen's gambit accepted": 'Gambito de Dama Aceptado',
    'slav defense': 'Defensa Eslava',
    'semi-slav defense': 'Defensa Semieslava',
    'tarrasch defense': 'Defensa Tarrasch',
    'london system': 'Sistema Londres',
    'catalan opening': 'Apertura Catalana',
    "king's indian defense": 'Defensa India de Rey',
    "king's indian attack": 'Ataque Indio de Rey',
    'nimzo-indian defense': 'Defensa Nimzoindia',
    "queen's indian defense": 'Defensa India de Dama',
    'grünfeld defense': 'Defensa Grünfeld',
    'grunfeld defense': 'Defensa Grünfeld',
    'dutch defense': 'Defensa Holandesa',
    'benoni defense': 'Defensa Benoni',
    'benko gambit': 'Gambito Benko',
    'english opening': 'Apertura Inglesa',
    'réti opening': 'Apertura Réti',
    'reti opening': 'Apertura Réti',
    "bird's opening": 'Apertura Bird',
    'trompowsky attack': 'Ataque Trompowsky',
    'colle system': 'Sistema Colle',
    'torre attack': 'Ataque Torre',
    'budapest gambit': 'Gambito Budapest',
    "king's pawn game": 'Apertura de Peón de Rey',
    "queen's pawn game": 'Apertura de Peón de Dama',
    'indian defense': 'Defensa India',
    'nimzowitsch defense': 'Defensa Nimzowitsch',
    "owen's defense": 'Defensa Owen',
};

const OPENING_NAME_PT: Record<string, string> = {
    'sicilian defense': 'Defesa Siciliana',
    'french defense': 'Defesa Francesa',
    'caro-kann defense': 'Defesa Caro-Kann',
    'italian game': 'Abertura Italiana',
    'ruy lopez': 'Abertura Espanhola (Ruy López)',
    'spanish game': 'Abertura Espanhola',
    'scotch game': 'Abertura Escocesa',
    'vienna game': 'Abertura Vienense',
    'petrov defense': 'Defesa Petrov',
    "petrov's defense": 'Defesa Petrov',
    'petroff defense': 'Defesa Petrov',
    'philidor defense': 'Defesa Philidor',
    'scandinavian defense': 'Defesa Escandinava',
    'pirc defense': 'Defesa Pirc',
    'pirc / modern defense': 'Defesa Pirc / Moderna',
    'modern defense': 'Defesa Moderna',
    'alekhine defense': 'Defesa Alekhine',
    "alekhine's defense": 'Defesa Alekhine',
    'four knights game': 'Abertura dos Quatro Cavalos',
    'two knights defense': 'Defesa dos Dois Cavalos',
    'evans gambit': 'Gambito Evans',
    "king's gambit": 'Gambito do Rei',
    "bishop's opening": 'Abertura do Bispo',
    'ponziani opening': 'Abertura Ponziani',
    'center game': 'Abertura do Centro',
    'danish gambit': 'Gambito Dinamarquês',
    "queen's gambit": 'Gambito da Dama',
    "queen's gambit declined": 'Gambito da Dama Recusado',
    "queen's gambit accepted": 'Gambito da Dama Aceito',
    'slav defense': 'Defesa Eslava',
    'semi-slav defense': 'Defesa Semieslava',
    'tarrasch defense': 'Defesa Tarrasch',
    'london system': 'Sistema Londres',
    'catalan opening': 'Abertura Catalã',
    "king's indian defense": 'Defesa Índia do Rei',
    "king's indian attack": 'Ataque Índio do Rei',
    'nimzo-indian defense': 'Defesa Nimzoíndia',
    "queen's indian defense": 'Defesa Índia da Dama',
    'grünfeld defense': 'Defesa Grünfeld',
    'grunfeld defense': 'Defesa Grünfeld',
    'dutch defense': 'Defesa Holandesa',
    'benoni defense': 'Defesa Benoni',
    'benko gambit': 'Gambito Benko',
    'english opening': 'Abertura Inglesa',
    'réti opening': 'Abertura Réti',
    'reti opening': 'Abertura Réti',
    "bird's opening": 'Abertura Bird',
    'trompowsky attack': 'Ataque Trompowsky',
    'colle system': 'Sistema Colle',
    'torre attack': 'Ataque Torre',
    'budapest gambit': 'Gambito Budapeste',
    "king's pawn game": 'Abertura do Peão do Rei',
    "queen's pawn game": 'Abertura do Peão da Dama',
    'indian defense': 'Defesa Índia',
    'nimzowitsch defense': 'Defesa Nimzowitsch',
    "owen's defense": 'Defesa Owen',
};

const BOARD_THEME_ES: Record<string, string> = {
    Walnut: 'Nogal',
    Nordic: 'Nórdico',
    Emerald: 'Esmeralda',
};

const BOARD_THEME_PT: Record<string, string> = {
    Walnut: 'Nogueira',
    Nordic: 'Nórdico',
    Emerald: 'Esmeralda',
};

export function translateLearnCategory(category: string, lang: AppLanguage): string {
    const key = category.trim().toUpperCase();
    if (lang === 'es') return LEARN_CATEGORY_ES[key] ?? category;
    if (lang === 'pt') return LEARN_CATEGORY_PT[key] ?? category;
    return category;
}

export function translateLearnModule(
    mod: { id: string; title: string; subtitle: string; category: string },
    lang: AppLanguage
): { title: string; subtitle: string; category: string } {
    if (lang === 'en') {
        return { title: mod.title, subtitle: mod.subtitle, category: mod.category };
    }
    const dict = lang === 'pt' ? LEARN_MODULE_PT : LEARN_MODULE_ES;
    const mapped = dict[mod.id];
    return {
        title: mapped?.title ?? mod.title,
        subtitle: mapped?.subtitle ?? mod.subtitle,
        category: translateLearnCategory(mod.category, lang),
    };
}

export function translateTierMeta(
    tier: Pick<OpeningTierMeta, 'id' | 'name' | 'tagline' | 'focusDescription'>,
    lang: AppLanguage
): { name: string; tagline: string; focusDescription: string } {
    if (lang === 'en') {
        return {
            name: tier.name,
            tagline: tier.tagline,
            focusDescription: tier.focusDescription,
        };
    }
    const dict = lang === 'pt' ? TIER_PT : TIER_ES;
    const mapped = dict[tier.id.toLowerCase()];
    if (!mapped) {
        return {
            name: tier.name,
            tagline: tier.tagline,
            focusDescription: tier.focusDescription,
        };
    }
    return mapped;
}

export function translateTierName(
    tierIdOrName: string | null | undefined,
    lang: AppLanguage
): string {
    if (!tierIdOrName) return '';
    if (lang === 'en') return tierIdOrName;
    const dict = lang === 'pt' ? TIER_PT : TIER_ES;
    const mapped = dict[tierIdOrName.trim().toLowerCase()];
    return mapped?.name ?? tierIdOrName;
}

export function translateOpeningName(name: string, lang: AppLanguage): string {
    if (lang === 'en' || !name) return name;
    const dict = lang === 'pt' ? OPENING_NAME_PT : OPENING_NAME_ES;
    const trimmed = name.trim();
    const direct = dict[trimmed.toLowerCase()];
    if (direct) return direct;

    // Handle "Opening Name: Variation" format
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx > 0) {
        const prefix = trimmed.slice(0, colonIdx).trim();
        const rest = trimmed.slice(colonIdx + 1).trim();
        const translatedPrefix = dict[prefix.toLowerCase()];
        if (translatedPrefix) {
            return `${translatedPrefix}: ${rest}`;
        }
    }
    return name;
}

export function translateSide(color: PieceColor, lang: AppLanguage): string {
    if (lang === 'pt') {
        return color === 'w' ? 'Brancas' : 'Pretas';
    }
    if (lang === 'es') {
        return color === 'w' ? 'Blancas' : 'Negras';
    }
    return color === 'w' ? 'White' : 'Black';
}

export function translateBoardThemeLabel(label: string, lang: AppLanguage): string {
    if (lang === 'pt') return BOARD_THEME_PT[label] ?? label;
    if (lang === 'es') return BOARD_THEME_ES[label] ?? label;
    return label;
}

const TERMINATION_ES: Record<string, string> = {
    won: 'Victoria',
    lost: 'Derrota',
    draw: 'Tablas',
    'lost on time': 'Derrota por tiempo',
    checkmated: 'Jaque mate',
    resigned: 'Rendición',
    abandoned: 'Abandono',
    'draw agreed': 'Tablas acordadas',
    'draw by repetition': 'Tablas por repetición',
    stalemate: 'Ahogado',
    'insufficient material': 'Material insuficiente',
};

const TERMINATION_PT: Record<string, string> = {
    won: 'Vitória',
    lost: 'Derrota',
    draw: 'Empate',
    'lost on time': 'Derrota por tempo',
    checkmated: 'Xeque-mate',
    resigned: 'Abandono',
    abandoned: 'Abandonada',
    'draw agreed': 'Empate por acordo',
    'draw by repetition': 'Empate por repetição',
    stalemate: 'Afogamento',
    'insufficient material': 'Material insuficiente',
};

export function translateTerminationLabel(label: string, lang: AppLanguage): string {
    if (lang === 'en' || !label) return label;
    const dict = lang === 'pt' ? TERMINATION_PT : TERMINATION_ES;
    return dict[label.trim().toLowerCase()] ?? label;
}

const MCO_EVAL_ES: Record<string, string> = {
    'slight edge for white': 'Ligera ventaja blanca',
    'clear edge for white': 'Clara ventaja blanca',
    'slight edge for black': 'Ligera ventaja negra',
    'clear edge for black': 'Clara ventaja negra',
    equal: 'Igualdad',
    'unclear / sharp': 'Incierto / Agudo',
    'edge or unclear': 'Ventaja o incierto',
    'dynamically balanced': 'Equilibrio dinámico',
};

const MCO_EVAL_PT: Record<string, string> = {
    'slight edge for white': 'Ligeira vantagem branca',
    'clear edge for white': 'Clara vantagem branca',
    'slight edge for black': 'Ligeira vantagem preta',
    'clear edge for black': 'Clara vantagem preta',
    equal: 'Igualdade',
    'unclear / sharp': 'Incerto / Agudo',
    'edge or unclear': 'Vantagem ou incerto',
    'dynamically balanced': 'Equilíbrio dinâmico',
};

export function translateMcoEvalLabel(label: string, lang: AppLanguage): string {
    if (lang === 'en' || !label) return label;
    const dict = lang === 'pt' ? MCO_EVAL_PT : MCO_EVAL_ES;
    return dict[label.trim().toLowerCase()] ?? label;
}
