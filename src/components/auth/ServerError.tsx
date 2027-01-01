import { CircleAlert } from "lucide-react";

interface ServerErrorProps {
  message?: string | null;
}

export function ServerError({ message }: ServerErrorProps) {
  if (!message) return null;

  return (
    <p
      role="alert"
      className="flex items-center gap-2 border-2 border-[#9d2c20] bg-[#fff4f1] px-3 py-2 text-sm text-[#86271d]"
    >
      <CircleAlert className="size-4 shrink-0" />
      {message === "Supabase is not configured"
        ? "Logowanie jest obecnie niedostępne. Spróbuj ponownie później."
        : "Nie udało się zalogować. Sprawdź dane i spróbuj ponownie."}
    </p>
  );
}
