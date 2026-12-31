import { useMemo } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import GavelRoundedIcon from '@mui/icons-material/GavelRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';

import { SessionStorage } from 'src/api';
import { LanguageSwitcher } from 'src/components/language/language-switcher';
import { Logo } from 'src/components/logo';
import { RouterLink } from 'src/routes/components';
import { useRouter } from 'src/routes/hooks';
import { useAppLanguage } from 'src/utils/i18n';

const BRAND_BLUE = '#175195';
const DEEP_NAVY = '#0b1e38';
const MID_NAVY = '#102a4c';
const EFFECTIVE_DATE = 'December 12, 2026';

type LegalSection = {
    id: string;
    heading: string;
    paragraphs: string[];
    bullets?: string[];
};

const PRIVACY_SECTIONS: LegalSection[] = [
    {
        id: 'overview',
        heading: '1. Overview',
        paragraphs: [
            'Mule Chess ("we", "our", or "us") respects your privacy and is committed to protecting the personal information you share when using our web application, training courses, tactical puzzles, and Chess.com game analytics.',
            'This Privacy Policy explains what information we collect, how we use it, how we interact with third-party services such as Chess.com and Google Sign-In, and the choices available to you.',
        ],
    },
    {
        id: 'data-collected',
        heading: '2. Information We Collect',
        paragraphs: [
            'We collect only the information needed to provide, personalize, and secure your Mule Chess training experience:',
        ],
        bullets: [
            'Account Details: Your first name, last name, email address, phone number (if provided), and encrypted password hash when you create an account.',
            'Google Sign-In Information: If you choose to sign in with Google, we receive your basic profile information (name and email address) via Google Identity Services to authenticate your account.',
            'Chess.com Public Data: When you connect your Chess.com username, we fetch publicly available profile details, ratings, and archived PGN games from the Chess.com Public API (api.chess.com/pub) to generate your Dashboard, Opening/Middlegame/Endgame statistics, and Mule Chess Mentor recommendations.',
            'Training Progress & Preferences: Completed lessons, Learn Chess stages and Mule Gems, Puzzle Elo rating, streaks, and preferred board theme stored in your account and browser localStorage.',
            'Subscription Status: Your plan tier (Free Starter or Mule Chess Pro), billing interval (monthly or annual), and renewal timestamp.',
        ],
    },
    {
        id: 'how-we-use',
        heading: '3. How We Use Your Information',
        paragraphs: ['We use the information we collect strictly to operate and improve Mule Chess:'],
        bullets: [
            'Authenticate your account and protect access to your personal dashboard.',
            'Analyze your public Chess.com games to identify weaker openings, middlegame themes, endgame conversions, and tactical patterns.',
            'Generate personalized interactive lessons across our 10 mastery tiers (Starter through Legend).',
            'Track your learning streaks, Mule Gems, and Puzzle Rating across sessions.',
            'Manage your Mule Chess Pro subscription status and respond to support inquiries.',
        ],
    },
    {
        id: 'third-parties',
        heading: '4. Third-Party Services',
        paragraphs: [
            'Mule Chess integrates with the Chess.com Public API solely to retrieve publicly accessible game archives and player statistics for the username you enter. We never ask for or access your Chess.com password.',
            'If you use Google Sign-In, authentication is processed directly by Google under Google’s Privacy Policy. We do not sell, rent, or trade your personal information to third-party advertisers or data brokers.',
        ],
    },
    {
        id: 'storage-security',
        heading: '5. Storage, Cookies & Security',
        paragraphs: [
            'We use browser sessionStorage for authentication tokens and localStorage to persist non-sensitive UI preferences (such as board theme, lesson progress, and puzzle rating) for a fast experience. Passwords are stored using one-way cryptographic hashing and never in plaintext.',
            'While no online service can guarantee 100% security, we apply industry-standard access controls, HTTPS encryption in transit, and strict server-side authorization checks.',
        ],
    },
    {
        id: 'your-rights',
        heading: '6. Your Choices & Rights',
        paragraphs: [
            'You remain in control of your data at all times. You may update your personal profile, change your connected Chess.com username, reset lesson progress, or cancel a Pro subscription directly from your Profile page.',
            'To request a copy of your account data or permanent deletion of your account and associated records, contact us at support@mulechess.com.',
        ],
    },
    {
        id: 'updates',
        heading: '7. Updates to This Policy',
        paragraphs: [
            'We may update this Privacy Policy periodically to reflect new features or legal requirements. Any updates will be posted on this page with a revised Effective Date.',
        ],
    },
];

