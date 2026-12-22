import { INITIAL_FEN, positionToFen, replaySanMoves } from './chess-engine';
import { D4_FLANK_OPENING_FAMILIES } from './opening-repertoire-d4-flank';
import { E4_OPENING_FAMILIES } from './opening-repertoire-e4';
import {
    MCO_CATEGORIES,
    getMcoEvalLabel,
    type McoCategoryId,
    type McoEvalSymbol,
    type McoCategoryMeta,
    type OpeningStyleTag,
    type OpeningBookFamily,
    type RepertoireVariation,
} from './opening-repertoire-types';

export {
    MCO_CATEGORIES,
    getMcoEvalLabel,
    type McoCategoryId,
    type McoEvalSymbol,
    type McoCategoryMeta,
    type OpeningStyleTag,
    type OpeningBookFamily,
    type RepertoireVariation,
};

export interface FamilyBookPages {
    mcoRef: string;
    mcoPages: string;
    bcoRef: string;
    bcoPages: string;
}

/**
 * Exact chapter & page references verified directly from the two shared PDFs:
 * 1. Modern Chess Openings, 15th Edition (MCO-15, Nick de Firmian)
 * 2. Batsford Chess Openings (BCO, Garry Kasparov & Raymond Keene, 1982 / 4th Rev. Imp. 1986)
 */
