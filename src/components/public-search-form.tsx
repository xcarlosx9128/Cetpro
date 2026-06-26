import { Search } from "lucide-react";

export function PublicSearchForm({ defaultDni = "" }: { defaultDni?: string }) {
  return (
    <form action="/buscar" className="grid gap-3 sm:grid-cols-[1fr_auto]">
      <div>
        <label className="label" htmlFor="dni">DNI del estudiante</label>
        <input
          id="dni"
          name="dni"
          defaultValue={defaultDni}
          className="input mt-1"
          inputMode="numeric"
          maxLength={8}
          pattern="[0-9]{8}"
          placeholder="Ejemplo: 45678903"
          required
        />
      </div>
      <button type="submit" className="btn-primary self-end">
        <Search className="h-4 w-4" />
        Buscar
      </button>
    </form>
  );
}
