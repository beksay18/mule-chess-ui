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

const LEARN_CATEGORY_FR: Record<string, string> = {
    'CHESS PIECES': 'PIÈCES D’ÉCHECS',
    FUNDAMENTALS: 'FONDAMENTAUX',
    INTERMEDIATE: 'INTERMÉDIAIRE',
    ADVANCED: 'AVANCÉ',
    CHECKMATES: 'ÉCHECS ET MAT',
    'TACTICAL MOTIFS': 'MOTIFS TACTIQUES',
    ENDGAMES: 'FINALES',
};

const LEARN_CATEGORY_KO: Record<string, string> = {
    'CHESS PIECES': '체스 기물',
    FUNDAMENTALS: '기초',
    INTERMEDIATE: '중급',
    ADVANCED: '고급',
    CHECKMATES: '체크메이트',
    'TACTICAL MOTIFS': '전술 모티프',
    ENDGAMES: '엔드게임',
};

const LEARN_CATEGORY_JA: Record<string, string> = {
    'CHESS PIECES': 'チェスの駒',
    FUNDAMENTALS: '基礎',
    INTERMEDIATE: '中級',
    ADVANCED: '上級',
    CHECKMATES: 'チェックメイト',
    'TACTICAL MOTIFS': 'タクティクス',
    ENDGAMES: 'エンドゲーム',
};