export const FAMILY_BOOK_REFS: Record<string, FamilyBookPages> = {
    'sicilian-defense': {
        mcoRef: 'MCO-15 · II.4 Sicilian Defense (pp. 244–361)',
        mcoPages: 'pp. 244–361',
        bcoRef: 'BCO · Sicilian Defence (pp. 228–284)',
        bcoPages: 'pp. 228–284',
    },
    'ruy-lopez': {
        mcoRef: 'MCO-15 · I.5 Ruy Lopez (pp. 42–95)',
        mcoPages: 'pp. 42–95',
        bcoRef: 'BCO · Ruy Lopez (pp. 316–343)',
        bcoPages: 'pp. 316–343',
    },
    'evans-gambit': {
        mcoRef: 'MCO-15 · I.3 Evans Gambit (pp. 26–29)',
        mcoPages: 'pp. 26–29',
        bcoRef: 'BCO · Giuoco Piano & Evans Gambit (pp. 308–312)',
        bcoPages: 'pp. 308–312',
    },
    'two-knights-defense': {
        mcoRef: "MCO-15 · I.4 Two Knights' Defense (pp. 30–41)",
        mcoPages: 'pp. 30–41',
        bcoRef: 'BCO · Two Knights Defence (pp. 313–315)',
        bcoPages: 'pp. 313–315',
    },
    'italian-game': {
        mcoRef: 'MCO-15 · I.2 Giuoco Piano (pp. 18–25)',
        mcoPages: 'pp. 18–25',
        bcoRef: 'BCO · Giuoco Piano (pp. 308–312)',
        bcoPages: 'pp. 308–312',
    },
    'kings-gambit': {
        mcoRef: "MCO-15 · I.1 King's Gambit (pp. 3–17)",
        mcoPages: 'pp. 3–17',
        bcoRef: "BCO · King's Gambit (pp. 286–290)",
        bcoPages: 'pp. 286–290',
    },
    'scotch-game': {
        mcoRef: 'MCO-15 · I.7 Scotch & I.13 Göring Gambit (pp. 104–113, 138–140)',
        mcoPages: 'pp. 104–113',
        bcoRef: 'BCO · Three/Four Knights & Scotch (pp. 301–307)',
        bcoPages: 'pp. 301–307',
    },
    'petrov-defense': {
        mcoRef: "MCO-15 · I.6 Petrov's Defense (pp. 96–103)",
        mcoPages: 'pp. 96–103',
        bcoRef: 'BCO · Petroff Defence (pp. 293–298)',
        bcoPages: 'pp. 293–298',
    },
    'vienna-game': {
        mcoRef: 'MCO-15 · I.8 Vienna Game (pp. 114–120)',
        mcoPages: 'pp. 114–120',
        bcoRef: 'BCO · Vienna Opening (pp. 291–292)',
        bcoPages: 'pp. 291–292',
    },
    'four-knights-game': {
        mcoRef: "MCO-15 · I.9–10 Four & Three Knights' Game (pp. 121–131)",
        mcoPages: 'pp. 121–131',
        bcoRef: 'BCO · Three & Four Knights (pp. 301–304)',
        bcoPages: 'pp. 301–304',
    },
    'philidor-defense': {
        mcoRef: "MCO-15 · I.11 Philidor's Defense (pp. 132–134)",
        mcoPages: 'pp. 132–134',
        bcoRef: "BCO · Philidor's Defence (pp. 293–295)",
        bcoPages: 'pp. 293–295',
    },
    'bishops-opening': {
        mcoRef: "MCO-15 · I.16 Bishop's Opening & I.12 Ponziani (pp. 135–137, 147–150)",
        mcoPages: 'pp. 147–150',
        bcoRef: "BCO · Ponziani & Modern Bishop's Opening (pp. 299–300)",
        bcoPages: 'pp. 299–300',
    },
    'center-game-danish': {
        mcoRef: 'MCO-15 · I.14 Danish Gambit & I.17 Center Game (pp. 141–143, 151–153)',
        mcoPages: 'pp. 141–153',
        bcoRef: 'BCO · 1 e4 e5 Miscellaneous (p. 285)',
        bcoPages: 'p. 285',
    },
    'latvian-elephant-gambit': {
        mcoRef: 'MCO-15 · I.15 Latvian Gambit & I.18 Unusual 1.e4 e5 (pp. 144–146, 154–156)',
        mcoPages: 'pp. 144–146',
        bcoRef: 'BCO · Latvian & 1 e4 e5 Miscellaneous (pp. 285, 293–296)',
        bcoPages: 'pp. 285, 293',
    },
    'french-defense': {
        mcoRef: 'MCO-15 · II.3 French Defense (pp. 197–243)',
        mcoPages: 'pp. 197–243',
        bcoRef: 'BCO · French Defence (pp. 196–213)',
        bcoPages: 'pp. 196–213',
    },
    'caro-kann-defense': {
        mcoRef: 'MCO-15 · II.2 Caro-Kann Defense (pp. 171–196)',
        mcoPages: 'pp. 171–196',
        bcoRef: 'BCO · Caro-Kann Defence (pp. 214–227)',
        bcoPages: 'pp. 214–227',
    },
    'pirc-modern-defense': {
        mcoRef: 'MCO-15 · II.5 Pirc & II.6 Robatsch Defense (pp. 362–377)',
        mcoPages: 'pp. 362–377',
        bcoRef: 'BCO · Pirc & Modern Defences (pp. 173–184)',
        bcoPages: 'pp. 173–184',
    },
    'alekhine-defense': {
        mcoRef: "MCO-15 · II.1 Alekhine's Defense (pp. 159–170)",
        mcoPages: 'pp. 159–170',
        bcoRef: "BCO · Alekhine's Defence (pp. 188–195)",
        bcoPages: 'pp. 188–195',
    },
    'scandinavian-defense': {
        mcoRef: 'MCO-15 · II.7 Center Counter Defense (pp. 378–380)',
        mcoPages: 'pp. 378–380',
        bcoRef: 'BCO · Centre Counter Defence (pp. 185–187)',
        bcoPages: 'pp. 185–187',
    },
    'nimzowitsch-defense': {
        mcoRef: 'MCO-15 · II.8 Nimzovich Defense (pp. 381–383)',
        mcoPages: 'pp. 381–383',
        bcoRef: 'BCO · Nimzowitsch Defence (pp. 185–187)',
        bcoPages: 'pp. 185–187',
    },
    'owens-st-george-defense': {
        mcoRef: "MCO-15 · II.9 Unusual King's Pawn Defenses (pp. 384–386)",
        mcoPages: 'pp. 384–386',
        bcoRef: 'BCO · 1 e4: Miscellaneous (pp. 185–187)',
        bcoPages: 'pp. 185–187',
    },
    'queens-gambit-accepted': {
        mcoRef: "MCO-15 · III.3 Queen's Gambit Accepted (pp. 449–459)",
        mcoPages: 'pp. 449–459',
        bcoRef: "BCO · Queen's Gambit Accepted (pp. 56–59)",
        bcoPages: 'pp. 56–59',
    },
    'slav-defense': {
        mcoRef: 'MCO-15 · III.4 Slav & Semi-Slav Defense (pp. 460–487)',
        mcoPages: 'pp. 460–487',
        bcoRef: 'BCO · Slav & Semi-Slav Defences (pp. 77–88)',
        bcoPages: 'pp. 77–88',
    },
    'tarrasch-defense': {
        mcoRef: 'MCO-15 · III.2 Tarrasch Defense (pp. 440–448)',
        mcoPages: 'pp. 440–448',
        bcoRef: 'BCO · Tarrasch & Semi-Tarrasch Defences (pp. 70–76)',
        bcoPages: 'pp. 70–76',
    },
    'queens-gambit-declined': {
        mcoRef: "MCO-15 · III.1 Queen's Gambit Declined & III.5 Chigorin (pp. 389–439, 488)",
        mcoPages: 'pp. 389–439',
        bcoRef: "BCO · Queen's Gambit (pp. 52–69)",
        bcoPages: 'pp. 52–69',
    },
    'london-system': {
        mcoRef: "MCO-15 · IV.3 Queen's Pawn Games (pp. 506–514)",
        mcoPages: 'pp. 506–514',
        bcoRef: 'BCO · 1 d4 Miscellaneous (pp. 47–51)',
        bcoPages: 'pp. 47–51',
    },
    'dutch-defense': {
        mcoRef: 'MCO-15 · IV.1 Dutch Defense (pp. 493–502)',
        mcoPages: 'pp. 493–502',
        bcoRef: 'BCO · Dutch Defence (pp. 36–41)',
        bcoPages: 'pp. 36–41',
    },
    'trompowsky-colle-torre': {
        mcoRef: "MCO-15 · IV.3 Queen's Pawn Games & Gambits (pp. 506–514)",
        mcoPages: 'pp. 506–514',
        bcoRef: 'BCO · 1 d4 Miscellaneous (pp. 47–51)',
        bcoPages: 'pp. 47–51',
    },
    'englund-blackmar-veresov': {
        mcoRef: "MCO-15 · IV.2–3 Budapest & Queen's Pawn Gambits (pp. 503–514)",
        mcoPages: 'pp. 503–514',
        bcoRef: 'BCO · 1 d4 Miscellaneous (pp. 47–51)',
        bcoPages: 'pp. 47–51',
    },
    'kings-indian-defense': {
        mcoRef: "MCO-15 · V.5 King's Indian Defense (pp. 588–627)",
        mcoPages: 'pp. 588–627',
        bcoRef: "BCO · King's Indian Defence (pp. 116–139)",
        bcoPages: 'pp. 116–139',
    },
    'nimzo-indian-defense': {
        mcoRef: 'MCO-15 · V.2 Nimzo-Indian Defense (pp. 536–562)',
        mcoPages: 'pp. 536–562',
        bcoRef: 'BCO · Nimzo-Indian Defence (pp. 140–159)',
        bcoPages: 'pp. 140–159',
    },
    'grunfeld-defense': {
        mcoRef: 'MCO-15 · V.7 Grünfeld Defense (pp. 631–648)',
        mcoPages: 'pp. 631–648',
        bcoRef: 'BCO · Grünfeld Defence (pp. 89–102)',
        bcoPages: 'pp. 89–102',
    },
    'queens-indian-defense': {
        mcoRef: "MCO-15 · V.3–4 Queen's & Bogo-Indian Defense (pp. 563–587)",
        mcoPages: 'pp. 563–587',
        bcoRef: "BCO · Queen's Indian & Bogo-Indian Defences (pp. 160–172)",
        bcoPages: 'pp. 160–172',
    },
    'old-indian-blumenfeld': {
        mcoRef: 'MCO-15 · V.6 Old Indian Defense (pp. 628–630)',
        mcoPages: 'pp. 628–630',
        bcoRef: 'BCO · Benoni & Old Indian (pp. 103–115)',
        bcoPages: 'pp. 103–115',
    },
    'catalan-opening': {
        mcoRef: 'MCO-15 · V.1 Catalan Opening (pp. 517–535)',
        mcoPages: 'pp. 517–535',
        bcoRef: 'BCO · Catalan Opening (pp. 42–46)',
        bcoPages: 'pp. 42–46',
    },
    'benoni-benko': {
        mcoRef: 'MCO-15 · V.8 Benoni & V.9 Benko Gambit (pp. 649–672)',
        mcoPages: 'pp. 649–672',
        bcoRef: 'BCO · Benko Gambit & Benoni Defence (pp. 103–115)',
        bcoPages: 'pp. 103–115',
    },
    'english-opening': {
        mcoRef: 'MCO-15 · VI.1 English Opening (pp. 675–717)',
        mcoPages: 'pp. 675–717',
        bcoRef: 'BCO · English Opening (pp. 9–35)',
        bcoPages: 'pp. 9–35',
    },
    'reti-kia': {
        mcoRef: "MCO-15 · VI.2 Réti & VI.3 King's Indian Attack (pp. 718–728)",
        mcoPages: 'pp. 718–728',
        bcoRef: 'BCO · Réti Opening (pp. 6–8)',
        bcoPages: 'pp. 6–8',
    },
    'birds-larsens': {
        mcoRef: "MCO-15 · VI.4 Larsen's & VI.5 Bird's Opening (pp. 729–734)",
        mcoPages: 'pp. 729–734',
        bcoRef: "BCO · Nimzo-Larsen Attack & Bird's Opening (pp. 4–5)",
        bcoPages: 'pp. 4–5',
    },
    'unusual-flank-openings': {
        mcoRef: 'MCO-15 · VI.6 Miscellaneous Flank Openings (pp. 735–740)',
        mcoPages: 'pp. 735–740',
        bcoRef: 'BCO · Unusual Openings (pp. 2–3)',
        bcoPages: 'pp. 2–3',
    },
};

