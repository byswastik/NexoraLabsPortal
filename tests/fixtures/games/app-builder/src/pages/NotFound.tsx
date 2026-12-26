import { useLocation } from "react-router-dom";

const NotFound = () => {
  const location = useLocation();
  return <div className="min-h-screen">404 at {location.pathname}</div>;
};

export default NotFound;
