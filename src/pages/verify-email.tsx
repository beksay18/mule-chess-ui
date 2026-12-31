import { CONFIG } from 'src/config-global';
import { VerifyEmailView } from 'src/sections/auth/verify-email-view';

export default function Page() {
    return (
        <>
            <title>{`Verify email - ${CONFIG.appName}`}</title>
            <VerifyEmailView />
        </>
    );
}