const TERMS_SECTIONS: LegalSection[] = [
    {
        id: 'acceptance',
        heading: '1. Acceptance of Terms',
        paragraphs: [
            'By accessing or using Mule Chess (the "Service"), you agree to be bound by these Terms of Service ("Terms") and our Privacy Policy. If you do not agree to these Terms, please do not use the Service.',
        ],
    },
    {
        id: 'accounts',
        heading: '2. Accounts & Eligibility',
        paragraphs: [
            'To access personalized training, Chess.com game analytics, and saved progress, you must register an account with accurate information and keep your login credentials secure. You are responsible for all activity occurring under your account.',
            'You must connect a valid Chess.com username that belongs to you or that you are authorized to analyze via Chess.com’s public data endpoints.',
        ],
    },
    {
        id: 'subscriptions',
        heading: '3. Free Plan & Mule Chess Pro Subscriptions',
        paragraphs: [
            'Mule Chess offers a Free Starter plan (including Chess.com sync, Mule Chess Mentor diagnostics, Starter lessons in every Opening, Middlegame, and Endgame course, Learn Chess Basics & Practice, and daily free rated puzzles) as well as an All-Access Pro subscription.',
        ],
        bullets: [
            'Pro Pricing: Mule Chess Pro is available at $5.99 USD per month (billed monthly) or $53.88 USD per year ($4.49/month equivalent, saving 25% compared to monthly billing).',
            'Pro Scope & Mule Gems: An active Pro plan unlocks Pro access across all 10 mastery tiers (Starter through Legend), unlimited rated puzzles, Hard (1600+) tactics, and personalized loss-recovery drills. Unlocking higher tiers also requires Mule Chess Gems, which can be earned by completing lessons or optionally purchased in Gem bundles.',
            'Cancellation: You may cancel your Pro subscription at any time from your Profile page. When you cancel, you retain Pro access through the end of your current billing period and will not be billed again.',
        ],
    },
    {
        id: 'acceptable-use',
        heading: '4. Acceptable Use',
        paragraphs: [
            'You agree to use Mule Chess fairly and lawfully. You may not:',
        ],
        bullets: [
            'Attempt to bypass access controls, rate limits, subscription gates, or security protections.',
            'Scrape, redistribute, or commercially resell Mule Chess lessons, puzzle sets, mascot artwork, or branding without written permission.',
            'Use automated bots or abusive requests that overload Mule Chess servers or the Chess.com Public API.',
            'Impersonate another person or provide false account registration information.',
        ],
    },
    {
        id: 'intellectual-property',
        heading: '5. Intellectual Property & Trademarks',
        paragraphs: [
            'All Mule Chess software, curriculum design, original illustrations (including the Mule Chess logo and Mule Chess Mentor mascot), and UI components are the property of Mule Chess and protected by applicable intellectual property laws.',
            'Mule Chess is an independent chess training platform and is not affiliated with, endorsed by, or officially connected to Chess.com. Chess.com and its trademarks belong to their respective owners.',
        ],
    },
    {
        id: 'disclaimers',
        heading: '6. Disclaimers & Limitation of Liability',
        paragraphs: [
            'Mule Chess is provided on an "as is" and "as available" basis. Because game analytics depend on third-party public APIs (including Chess.com), temporary outages or delays may occur outside our control.',
            'To the fullest extent permitted by law, Mule Chess shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of the Service.',
        ],
    },
    {
        id: 'contact',
        heading: '7. Changes & Contact',
        paragraphs: [
            'We may revise these Terms from time to time. Continued use of Mule Chess after updated Terms take effect constitutes acceptance of the changes.',
            'Questions about these Terms? Reach our team anytime at support@mulechess.com.',
        ],
    },
];

