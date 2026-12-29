import type { LinkProps } from 'react-router';

import { Link } from 'react-router';

import { hasPendingAppUpdate } from 'src/utils/chunk-reload';

// ----------------------------------------------------------------------

interface RouterLinkProps extends Omit<LinkProps, 'to'> {
  href: string;
  ref?: React.RefObject<HTMLAnchorElement | null>;
}

export function RouterLink({ href, ref, reloadDocument, ...other }: RouterLinkProps) {
  return (
    <Link
      ref={ref}
      to={href}
      reloadDocument={reloadDocument || hasPendingAppUpdate()}
      {...other}
    />
  );
}
