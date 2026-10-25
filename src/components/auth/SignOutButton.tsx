import { useNavigate } from 'react-router';
import { useAuth } from '../../auth/useAuth';

type SignOutButtonProps = {
  className?: string;
  redirectTo?: string;
};

export function SignOutButton({ className = '', redirectTo = '/login' }: SignOutButtonProps) {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <button
      type="button"
      className={`btn-secondary shrink-0 px-3 py-1.5 text-sm ${className}`.trim()}
      onClick={async () => {
        await signOut();
        navigate(redirectTo, { replace: true });
      }}
    >
      Sign out
    </button>
  );
}
