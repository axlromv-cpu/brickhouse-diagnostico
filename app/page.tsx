import DiagnosticoApp from "@/components/DiagnosticoApp";
import {
  esPropiedadDisponible,
  getInventario,
  obtenerPrecioMinimoDisponible,
  obtenerPresupuestoMinimoRecomendado,
  obtenerZonasDisponibles,
} from "@/lib/inventario";

export const revalidate = 300;

export default async function HomePage() {
  const { propiedades } = await getInventario();
  const zonasDisponibles = obtenerZonasDisponibles(propiedades);
  const precioMinimoBase = obtenerPrecioMinimoDisponible(propiedades);
  const presupuestoMinimoRecomendado =
    obtenerPresupuestoMinimoRecomendado(propiedades);
  const totalActivos = propiedades.filter(esPropiedadDisponible).length;

  return (
    <main className="min-h-screen bg-slate-950 bg-editorial-grid text-slate-50">
      <DiagnosticoApp
        zonasDisponibles={zonasDisponibles}
        precioMinimoBase={precioMinimoBase}
        presupuestoMinimoRecomendado={presupuestoMinimoRecomendado}
        totalDesarrollos={totalActivos}
      />
    </main>
  );
}
