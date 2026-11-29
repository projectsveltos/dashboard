import { ThemeProvider } from "./contexts/ThemeContext";
import { TooltipProvider } from "@/lib/components/ui/data-display/tooltip";
import { toast, Toaster } from "sonner";
import {
  QueryClient,
  QueryClientProvider,
  QueryCache,
} from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { shouldToastQueryError } from "@/utils/queryErrorToast";
import { useEffect, useMemo } from "react";
import useAuth from "@/modules/authentication/hooks/useAuth";
import { useOidcTokenSync } from "@/modules/authentication/hooks/useOidcTokenSync";
import { Route, Routes } from "react-router-dom";
import { routes } from "@/routes";
import { useTranslation } from "react-i18next";

export default function App() {
  const { i18n } = useTranslation();

  useEffect(() => {
    document.documentElement.dir = i18n.language === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);

  const queryClient = useMemo(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: (error: unknown, query) => {
            if (error instanceof Error) {
              if (
                isAxiosError(error) &&
                error.response &&
                error.response.status === 401
              ) {
                window.location.href = "/login?error=unauthorized";
                toast.error("Unauthorized, please login again");
              }
              if (shouldToastQueryError(query.meta)) {
                toast.error(`Something went wrong: ${error.message}`);
              }
            }
          },
        }),
        defaultOptions: {
          queries: {
            retry: 2,
            staleTime: 30 * 1000,
            refetchOnWindowFocus: "always",
          },
        },
      }),
    [],
  );
  const { authenticate } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("auth");
    if (token) {
      authenticate(token);
    }
  }, [authenticate]);

  // OIDC auth only: keep the stored token current whenever oidc-client-ts silently renews it. No-op when OIDC is not configured.
  useOidcTokenSync();

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster richColors closeButton />
          <Routes>
            {routes.map((route, index) => (
              <Route key={index} path={route.path} element={route.element}>
                {route.children?.map((child, childIndex) => (
                  <Route
                    key={childIndex}
                    path={child.path}
                    element={child.element}
                  />
                ))}
              </Route>
            ))}
          </Routes>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