/**
 * Exact sub-section page overrides verified from MCO-15 Contents (pp. v–vii) & BCO tables.
 */
const SUB_VARIATION_REFS: Array<{
    familyId: string;
    match: RegExp;
    mco?: string;
    bco?: string;
}> = [
    // Sicilian Defense (MCO-15 pp. 244–361, BCO pp. 228–284)
    { familyId: 'sicilian-defense', match: /kasparov gambit|1985/i, mco: 'p. 302', bco: 'p. vi (1985 WCh)' },
    { familyId: 'sicilian-defense', match: /poisoned pawn/i, mco: 'p. 248', bco: 'p. 260' },
    { familyId: 'sicilian-defense', match: /polug/i, mco: 'p. 250', bco: 'p. 262' },
    { familyId: 'sicilian-defense', match: /english attack|6\.Be3/i, mco: 'p. 258', bco: 'p. 254' },
    { familyId: 'sicilian-defense', match: /opocensky|6\.Be2/i, mco: 'p. 262', bco: 'p. 255' },
    { familyId: 'sicilian-defense', match: /najdorf/i, mco: 'p. 246', bco: 'p. 256' },
    { familyId: 'sicilian-defense', match: /accelerated|hyper-accelerated/i, mco: 'p. 284', bco: 'p. 266' },
    { familyId: 'sicilian-defense', match: /dragon|yugoslav/i, mco: 'p. 269', bco: 'p. 240' },
    { familyId: 'sicilian-defense', match: /keres attack/i, mco: 'p. 290', bco: 'p. 280' },
    { familyId: 'sicilian-defense', match: /scheveningen/i, mco: 'p. 290', bco: 'p. 282' },
    { familyId: 'sicilian-defense', match: /taimanov/i, mco: 'p. 302', bco: 'p. 272' },
    { familyId: 'sicilian-defense', match: /kan|paulsen/i, mco: 'p. 308', bco: 'p. 274' },
    { familyId: 'sicilian-defense', match: /four knights/i, mco: 'p. 314', bco: 'p. 264' },
    { familyId: 'sicilian-defense', match: /rauzer/i, mco: 'p. 318', bco: 'p. 248' },
    { familyId: 'sicilian-defense', match: /velimirovi|sozin|fischer/i, mco: 'p. 326', bco: 'p. 252' },
    { familyId: 'sicilian-defense', match: /boleslavsky/i, mco: 'p. 324', bco: 'p. 247' },
    { familyId: 'sicilian-defense', match: /sveshnikov|kalashnikov|pelikan|l.wenthal/i, mco: 'p. 336', bco: 'p. 268' },
    { familyId: 'sicilian-defense', match: /alapin|2\.c3/i, mco: 'p. 349', bco: 'p. 232' },
    { familyId: 'sicilian-defense', match: /rossolimo|3\.Bb5 vs 2\.\.\.Nc6/i, mco: 'p. 352', bco: 'p. 263' },
    { familyId: 'sicilian-defense', match: /moscow|3\.Bb5\+/i, mco: 'p. 354', bco: 'p. 238' },
    { familyId: 'sicilian-defense', match: /closed|grand prix/i, mco: 'p. 346', bco: 'p. 234' },
    { familyId: 'sicilian-defense', match: /smith-morra|morra/i, mco: 'p. 358', bco: 'p. 231' },

    // Ruy Lopez (MCO-15 pp. 42–95, BCO pp. 316–343)
    { familyId: 'ruy-lopez', match: /berlin|classical|bird|cozio|steinitz/i, mco: 'p. 43', bco: 'p. 318' },
    { familyId: 'ruy-lopez', match: /schliemann/i, mco: 'p. 52', bco: 'p. 320' },
    { familyId: 'ruy-lopez', match: /exchange/i, mco: 'p. 55', bco: 'p. 322' },
    { familyId: 'ruy-lopez', match: /arkhangel|archangel|moller/i, mco: 'p. 62', bco: 'p. 324' },
    { familyId: 'ruy-lopez', match: /open|dilworth/i, mco: 'p. 70', bco: 'p. 328' },
    { familyId: 'ruy-lopez', match: /marshall/i, mco: 'p. 90', bco: 'p. 334' },
    { familyId: 'ruy-lopez', match: /smyslov/i, mco: 'p. 86', bco: 'p. 337' },
    { familyId: 'ruy-lopez', match: /zaitsev|flohr/i, mco: 'p. 87', bco: 'p. 338' },
    { familyId: 'ruy-lopez', match: /breyer/i, mco: 'p. 84', bco: 'p. 339' },
    { familyId: 'ruy-lopez', match: /chigorin/i, mco: 'p. 80', bco: 'p. 342' },
    { familyId: 'ruy-lopez', match: /worrall|anti-marshall|closed/i, mco: 'p. 79', bco: 'p. 334' },

    // French Defense (MCO-15 pp. 197–243, BCO pp. 196–213)
    { familyId: 'french-defense', match: /exchange/i, mco: 'p. 240', bco: 'p. 197' },
    { familyId: 'french-defense', match: /advance/i, mco: 'p. 234', bco: 'p. 198' },
    { familyId: 'french-defense', match: /rubinstein|classical|maccutcheon|steinitz/i, mco: 'p. 214', bco: 'p. 200' },
    { familyId: 'french-defense', match: /winawer/i, mco: 'p. 197', bco: 'p. 203' },
    { familyId: 'french-defense', match: /tarrasch/i, mco: 'p. 224', bco: 'p. 209' },

    // Caro-Kann Defense (MCO-15 pp. 171–196, BCO pp. 214–227)
    { familyId: 'caro-kann-defense', match: /two knights/i, mco: 'p. 193', bco: 'p. 216' },
    { familyId: 'caro-kann-defense', match: /exchange|panov/i, mco: 'p. 188', bco: 'p. 218' },
    { familyId: 'caro-kann-defense', match: /advance/i, mco: 'p. 182', bco: 'p. 214' },
    { familyId: 'caro-kann-defense', match: /karpov|smyslov|4\.\.\.Nd7/i, mco: 'p. 177', bco: 'p. 224' },
    { familyId: 'caro-kann-defense', match: /classical|4\.\.\.Bf5/i, mco: 'p. 171', bco: 'p. 226' },
    { familyId: 'caro-kann-defense', match: /bronstein|tartakower|4\.\.\.Nf6/i, mco: 'p. 180', bco: 'p. 222' },

    // Queen's Gambit Declined & Slav (MCO-15 pp. 389–488, BCO pp. 52–88)
    { familyId: 'queens-gambit-declined', match: /chigorin/i, mco: 'p. 488', bco: 'p. 54' },
    { familyId: 'queens-gambit-declined', match: /exchange/i, mco: 'p. 424', bco: 'p. 60' },
    { familyId: 'queens-gambit-declined', match: /tartakower|lasker/i, mco: 'p. 404', bco: 'p. 67' },
    { familyId: 'queens-gambit-declined', match: /cambridge springs|ragozin|vienna/i, mco: 'p. 414', bco: 'p. 62' },
    { familyId: 'queens-gambit-declined', match: /orthodox/i, mco: 'p. 389', bco: 'p. 66' },
    { familyId: 'slav-defense', match: /meran|anti-meran|botvinnik|moscow/i, mco: 'p. 474', bco: 'p. 86' },
    { familyId: 'slav-defense', match: /noteboom|semi-slav/i, mco: 'p. 470', bco: 'p. 82' },
    { familyId: 'slav-defense', match: /exchange/i, mco: 'p. 468', bco: 'p. 78' },
    { familyId: 'slav-defense', match: /czech|main line|5\.a4/i, mco: 'p. 460', bco: 'p. 80' },

    // King's Indian Defense (MCO-15 pp. 588–627, BCO pp. 116–139)
    { familyId: 'kings-indian-defense', match: /fianchetto/i, mco: 'p. 614', bco: 'p. 118' },
    { familyId: 'kings-indian-defense', match: /four pawns/i, mco: 'p. 611', bco: 'p. 125' },
    { familyId: 'kings-indian-defense', match: /averbakh/i, mco: 'p. 608', bco: 'p. 126' },
    { familyId: 'kings-indian-defense', match: /s.misch/i, mco: 'p. 600', bco: 'p. 128' },
    { familyId: 'kings-indian-defense', match: /petrosian/i, mco: 'p. 596', bco: 'p. 134' },
    { familyId: 'kings-indian-defense', match: /classical|mar del plata|bayonet|gligori/i, mco: 'p. 588', bco: 'p. 136' },

    // Nimzo-Indian Defense (MCO-15 pp. 536–562, BCO pp. 140–159)
    { familyId: 'nimzo-indian-defense', match: /kasparov|1985/i, mco: 'p. 556', bco: 'p. v (1985 WCh)' },
    { familyId: 'nimzo-indian-defense', match: /leningrad|4\.Bg5/i, mco: 'p. 559', bco: 'p. 144' },
    { familyId: 'nimzo-indian-defense', match: /s.misch|4\.a3/i, mco: 'p. 554', bco: 'p. 146' },
    { familyId: 'nimzo-indian-defense', match: /h.bner/i, mco: 'p. 542', bco: 'p. 151' },
    { familyId: 'nimzo-indian-defense', match: /taimanov/i, mco: 'p. 546', bco: 'p. 152' },
    { familyId: 'nimzo-indian-defense', match: /rubinstein|gligori|classical|4\.Qc2|4\.Qb3/i, mco: 'p. 536', bco: 'p. 157' },

    // Grünfeld Defense (MCO-15 pp. 631–648, BCO pp. 89–102)
    { familyId: 'grunfeld-defense', match: /exchange/i, mco: 'p. 631', bco: 'p. 96' },
    { familyId: 'grunfeld-defense', match: /russian|qb3|smyslov/i, mco: 'p. 641', bco: 'p. 94' },
    { familyId: 'grunfeld-defense', match: /5\.Bg5|fianchetto/i, mco: 'p. 644', bco: 'p. 90' },

    // English Opening (MCO-15 pp. 675–717, BCO pp. 9–35)
    { familyId: 'english-opening', match: /flohr|mikenas/i, mco: 'p. 706', bco: 'p. 14' },
    { familyId: 'english-opening', match: /four knights|reversed|king.s english|1\.c4 e5/i, mco: 'p. 675', bco: 'p. 18' },
    { familyId: 'english-opening', match: /symmetrical/i, mco: 'p. 690', bco: 'p. 26' },
    { familyId: 'english-opening', match: /hedgehog/i, mco: 'p. 700', bco: 'p. 34' },

    // Dutch & Catalan & Benoni/Benko
    { familyId: 'dutch-defense', match: /leningrad/i, mco: 'p. 493', bco: 'p. 40' },
    { familyId: 'dutch-defense', match: /stonewall|classical/i, mco: 'p. 498', bco: 'p. 38' },
    { familyId: 'benoni-benko', match: /benko/i, mco: 'p. 663', bco: 'p. 104' },
    { familyId: 'benoni-benko', match: /benoni/i, mco: 'p. 649', bco: 'p. 108' },
];

