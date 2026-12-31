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

const BOARD_THEME_ES: Record<string, string> = {
    Walnut: 'Nogal',
    Nordic: 'Nórdico',
    Emerald: 'Esmeralda',
};

export function translateLearnCategory(category: string, lang: AppLanguage): string {
    if (lang !== 'es') return category;
    return LEARN_CATEGORY_ES[category.trim().toUpperCase()] ?? category;
}

export function translateLearnModule(
    mod: { id: string; title: string; subtitle: string; category: string },
    lang: AppLanguage
): { title: string; subtitle: string; category: string } {
    if (lang !== 'es') {
        return { title: mod.title, subtitle: mod.subtitle, category: mod.category };
    }
    const mapped = LEARN_MODULE_ES[mod.id];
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
    if (lang !== 'es') {
        return {
            name: tier.name,
            tagline: tier.tagline,
            focusDescription: tier.focusDescription,
        };
    }
    const mapped = TIER_ES[tier.id.toLowerCase()];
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
    if (lang !== 'es') return tierIdOrName;
    const mapped = TIER_ES[tierIdOrName.trim().toLowerCase()];
    return mapped?.name ?? tierIdOrName;
}

export function translateOpeningName(name: string, lang: AppLanguage): string {
    if (lang !== 'es' || !name) return name;
    const trimmed = name.trim();
    const direct = OPENING_NAME_ES[trimmed.toLowerCase()];
    if (direct) return direct;

    // Handle "Opening Name: Variation" format
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx > 0) {
        const prefix = trimmed.slice(0, colonIdx).trim();
        const rest = trimmed.slice(colonIdx + 1).trim();
        const translatedPrefix = OPENING_NAME_ES[prefix.toLowerCase()];
        if (translatedPrefix) {
            return `${translatedPrefix}: ${rest}`;
        }
    }
    return name;
}

export function translateSide(color: PieceColor, lang: AppLanguage): string {
    if (lang === 'es') {
        return color === 'w' ? 'Blancas' : 'Negras';
    }
    return color === 'w' ? 'White' : 'Black';
}

export function translateBoardThemeLabel(label: string, lang: AppLanguage): string {
    if (lang !== 'es') return label;
    return BOARD_THEME_ES[label] ?? label;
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

export function translateTerminationLabel(label: string, lang: AppLanguage): string {
    if (lang !== 'es' || !label) return label;
    return TERMINATION_ES[label.trim().toLowerCase()] ?? label;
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

export function translateMcoEvalLabel(label: string, lang: AppLanguage): string {
    if (lang !== 'es' || !label) return label;
    return MCO_EVAL_ES[label.trim().toLowerCase()] ?? label;
}
