import { CONFIG } from 'src/config-global';
import { LegalDocumentView } from 'src/sections/legal/legal-document-view';

export default function PrivacyPage() {
    return (
        <>
            <title>{`Privacy Policy - ${CONFIG.appName}`}</title>
            <LegalDocumentView kind="privacy" />
        </>
    );
}