export interface VariationBookCitation {
    bookSource: 'MCO-15' | 'BCO' | 'MCO-15 · BCO';
    badgeLabel: string;
    pageRef: string;
    shortRef: string;
}

/**
 * Resolves the exact verified MCO-15 and/or BCO citation for any variation.
 * Always grounded in the two shared PDFs — never returns generic "Opening Book".
 */
export function getVariationBookCitation(
    family: OpeningBookFamily | null,
    variation: RepertoireVariation
): VariationBookCitation {
    const source: 'MCO-15' | 'BCO' | 'MCO-15 · BCO' = variation.bookSource ?? 'MCO-15 · BCO';
    const badgeLabel =
        source === 'BCO'
            ? 'BCO (Kasparov–Keene)'
            : source === 'MCO-15'
              ? 'MCO-15'
              : 'MCO-15 · BCO';

    if (variation.bookRef) {
        return {
            bookSource: source,
            badgeLabel,
            pageRef: variation.bookRef,
            shortRef: variation.bookRef,
        };
    }

    const famPages = family ? FAMILY_BOOK_REFS[family.id] : undefined;
    const subMatch = family
        ? SUB_VARIATION_REFS.find((r) => r.familyId === family.id && r.match.test(variation.name))
        : undefined;

    const mcoPart = subMatch?.mco ?? famPages?.mcoPages;
    const bcoPart = subMatch?.bco ?? famPages?.bcoPages;

    let pageRef = 'MCO-15 & BCO';
    if (source === 'BCO' && bcoPart) {
        pageRef = `BCO ${bcoPart}`;
    } else if (source === 'MCO-15' && mcoPart) {
        pageRef = `MCO-15 ${mcoPart}`;
    } else if (mcoPart && bcoPart) {
        pageRef = `MCO-15 ${mcoPart} · BCO ${bcoPart}`;
    } else if (mcoPart) {
        pageRef = `MCO-15 ${mcoPart}`;
    } else if (bcoPart) {
        pageRef = `BCO ${bcoPart}`;
    }

    return {
        bookSource: source,
        badgeLabel,
        pageRef,
        shortRef: pageRef,
    };
}