const PRIVACY_SECTIONS_ES: LegalSection[] = [
    {
        id: 'overview',
        heading: '1. Resumen',
        paragraphs: [
            'Mule Chess ("nosotros") respeta tu privacidad y se compromete a proteger la información personal que compartes al usar nuestra aplicación web, cursos de entrenamiento, problemas tácticos y análisis de partidas de Chess.com.',
            'Esta Política de Privacidad explica qué información recopilamos, cómo la usamos, cómo interactuamos con servicios de terceros como Chess.com e Inicio de sesión con Google, y qué opciones tienes disponibles.',
        ],
    },
    {
        id: 'data-collected',
        heading: '2. Información que Recopilamos',
        paragraphs: [
            'Recopilamos únicamente la información necesaria para ofrecer, personalizar y proteger tu experiencia de entrenamiento en Mule Chess:',
        ],
        bullets: [
            'Datos de la cuenta: Nombre, apellido, correo electrónico, teléfono (si lo proporcionas) y contraseña cifrada al crear tu cuenta.',
            'Inicio de sesión con Google: Si eliges iniciar sesión con Google, recibimos tu perfil básico (nombre y correo) mediante Google Identity Services para autenticarte.',
            'Datos públicos de Chess.com y Lichess: Cuando conectas tu usuario, consultamos información pública de perfil, Elo y partidas PGN para generar tu Panel, estadísticas y recomendaciones de Mule Chess Mentor.',
            'Progreso y preferencias: Lecciones completadas, etapas de Aprende Ajedrez, Gemas Mule, Elo de táctica, rachas, tema de tablero e idioma preferido.',
            'Estado de suscripción: Tu plan (Starter Gratis o Mule Chess Pro), ciclo de facturación (mensual o anual) y fecha de renovación.',
        ],
    },
    {
        id: 'how-we-use',
        heading: '3. Cómo Usamos tu Información',
        paragraphs: ['Usamos tu información exclusivamente para operar y mejorar Mule Chess:'],
        bullets: [
            'Autenticar tu cuenta y proteger el acceso a tu panel personal.',
            'Analizar tus partidas públicas para identificar aperturas débiles, temas de medio juego, finales y patrones tácticos.',
            'Generar lecciones interactivas personalizadas en nuestros 10 niveles de dominio (Starter hasta Leyenda).',
            'Registrar tus rachas, Gemas Mule y Elo de táctica entre sesiones.',
            'Administrar tu suscripción Mule Chess Pro y responder solicitudes de soporte.',
        ],
    },
    {
        id: 'third-parties',
        heading: '4. Servicios de Terceros',
        paragraphs: [
            'Mule Chess se integra con la API pública de Chess.com y Lichess únicamente para leer partidas públicas y estadísticas del usuario que ingreses. Nunca pedimos ni accedemos a tu contraseña de Chess.com.',
            'Si usas Inicio de sesión con Google o pagos con Stripe, dichos servicios operan bajo sus propias políticas de privacidad. No vendemos ni alquilamos tu información personal a terceros.',
        ],
    },
    {
        id: 'storage-security',
        heading: '5. Almacenamiento y Seguridad',
        paragraphs: [
            'Usamos almacenamiento del navegador para tokens de sesión y preferencias de interfaz (idioma, tema y progreso). Las contraseñas se almacenan con cifrado criptográfico unidireccional.',
            'Aplicamos controles de acceso estándar de la industria, cifrado HTTPS en tránsito y verificación estricta en el servidor.',
        ],
    },
    {
        id: 'your-rights',
        heading: '6. Tus Derechos y Opciones',
        paragraphs: [
            'Tienes control total sobre tus datos. Puedes actualizar tu perfil, cambiar tu usuario de Chess.com, cambiar el idioma o cancelar tu suscripción Pro directamente desde tu página de Perfil.',
            'Para solicitar una copia o eliminación permanente de tu cuenta, contáctanos en support@mulechess.com.',
        ],
    },
    {
        id: 'updates',
        heading: '7. Actualizaciones de esta Política',
        paragraphs: [
            'Podemos actualizar esta Política de Privacidad periódicamente para reflejar nuevas funciones o requisitos legales. Cualquier cambio se publicará en esta página con una nueva fecha de vigencia.',
        ],
    },
];

