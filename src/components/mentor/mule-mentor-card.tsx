import { useMemo, useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, keyframes } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import TrendingDownRoundedIcon from '@mui/icons-material/TrendingDownRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';

import { getCurrentUser } from 'src/api';
import { useRouter } from 'src/routes/hooks';
import type { WeaknessInsight, PlayerAnalysisSummary } from 'src/utils/chess-analysis';
import { type AppLanguage } from 'src/utils/i18n';
import { useTranslation } from 'src/assets/languages/useTranslation';
import { useTranslatedMap } from 'src/utils/use-translated-text';

import { MuleMentorMascot } from './mule-mentor-mascot';

const BRAND_BLUE = '#175195';
const DEEP_NAVY = '#0f2847';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
const LOSS_RED = '#dc2626';

const fadeSlide = keyframes`
    0% { opacity: 0; transform: translateY(4px); }
    100% { opacity: 1; transform: translateY(0); }
`;

// Auto-rotate weaker sides every 10 seconds
const WEAKNESS_ROTATE_MS = 10000;

function buildActionPlan(
    insight: WeaknessInsight,
    lang: AppLanguage
): {
    steps: string[];
    ctaLabel: string;
    ctaPath: string;
} {
    const isKo = lang === 'ko';
    const isJa = lang === 'ja';
    const isRu = lang === 'ru';
    const isFr = lang === 'fr';
    const isPt = lang === 'pt';
    const isEs = lang === 'es';

    // Check if insight belongs to a specific opening from its id ("weak-white-French Defense")
    if (insight.id.startsWith('weak-white-') || insight.id.startsWith('weak-black-')) {
        const color = insight.id.startsWith('weak-white-') ? 'w' : 'b';
        const openingName = insight.id.replace(/^weak-(white|black)-/, '');
        const colorWordMap: Record<AppLanguage, { w: string; b: string }> = {
            en: { w: 'White', b: 'Black' },
            es: { w: 'Blancas', b: 'Negras' },
            pt: { w: 'Brancas', b: 'Pretas' },
            fr: { w: 'Blancs', b: 'Noirs' },
            ko: { w: '백', b: '흑' },
            ja: { w: '白', b: '黒' },
            ru: { w: 'Белые', b: 'Чёрные' },
        };
        const colorWord = colorWordMap[lang]?.[color] ?? (color === 'w' ? 'White' : 'Black');
        return {
            steps: isKo
                ? [
                      `${openingName} (${colorWord}) 코스를 열고 최근 대국 기반의 스타터 레슨을 완료하세요.`,
                      `약한 라인 탭에서 주도권을 잃은 정확한 수를 확인하세요.`,
                      `교정된 초반 6수를 적용해 집중 대국 2판을 두세요.`,
                  ]
                : isJa
                  ? [
                        `${openingName}（${colorWord}）コースを開き、最近の対局から作られたスターターレッスンを完了しましょう。`,
                        `「弱いライン」タブで主導権を失った正確な手を確認しましょう。`,
                        `修正した序盤6手を意識して2局集中して指しましょう。`,
                    ]
                  : isRu
                    ? [
                          `Откройте курс «${openingName}» (${colorWord}) и пройдите стартовые уроки по вашим недавним партиям.`,
                          `Проверьте вкладку «Слабые линии», чтобы найти точный ход, где вы упустили инициативу.`,
                          `Сыграйте 2 сосредоточенные партии, применяя исправленные первые 6 ходов.`,
                      ]
                    : isFr
                      ? [
                            `Ouvrez votre cours de ${openingName} (${colorWord}) et terminez les leçons Départ basées sur vos parties récentes.`,
                            `Consultez l’onglet Lignes faibles pour repérer le coup exact où vous avez perdu l’initiative.`,
                            `Jouez 2 parties ciblées en appliquant les 6 premiers coups corrigés.`,
                        ]
                      : isPt
                        ? [
                              `Abra seu curso de ${openingName} (${colorWord}) e conclua as lições Iniciais baseadas nas suas partidas recentes.`,
                              `Revise a aba de linhas fracas para identificar o lance exato em que você perdeu a iniciativa.`,
                              `Jogue 2 partidas focadas aplicando os 6 primeiros lances corrigidos.`,
                          ]
                        : isEs
                          ? [
                                `Abre tu curso de ${openingName} (${colorWord}) y completa las lecciones iniciales basadas en tus partidas recientes.`,
                                `Revisa la pestaña de líneas débiles para detectar la jugada exacta donde perdiste la iniciativa.`,
                                `Juega 2 partidas enfocadas aplicando las primeras 6 jugadas corregidas.`,
                            ]
                          : [
                                `Open your ${openingName} (${colorWord}) course and run the Starter lessons built from your recent games.`,
                                `Review the Weak Lines tab to spot the exact move where you lost the initiative.`,
                                `Play 2 focused games applying the corrected first 6 moves.`,
                            ],
            ctaLabel: isKo
                ? `${openingName} (${colorWord}) 훈련하기`
                : isJa
                  ? `${openingName}（${colorWord}）を練習`
                  : isRu
                    ? `Тренировать ${openingName} (${colorWord})`
                    : isFr
                      ? `Entraîner ${openingName} (${colorWord})`
                      : isPt
                        ? `Treinar ${openingName} (${colorWord})`
                        : isEs
                          ? `Entrenar ${openingName} (${colorWord})`
                          : `Train ${openingName} (${colorWord})`,
            ctaPath: `/openings/${color}/${encodeURIComponent(openingName)}`,
        };
    }

    if (insight.category === 'phase') {
        if (insight.id.includes('Short')) {
            return {
                steps: isKo
                    ? [
                          '5~15수에서는 속도를 늦추고 매 수 전에 무방비 기물, 포크, 핀을 점검하세요.',
                          '빠른 킹 안전 사고를 막기 위해 일찍 캐슬링하세요.',
                          '체스 배우기 연습에서 포크와 핀 훈련을 완료하세요.',
                      ]
                    : isJa
                      ? [
                            '5〜15手目はペースを落とし、毎手前に浮き駒・フォーク・ピンを確認しましょう。',
                            '序盤のキングの危険を避けるため、早めにキャスリングしましょう。',
                            '「チェスを学ぶ」の実践でフォークとピンのドリルを完了しましょう。',
                        ]
                      : isRu
                        ? [
                              'Замедлитесь на ходах 5–15 и перед каждым ходом проверяйте висячие фигуры, вилки и связки.',
                              'Рокируйтесь раньше, чтобы избежать быстрых атак на короля.',
                              'Пройдите упражнения «Вилка» и «Связка» в разделе «Изучить шахматы».',
                          ]
                        : isFr
                          ? [
                                'Ralentissez entre les coups 5 et 15 et vérifiez les pièces en prise, fourchettes et clouages avant chaque coup.',
                                'Roquez tôt pour éviter les attaques rapides contre votre roi.',
                                'Terminez les exercices La fourchette et Le clouage dans Apprendre les échecs.',
                            ]
                          : isPt
                            ? [
                                  'Desacelere nos lances 5–15 e verifique peças soltas, garfos e cravadas antes de mover.',
                                  'Faça o roque cedo para evitar ataques rápidos contra o seu rei.',
                                  'Conclua os treinos de O Garfo e A Cravada em Aprender Xadrez.',
                              ]
                            : isEs
                              ? [
                                    'Baja el ritmo en las jugadas 5–15 y revisa piezas colgadas, tenedores y clavadas antes de mover.',
                                    'Enroca temprano para evitar ataques rápidos contra tu rey.',
                                    'Completa los ejercicios de Tenedor y Clavada en Aprender Ajedrez.',
                                ]
                              : [
                                    'Slow down on moves 5–15 and scan for hanging pieces, forks, and pins before every move.',
                                    'Castle early to avoid quick king-safety disasters.',
                                    'Complete The Fork & The Pin drills in Learn Chess Practice.',
                                ],
                ctaLabel: isKo
                    ? '지금 전술 연습하기'
                    : isJa
                      ? '今すぐタクティクス練習'
                      : isRu
                        ? 'Тренировать тактику'
                        : isFr
                          ? 'Pratiquer la tactique'
                          : isPt
                            ? 'Praticar tática agora'
                            : isEs
                              ? 'Practicar táctica ahora'
                              : 'Practice Tactics Now',
                ctaPath: '/foundations?tab=practice',
            };
        }
        if (insight.id.includes('Endgame')) {
            return {
                steps: isKo
                    ? [
                          '퀸이 교환되면 즉시 킹을 활성화하세요.',
                          '계획 없이 교환하지 말고 킹의 지원을 받아 패스 폰을 전진시키세요.',
                          '엔드게임 섹션에서 룩과 폰 엔드게임을 훈련하세요.',
                      ]
                    : isJa
                      ? [
                            'クイーンが盤上から消えたら直ちにキングを活性化させましょう。',
                            '闇雲に交換せず、キングの支援でパスポーンを前進させましょう。',
                            'エンドゲームセクションでルーク＆ポーンの終盤を練習しましょう。',
                        ]
                      : isRu
                        ? [
                              'Активизируйте короля сразу после размена ферзей.',
                              'Продвигайте проходные пешки при поддержке короля вместо случайных разменов.',
                              'Отработайте ладейные и пешечные окончания в разделе «Эндшпиль».',
                          ]
                        : isFr
                          ? [
                                'Activez votre roi immédiatement dès que les dames quittent l’échiquier.',
                                'Poussez vos pions passés avec le soutien du roi au lieu d’échanger sans plan.',
                                'Entraînez les finales de tours et pions dans la section Finales.',
                            ]
                          : isPt
                            ? [
                                  'Ative seu rei imediatamente assim que as damas saírem do tabuleiro.',
                                  'Avance peões passados com apoio do rei em vez de trocar peças sem plano.',
                                  'Treine finais de torres e peões na seção de Finais.',
                              ]
                            : isEs
                              ? [
                                    'Activa tu rey de inmediato cuando salgan las damas del tablero.',
                                    'Empuja peones pasados con apoyo del rey en lugar de cambiar piezas sin plan.',
                                    'Entrena finales de torres y peones en la sección de Finales.',
                                ]
                              : [
                                    'Activate your king immediately once queens leave the board.',
                                    'Push passed pawns with king support instead of trading blindly.',
                                    'Drill Rook & Pawn Endgames in the Endgame section.',
                                ],
                ctaLabel: isKo
                    ? '엔드게임 훈련하기'
                    : isJa
                      ? 'エンドゲームを練習'
                      : isRu
                        ? 'Тренировать эндшпиль'
                        : isFr
                          ? 'Entraîner les finales'
                          : isPt
                            ? 'Treinar finais'
                            : isEs
                              ? 'Entrenar finales'
                              : 'Train Endgames',
                ctaPath: '/endgame',
            };
        }
        return {
            steps: isKo
                ? [
                      '미들게임에서 매 수 전에 체크, 포획, 위협(CCT)을 모두 확인하세요.',
                      '가장 비활성화된 기물을 중앙 쪽으로 개선하세요.',
                      '미들게임 섹션에서 가장 약한 테마를 집중 훈련하세요.',
                  ]
                : isJa
                  ? [
                        'ミドルゲームでは毎手前にチェック・駒取り・脅威（CCT）を確認しましょう。',
                        '最も働いていない駒を中央へ向けて改善しましょう。',
                        'ミドルゲームセクションで最も苦手なテーマを重点練習しましょう。',
                    ]
                  : isRu
                    ? [
                          'Перед каждым ходом в миттельшпиле проверяйте все шахи, взятия и угрозы.',
                          'Улучшите положение вашей наименее активной фигуры по направлению к центру.',
                          'Отработайте самые слабые темы в разделе «Миттельшпиль».',
                      ]
                    : isFr
                      ? [
                            'Avant chaque coup en milieu de jeu, vérifiez tous les Échecs, Captures et Menaces.',
                            'Améliorez votre pièce la moins active vers le centre.',
                            'Travaillez vos thèmes les plus faibles dans la section Milieu de jeu.',
                        ]
                      : isPt
                        ? [
                              'Antes de cada lance no meio-jogo, verifique todos os Xeques, Capturas e Ameaças.',
                              'Melhore sua peça menos ativa em direção ao centro.',
                              'Treine seus temas mais fracos na seção de Meio-Jogo.',
                          ]
                        : isEs
                          ? [
                                'Antes de cada jugada en el medio juego, revisa Jaques, Capturas y Amenazas.',
                                'Mejora tu pieza menos activa hacia el centro.',
                                'Practica tus temas más débiles en la sección de Medio Juego.',
                            ]
                          : [
                                'Before every middlegame move, check all Checks, Captures, and Threats (CCT).',
                                'Improve your least-active piece toward the center.',
                                'Drill your weakest Middlegame themes in the Middlegame section.',
                            ],
            ctaLabel: isKo
                ? '미들게임 훈련하기'
                : isJa
                  ? 'ミドルゲームを練習'
                  : isRu
                    ? 'Тренировать миттельшпиль'
                    : isFr
                      ? 'Entraîner le milieu de jeu'
                      : isPt
                        ? 'Treinar meio-jogo'
                        : isEs
                          ? 'Entrenar medio juego'
                          : 'Train Middlegame',
            ctaPath: '/middlegame',
        };
    }

    if (insight.category === 'clock') {
        return {
            steps: isKo
                ? [
                      '이긴 국면에서 시간패를 막으려면 10+5나 5+3처럼 추가 시간이 있는 시계를 사용하세요.',
                      '초반 시간을 아끼기 위해 주력 오프닝의 처음 6수를 암기하세요.',
                      '가장 최근 시간패 대국을 복기하며 어느 수에서 시간을 많이 썼는지 확인하세요.',
                  ]
                : isJa
                  ? [
                        '勝ち局面での時間切れを防ぐため、10+5や5+3などフィッシャーモードを使いましょう。',
                        '序盤の持ち時間を節約するため、主力オープニングの最初の6手を覚えましょう。',
                        '直近の時間切れ敗局を見直し、どの手で時間を使ったか確認しましょう。',
                    ]
                  : isRu
                    ? [
                          'Перейдите на контроль времени с добавлением (10+5 или 5+3), чтобы не проигрывать выигранные позиции по времени.',
                          'Запомните первые 6 ходов основных дебютов, чтобы экономить время в начале партии.',
                          'Разберите последнее поражение по времени, чтобы увидеть, какой ход отнял больше всего минут.',
                      ]
                    : isFr
                      ? [
                            'Passez à une cadence avec incrément (comme 10+5 ou 5+3) pour éviter de perdre au temps des positions gagnantes.',
                            'Mémorisez les 6 premiers coups de vos ouvertures principales pour économiser du temps tôt.',
                            'Analysez votre dernière défaite au temps pour voir quel coup a consommé votre pendule.',
                        ]
                      : isPt
                        ? [
                              'Mude para um ritmo com acréscimo (como 10+5 ou 5+3) para evitar perder no tempo em posições ganhas.',
                              'Memorize os 6 primeiros lances das suas aberturas principais para economizar relógio.',
                              'Revise sua última derrota por tempo para ver qual lance consumiu mais minutos.',
                          ]
                        : isEs
                          ? [
                                'Cambia a un ritmo con incremento (como 10+5 o 5+3) para evitar perder por tiempo posiciones ganadas.',
                                'Memoriza las primeras 6 jugadas de tus aperturas principales para ahorrar reloj.',
                                'Revisa tu última derrota por tiempo para ver qué jugada consumió más reloj.',
                            ]
                          : [
                                'Switch to a time control with increment (like 10+5 or 5+3) to avoid flagging winning positions.',
                                'Memorize the first 6 moves of your top openings so you save clock time early.',
                                'Review your last timeout loss to see which move drained your clock.',
                            ],
            ctaLabel: isKo
                ? '주력 오프닝 다듬기'
                : isJa
                  ? '主力オープニングを磨く'
                  : isRu
                    ? 'Отточить основные дебюты'
                    : isFr
                      ? 'Affûter mes ouvertures'
                      : isPt
                        ? 'Afiar aberturas principais'
                        : isEs
                          ? 'Afinar aperturas principales'
                          : 'Sharpen Top Openings',
            ctaPath: '/openings?color=w',
        };
    }

    if (insight.category === 'color') {
        const targetColor = insight.actionTab === 'openings-b' ? 'b' : 'w';
        const colorWordMap: Record<AppLanguage, { w: string; b: string }> = {
            en: { w: 'White', b: 'Black' },
            es: { w: 'Blancas', b: 'Negras' },
            pt: { w: 'Brancas', b: 'Pretas' },
            fr: { w: 'Blancs', b: 'Noirs' },
            ko: { w: '백', b: '흑' },
            ja: { w: '白', b: '黒' },
            ru: { w: 'Белых', b: 'Чёрных' },
        };
        const colorWord = colorWordMap[lang]?.[targetColor] ?? (targetColor === 'w' ? 'White' : 'Black');
        return {
            steps: isKo
                ? [
                      `"약한 순"으로 정렬된 ${colorWord} 오프닝을 확인해 가장 큰 레이팅 손실 구간을 찾으세요.`,
                      `믿을 수 있는 ${colorWord} 대응 수순 하나를 골라 스타터·입문 포지션을 반복 훈련하세요.`,
                      `다음 Chess.com 10판 동안 ${colorWord} 승률 변화를 추적하세요.`,
                  ]
                : isJa
                  ? [
                        `「弱い順」で並べた${colorWord}オープニングを確認し、最大のレート損失ポイントを見つけましょう。`,
                        `信頼できる${colorWord}の対策を1つ選び、スターター＆ビギナー局面を反復練習しましょう。`,
                        `次のChess.com 10局で${colorWord}の勝率推移を追跡しましょう。`,
                    ]
                  : isRu
                    ? [
                          `Изучите дебюты за ${colorWord}, отсортированные по «Сначала слабые», чтобы найти главную утечку рейтинга.`,
                          `Выберите один надёжный ответ за ${colorWord} и отработайте позиции уровней Старт и Новичок.`,
                          `Отслеживайте процент побед за ${colorWord} в следующих 10 партиях на Chess.com.`,
                      ]
                    : isFr
                      ? [
                            `Inspectez vos ouvertures avec les ${colorWord} triées par « Plus faibles d’abord » pour trouver votre plus grande perte d’Elo.`,
                            `Choisissez une réponse fiable avec les ${colorWord} et répétez ses positions Départ et Débutant.`,
                            `Suivez votre taux de victoire avec les ${colorWord} sur vos 10 prochaines parties Chess.com.`,
                        ]
                      : isPt
                        ? [
                              `Inspecione suas aberturas de ${colorWord} ordenadas por "Mais fracas primeiro" para encontrar sua maior perda de rating.`,
                              `Escolha uma resposta confiável de ${colorWord} e treine suas posições Inicial e Iniciante.`,
                              `Acompanhe sua taxa de vitória de ${colorWord} nas suas próximas 10 partidas no Chess.com.`,
                          ]
                        : isEs
                          ? [
                                `Revisa tus aperturas con ${colorWord} ordenadas por "Más débiles primero" para encontrar tu mayor fuga de Elo.`,
                                `Elige una respuesta sólida con ${colorWord} y entrena sus posiciones Inicial y Principiante.`,
                                `Sigue tu porcentaje de victoria con ${colorWord} durante tus próximas 10 partidas.`,
                            ]
                          : [
                                `Inspect your ${colorWord} Openings sorted by "Weakest First" to find the biggest rating leak.`,
                                `Pick one reliable ${colorWord} response and drill its Starter & Beginner positions.`,
                                `Track your ${colorWord} win rate over your next 10 Chess.com games.`,
                            ],
            ctaLabel: isKo
                ? `${colorWord} 오프닝 보완하기`
                : isJa
                  ? `${colorWord}オープニングを改善`
                  : isRu
                    ? `Улучшить дебюты (${colorWord})`
                    : isFr
                      ? `Corriger les ouvertures (${colorWord})`
                      : isPt
                        ? `Melhorar aberturas (${colorWord})`
                        : isEs
                          ? `Mejorar aperturas (${colorWord})`
                          : `Fix ${colorWord} Openings`,
            ctaPath: `/openings?color=${targetColor}`,
        };
    }

    return {
        steps: isKo
            ? [
                  '가장 약한 오프닝 라인을 복습하고 초반 6수를 탄탄히 다지세요.',
                  '레이팅 대국 전에 연습 메뉴에서 전술 3문제로 워밍업하세요.',
                  '가장 최근 패배를 복기하며 반복 적용할 교훈 하나를 찾으세요.',
              ]
            : isJa
              ? [
                    '最も苦手なオープニング変化を復習し、序盤6手を固めましょう。',
                    'レート対局の前に実践ドリルでタクティクス3問をウォームアップしましょう。',
                    '直近の敗局を振り返り、次に活かせる教訓を1つ見つけましょう。',
                ]
              : isRu
                ? [
                      'Повторите самый слабый дебютный вариант и укрепите первые 6 ходов.',
                      'Перед рейтинговыми партиями разомнитесь на 3 тактических задачах.',
                      'Разберите последнее поражение и выделите один конкретный вывод.',
                  ]
                : isFr
                  ? [
                        'Revoyez votre ligne d’ouverture la plus faible et consolidez vos 6 premiers coups.',
                        'Échauffez-vous avec 3 exercices tactiques avant vos parties classées.',
                        'Analysez votre défaite la plus récente pour en tirer un enseignement répétable.',
                    ]
                  : isPt
                    ? [
                          'Revise sua linha de abertura mais fraca e ajuste seus 6 primeiros lances.',
                          'Aqueça com 3 exercícios táticos antes de jogar partidas valendo rating.',
                          'Revise sua derrota mais recente para extrair um aprendizado repetível.',
                      ]
                    : isEs
                      ? [
                            'Revisa tu línea de apertura más débil y ajusta tus primeras 6 jugadas.',
                            'Calienta con 3 ejercicios tácticos antes de jugar partidas puntuadas.',
                            'Revisa tu derrota más reciente para sacar un aprendizaje repetible.',
                        ]
                      : [
                            'Review your weakest opening line and tighten your first 6 moves.',
                            'Warm up with 3 tactical drills in Practice before rated games.',
                            'Review your most recent loss to spot one repeatable takeaway.',
                        ],
        ctaLabel:
            insight.actionTab === 'foundations'
                ? isKo
                    ? '체스 배우기로 이동'
                    : isJa
                      ? 'チェスを学ぶへ移動'
                      : isRu
                        ? 'Перейти к обучению'
                        : isFr
                          ? 'Aller à Apprendre les échecs'
                          : isPt
                            ? 'Ir para Aprender Xadrez'
                            : isEs
                              ? 'Ir a Aprender Ajedrez'
                              : 'Go to Learn Chess'
                : isKo
                  ? '오프닝 탐색하기'
                  : isJa
                    ? 'オープニングを探す'
                    : isRu
                      ? 'Изучить дебюты'
                      : isFr
                        ? 'Explorer les ouvertures'
                        : isPt
                          ? 'Explorar aberturas'
                          : isEs
                            ? 'Explorar aperturas'
                            : 'Explore Openings',
        ctaPath: insight.actionTab === 'foundations' ? '/foundations?tab=practice' : '/openings',
    };
}