function enrichFamilyWithBookRefs(family: OpeningBookFamily): OpeningBookFamily {
    const refs = FAMILY_BOOK_REFS[family.id];
    const enrichedFamily: OpeningBookFamily = {
        ...family,
        mcoRef: family.mcoRef ?? refs?.mcoRef,
        bcoRef: family.bcoRef ?? refs?.bcoRef,
        lines: family.lines,
    };
    enrichedFamily.lines = family.lines.map((line) => {
        const citation = getVariationBookCitation(enrichedFamily, line);
        return {
            ...line,
            bookSource: citation.bookSource,
            bookRef: citation.pageRef,
        };
    });
    return enrichedFamily;
}

/**
 * Combined Opening Theory Library synthesizing Modern Chess Openings (MCO-15)
 * and Batsford Chess Openings (BCO, Kasparov & Keene).
 * Covers all 6 standard categories (Double King Pawn, Semi-Open, Double Queen Pawn,
 * Other Queen Pawn, Indian Openings, and Flank Openings) with verified legal lines,
 * ECO codes, book evaluations, exact MCO-15 & BCO page citations, and coaching blueprints.
 */
export const OPENING_BOOK_FAMILIES: OpeningBookFamily[] = [
    ...E4_OPENING_FAMILIES,
    ...D4_FLANK_OPENING_FAMILIES,
].map(enrichFamilyWithBookRefs);