const TERMS_SECTIONS_ES: LegalSection[] = [
    {
        id: 'acceptance',
        heading: '1. Aceptación de los Términos',
        paragraphs: [
            'Al acceder o usar Mule Chess (el "Servicio"), aceptas estos Términos de Servicio y nuestra Política de Privacidad. Si no estás de acuerdo, no utilices el Servicio.',
        ],
    },
    {
        id: 'accounts',
        heading: '2. Cuentas y Elegibilidad',
        paragraphs: [
            'Para acceder al entrenamiento personalizado, análisis de partidas y progreso guardado, debes crear una cuenta con información veraz y mantener tus credenciales seguras.',
            'Debes conectar un nombre de usuario de Chess.com o Lichess válido que te pertenezca o estés autorizado a analizar.',
        ],
    },
    {
        id: 'subscriptions',
        heading: '3. Plan Gratis y Suscripciones Mule Chess Pro',
        paragraphs: [
            'Mule Chess ofrece un plan Starter Gratis (sincronización con Chess.com, diagnóstico de Mule Chess Mentor, lecciones iniciales, Aprende Ajedrez y problemas tácticos gratuitos) además de una suscripción Pro de acceso completo.',
        ],
        bullets: [
            'Precios Pro: Mule Chess Pro cuesta $5.99 USD al mes o $53.88 USD al año ($4.49/mes equivalente, 25% de ahorro).',
            'Alcance Pro y Gemas Mule: Un plan Pro activo desbloquea funciones Pro en los 10 niveles de dominio, táctica ilimitada y ejercicios personalizados. Desbloquear niveles superiores también requiere Gemas Mule que puedes ganar completando lecciones o comprar en paquetes.',
            'Cancelación: Puedes cancelar en cualquier momento desde tu Perfil. Mantendrás el acceso Pro hasta el final de tu período pagado y no se volverá a cobrar.',
        ],
    },
    {
        id: 'acceptable-use',
        heading: '4. Uso Aceptable',
        paragraphs: ['Aceptas usar Mule Chess de manera justa y legal. No puedes:'],
        bullets: [
            'Intentar eludir controles de acceso, límites de uso o protecciones de seguridad.',
            'Extraer, redistribuir o revender lecciones, problemas o diseños de Mule Chess sin autorización escrita.',
            'Usar bots automatizados o solicitudes abusivas que sobrecarguen los servidores.',
            'Suplantar a otra persona o proporcionar datos de registro falsos.',
        ],
    },
    {
        id: 'intellectual-property',
        heading: '5. Propiedad Intelectual y Marcas',
        paragraphs: [
            'Todo el software, currículo, ilustraciones y marca de Mule Chess son propiedad de Mule Chess.',
            'Mule Chess es una plataforma independiente y no está afiliada ni respaldada oficialmente por Chess.com.',
        ],
    },
    {
        id: 'disclaimers',
        heading: '6. Limitación de Responsabilidad',
        paragraphs: [
            'Mule Chess se ofrece "tal cual" y "según disponibilidad". Debido a la dependencia de APIs públicas de terceros, pueden ocurrir interrupciones temporales fuera de nuestro control.',
            'En la máxima medida permitida por la ley, Mule Chess no será responsable de daños indirectos o incidentales derivados del uso del Servicio.',
        ],
    },
    {
        id: 'contact',
        heading: '7. Cambios y Contacto',
        paragraphs: [
            'Podemos actualizar estos Términos ocasionalmente. El uso continuo del Servicio implica la aceptación de los cambios.',
            '¿Preguntas sobre estos Términos? Escríbenos a support@mulechess.com.',
        ],
    },
];