type MuleMentorCardProps = {
    analysis: PlayerAnalysisSummary;
};

export function MuleMentorCard({ analysis }: MuleMentorCardProps) {
    const router = useRouter();
    const { lang, t } = useTranslation();
    const user = getCurrentUser();
    const firstName = user?.person?.firstName?.trim() || t('mentorCard.player');

    const [selectedIdx, setSelectedIdx] = useState(0);
    const [timerNonce, setTimerNonce] = useState(0);

    const weaknesses = analysis.weaknesses;
    const totalWeaknesses = weaknesses.length;
    const safeSelectedIdx = Math.min(selectedIdx, Math.max(0, totalWeaknesses - 1));
    const activeInsight = weaknesses[safeSelectedIdx];

    const insightTexts = useMemo(() => {
        const list: string[] = [];
        for (const w of weaknesses) {
            list.push(w.title, w.summary, w.recommendation, w.metricLabel);
        }
        return list;
    }, [weaknesses]);
    const tInsight = useTranslatedMap(insightTexts);

    // Automatically switch to the next weaker side every 10 seconds
    useEffect(() => {
        if (totalWeaknesses <= 1) return undefined;
        const id = window.setInterval(() => {
            setSelectedIdx((prev) => (prev + 1) % totalWeaknesses);
        }, WEAKNESS_ROTATE_MS);
        return () => window.clearInterval(id);
    }, [totalWeaknesses, timerNonce]);

    const handleSelectWeakness = (idx: number) => {
        setSelectedIdx(idx);
        setTimerNonce((n) => n + 1);
    };

    if (!activeInsight) return null;

    const actionPlan = buildActionPlan(activeInsight, lang);
    const isHigh = activeInsight.severity === 'high';
    const isMedium = activeInsight.severity === 'medium';
    const severityColor = isHigh ? LOSS_RED : isMedium ? ACCENT_ORANGE : BRAND_BLUE;
    const severityBg = isHigh ? '#fef2f2' : isMedium ? '#fff7ed' : '#eff6ff';
    const severityBorder = isHigh ? '#fecaca' : isMedium ? '#fed7aa' : '#bfdbfe';

    return (
        <Paper
            elevation={0}
            sx={{
                borderRadius: 3.5,
                overflow: 'hidden',
                bgcolor: 'background.paper',
                border: '1px solid var(--palette-divider)',
                boxShadow: '0 8px 28px -10px rgba(15, 23, 42, 0.08)',
            }}
        >
            {/* Top Mentor Hero Band */}
            <Box
                sx={{
                    background: `linear-gradient(135deg, ${DEEP_NAVY} 0%, ${BRAND_BLUE} 100%)`,
                    px: { xs: 2.25, sm: 3 },
                    pt: { xs: 2.5, sm: 3 },
                    pb: { xs: 2.5, sm: 2.75 },
                    color: '#ffffff',
                    position: 'relative',
                    overflow: 'hidden',
                }}
            >
                {/* Subtle Checkerboard Watermark */}
                <Box
                    aria-hidden="true"
                    sx={{
                        position: 'absolute',
                        inset: 0,
                        opacity: 0.07,
                        backgroundImage:
                            'linear-gradient(45deg, #ffffff 25%, transparent 25%), linear-gradient(-45deg, #ffffff 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ffffff 75%), linear-gradient(-45deg, transparent 75%, #ffffff 75%)',
                        backgroundSize: '30px 30px',
                        backgroundPosition: '0 0, 0 15px, 15px -15px, -15px 0',
                        maskImage:
                            'radial-gradient(circle at 92% 20%, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 55%)',
                        WebkitMaskImage:
                            'radial-gradient(circle at 92% 20%, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 55%)',
                        pointerEvents: 'none',
                    }}
                />

                <Box
                    sx={{
                        position: 'relative',
                        zIndex: 1,
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: '156px minmax(0, 1fr)' },
                        gap: { xs: 2, sm: 2.75 },
                        alignItems: 'center',
                    }}
                >
                    {/* Mascot Figure (Compact row on mobile, standing right-facing on desktop) */}
                    <Stack
                        direction={{ xs: 'row', sm: 'column' }}
                        alignItems="center"
                        justifyContent={{ xs: 'space-between', sm: 'center' }}
                        spacing={{ xs: 1.25, sm: 0.75 }}
                    >
                        <Stack direction={{ xs: 'row', sm: 'column' }} alignItems="center" spacing={{ xs: 1.1, sm: 0.75 }}>
                            <MuleMentorMascot
                                variant="full"
                                facing="right"
                                pointStep={safeSelectedIdx}
                                greetKey={`${activeInsight.id}-${timerNonce}`}
                                width={{ xs: 56, sm: 116 }}
                            />
                            <Chip
                                size="small"
                                label="Mule Chess Mentor"
                                sx={{
                                    height: 22,
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                    letterSpacing: '0.03em',
                                    bgcolor: alpha('#ffffff', 0.16),
                                    color: '#fef3c7',
                                    border: `1px solid ${alpha('#fbbf24', 0.35)}`,
                                }}
                            />
                        </Stack>
                        {weaknesses.length > 1 && (
                            <Typography
                                variant="caption"
                                sx={{
                                    display: { xs: 'inline-block', sm: 'none' },
                                    color: alpha('#ffffff', 0.72),
                                    fontWeight: 700,
                                    fontSize: '0.7rem',
                                }}
                            >
                                {t('mentorCard.focusOf', { safeSelectedIdx: safeSelectedIdx + 1, weaknessesCount: weaknesses.length })}
                            </Typography>
                        )}
                    </Stack>

                    {/* Mentor Speech Bubble */}
                    <Box
                        key={activeInsight.id}
                        sx={{
                            position: 'relative',
                            minWidth: 0,
                            p: { xs: 2, sm: 2.5 },
                            borderRadius: 3,
                            bgcolor: 'background.paper',
                            color: 'text.primary',
                            boxShadow: '0 14px 32px -12px rgba(0, 0, 0, 0.3)',
                            animation: `${fadeSlide} 200ms ease`,
                            // Speech tail on desktop
                            '&::before': {
                                content: '""',
                                display: { xs: 'none', sm: 'block' },
                                position: 'absolute',
                                left: -8,
                                top: 38,
                                width: 16,
                                height: 16,
                                bgcolor: 'background.paper',
                                transform: 'rotate(45deg)',
                                borderRadius: '2px',
                            },
                        }}
                    >
                        <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                            spacing={1}
                            flexWrap="wrap"
                            useFlexGap
                            mb={1}
                        >
                            <Typography
                                variant="caption"
                                sx={{ fontWeight: 800, color: BRAND_BLUE }}
                            >
                                {t('mentorCard.heyHereSWhatI', { firstName, totalGames: analysis.totalGames })}
                            </Typography>

                            <Chip
                                size="small"
                                icon={
                                    isHigh ? (
                                        <TrendingDownRoundedIcon
                                            sx={{
                                                fontSize: '14px !important',
                                                color: `${severityColor} !important`,
                                            }}
                                        />
                                    ) : (
                                        <WarningAmberRoundedIcon
                                            sx={{
                                                fontSize: '14px !important',
                                                color: `${severityColor} !important`,
                                            }}
                                        />
                                    )
                                }
                                label={tInsight(activeInsight.metricLabel)}
                                sx={{
                                    height: 22,
                                    fontWeight: 800,
                                    fontSize: '0.68rem',
                                    bgcolor: severityBg,
                                    color: severityColor,
                                    border: `1px solid ${severityBorder}`,
                                }}
                            />
                        </Stack>

                        <Typography
                            variant="h6"
                            sx={{
                                fontWeight: 800,
                                color: 'text.primary',
                                lineHeight: 1.25,
                                mb: 0.6,
                            }}
                        >
                            {tInsight(activeInsight.title)}
                        </Typography>

                        <Typography
                            variant="body2"
                            sx={{ color: 'text.secondary', lineHeight: 1.55, mb: 1.75 }}
                        >
                            &ldquo;{tInsight(activeInsight.summary)}{' '}
                            {tInsight(activeInsight.recommendation)}&rdquo;
                        </Typography>

                        {/* Actionable Step-by-Step Mentor Advice (all steps visible immediately) */}
                        <Box
                            sx={{
                                p: 1.5,
                                borderRadius: 2,
                                bgcolor: 'background.neutral',
                                border: '1px solid var(--palette-divider)',
                                mb: 1.75,
                            }}
                        >
                            <Typography
                                variant="caption"
                                sx={{
                                    fontWeight: 800,
                                    color: 'text.secondary',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.06em',
                                    display: 'block',
                                    mb: 0.85,
                                }}
                            >
                                {t('mentorCard.whatYouShouldDo')}
                            </Typography>
                            <Stack spacing={0.7}>
                                {actionPlan.steps.map((step, i) => (
                                    <Stack
                                        key={i}
                                        direction="row"
                                        spacing={0.85}
                                        alignItems="flex-start"
                                    >
                                        <CheckCircleOutlineRoundedIcon
                                            sx={{
                                                fontSize: 16,
                                                color: SUCCESS_GREEN,
                                                mt: '2px',
                                                flexShrink: 0,
                                            }}
                                        />
                                        <Typography
                                            variant="caption"
                                            sx={{ color: 'text.secondary', lineHeight: 1.45, fontWeight: 500 }}
                                        >
                                            {step}
                                        </Typography>
                                    </Stack>
                                ))}
                            </Stack>
                        </Box>

                        <Stack
                            direction={{ xs: 'column', sm: 'row' }}
                            alignItems={{ xs: 'stretch', sm: 'center' }}
                            justifyContent="space-between"
                            spacing={1.25}
                        >
                            <Button
                                variant="contained"
                                size="small"
                                endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />}
                                onClick={() => router.push(actionPlan.ctaPath)}
                                sx={{
                                    px: 2.25,
                                    py: 0.85,
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    bgcolor: ACCENT_ORANGE,
                                    boxShadow: `0 6px 14px -4px ${alpha(ACCENT_ORANGE, 0.4)}`,
                                    '&:hover': { bgcolor: '#c2410c' },
                                }}
                            >
                                {actionPlan.ctaLabel}
                            </Button>

                            {weaknesses.length > 1 && (
                                <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600 }}>
                                    {t('mentorCard.focusOf', { safeSelectedIdx: safeSelectedIdx + 1, weaknessesCount: weaknesses.length })}
                                </Typography>
                            )}
                        </Stack>
                    </Box>
                </Box>

                {/* Switchable Weaker Sides Selector Strip (Single horizontal swipeable row on mobile) */}
                {weaknesses.length > 1 && (
                    <Stack
                        direction="row"
                        spacing={0.85}
                        sx={{
                            position: 'relative',
                            zIndex: 1,
                            mt: { xs: 1.5, sm: 2.25 },
                            flexWrap: { xs: 'nowrap', sm: 'wrap' },
                            overflowX: { xs: 'auto', sm: 'visible' },
                            pb: { xs: 0.25, sm: 0 },
                            '&::-webkit-scrollbar': { display: 'none' },
                            scrollbarWidth: 'none',
                        }}
                    >
                        {weaknesses.map((item, idx) => {
                            const active = idx === safeSelectedIdx;
                            return (
                                <Box
                                    key={item.id}
                                    component="button"
                                    type="button"
                                    onClick={() => handleSelectWeakness(idx)}
                                    sx={{
                                        position: 'relative',
                                        overflow: 'hidden',
                                        flexShrink: 0,
                                        px: { xs: 1.25, sm: 1.5 },
                                        py: { xs: 0.55, sm: 0.65 },
                                        borderRadius: 2,
                                        border: '1px solid',
                                        borderColor: active
                                            ? '#fbbf24'
                                            : alpha('#ffffff', 0.18),
                                        bgcolor: active
                                            ? alpha('#ffffff', 0.18)
                                            : alpha('#ffffff', 0.07),
                                        color: '#ffffff',
                                        fontWeight: active ? 800 : 600,
                                        fontSize: { xs: '0.72rem', sm: '0.75rem' },
                                        whiteSpace: 'nowrap',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 0.7,
                                        transition: 'all 140ms ease',
                                        '&:hover': { bgcolor: alpha('#ffffff', 0.18) },
                                    }}
                                >
                                    <Box
                                        component="span"
                                        sx={{
                                            width: 18,
                                            height: 18,
                                            borderRadius: '50%',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '0.68rem',
                                            fontWeight: 800,
                                            bgcolor: active ? '#fbbf24' : alpha('#ffffff', 0.18),
                                            color: active ? 'text.primary' : '#ffffff',
                                        }}
                                    >
                                        {idx + 1}
                                    </Box>
                                    <span>{tInsight(item.title)}</span>
                                </Box>
                            );
                        })}
                    </Stack>
                )}
            </Box>

            {/* Compact Summary Metrics & Game Phase Breakdown */}
            <Box sx={{ px: { xs: 1.75, sm: 3 }, py: { xs: 1.75, sm: 2.25 } }}>
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: 'repeat(6, minmax(0, 1fr))', sm: 'repeat(5, minmax(0, 1fr))' },
                        gap: { xs: 1, sm: 1.25 },
                        mb: { xs: 1.75, sm: 2.25 },
                    }}
                >
                    {[
                        {
                            label: t('mentorCard.winRate'),
                            val: `${analysis.winRate}%`,
                            sub: t('mentorCard.wDL', { wins: analysis.wins, draws: analysis.draws, losses: analysis.losses }),
                        },
                        {
                            label: t('mentorCard.asWhite'),
                            val: `${analysis.whiteStats.winRate}%`,
                            sub: `${analysis.whiteStats.games} ${t('mentorCard.games')}`,
                        },
                        {
                            label: t('mentorCard.asBlack'),
                            val: `${analysis.blackStats.winRate}%`,
                            sub: `${analysis.blackStats.games} ${t('mentorCard.games')}`,
                        },
                        {
                            label: t('mentorCard.timeouts'),
                            val: `${analysis.timeoutLossRate}%`,
                            sub: `${analysis.timeoutLosses} ${t('mentorCard.flagged')}`,
                        },
                        {
                            label: t('mentorCard.avgAccuracy'),
                            val:
                                analysis.avgAccuracy !== null
                                    ? `${analysis.avgAccuracy}%`
                                    : 'N/A',
                            sub:
                                analysis.avgAccuracy !== null
                                    ? t('mentorCard.reviewed')
                                    : t('mentorCard.noReviews'),
                        },
                    ].map((stat, idx) => (
                        <Box
                            key={stat.label}
                            sx={{
                                gridColumn: {
                                    xs: idx < 3 ? 'span 2' : 'span 3',
                                    sm: 'span 1',
                                },
                                px: { xs: 1.15, sm: 1.5 },
                                py: { xs: 0.9, sm: 1.1 },
                                borderRadius: 2,
                                bgcolor: 'background.neutral',
                                border: '1px solid var(--palette-divider)',
                                minWidth: 0,
                            }}
                        >
                            <Typography
                                variant="caption"
                                sx={{ color: 'text.secondary', fontWeight: 700, display: 'block' }}
                            >
                                {stat.label}
                            </Typography>
                            <Typography
                                variant="subtitle1"
                                sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}
                            >
                                {stat.val}
                            </Typography>
                            <Typography
                                variant="caption"
                                sx={{ color: '#94a3b8', fontSize: '0.68rem' }}
                            >
                                {stat.sub}
                            </Typography>
                        </Box>
                    ))}
                </Box>

                {/* Phase Bars */}
                <Box
                    sx={{
                        pt: 1.75,
                        borderTop: '1px solid var(--palette-divider)',
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
                        gap: 2,
                    }}
                >
                    {analysis.phaseBreakdown.map((phase) => (
                        <Box key={phase.label}>
                            <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="baseline"
                                mb={0.5}
                            >
                                <Typography
                                    variant="caption"
                                    sx={{ fontWeight: 700, color: 'text.secondary' }}
                                >
                                    {phase.label}{' '}
                                    <Box component="span" sx={{ color: '#94a3b8' }}>
                                        ({phase.rangeLabel})
                                    </Box>
                                </Typography>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 800,
                                        color:
                                            phase.games === 0
                                                ? '#94a3b8'
                                                : phase.winRate >= 52
                                                  ? SUCCESS_GREEN
                                                  : phase.winRate < 45
                                                    ? LOSS_RED
                                                    : AMBER_XP,
                                    }}
                                >
                                    {phase.games > 0 ? `${phase.winRate}%` : '—'}
                                </Typography>
                            </Stack>
                            <LinearProgress
                                variant="determinate"
                                value={phase.games > 0 ? phase.winRate : 0}
                                sx={{
                                    height: 6,
                                    borderRadius: 999,
                                    bgcolor: 'background.neutral',
                                    '& .MuiLinearProgress-bar': {
                                        borderRadius: 999,
                                        bgcolor:
                                            phase.winRate >= 52
                                                ? SUCCESS_GREEN
                                                : phase.winRate < 45
                                                  ? LOSS_RED
                                                  : AMBER_XP,
                                    },
                                }}
                            />
                        </Box>
                    ))}
                </Box>
            </Box>
        </Paper>
    );
}