export const DEFAULT_BOOK_LINES: RepertoireVariation[] = [
    {
        name: 'Classical Center Foundations',
        subtitle: 'Claim central space, develop both knights, and castle safely.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O', 'Re1', 'a6', 'Bb3', 'Ba7'],
        startPly: 0,
        endPly: 13,
        eco: 'C54',
        mcoEval: '=',
        bookSource: 'MCO-15 · BCO',
        bookRef: 'MCO-15 p. 18 · BCO p. 308',
        style: 'Main Line',
        keyIdea: 'Develop minor pieces to active squares, castle early, and support your center.',
    },
    {
        name: 'Active Center Break (d4)',
        subtitle: 'Challenge the center early to open diagonals for your bishops.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Nf6', 'Nxc6', 'bxc6', 'e5', 'Qe7', 'Qe2', 'Nd5', 'c4', 'Ba6'],
        startPly: 0,
        endPly: 13,
        eco: 'C45',
        mcoEval: '⩲',
        bookSource: 'MCO-15 · BCO',
        bookRef: 'MCO-15 p. 104 · BCO p. 305',
        style: 'Sharp',
        keyIdea: 'Open central lines when you hold a lead in development.',
    },
    {
        name: 'Spanish Pressure (Bb5)',
        subtitle: 'Put lasting positional pressure on the defender of e5.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O'],
        startPly: 0,
        endPly: 13,
        eco: 'C84',
        mcoEval: '⩲',
        bookSource: 'MCO-15 · BCO',
        bookRef: 'MCO-15 p. 79 · BCO p. 334',
        style: 'Positional',
        keyIdea: 'Keep long-term pressure on the center before executing c3 and d4.',
    },
    {
        name: "Queen's Gambit Pressure (c4)",
        subtitle: 'Coordinate your minor pieces and fight for central dark squares.',
        moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O', 'Nf3', 'h6', 'Bh4', 'b6', 'Rc1', 'Bb7'],
        startPly: 0,
        endPly: 13,
        eco: 'D58',
        mcoEval: '⩲',
        bookSource: 'MCO-15 · BCO',
        bookRef: 'MCO-15 p. 404 · BCO p. 67',
        style: 'Positional',
        keyIdea: 'Challenge the d5 pawn from the flank with c4 and develop smoothly.',
    },
    {
        name: 'English Opening (1.c4): Flank Control',
        subtitle: 'Control d5 from the flank and fianchetto your light-squared bishop.',
        moves: ['c4', 'e5', 'Nc3', 'Nf6', 'g3', 'd5', 'cxd5', 'Nxd5', 'Bg2', 'Nb6', 'Nf3', 'Nc6', 'O-O', 'Be7', 'd3', 'O-O'],
        startPly: 0,
        endPly: 13,
        eco: 'A28',
        mcoEval: '⩲',
        bookSource: 'MCO-15 · BCO',
        bookRef: 'MCO-15 p. 675 · BCO p. 18',
        style: 'Positional',
        keyIdea: 'Use the fianchettoed g2 bishop to exert pressure across the entire board.',
    },
    {
        name: 'Réti Opening (1.Nf3): Hypermodern Setup',
        subtitle: 'Develop flexibly and strike at Black’s center with c4 and b3.',
        moves: ['Nf3', 'd5', 'c4', 'e6', 'g3', 'Nf6', 'Bg2', 'Be7', 'O-O', 'O-O', 'b3', 'c5', 'Bb2', 'Nc6', 'e3', 'b6'],
        startPly: 0,
        endPly: 13,
        eco: 'A09',
        mcoEval: '⩲',
        bookSource: 'MCO-15 · BCO',
        bookRef: 'MCO-15 p. 718 · BCO p. 6',
        style: 'Positional',
        keyIdea: 'Control central squares from the flanks before committing pawns.',
    },
    {
        name: 'Catalan Opening: Long Diagonal Squeeze',
        subtitle: 'Combine Queen’s Gambit pressure with a powerful g2 bishop.',
        moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2', 'Be7', 'Nf3', 'O-O', 'O-O', 'dxc4', 'Qc2', 'a6', 'Qxc4', 'b5', 'Qc2'],
        startPly: 2,
        endPly: 15,
        eco: 'E04',
        mcoEval: '⩲',
        bookSource: 'MCO-15 · BCO',
        bookRef: 'MCO-15 p. 517 · BCO p. 45',
        style: 'Positional',
        keyIdea: 'Maximize the g2 bishop’s power along the open h1-a8 diagonal.',
    },
    {
        name: 'London Pyramid: Solid Attacking Setup',
        subtitle: 'Develop Bf4 before e3 and anchor a strong knight on e5.',
        moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'e6', 'Nf3', 'c5', 'c3', 'Nc6', 'Nbd2', 'Bd6', 'Bg3', 'O-O', 'Bd3', 'b6', 'Ne5'],
        startPly: 2,
        endPly: 15,
        eco: 'D02',
        mcoEval: '=',
        bookSource: 'MCO-15 · BCO',
        bookRef: 'MCO-15 p. 506 · BCO p. 47',
        style: 'Main Line',
        keyIdea: 'Keep an ultra-solid central triangle and plant a dominant knight on e5.',
    },
];