const PRIVACY_SECTIONS_PT: LegalSection[] = [
    {
        id: 'overview',
        heading: '1. Visão Geral',
        paragraphs: [
            'O Mule Chess ("nós") respeita a sua privacidade e tem o compromisso de proteger as informações pessoais que você compartilha ao usar nossa aplicação web, cursos de treinamento, exercícios táticos e análises de partidas do Chess.com.',
            'Esta Política de Privacidade explica quais informações coletamos, como as utilizamos, como interagimos com serviços de terceiros como Chess.com e Login com Google, e quais opções você tem disponíveis.',
        ],
    },
    {
        id: 'data-collected',
        heading: '2. Informações que Coletamos',
        paragraphs: [
            'Coletamos apenas as informações necessárias para oferecer, personalizar e proteger sua experiência de treinamento no Mule Chess:',
        ],
        bullets: [
            'Dados da conta: Nome, sobrenome, endereço de e-mail, telefone (se informado) e senha criptografada ao criar sua conta.',
            'Login com Google: Se você optar por entrar com o Google, recebemos suas informações básicas de perfil (nome e e-mail) por meio do Google Identity Services para autenticar sua conta.',
            'Dados públicos do Chess.com e Lichess: Quando você conecta seu usuário, consultamos informações públicas de perfil, ratings e partidas em PGN para gerar seu Painel, estatísticas de Abertura/Meio-Jogo/Final e recomendações do Mule Mentor.',
            'Progresso e preferências: Lições concluídas, etapas de Aprenda Xadrez, Mule Gems, rating de tática, sequências, tema do tabuleiro e idioma preferido.',
            'Status da assinatura: Seu plano (Starter Grátis ou Mule Chess Pro), ciclo de cobrança (mensal ou anual) e data de renovação.',
        ],
    },
    {
        id: 'how-we-use',
        heading: '3. Como Usamos Suas Informações',
        paragraphs: ['Usamos as informações coletadas exclusivamente para operar e melhorar o Mule Chess:'],
        bullets: [
            'Autenticar sua conta e proteger o acesso ao seu painel pessoal.',
            'Analisar suas partidas públicas para identificar aberturas mais fracas, temas de meio-jogo, finais e padrões táticos.',
            'Gerar lições interativas personalizadas em nossos 10 níveis de domínio (de Starter até Lenda).',
            'Acompanhar suas sequências de estudo, Mule Gems e rating de tática entre sessões.',
            'Gerenciar sua assinatura Mule Chess Pro e responder a solicitações de suporte.',
        ],
    },
    {
        id: 'third-parties',
        heading: '4. Serviços de Terceiros',
        paragraphs: [
            'O Mule Chess integra-se às APIs públicas do Chess.com e do Lichess exclusivamente para consultar partidas públicas e estatísticas do usuário informado. Nunca solicitamos nem acessamos sua senha do Chess.com.',
            'Se você usar o Login com Google ou pagamentos via Stripe, esses serviços operam sob suas próprias políticas de privacidade. Não vendemos, alugamos nem compartilhamos suas informações pessoais com anunciantes ou corretores de dados.',
        ],
    },
    {
        id: 'storage-security',
        heading: '5. Armazenamento, Cookies e Segurança',
        paragraphs: [
            'Utilizamos o armazenamento do navegador para tokens de sessão e preferências de interface (como idioma, tema do tabuleiro e progresso). As senhas são armazenadas com hash criptográfico unidirecional e nunca em texto puro.',
            'Embora nenhum serviço online possa garantir 100% de segurança, aplicamos controles de acesso padrão do setor, criptografia HTTPS em trânsito e verificações rigorosas de autorização no servidor.',
        ],
    },
    {
        id: 'your-rights',
        heading: '6. Seus Direitos e Escolhas',
        paragraphs: [
            'Você mantém controle total sobre seus dados a todo momento. Pode atualizar seu perfil, alterar seu usuário do Chess.com, trocar o idioma ou cancelar sua assinatura Pro diretamente na página de Perfil.',
            'Para solicitar uma cópia dos dados da sua conta ou a exclusão permanente da sua conta e registros associados, entre em contato pelo e-mail support@mulechess.com.',
        ],
    },
    {
        id: 'updates',
        heading: '7. Atualizações desta Política',
        paragraphs: [
            'Podemos atualizar esta Política de Privacidade periodicamente para refletir novos recursos ou requisitos legais. Quaisquer alterações serão publicadas nesta página com uma nova data de vigência.',
        ],
    },
];