const LEARN_CATEGORY_RU: Record<string, string> = {
    'CHESS PIECES': 'ШАХМАТНЫЕ ФИГУРЫ',
    FUNDAMENTALS: 'ОСНОВЫ',
    INTERMEDIATE: 'СРЕДНИЙ УРОВЕНЬ',
    ADVANCED: 'ПРОДВИНУТЫЙ',
    CHECKMATES: 'МАТОВЫЕ АТАКИ',
    'TACTICAL MOTIFS': 'ТАКТИЧЕСКИЕ ПРИЁМЫ',
    ENDGAMES: 'ЭНДШПИЛЬ',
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

const LEARN_MODULE_FR: Record<string, { title: string; subtitle: string }> = {
    rook: { title: 'La tour', subtitle: 'Se déplace en ligne droite' },
    bishop: { title: 'Le fou', subtitle: 'Se déplace en diagonale' },
    queen: { title: 'La dame', subtitle: 'Dame = tour + fou' },
    king: { title: 'Le roi', subtitle: 'La pièce la plus importante' },
    knight: { title: 'Le cavalier', subtitle: 'Se déplace en forme de L' },
    pawn: { title: 'Le pion', subtitle: 'Avance uniquement vers l’avant' },
    capture: { title: 'Capturer', subtitle: 'Prenez les pièces adverses' },
    protection: { title: 'Protection', subtitle: 'Gardez vos pièces en sécurité' },
    combat: { title: 'Combat', subtitle: 'Capturez et défendez vos pièces' },
    'check-in-one': { title: 'Échec en un coup', subtitle: 'Attaquez le roi adverse' },
    'out-of-check': { title: 'Sortir d’échec', subtitle: 'Défendez votre roi' },
    'mate-in-one': { title: 'Mat en un coup', subtitle: 'Vainquez le roi adverse' },
    'board-setup': { title: 'Position initiale', subtitle: 'Comment la partie commence' },
    castling: { title: 'Roque', subtitle: 'Le coup spécial du roi' },
    'en-passant': { title: 'Prise en passant', subtitle: 'Le coup spécial du pion' },
    stalemate: { title: 'Pat', subtitle: 'La partie se termine par une nulle' },
    'piece-value': { title: 'Valeur des pièces', subtitle: 'Évaluez la force de chaque pièce' },
    'check-in-two': { title: 'Échec en deux coups', subtitle: 'Deux coups pour faire échec' },
    'practice-checkmates-1': {
        title: 'Mats de pièces I',
        subtitle: 'Mats de dame, tour et escalier',
    },
    'practice-patterns': {
        title: 'Schémas de mat',
        subtitle: 'Mat à l’étouffée, arabe et de Boden',
    },
    'practice-fork': { title: 'La fourchette', subtitle: 'Attaquez deux pièces à la fois' },
    'practice-pin': { title: 'Le clouage', subtitle: 'Immobilisez un défenseur adverse' },
    'practice-skewer': {
        title: 'L’enfilade',
        subtitle: 'Transpercez une pièce de grande valeur',
    },
    'practice-discovered': {
        title: 'Attaque à la découverte',
        subtitle: 'Libérez un attaquant caché',
    },
    'practice-endgames': {
        title: 'Finales de roi et pions',
        subtitle: 'Opposition et promotion des pions',
    },
};

const LEARN_MODULE_KO: Record<string, { title: string; subtitle: string }> = {
    rook: { title: '룩', subtitle: '직선으로 이동합니다' },
    bishop: { title: '비숍', subtitle: '대각선으로 이동합니다' },
    queen: { title: '퀸', subtitle: '퀸 = 룩 + 비숍' },
    king: { title: '킹', subtitle: '가장 중요한 기물' },
    knight: { title: '나이트', subtitle: 'L자 형태로 이동합니다' },
    pawn: { title: '폰', subtitle: '앞으로만 전진합니다' },
    capture: { title: '잡기', subtitle: '상대 기물을 포획하세요' },
    protection: { title: '보호', subtitle: '내 기물을 안전하게 지키세요' },
    combat: { title: '교전', subtitle: '기물을 잡고 방어하세요' },
    'check-in-one': { title: '1수 체크', subtitle: '상대 킹을 공격하세요' },
    'out-of-check': { title: '체크 벗어나기', subtitle: '내 킹을 방어하세요' },
    'mate-in-one': { title: '1수 메이트', subtitle: '상대 킹을 제압하세요' },
    'board-setup': { title: '초기 배치', subtitle: '게임이 시작되는 방식' },
    castling: { title: '캐슬링', subtitle: '킹의 특수 행마' },
    'en-passant': { title: '앙파상', subtitle: '폰의 특수 포획' },
    stalemate: { title: '스테일메이트', subtitle: '무승부로 끝나는 상황' },
    'piece-value': { title: '기물 가치', subtitle: '각 기물의 힘 평가하기' },
    'check-in-two': { title: '2수 체크', subtitle: '두 수 만에 체크 걸기' },
    'practice-checkmates-1': { title: '기물 메이트 I', subtitle: '퀸, 룩, 사다리 메이트' },
    'practice-patterns': { title: '체크메이트 패턴', subtitle: '스머더드, 아라비안, 보덴 메이트' },
    'practice-fork': { title: '포크', subtitle: '두 기물을 동시에 공격하세요' },
    'practice-pin': { title: '핀', subtitle: '상대 수비 기물을 묶어 두세요' },
    'practice-skewer': { title: '스큐어', subtitle: '가치 높은 기물 뒤를 꿰뚫으세요' },
    'practice-discovered': { title: '디스커버드 어택', subtitle: '숨겨진 공격 기물을 여세요' },
    'practice-endgames': { title: '킹과 폰 엔드게임', subtitle: '오포지션과 폰 승진' },
};

const LEARN_MODULE_JA: Record<string, { title: string; subtitle: string }> = {
    rook: { title: 'ルーク', subtitle: '縦横にまっすぐ進みます' },
    bishop: { title: 'ビショップ', subtitle: '斜めに進みます' },
    queen: { title: 'クイーン', subtitle: 'クイーン = ルーク + ビショップ' },
    king: { title: 'キング', subtitle: '最も重要な駒' },
    knight: { title: 'ナイト', subtitle: 'L字型に跳びます' },
    pawn: { title: 'ポーン', subtitle: '前にだけ進みます' },
    capture: { title: '駒を取る', subtitle: '相手の駒を捕獲しましょう' },
    protection: { title: '守り', subtitle: '自分の駒を安全に保ちましょう' },
    combat: { title: '実戦の基本', subtitle: '駒を取り、守りましょう' },
    'check-in-one': { title: '1手チェック', subtitle: '相手のキングを攻撃しましょう' },
    'out-of-check': { title: 'チェック回避', subtitle: '自分のキングを守りましょう' },
    'mate-in-one': { title: '1手メイト', subtitle: '相手のキングを詰ませましょう' },
    'board-setup': { title: '初期配置', subtitle: '対局の始め方' },
    castling: { title: 'キャスリング', subtitle: 'キングの特別な手' },
    'en-passant': { title: 'アンパッサン', subtitle: 'ポーンの特別な取り方' },
    stalemate: { title: 'ステイルメイト', subtitle: '引き分けになる局面' },
    'piece-value': { title: '駒の価値', subtitle: '各駒の強さを見極める' },
    'check-in-two': { title: '2手チェック', subtitle: '2手でチェックをかける' },
    'practice-checkmates-1': { title: '駒のメイト I', subtitle: 'クイーン・ルーク・階段メイト' },
    'practice-patterns': { title: 'メイトパターン', subtitle: 'スマザード・アラビアン・ボーデンメイト' },
    'practice-fork': { title: 'フォーク', subtitle: '2つの駒を同時に攻撃' },
    'practice-pin': { title: 'ピン', subtitle: '相手の守り駒を釘付けにする' },
    'practice-skewer': { title: 'スキュワー', subtitle: '価値の高い駒を串刺しにする' },
    'practice-discovered': { title: 'ディスカバードアタック', subtitle: '隠れた攻撃駒を解放する' },
    'practice-endgames': { title: 'キングとポーンの終盤', subtitle: 'オポジションと昇格' },
};

const LEARN_MODULE_RU: Record<string, { title: string; subtitle: string }> = {
    rook: { title: 'Ладья', subtitle: 'Ходит по прямым линиям' },
    bishop: { title: 'Слон', subtitle: 'Ходит по диагоналям' },
    queen: { title: 'Ферзь', subtitle: 'Ферзь = ладья + слон' },
    king: { title: 'Король', subtitle: 'Самая важная фигура' },
    knight: { title: 'Конь', subtitle: 'Ходит буквой «Г»' },
    pawn: { title: 'Пешка', subtitle: 'Двигается только вперёд' },
    capture: { title: 'Взятие', subtitle: 'Забирайте фигуры соперника' },
    protection: { title: 'Защита', subtitle: 'Держите свои фигуры в безопасности' },
    combat: { title: 'Борьба', subtitle: 'Атакуйте и защищайте фигуры' },
    'check-in-one': { title: 'Шах в один ход', subtitle: 'Атакуйте короля соперника' },
    'out-of-check': { title: 'Защита от шаха', subtitle: 'Спасите своего короля' },
    'mate-in-one': { title: 'Мат в один ход', subtitle: 'Победите короля соперника' },
    'board-setup': { title: 'Начальная расстановка', subtitle: 'Как начинается партия' },
    castling: { title: 'Рокировка', subtitle: 'Особый ход короля' },
    'en-passant': { title: 'Взятие на проходе', subtitle: 'Особый ход пешки' },
    stalemate: { title: 'Пат', subtitle: 'Партия заканчивается вничью' },
    'piece-value': { title: 'Ценность фигур', subtitle: 'Оценивайте силу каждой фигуры' },
    'check-in-two': { title: 'Шах в два хода', subtitle: 'Два хода до шаха' },
    'practice-checkmates-1': { title: 'Маты фигурами I', subtitle: 'Ферзём, ладьёй и линейный мат' },
    'practice-patterns': { title: 'Матовые конструкции', subtitle: 'Спёртый, арабский и мат Бодена' },
    'practice-fork': { title: 'Вилка', subtitle: 'Двойной удар по двум фигурам' },
    'practice-pin': { title: 'Связка', subtitle: 'Обезвредьте защитника соперника' },
    'practice-skewer': { title: 'Рентген / Сквозной удар', subtitle: 'Атака сквозь ценную фигуру' },
    'practice-discovered': { title: 'Вскрытое нападение', subtitle: 'Откройте скрытого атакующего' },
    'practice-endgames': { title: 'Пешечные эндшпили', subtitle: 'Оппозиция и превращение пешек' },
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

const TIER_FR: Record<string, { name: string; tagline: string; focusDescription: string }> = {
    starter: {
        name: 'Départ',
        tagline: 'Coups clés et structure',
        focusDescription:
            'Maîtrisez les coups essentiels de l’ouverture, le contrôle du centre et l’harmonie des pièces.',
    },
    beginner: {
        name: 'Débutant',
        tagline: 'Développement initial',
        focusDescription:
            'Corrigez les erreurs précoces et développez vos pièces sur des cases actives.',
    },
    novice: {
        name: 'Novice',
        tagline: 'Centre et structure de pions',
        focusDescription:
            'Contrôlez les cases centrales clés et choisissez le bon moment pour vos ruptures de pions.',
    },
    apprentice: {
        name: 'Apprenti',
        tagline: 'Tournants tactiques',
        focusDescription:
            'Repérez les tactiques tranchantes dès le début et punissez les imprécisions adverses.',
    },
    adept: {
        name: 'Adepte',
        tagline: 'Lignes secondaires et variantes',
        focusDescription:
            'Répondez avec assurance aux schémas inhabituels et aux sous-variantes.',
    },
    graduate: {
        name: 'Diplômé',
        tagline: 'Transitions vers le milieu de jeu',
        focusDescription:
            'Reliez l’harmonie de l’ouverture à des plans de milieu de jeu cohérents.',
    },
    expert: {
        name: 'Expert',
        tagline: 'Batailles tactiques aiguës',
        focusDescription:
            'Complications critiques de niveau maître, sacrifices et contre-jeu.',
    },
    master: {
        name: 'Maître',
        tagline: 'Nuances positionnelles profondes',
        focusDescription:
            'Subtilités d’ordre de coups et idées prophylactiques dans les structures clés.',
    },
    grandmaster: {
        name: 'Grand Maître',
        tagline: 'Conversion des finales',
        focusDescription:
            'Convertissez des avantages structurels issus de positions profondes de cette ouverture.',
    },
    legend: {
        name: 'Légende',
        tagline: 'Maîtrise totale du répertoire',
        focusDescription:
            'Défis de précision niveau boss dans vos lignes les plus exigeantes.',
    },
};

const TIER_KO: Record<string, { name: string; tagline: string; focusDescription: string }> = {
    starter: { name: '스타터', tagline: '핵심 수순과 기본 구조', focusDescription: '오프닝의 핵심 수, 중앙 장악, 기물 조화를 마스터하세요.' },
    beginner: { name: '입문', tagline: '초반 전개', focusDescription: '초반 실수를 교정하고 기물을 활발한 칸으로 전개하세요.' },
    novice: { name: '초급', tagline: '중앙과 폰 구조', focusDescription: '핵심 중앙 칸을 장악하고 폰 브레이크 타이밍을 계산하세요.' },
    apprentice: { name: '견습', tagline: '전술적 전환점', focusDescription: '초반 날카로운 전술을 포착하고 상대의 부정확한 수를 응징하세요.' },
    adept: { name: '숙련', tagline: '사이드라인과 변형', focusDescription: '드문 수순과 하위 바리에이션에도 자신 있게 대응하세요.' },
    graduate: { name: '수료', tagline: '미들게임 전환', focusDescription: '오프닝의 조화를 일관된 미들게임 플랜으로 연결하세요.' },
    expert: { name: '전문가', tagline: '날카로운 전술전', focusDescription: '마스터급 핵심 변화, 희생, 역공을 훈련하세요.' },
    master: { name: '마스터', tagline: '깊은 포지셔널 감각', focusDescription: '수순의 미묘한 차이와 핵심 구조의 예방 수를 익히세요.' },
    grandmaster: { name: '그랜드마스터', tagline: '엔드게임 전환', focusDescription: '이 오프닝의 깊은 국면에서 구조적 우세를 승리로 전환하세요.' },
    legend: { name: '레전드', tagline: '레퍼토리 완전 정복', focusDescription: '가장 까다로운 라인에서 보스급 정확도 도전을 완료하세요.' },
};

const TIER_JA: Record<string, { name: string; tagline: string; focusDescription: string }> = {
    starter: { name: 'スターター', tagline: '基本手順と構え', focusDescription: 'オープニングの基本手、中央支配、駒の調和を習得します。' },
    beginner: { name: 'ビギナー', tagline: '序盤の展開', focusDescription: '序盤のミスを修正し、駒を活動的なマスへ展開します。' },
    novice: { name: 'ノービス', tagline: '中央とポーン構造', focusDescription: '重要な中央マスを支配し、ポーンブレイクの好機を計ります。' },
    apprentice: { name: 'アプレンティス', tagline: '戦術の分岐点', focusDescription: '序盤の鋭いタクティクスを見つけ、相手の不正確な手を咎めます。' },
    adept: { name: 'アデプト', tagline: 'サイドラインと変化', focusDescription: '珍しい構えや副変化にも自信を持って対応します。' },
    graduate: { name: 'グラデュエート', tagline: '中盤への移行', focusDescription: 'オープニングの調和を一貫したミドルゲームの計画へ繋げます。' },
    expert: { name: 'エキスパート', tagline: '鋭い戦術戦', focusDescription: 'マスター級の重要な変化、サクリファイス、カウンターを学びます。' },
    master: { name: 'マスター', tagline: '深いポジショナル理解', focusDescription: '手順の妙と主要構造での予防的アイデアを磨きます。' },
    grandmaster: { name: 'グランドマスター', tagline: '終盤の勝ち切り', focusDescription: 'このオープニングの深い局面から構造的優位を勝ち切ります。' },
    legend: { name: 'レジェンド', tagline: 'レパートリー完全制覇', focusDescription: '最も難解な変化でボス級の精度に挑みます。' },
};

const TIER_RU: Record<string, { name: string; tagline: string; focusDescription: string }> = {
    starter: { name: 'Старт', tagline: 'Ключевые ходы и схема', focusDescription: 'Освойте базовые ходы дебюта, контроль центра и гармонию фигур.' },
    beginner: { name: 'Новичок', tagline: 'Начальное развитие', focusDescription: 'Исправьте ранние ошибки и выведите фигуры на активные поля.' },
    novice: { name: 'Ученик', tagline: 'Центр и пешечная структура', focusDescription: 'Контролируйте ключевые центральные поля и рассчитывайте пешечные прорывы.' },
    apprentice: { name: 'Подмастерье', tagline: 'Тактические повороты', focusDescription: 'Находите острые ранние тактики и наказывайте соперника за неточности.' },
    adept: { name: 'Адепт', tagline: 'Боковые линии и варианты', focusDescription: 'Уверенно отвечайте на редкие схемы и побочные варианты.' },
    graduate: { name: 'Выпускник', tagline: 'Переход в миттельшпиль', focusDescription: 'Свяжите дебютную расстановку с чёткими планами в миттельшпиле.' },
    expert: { name: 'Эксперт', tagline: 'Острые тактические битвы', focusDescription: 'Критические осложнения мастерского уровня, жертвы и контригра.' },
    master: { name: 'Мастер', tagline: 'Глубокие позиционные нюансы', focusDescription: 'Тонкости порядка ходов и профилактические идеи в ключевых структурах.' },
    grandmaster: { name: 'Гроссмейстер', tagline: 'Реализация в эндшпиле', focusDescription: 'Реализуйте структурный перевес в глубоких позициях этого дебюта.' },
    legend: { name: 'Легенда', tagline: 'Полное владение репертуаром', focusDescription: 'Испытания уровня босса в ваших самых сложных вариантах.' },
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

const OPENING_NAME_FR: Record<string, string> = {
    'sicilian defense': 'Défense Sicilienne',
    'french defense': 'Défense Française',
    'caro-kann defense': 'Défense Caro-Kann',
    'italian game': 'Partie Italienne',
    'ruy lopez': 'Partie Espagnole (Ruy López)',
    'spanish game': 'Partie Espagnole',
    'scotch game': 'Partie Écossaise',
    'vienna game': 'Partie Viennoise',
    'petrov defense': 'Défense Petrov',
    "petrov's defense": 'Défense Petrov',
    'petroff defense': 'Défense Petrov',
    'philidor defense': 'Défense Philidor',
    'scandinavian defense': 'Défense Scandinave',
    'pirc defense': 'Défense Pirc',
    'pirc / modern defense': 'Défense Pirc / Moderne',
    'modern defense': 'Défense Moderne',
    'alekhine defense': 'Défense Alekhine',
    "alekhine's defense": 'Défense Alekhine',
    'four knights game': 'Partie des Quatre Cavaliers',
    'two knights defense': 'Défense des Deux Cavaliers',
    'evans gambit': 'Gambit Evans',
    "king's gambit": 'Gambit du Roi',
    "bishop's opening": 'Début du Fou',
    'ponziani opening': 'Ouverture Ponziani',
    'center game': 'Partie du Centre',
    'danish gambit': 'Gambit Danois',
    "queen's gambit": 'Gambit Dame',
    "queen's gambit declined": 'Gambit Dame Refusé',
    "queen's gambit accepted": 'Gambit Dame Accepté',
    'slav defense': 'Défense Slave',
    'semi-slav defense': 'Défense Semi-Slave',
    'tarrasch defense': 'Défense Tarrasch',
    'london system': 'Système de Londres',
    'catalan opening': 'Ouverture Catalane',
    "king's indian defense": 'Défense Est-Indienne',
    "king's indian attack": 'Attaque Est-Indienne',
    'nimzo-indian defense': 'Défense Nimzo-Indienne',
    "queen's indian defense": 'Défense Ouest-Indienne',
    'grünfeld defense': 'Défense Grünfeld',
    'grunfeld defense': 'Défense Grünfeld',
    'dutch defense': 'Défense Hollandaise',
    'benoni defense': 'Défense Benoni',
    'benko gambit': 'Gambit Benko',
    'english opening': 'Ouverture Anglaise',
    'réti opening': 'Ouverture Réti',
    'reti opening': 'Ouverture Réti',
    "bird's opening": 'Ouverture Bird',
    'trompowsky attack': 'Attaque Trompowsky',
    'colle system': 'Système Colle',
    'torre attack': 'Attaque Torre',
    'budapest gambit': 'Gambit de Budapest',
    "king's pawn game": 'Début du Pion Roi',
    "queen's pawn game": 'Début du Pion Dame',
    'indian defense': 'Défense Indienne',
    'nimzowitsch defense': 'Défense Nimzowitsch',
    "owen's defense": 'Défense Owen',
};

const OPENING_NAME_KO: Record<string, string> = {
    'sicilian defense': '시실리안 디펜스',
    'french defense': '프렌치 디펜스',
    'caro-kann defense': '카로칸 디펜스',
    'italian game': '이탈리안 게임',
    'ruy lopez': '루이 로페즈',
    'spanish game': '스패니시 게임',
    'scotch game': '스카치 게임',
    'vienna game': '비엔나 게임',
    'petrov defense': '페트로프 디펜스',
    "petrov's defense": '페트로프 디펜스',
    'petroff defense': '페트로프 디펜스',
    'philidor defense': '필리도어 디펜스',
    'scandinavian defense': '스칸디나비안 디펜스',
    'pirc defense': '피르츠 디펜스',
    'pirc / modern defense': '피르츠 / 모던 디펜스',
    'modern defense': '모던 디펜스',
    'alekhine defense': '알레힌 디펜스',
    "alekhine's defense": '알레힌 디펜스',
    'four knights game': '포 나이츠 게임',
    'two knights defense': '투 나이츠 디펜스',
    'evans gambit': '에반스 갬빗',
    "king's gambit": '킹스 갬빗',
    "bishop's opening": '비숍스 오프닝',
    'ponziani opening': '폰지아니 오프닝',
    'center game': '센터 게임',
    'danish gambit': '대니시 갬빗',
    "queen's gambit": '퀸스 갬빗',
    "queen's gambit declined": '퀸스 갬빗 디클라인드',
    "queen's gambit accepted": '퀸스 갬빗 억셉티드',
    'slav defense': '슬라브 디펜스',
    'semi-slav defense': '세미-슬라브 디펜스',
    'tarrasch defense': '타라시 디펜스',
    'london system': '런던 시스템',
    'catalan opening': '카탈란 오프닝',
    "king's indian defense": '킹스 인디언 디펜스',
    "king's indian attack": '킹스 인디언 어택',
    'nimzo-indian defense': '님조-인디언 디펜스',
    "queen's indian defense": '퀸스 인디언 디펜스',
    'grünfeld defense': '그륀펠트 디펜스',
    'grunfeld defense': '그륀펠트 디펜스',
    'dutch defense': '더치 디펜스',
    'benoni defense': '베노니 디펜스',
    'benko gambit': '벤코 갬빗',
    'english opening': '잉글리시 오프닝',
    'réti opening': '레티 오프닝',
    'reti opening': '레티 오프닝',
    "bird's opening": '버드 오프닝',
    'trompowsky attack': '트롬포프스키 어택',
    'colle system': '콜레 시스템',
    'torre attack': '토레 어택',
    'budapest gambit': '부다페스트 갬빗',
    "king's pawn game": '킹스 폰 게임',
    "queen's pawn game": '퀸스 폰 게임',
    'indian defense': '인디언 디펜스',
    'nimzowitsch defense': '님조비치 디펜스',
    "owen's defense": '오웬 디펜스',
};

const OPENING_NAME_JA: Record<string, string> = {
    'sicilian defense': 'シシリアン・ディフェンス',
    'french defense': 'フレンチ・ディフェンス',
    'caro-kann defense': 'カロカン・ディフェンス',
    'italian game': 'イタリアン・ゲーム',
    'ruy lopez': 'ルイ・ロペス',
    'spanish game': 'スパニッシュ・ゲーム',
    'scotch game': 'スコッチ・ゲーム',
    'vienna game': 'ウィーン・ゲーム',
    'petrov defense': 'ペトロフ・ディフェンス',
    "petrov's defense": 'ペトロフ・ディフェンス',
    'petroff defense': 'ペトロフ・ディフェンス',
    'philidor defense': 'フィリドール・ディフェンス',
    'scandinavian defense': 'スカンジナビアン・ディフェンス',
    'pirc defense': 'ピルツ・ディフェンス',
    'pirc / modern defense': 'ピルツ / モダン・ディフェンス',
    'modern defense': 'モダン・ディフェンス',
    'alekhine defense': 'アレヒン・ディフェンス',
    "alekhine's defense": 'アレヒン・ディフェンス',
    'four knights game': 'フォーナイツ・ゲーム',
    'two knights defense': 'トゥーナイツ・ディフェンス',
    'evans gambit': 'エヴァンス・ギャンビット',
    "king's gambit": 'キングズ・ギャンビット',
    "bishop's opening": 'ビショップス・オープニング',
    'ponziani opening': 'ポンツィアーニ・オープニング',
    'center game': 'センター・ゲーム',
    'danish gambit': 'デニッシュ・ギャンビット',
    "queen's gambit": 'クイーンズ・ギャンビット',
    "queen's gambit declined": 'クイーンズ・ギャンビット・ディクラインド',
    "queen's gambit accepted": 'クイーンズ・ギャンビット・アクセプテッド',
    'slav defense': 'スラブ・ディフェンス',
    'semi-slav defense': 'セミスラブ・ディフェンス',
    'tarrasch defense': 'タラッシュ・ディフェンス',
    'london system': 'ロンドン・システム',
    'catalan opening': 'カタラン・オープニング',
    "king's indian defense": 'キングズ・インディアン・ディフェンス',
    "king's indian attack": 'キングズ・インディアン・アタック',
    'nimzo-indian defense': 'ニムゾ・インディアン・ディフェンス',
    "queen's indian defense": 'クイーンズ・インディアン・ディフェンス',
    'grünfeld defense': 'グリュンフェルド・ディフェンス',
    'grunfeld defense': 'グリュンフェルド・ディフェンス',
    'dutch defense': 'ダッチ・ディフェンス',
    'benoni defense': 'ベノニ・ディフェンス',
    'benko gambit': 'ベンコー・ギャンビット',
    'english opening': 'イングリッシュ・オープニング',
    'réti opening': 'レティ・オープニング',
    'reti opening': 'レティ・オープニング',
    "bird's opening": 'バード・オープニング',
    'trompowsky attack': 'トロンポフスキー・アタック',
    'colle system': 'コレ・システム',
    'torre attack': 'トーレ・アタック',
    'budapest gambit': 'ブダペスト・ギャンビット',
    "king's pawn game": 'キングズ・ポーン・ゲーム',
    "queen's pawn game": 'クイーンズ・ポーン・ゲーム',
    'indian defense': 'インディアン・ディフェンス',
    'nimzowitsch defense': 'ニムゾヴィッチ・ディフェンス',
    "owen's defense": 'オーウェン・ディフェンス',
};

const OPENING_NAME_RU: Record<string, string> = {
    'sicilian defense': 'Сицилианская защита',
    'french defense': 'Французская защита',
    'caro-kann defense': 'Защита Каро-Канн',
    'italian game': 'Итальянская партия',
    'ruy lopez': 'Испанская партия',
    'spanish game': 'Испанская партия',
    'scotch game': 'Шотландская партия',
    'vienna game': 'Венская партия',
    'petrov defense': 'Русская партия (защита Петрова)',
    "petrov's defense": 'Русская партия (защита Петрова)',
    'petroff defense': 'Русская партия (защита Петрова)',
    'philidor defense': 'Защита Филидора',
    'scandinavian defense': 'Скандинавская защита',
    'pirc defense': 'Защита Пирца — Уфимцева',
    'pirc / modern defense': 'Защита Пирца / Современная защита',
    'modern defense': 'Современная защита',
    'alekhine defense': 'Защита Алехина',
    "alekhine's defense": 'Защита Алехина',
    'four knights game': 'Дебют четырёх коней',
    'two knights defense': 'Защита двух коней',
    'evans gambit': 'Гамбит Эванса',
    "king's gambit": 'Королевский гамбит',
    "bishop's opening": 'Дебют слона',
    'ponziani opening': 'Дебют Понциани',
    'center game': 'Центральный дебют',
    'danish gambit': 'Северный гамбит',
    "queen's gambit": 'Ферзевый гамбит',
    "queen's gambit declined": 'Отказанный ферзевый гамбит',
    "queen's gambit accepted": 'Принятый ферзевый гамбит',
    'slav defense': 'Славянская защита',
    'semi-slav defense': 'Полуславянская защита',
    'tarrasch defense': 'Защита Тарраша',
    'london system': 'Лондонская система',
    'catalan opening': 'Каталонское начало',
    "king's indian defense": 'Староиндийская защита',
    "king's indian attack": 'Староиндийское начало',
    'nimzo-indian defense': 'Защита Нимцовича',
    "queen's indian defense": 'Новоиндийская защита',
    'grünfeld defense': 'Защита Грюнфельда',
    'grunfeld defense': 'Защита Грюнфельда',
    'dutch defense': 'Голландская защита',
    'benoni defense': 'Защита Бенони',
    'benko gambit': 'Волжский гамбит (Бенко)',
    'english opening': 'Английское начало',
    'réti opening': 'Дебют Рети',
    'reti opening': 'Дебют Рети',
    "bird's opening": 'Дебют Бёрда',
    'trompowsky attack': 'Атака Тромповского',
    'colle system': 'Система Колле',
    'torre attack': 'Атака Торре',
    'budapest gambit': 'Будапештский гамбит',
    "king's pawn game": 'Дебют королевской пешки',
    "queen's pawn game": 'Дебют ферзевой пешки',
    'indian defense': 'Индийская защита',
    'nimzowitsch defense': 'Дебют Нимцовича',
    "owen's defense": 'Защита Оуэна',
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

const BOARD_THEME_FR: Record<string, string> = {
    Walnut: 'Noyer',
    Nordic: 'Nordique',
    Emerald: 'Émeraude',
};

const BOARD_THEME_KO: Record<string, string> = {
    Walnut: '월넛',
    Nordic: '노르딕',
    Emerald: '에메랄드',
};

const BOARD_THEME_JA: Record<string, string> = {
    Walnut: 'ウォールナット',
    Nordic: 'ノルディック',
    Emerald: 'エメラルド',
};

const BOARD_THEME_RU: Record<string, string> = {
    Walnut: 'Орех',
    Nordic: 'Скандинавия',
    Emerald: 'Изумруд',
};

const LEARN_CATEGORY_BY_LANG: Partial<Record<AppLanguage, Record<string, string>>> = {
    es: LEARN_CATEGORY_ES,
    pt: LEARN_CATEGORY_PT,
    fr: LEARN_CATEGORY_FR,
    ko: LEARN_CATEGORY_KO,
    ja: LEARN_CATEGORY_JA,
    ru: LEARN_CATEGORY_RU,
};

const LEARN_MODULE_BY_LANG: Partial<
    Record<AppLanguage, Record<string, { title: string; subtitle: string }>>
> = {
    es: LEARN_MODULE_ES,
    pt: LEARN_MODULE_PT,
    fr: LEARN_MODULE_FR,
    ko: LEARN_MODULE_KO,
    ja: LEARN_MODULE_JA,
    ru: LEARN_MODULE_RU,
};

const TIER_BY_LANG: Partial<
    Record<AppLanguage, Record<string, { name: string; tagline: string; focusDescription: string }>>
> = {
    es: TIER_ES,
    pt: TIER_PT,
    fr: TIER_FR,
    ko: TIER_KO,
    ja: TIER_JA,
    ru: TIER_RU,
};

const OPENING_NAME_BY_LANG: Partial<Record<AppLanguage, Record<string, string>>> = {
    es: OPENING_NAME_ES,
    pt: OPENING_NAME_PT,
    fr: OPENING_NAME_FR,
    ko: OPENING_NAME_KO,
    ja: OPENING_NAME_JA,
    ru: OPENING_NAME_RU,
};

const BOARD_THEME_BY_LANG: Partial<Record<AppLanguage, Record<string, string>>> = {
    es: BOARD_THEME_ES,
    pt: BOARD_THEME_PT,
    fr: BOARD_THEME_FR,
    ko: BOARD_THEME_KO,
    ja: BOARD_THEME_JA,
    ru: BOARD_THEME_RU,
};

export function translateLearnCategory(category: string, lang: AppLanguage): string {
    const key = category.trim().toUpperCase();
    return LEARN_CATEGORY_BY_LANG[lang]?.[key] ?? category;
}

export function translateLearnModule(
    mod: { id: string; title: string; subtitle: string; category: string },
    lang: AppLanguage
): { title: string; subtitle: string; category: string } {
    if (lang === 'en') {
        return { title: mod.title, subtitle: mod.subtitle, category: mod.category };
    }
    const mapped = LEARN_MODULE_BY_LANG[lang]?.[mod.id];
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
    const mapped = TIER_BY_LANG[lang]?.[tier.id.toLowerCase()];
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
    const mapped = TIER_BY_LANG[lang]?.[tierIdOrName.trim().toLowerCase()];
    return mapped?.name ?? tierIdOrName;
}

export function translateOpeningName(name: string, lang: AppLanguage): string {
    if (lang === 'en' || !name) return name;
    const dict = OPENING_NAME_BY_LANG[lang];
    if (!dict) return name;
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
    const sides: Record<AppLanguage, { w: string; b: string }> = {
        en: { w: 'White', b: 'Black' },
        es: { w: 'Blancas', b: 'Negras' },
        pt: { w: 'Brancas', b: 'Pretas' },
        fr: { w: 'Blancs', b: 'Noirs' },
        ko: { w: '백', b: '흑' },
        ja: { w: '白', b: '黒' },
        ru: { w: 'Белые', b: 'Чёрные' },
    };
    return sides[lang]?.[color] ?? (color === 'w' ? 'White' : 'Black');
}

export function translateBoardThemeLabel(label: string, lang: AppLanguage): string {
    return BOARD_THEME_BY_LANG[lang]?.[label] ?? label;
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

const TERMINATION_FR: Record<string, string> = {
    won: 'Victoire',
    lost: 'Défaite',
    draw: 'Nulle',
    'lost on time': 'Perdu au temps',
    checkmated: 'Échec et mat',
    resigned: 'Abandon',
    abandoned: 'Abandonnée',
    'draw agreed': 'Nulle par accord',
    'draw by repetition': 'Nulle par répétition',
    stalemate: 'Pat',
    'insufficient material': 'Matériel insuffisant',
};

const TERMINATION_KO: Record<string, string> = {
    won: '승리',
    lost: '패배',
    draw: '무승부',
    'lost on time': '시간패',
    checkmated: '체크메이트',
    resigned: '기권',
    abandoned: '이탈',
    'draw agreed': '합의 무승부',
    'draw by repetition': '동형반복 무승부',
    stalemate: '스테일메이트',
    'insufficient material': '기물 부족 무승부',
};

const TERMINATION_JA: Record<string, string> = {
    won: '勝利',
    lost: '敗北',
    draw: '引き分け',
    'lost on time': '時間切れ',
    checkmated: 'チェックメイト',
    resigned: '投了',
    abandoned: '対局放棄',
    'draw agreed': '合意ドロー',
    'draw by repetition': '千日手',
    stalemate: 'ステイルメイト',
    'insufficient material': '駒不足による引き分け',
};

const TERMINATION_RU: Record<string, string> = {
    won: 'Победа',
    lost: 'Поражение',
    draw: 'Ничья',
    'lost on time': 'Просрочка времени',
    checkmated: 'Мат',
    resigned: 'Сдача',
    abandoned: 'Партия брошена',
    'draw agreed': 'Ничья по соглашению',
    'draw by repetition': 'Троекратное повторение',
    stalemate: 'Пат',
    'insufficient material': 'Недостаточно материала',
};

const TERMINATION_BY_LANG: Partial<Record<AppLanguage, Record<string, string>>> = {
    es: TERMINATION_ES,
    pt: TERMINATION_PT,
    fr: TERMINATION_FR,
    ko: TERMINATION_KO,
    ja: TERMINATION_JA,
    ru: TERMINATION_RU,
};

export function translateTerminationLabel(label: string, lang: AppLanguage): string {
    if (lang === 'en' || !label) return label;
    return TERMINATION_BY_LANG[lang]?.[label.trim().toLowerCase()] ?? label;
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

const MCO_EVAL_FR: Record<string, string> = {
    'slight edge for white': 'Léger avantage blanc',
    'clear edge for white': 'Net avantage blanc',
    'slight edge for black': 'Léger avantage noir',
    'clear edge for black': 'Net avantage noir',
    equal: 'Égalité',
    'unclear / sharp': 'Incertain / Tranchant',
    'edge or unclear': 'Avantage ou incertain',
    'dynamically balanced': 'Équilibre dynamique',
};

const MCO_EVAL_KO: Record<string, string> = {
    'slight edge for white': '백 약간 우세',
    'clear edge for white': '백 뚜렷한 우세',
    'slight edge for black': '흑 약간 우세',
    'clear edge for black': '흑 뚜렷한 우세',
    equal: '호각',
    'unclear / sharp': '불명확 / 날카로움',
    'edge or unclear': '우세 또는 불명확',
    'dynamically balanced': '역동적 균형',
};

const MCO_EVAL_JA: Record<string, string> = {
    'slight edge for white': '白やや有利',
    'clear edge for white': '白はっきり有利',
    'slight edge for black': '黒やや有利',
    'clear edge for black': '黒はっきり有利',
    equal: '互角',
    'unclear / sharp': '不明 / 鋭い局面',
    'edge or unclear': '有利または不明',
    'dynamically balanced': '動的均衡',
};

const MCO_EVAL_RU: Record<string, string> = {
    'slight edge for white': 'Небольшой перевес белых',
    'clear edge for white': 'Явный перевес белых',
    'slight edge for black': 'Небольшой перевес чёрных',
    'clear edge for black': 'Явный перевес чёрных',
    equal: 'Равенство',
    'unclear / sharp': 'Неясно / Остро',
    'edge or unclear': 'Перевес или неясно',
    'dynamically balanced': 'Динамическое равновесие',
};

const MCO_EVAL_BY_LANG: Partial<Record<AppLanguage, Record<string, string>>> = {
    es: MCO_EVAL_ES,
    pt: MCO_EVAL_PT,
    fr: MCO_EVAL_FR,
    ko: MCO_EVAL_KO,
    ja: MCO_EVAL_JA,
    ru: MCO_EVAL_RU,
};

export function translateMcoEvalLabel(label: string, lang: AppLanguage): string {
    if (lang === 'en' || !label) return label;
    return MCO_EVAL_BY_LANG[lang]?.[label.trim().toLowerCase()] ?? label;
}