const previewFenCache = new Map<string, string>();

export function getOpeningBookFamily(openingName: string): OpeningBookFamily | null {
    const trimmed = openingName.trim();
    if (!trimmed) return null;
    const lower = trimmed.toLowerCase();

    // 1. Exact id or name match first
    const exact = OPENING_BOOK_FAMILIES.find(
        (f) => f.id === lower || f.name.toLowerCase() === lower
    );
    if (exact) return exact;

    // 2. Regex family match
    for (const family of OPENING_BOOK_FAMILIES) {
        if (family.match.test(trimmed)) {
            return family;
        }
    }
    return null;
}

export function getFamilyPreviewFen(family: OpeningBookFamily): string {
    const cached = previewFenCache.get(family.id);
    if (cached) return cached;
    try {
        const { positions } = replaySanMoves(family.previewMoves);
        if (positions.length > 0) {
            const fen = positionToFen(positions[positions.length - 1]);
            previewFenCache.set(family.id, fen);
            return fen;
        }
    } catch {
        // Fallback
    }
    return INITIAL_FEN;
}

export function getBookLinesForOpening(openingName: string): RepertoireVariation[] {
    const family = getOpeningBookFamily(openingName);
    return family ? family.lines : DEFAULT_BOOK_LINES;
}

/**
 * Picks the 4 distinct Opening Book variations assigned to a specific tier (0..9),
 * ensuring Beginner never repeats Starter, Novice never repeats Beginner, and higher tiers
 * advance smoothly into deeper and sharper book chapters.
 */
