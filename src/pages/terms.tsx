import { CONFIG } from 'src/config-global';
import { LegalDocumentView } from 'src/sections/legal/legal-document-view';

export default function TermsPage() {
    return (
        <>
            <title>{`Terms of Service - ${CONFIG.appName}`}</title>
            <LegalDocumentView kind="terms" />
        </>
    );
}
