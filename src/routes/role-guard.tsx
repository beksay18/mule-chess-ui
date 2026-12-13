import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import {CurrentUser} from "../api/auth";
import {getCurrentUser} from "../api";

type Props = {
    children: ReactNode;
    allowedRoles: string[];
};

export default function RoleGuard({ children, allowedRoles }: Props) {
    const user: CurrentUser | null = getCurrentUser();

    if (!user) {
        return <Navigate to="/sign-in" />;
    }

    const hasAccess = allowedRoles.includes(user.role);

    if (!hasAccess) {
        const isStaff = user.role === 'ROLE_ADMIN' || user.role === 'ROLE_MANAGER';
        return <Navigate to={isStaff ? '/dashboard' : '/foundations'} replace />;
    }

    return <>{children}</>;
}