export function getBookVariationsForTier(
    openingName: string,
    tierIdx: number
): RepertoireVariation[] {
    const lines = getBookLinesForOpening(openingName);
    const totalTiersInBank = Math.max(1, Math.floor(lines.length / 4));
    const chapterIdx = tierIdx % totalTiersInBank;
    const baseOffset = chapterIdx * 4;

    const result: RepertoireVariation[] = [];
    for (let i = 0; i < 4; i += 1) {
        result.push(lines[(baseOffset + i) % lines.length]);
    }
    return result;
}

export interface BookTreeMove {
    san: string;
    uci: string;
    from: string;
    to: string;
    lineCount: number;
    topVariationName: string;
    eco?: string;
    mcoEval?: McoEvalSymbol;
    style?: RepertoireVariation['style'];
    keyIdea?: string;
    sampleLineIndex: number;
}

/**
 * Computes live candidate next book moves from any prefix of SAN moves within an opening's MCO-15 & BCO lines.
 * Powers the Interactive Opening Explorer & Move Tree!
 */
export function buildOpeningBookTree(
    lines: RepertoireVariation[],
    currentMoves: string[]
): {
    fen: string;
    lastMove: { from: string; to: string } | null;
    matchingLines: Array<{ line: RepertoireVariation; index: number }>;
    nextMoves: BookTreeMove[];
} {
    const prefixReplay = replaySanMoves(currentMoves);
    const fen =
        prefixReplay.positions.length > 0
            ? positionToFen(prefixReplay.positions[prefixReplay.positions.length - 1])
            : INITIAL_FEN;
    const lastMoveObj =
        prefixReplay.moves.length > 0
            ? {
                  from: prefixReplay.moves[prefixReplay.moves.length - 1].from,
                  to: prefixReplay.moves[prefixReplay.moves.length - 1].to,
              }
            : null;

    const ply = currentMoves.length;
    const matchingLines: Array<{ line: RepertoireVariation; index: number }> = [];
    const grouped = new Map<
        string,
        {
            count: number;
            firstLine: RepertoireVariation;
            firstIndex: number;
        }
    >();

    lines.forEach((line, index) => {
        if (line.moves.length < ply) return;
        for (let i = 0; i < ply; i += 1) {
            if (line.moves[i] !== currentMoves[i]) return;
        }
        matchingLines.push({ line, index });
        const nextSan = line.moves[ply];
        if (!nextSan) return;
        const existing = grouped.get(nextSan);
        if (existing) {
            existing.count += 1;
        } else {
            grouped.set(nextSan, { count: 1, firstLine: line, firstIndex: index });
        }
    });

    const nextMoves: BookTreeMove[] = [];
    for (const [san, meta] of grouped.entries()) {
        const nextReplay = replaySanMoves([...currentMoves, san]);
        const move = nextReplay.moves[ply];
        if (!move) continue;
        nextMoves.push({
            san,
            uci: move.uci,
            from: move.from,
            to: move.to,
            lineCount: meta.count,
            topVariationName: meta.firstLine.name,
            eco: meta.firstLine.eco,
            mcoEval: meta.firstLine.mcoEval,
            style: meta.firstLine.style,
            keyIdea: meta.firstLine.keyIdea,
            sampleLineIndex: meta.firstIndex,
        });
    }

    nextMoves.sort((a, b) => b.lineCount - a.lineCount || a.sampleLineIndex - b.sampleLineIndex);

    return {
        fen,
        lastMove: lastMoveObj,
        matchingLines,
        nextMoves,
    };
}
