import { Navigate, useParams, useSearchParams } from "react-router-dom";

interface ParamRedirectProps {
  buildPath?: (params: Record<string, string | undefined>, searchParams: URLSearchParams) => string;
  to?: string;
}

export default function ParamRedirect({ buildPath, to }: ParamRedirectProps) {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const target = buildPath ? buildPath(params, searchParams) : (to || "../");
  return <Navigate to={target} replace />;
}
