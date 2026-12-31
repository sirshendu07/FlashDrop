import { Link } from "react-router-dom";
import Button from "../components/common/Button";

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center space-y-4">
      <p className="font-mono text-6xl font-bold text-orange-500">404</p>
      <h1 className="text-xl font-bold text-zinc-100">Page not found</h1>
      <p className="text-sm text-zinc-400 max-w-sm">
        The drop or page you&apos;re looking for doesn&apos;t exist.
      </p>
      <Link to="/">
        <Button>Back to Home</Button>
      </Link>
    </div>
  );
}