const TERMS_SECTIONS_PT: LegalSection[] = [
    {
        id: 'acceptance',
        heading: '1. Aceitação dos Termos',
        paragraphs: [
            'Ao acessar ou usar o Mule Chess (o "Serviço"), você concorda em ficar vinculado a estes Termos de Serviço ("Termos") e à nossa Política de Privacidade. Se não concordar com estes Termos, não utilize o Serviço.',
        ],
    },
    {
        id: 'accounts',
        heading: '2. Contas e Elegibilidade',
        paragraphs: [
            'Para acessar o treinamento personalizado, análises de partidas e progresso salvo, você deve criar uma conta com informações verdadeiras e manter suas credenciais em segurança. Você é responsável por toda a atividade realizada na sua conta.',
            'Você deve conectar um nome de usuário válido do Chess.com ou Lichess.org que pertença a você ou que esteja autorizado a analisar.',
        ],
    },
    {
        id: 'subscriptions',
        heading: '3. Plano Grátis e Assinaturas Mule Chess Pro',
        paragraphs: [
            'O Mule Chess oferece um plano Starter Grátis (incluindo sincronização com o Chess.com, diagnóstico do Mule Mentor, lições iniciais em cada curso de Abertura, Meio-Jogo e Final, Aprenda Xadrez e exercícios táticos diários gratuitos), além de uma assinatura Pro de acesso completo.',
        ],
        bullets: [
            'Preços do Pro: O Mule Chess Pro custa $5.99 USD por mês (cobrança mensal) ou $53.88 USD por ano (equivalente a $4.49/mês, economizando 25% em relação ao plano mensal).',
            'Alcance do Pro e Mule Gems: Um plano Pro ativo libera recursos Pro em todos os 10 níveis de domínio (Starter até Lenda), exercícios ranqueados ilimitados, tática Difícil (1600+) e treinos personalizados de recuperação de derrotas. Desbloquear níveis mais altos também exige Mule Gems, que podem ser ganhas concluindo lições ou adquiridas opcionalmente em pacotes.',
            'Cancelamento: Você pode cancelar sua assinatura Pro a qualquer momento na página de Perfil. Ao cancelar, você mantém o acesso Pro até o final do período já pago e não será cobrado novamente.',
        ],
    },
    {
        id: 'acceptable-use',
        heading: '4. Uso Aceitável',
        paragraphs: ['Você concorda em usar o Mule Chess de forma justa e legal. Você não pode:'],
        bullets: [
            'Tentar contornar controles de acesso, limites de taxa, bloqueios de assinatura ou proteções de segurança.',
            'Extrair, redistribuir ou revender comercialmente lições, conjuntos de exercícios, ilustrações ou a marca Mule Chess sem autorização por escrito.',
            'Usar bots automatizados ou requisições abusivas que sobrecarreguem os servidores do Mule Chess ou as APIs públicas do Chess.com.',
            'Fazer-se passar por outra pessoa ou fornecer informações falsas no cadastro.',
        ],
    },
    {
        id: 'intellectual-property',
        heading: '5. Propriedade Intelectual e Marcas',
        paragraphs: [
            'Todo o software, currículo, ilustrações originais (incluindo o logotipo do Mule Chess e o mascote Mule Mentor) e componentes de interface são propriedade do Mule Chess e protegidos pelas leis de propriedade intelectual aplicáveis.',
            'O Mule Chess é uma plataforma independente de treinamento de xadrez e não é afiliado, endossado nem oficialmente ligado ao Chess.com. O Chess.com e suas marcas pertencem aos seus respectivos proprietários.',
        ],
    },
    {
        id: 'disclaimers',
        heading: '6. Isenção de Garantias e Limitação de Responsabilidade',
        paragraphs: [
            'O Mule Chess é fornecido "no estado em que se encontra" e "conforme disponibilidade". Como a análise de partidas depende de APIs públicas de terceiros (incluindo o Chess.com), podem ocorrer interrupções ou atrasos temporários fora do nosso controle.',
            'Na máxima extensão permitida por lei, o Mule Chess não será responsável por danos indiretos, incidentais, especiais ou consequenciais decorrentes do uso do Serviço.',
        ],
    },
    {
        id: 'contact',
        heading: '7. Alterações e Contato',
        paragraphs: [
            'Podemos revisar estes Termos periodicamente. O uso contínuo do Mule Chess após a entrada em vigor de Termos atualizados constitui aceitação das alterações.',
            'Dúvidas sobre estes Termos? Fale com nossa equipe a qualquer momento em support@mulechess.com.',
        ],
    },
];

type LegalDocumentViewProps = {
    kind: 'privacy' | 'terms';
};

