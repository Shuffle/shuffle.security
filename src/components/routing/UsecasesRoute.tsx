import { API_CONFIG } from '@/Shuffle-MCPs';
import { useAuth } from '@/context/AuthContext';
import UsecasesPageRaw from '@/pages/dashboard/UsecasesPage';

/** Bridge AuthContext -> UsecasesPage so the in-page "Get started free" CTA
    correctly hides for already-authenticated dashboard users. */
export const UsecasesPage = () => {
  const { isAuthenticated, isLoading, userInfo } = useAuth();
  return (
    <UsecasesPageRaw
      isLoaded={!isLoading}
      isLoggedIn={isAuthenticated}
      globalUrl={API_CONFIG.baseUrl}
      userdata={userInfo ? {
        id: userInfo.id,
        username: userInfo.username,
        support: userInfo.support,
      } as any : undefined}
    />
  );
};
