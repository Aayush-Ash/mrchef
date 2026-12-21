'use client';

/**
 * Small helpers over next/navigation for the pages moved from React Router:
 * useNavigate, useLocation (with route state), Link and NavLink.
 * Route state (e.g. the recipe just generated, or a photo to scan) is handed to
 * the next page in memory, the way React Router's location.state was.
 */
import NextLink from 'next/link';
import { useParams as useNextParams, usePathname, useRouter } from 'next/navigation';
import { useCallback, type ComponentProps, type ReactNode } from 'react';

const routeState = new Map<string, unknown>();

type NavigateOptions = { state?: unknown; replace?: boolean };

export function useNavigate() {
  const router = useRouter();
  return useCallback(
    (to: string | number, opts: NavigateOptions = {}) => {
      if (typeof to === 'number') {
        if (to < 0) router.back();
        else router.forward();
        return;
      }
      const path = to.split(/[?#]/)[0];
      if (opts.state === undefined || opts.state === null) routeState.delete(path);
      else routeState.set(path, opts.state);
      if (opts.replace) router.replace(to);
      else router.push(to);
    },
    [router],
  );
}

export function useLocation() {
  const pathname = usePathname() ?? '/';
  return { pathname, state: (routeState.get(pathname) ?? null) as Record<string, unknown> | null, search: '', hash: '' };
}

export function useParams<T extends Record<string, string>>() {
  return useNextParams() as unknown as T;
}

type LinkProps = Omit<ComponentProps<typeof NextLink>, 'href'> & { to: string; state?: unknown };

export function Link({ to, state, onClick, ...rest }: LinkProps) {
  return (
    <NextLink
      href={to}
      onClick={(e) => {
        if (state !== undefined) routeState.set(to.split(/[?#]/)[0], state);
        onClick?.(e);
      }}
      {...rest}
    />
  );
}

type NavLinkProps = Omit<LinkProps, 'className' | 'children'> & {
  end?: boolean;
  className?: string | ((s: { isActive: boolean }) => string);
  children?: ReactNode | ((s: { isActive: boolean }) => ReactNode);
};

export function NavLink({ to, end, className, children, ...rest }: NavLinkProps) {
  const pathname = usePathname() ?? '/';
  const isActive = end || to === '/' ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);
  return (
    <Link
      to={to}
      aria-current={isActive ? 'page' : undefined}
      className={typeof className === 'function' ? className({ isActive }) : className}
      {...rest}
    >
      {typeof children === 'function' ? children({ isActive }) : children}
    </Link>
  );
}