export function LegalDocumentView({ kind }: LegalDocumentViewProps) {
    const router = useRouter();
    const { pick } = useAppLanguage();
    const isLoggedIn = useMemo(() => {
        const token = SessionStorage.getJSONValue('access-token');
        return Boolean(token?.['access-token']);
    }, []);

    const isPrivacy = kind === 'privacy';
    const title = isPrivacy
        ? pick('Privacy Policy', 'Política de Privacidad', 'Política de Privacidade')
        : pick('Terms of Service', 'Términos de Servicio', 'Termos de Serviço');
    const subtitle = isPrivacy
        ? pick(
              'How Mule Chess collects, uses, and protects your account and Chess.com training data.',
              'Cómo Mule Chess recopila, utiliza y protege tu cuenta y tus datos de entrenamiento.',
              'Como o Mule Chess coleta, utiliza e protege sua conta e seus dados de treinamento.'
          )
        : pick(
              'The rules, subscription terms, and fair-use guidelines for using Mule Chess.',
              'Las reglas, condiciones de suscripción y pautas de uso de Mule Chess.',
              'As regras, condições de assinatura e diretrizes de uso do Mule Chess.'
          );
    const sections = isPrivacy
        ? pick(PRIVACY_SECTIONS, PRIVACY_SECTIONS_ES, PRIVACY_SECTIONS_PT)
        : pick(TERMS_SECTIONS, TERMS_SECTIONS_ES, TERMS_SECTIONS_PT);

    return (
        <Box sx={{ bgcolor: '#f8fafc', minHeight: '100vh', color: '#0f172a' }}>
            {/* Sticky Top Navbar */}
            <Box
                component="header"
                sx={{
                    position: 'sticky',
                    top: 0,
                    zIndex: 1100,
                    bgcolor: alpha('#ffffff', 0.92),
                    backdropFilter: 'blur(12px)',
                    borderBottom: '1px solid #e5e9f0',
                }}
            >
                <Container maxWidth="lg">
                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        sx={{ height: 68 }}
                    >
                        <Logo href="/" />

                        <Stack direction="row" spacing={1} alignItems="center">
                            <LanguageSwitcher variant="compact" />
                            <Button
                                size="small"
                                startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 16 }} />}
                                onClick={() => router.push('/')}
                                sx={{
                                    px: 1.5,
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    color: '#475569',
                                }}
                            >
                                {pick('Home', 'Inicio', 'Início')}
                            </Button>
                            <Button
                                size="small"
                                variant="contained"
                                endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />}
                                onClick={() => router.push(isLoggedIn ? '/dashboard' : '/sign-up')}
                                sx={{
                                    px: 2,
                                    py: 0.75,
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    bgcolor: BRAND_BLUE,
                                    '&:hover': { bgcolor: '#124578' },
                                }}
                            >
                                {isLoggedIn
                                    ? pick('Dashboard', 'Panel', 'Painel')
                                    : pick('Start Free', 'Empieza Gratis', 'Começar Grátis')}
                            </Button>
                        </Stack>
                    </Stack>
                </Container>
            </Box>

            {/* Editorial Navy Hero Banner */}
            <Box
                sx={{
                    background: `linear-gradient(135deg, ${DEEP_NAVY} 0%, ${MID_NAVY} 55%, ${BRAND_BLUE} 100%)`,
                    color: '#ffffff',
                    py: { xs: 5, md: 6.5 },
                }}
            >
                <Container maxWidth="md">
                    <Stack direction="row" spacing={1} alignItems="center" mb={1.75}>
                        <Chip
                            size="small"
                            icon={
                                isPrivacy ? (
                                    <ShieldOutlinedIcon
                                        sx={{ fontSize: '15px !important', color: '#34d399 !important' }}
                                    />
                                ) : (
                                    <GavelRoundedIcon
                                        sx={{ fontSize: '15px !important', color: '#fbbf24 !important' }}
                                    />
                                )
                            }
                            label={pick(
                                `Effective ${EFFECTIVE_DATE}`,
                                'Vigente desde el 12 de diciembre de 2026',
                                'Vigente desde 12 de dezembro de 2026'
                            )}
                            sx={{
                                height: 26,
                                fontWeight: 800,
                                fontSize: '0.72rem',
                                bgcolor: alpha('#ffffff', 0.14),
                                color: '#ffffff',
                                border: `1px solid ${alpha('#ffffff', 0.2)}`,
                            }}
                        />
                    </Stack>

                    <Typography
                        variant="h2"
                        sx={{
                            fontWeight: 900,
                            letterSpacing: '-0.03em',
                            fontSize: { xs: '2rem', md: '2.65rem' },
                            mb: 1,
                        }}
                    >
                        {title}
                    </Typography>
                    <Typography variant="body1" sx={{ color: alpha('#ffffff', 0.84), maxWidth: 620 }}>
                        {subtitle}
                    </Typography>

                    {/* Quick Document Switcher */}
                    <Stack direction="row" spacing={1} mt={3}>
                        <Button
                            component={RouterLink}
                            href="/privacy"
                            size="small"
                            sx={{
                                px: 2,
                                py: 0.7,
                                borderRadius: 2,
                                textTransform: 'none',
                                fontWeight: 800,
                                bgcolor: isPrivacy ? '#ffffff' : alpha('#ffffff', 0.12),
                                color: isPrivacy ? DEEP_NAVY : '#ffffff',
                                '&:hover': {
                                    bgcolor: isPrivacy ? '#f8fafc' : alpha('#ffffff', 0.2),
                                },
                            }}
                        >
                            {pick('Privacy Policy', 'Política de Privacidad', 'Política de Privacidade')}
                        </Button>
                        <Button
                            component={RouterLink}
                            href="/terms"
                            size="small"
                            sx={{
                                px: 2,
                                py: 0.7,
                                borderRadius: 2,
                                textTransform: 'none',
                                fontWeight: 800,
                                bgcolor: !isPrivacy ? '#ffffff' : alpha('#ffffff', 0.12),
                                color: !isPrivacy ? DEEP_NAVY : '#ffffff',
                                '&:hover': {
                                    bgcolor: !isPrivacy ? '#f8fafc' : alpha('#ffffff', 0.2),
                                },
                            }}
                        >
                            {pick('Terms of Service', 'Términos de Servicio', 'Termos de Serviço')}
                        </Button>
                    </Stack>
                </Container>
            </Box>

            {/* Legal Document Body */}
            <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
                <Paper
                    elevation={0}
                    sx={{
                        p: { xs: 3, sm: 4.5 },
                        borderRadius: 3.5,
                        bgcolor: '#ffffff',
                        border: '1px solid #e5e9f0',
                        boxShadow: '0 8px 28px -12px rgba(15, 23, 42, 0.06)',
                    }}
                >
                    <Stack spacing={4} divider={<Divider sx={{ borderColor: '#f1f5f9' }} />}>
                        {sections.map((sec) => (
                            <Box key={sec.id} id={sec.id}>
                                <Typography
                                    variant="h6"
                                    sx={{ fontWeight: 800, color: '#0f172a', mb: 1.25 }}
                                >
                                    {sec.heading}
                                </Typography>
                                <Stack spacing={1.25}>
                                    {sec.paragraphs.map((p, idx) => (
                                        <Typography
                                            key={idx}
                                            variant="body2"
                                            sx={{
                                                color: '#475569',
                                                lineHeight: 1.75,
                                                fontSize: '0.94rem',
                                            }}
                                        >
                                            {p}
                                        </Typography>
                                    ))}
                                    {sec.bullets && (
                                        <Box
                                            component="ul"
                                            sx={{
                                                m: 0,
                                                pl: 2.5,
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: 0.85,
                                            }}
                                        >
                                            {sec.bullets.map((b) => (
                                                <Typography
                                                    key={b}
                                                    component="li"
                                                    variant="body2"
                                                    sx={{
                                                        color: '#334155',
                                                        lineHeight: 1.65,
                                                        fontSize: '0.92rem',
                                                    }}
                                                >
                                                    {b}
                                                </Typography>
                                            ))}
                                        </Box>
                                    )}
                                </Stack>
                            </Box>
                        ))}
                    </Stack>
                </Paper>
            </Container>

            {/* Footer */}
            <Box component="footer" sx={{ borderTop: '1px solid #e5e9f0', bgcolor: '#ffffff', py: 3.5 }}>
                <Container maxWidth="md">
                    <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        alignItems="center"
                        justifyContent="space-between"
                        spacing={2}
                    >
                        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                            © {new Date().getFullYear()} Mule Chess ·{' '}
                            {pick(
                                'All rights reserved.',
                                'Todos los derechos reservados.',
                                'Todos os direitos reservados.'
                            )}
                        </Typography>
                        <Stack direction="row" spacing={2.5}>
                            <Link
                                component={RouterLink}
                                href="/privacy"
                                underline="hover"
                                sx={{
                                    fontSize: '0.78rem',
                                    fontWeight: isPrivacy ? 800 : 600,
                                    color: isPrivacy ? BRAND_BLUE : '#64748b',
                                }}
                            >
                                {pick('Privacy Policy', 'Política de Privacidad', 'Política de Privacidade')}
                            </Link>
                            <Link
                                component={RouterLink}
                                href="/terms"
                                underline="hover"
                                sx={{
                                    fontSize: '0.78rem',
                                    fontWeight: !isPrivacy ? 800 : 600,
                                    color: !isPrivacy ? BRAND_BLUE : '#64748b',
                                }}
                            >
                                {pick('Terms of Service', 'Términos de Servicio', 'Termos de Serviço')}
                            </Link>
                        </Stack>
                    </Stack>
                </Container>
            </Box>
        </Box>
    );
}
