import { Search } from "lucide-react";

export function PublicSearchForm({ defaultDni = "" }: { defaultDni?: string }) {
  return (
    <form action="/buscar" className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div>
        <label className="label" htmlFor="dni">DNI del estudiante</label>
        <input
          id="dni"
          name="dni"
          defaultValue={defaultDni}
          className="input mt-1.5"
          inputMode="numeric"
          enterKeyHint="search"
          maxLength={8}
          pattern="[0-9]{8}"
          placeholder="Ejemplo: 45678903"
          required
        />
      </div>
      <button type="submit" className="btn-primary w-full self-end sm:w-auto sm:min-w-[8rem]">
        <Search className="h-4 w-4" aria-hidden="true" />
        Buscar
      </button>
    </form>
  );
}
