import DiagnosticoApp from "@/components/DiagnosticoApp";
import {
  esPropiedadDisponible,
  getInventario,
  obtenerRangosPresupuesto,
  obtenerZonasDisponibles,
} from "@/lib/inventario";

export const revalidate = 300;

export default async function HomePage() {
  const { propiedades } = await getInventario();
  const zonasDisponibles = obtenerZonasDisponibles(propiedades);
  const rangosPresupuesto = obtenerRangosPresupuesto(propiedades);
  const totalActivos = propiedades.filter(esPropiedadDisponible).length;

  return (
    <main className="min-h-screen bg-slate-950 bg-editorial-grid text-slate-50">
      <DiagnosticoApp
        zonasDisponibles={zonasDisponibles}
        rangosPresupuesto={rangosPresupuesto}
        totalDesarrollos={totalActivos}
      />
    </main>
  );
}
