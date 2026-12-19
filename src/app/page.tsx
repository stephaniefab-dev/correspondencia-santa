"use client";

import { FormEvent, useEffect, useState } from "react";

interface CartaVista {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string | null;
  nivel_espiritu_navideno?: number | null;
  carta?: string;
}

const MAX_CARTA_LENGTH = 500;
const FIRMA_SANTA = "Ing. Santa Claus, Polo Norte";

const SUGERENCIAS_RAPIDAS = [
  {
    etiqueta: "✨ Buen comportamiento",
    texto:
      "Hola Ing. Santa, este año pasé todas mis pruebas sin bugs y cuidé mucho a mi familia.",
  },
  {
    etiqueta: "💻 Paz y buen Wi-Fi",
    texto:
      "Para esta Navidad pido salud, alegría, café calientito y mucha inspiración para mis proyectos.",
  },
  {
    etiqueta: "🦌 Saludos a DevOps",
    texto:
      "Mándale un saludo al equipo de elfos DevOps y a Rodolfo. ¡Que el deploy del trineo sea todo un éxito!",
  },
  {
    etiqueta: "🎀 Un gadget o sorpresa",
    texto:
      "Si queda espacio en la memoria del trineo, me encantaría recibir un detalle creativo para estrenar en Navidad.",
  },
];

interface CopoNieve {
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  soloEscritorio?: boolean;
}

const COPOS_NIEVE: CopoNieve[] = [
  { left: "4%", size: 15, duration: "13s", delay: "0s", opacity: 0.78 },
  { left: "11%", size: 18, duration: "16s", delay: "-4s", opacity: 0.65, soloEscritorio: true },
  { left: "18%", size: 13, duration: "11s", delay: "-7s", opacity: 0.72 },
  { left: "26%", size: 17, duration: "15s", delay: "-2s", opacity: 0.6, soloEscritorio: true },
  { left: "34%", size: 14, duration: "14s", delay: "-9s", opacity: 0.75 },
  { left: "43%", size: 19, duration: "17s", delay: "-5s", opacity: 0.58, soloEscritorio: true },
  { left: "51%", size: 13, duration: "12s", delay: "-1s", opacity: 0.7 },
  { left: "59%", size: 16, duration: "15s", delay: "-8s", opacity: 0.65, soloEscritorio: true },
  { left: "68%", size: 14, duration: "13s", delay: "-3s", opacity: 0.75 },
  { left: "76%", size: 18, duration: "18s", delay: "-10s", opacity: 0.6, soloEscritorio: true },
  { left: "85%", size: 15, duration: "14s", delay: "-6s", opacity: 0.78 },
  { left: "93%", size: 13, duration: "12s", delay: "-2s", opacity: 0.68, soloEscritorio: true },
];

type TabBuzon = "postal" | "recientes";

function formatearFecha(iso: string | null): string {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("es-ES", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

function separarMensajeYFirma(respuesta: string): {
  cuerpo: string;
  firma: string;
} {
  const lineas = respuesta.trim().split("\n");
  const ultima = lineas[lineas.length - 1]?.trim() ?? "";

  if (ultima.includes("Santa Claus")) {
    return {
      cuerpo: lineas.slice(0, -1).join("\n").trimEnd(),
      firma: FIRMA_SANTA,
    };
  }

  return {
    cuerpo: respuesta.trim(),
    firma: FIRMA_SANTA,
  };
}

export default function Home() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");

  const [tabActiva, setTabActiva] = useState<TabBuzon>("postal");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [postalActual, setPostalActual] = useState<CartaVista | null>(null);
  const [cartasRecientes, setCartasRecientes] = useState<CartaVista[]>([]);
  const [cargandoRecientes, setCargandoRecientes] = useState(true);

  async function cargarRecientes() {
    try {
      const res = await fetch("/api/cartas", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { cartas?: CartaVista[] };
      if (Array.isArray(data.cartas)) {
        setCartasRecientes(data.cartas);
      }
    } catch {
      // Silencioso en carga inicial para no interrumpir la experiencia
    } finally {
      setCargandoRecientes(false);
    }
  }

  useEffect(() => {
    void cargarRecientes();
  }, []);

  function aplicarSugerencia(textoSugerencia: string) {
    setError(null);
    setCarta((prev) => {
      const actual = prev.trim();
      if (!actual) {
        return textoSugerencia.slice(0, MAX_CARTA_LENGTH);
      }
      const combinado = `${actual} ${textoSugerencia}`;
      return combinado.slice(0, MAX_CARTA_LENGTH);
    });
  }

  async function manejarEnvio(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const nombreLimpio = nombre.trim();
    const ciudadLimpia = ciudad.trim();
    const cartaLimpia = carta.trim();

    if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
      setError(
        "Por favor completa tu nombre, tu ciudad y tu carta antes de enviarla."
      );
      return;
    }

    if (cartaLimpia.length > MAX_CARTA_LENGTH) {
      setError(
        `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`
      );
      return;
    }

    setEnviando(true);
    setTabActiva("postal");

    try {
      const res = await fetch("/api/carta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombreLimpio,
          ciudad: ciudadLimpia,
          carta: cartaLimpia,
        }),
      });

      const data = (await res.json()) as {
        respuesta?: string;
        carta?: CartaVista;
        error?: string;
      };

      const respuestaTexto = data.respuesta ?? data.carta?.respuesta;

      if (!res.ok || !respuestaTexto) {
        setError(
          data.error ?? "No pudimos entregar tu carta. Inténtalo de nuevo."
        );
        return;
      }

      const postal: CartaVista = data.carta
        ? { ...data.carta, respuesta: respuestaTexto }
        : {
            id: crypto.randomUUID(),
            nombre: nombreLimpio,
            ciudad: ciudadLimpia,
            carta: cartaLimpia,
            respuesta: respuestaTexto,
            createdAt: new Date().toISOString(),
          };

      setPostalActual(postal);
      setCartasRecientes((prev) => [
        postal,
        ...prev.filter((item) => item.id !== postal.id),
      ].slice(0, 20));
      setCarta("");
    } catch {
      setError(
        "Ocurrió un problema de conexión con el Polo Norte. Intenta nuevamente."
      );
    } finally {
      setEnviando(false);
    }
  }

  const contenidoPostal = postalActual
    ? separarMensajeYFirma(postalActual.respuesta)
    : null;

  return (
    <div className="girly-tech-bg relative min-h-screen overflow-x-hidden text-[#2a1829]">
      {/* Nieve sutil en segundo plano */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {COPOS_NIEVE.map((copo, idx) => (
          <span
            key={idx}
            className={`snowflake ${copo.soloEscritorio ? "hidden sm:block" : ""}`}
            style={{
              left: copo.left,
              fontSize: `${copo.size}px`,
              opacity: copo.opacity,
              animationDuration: copo.duration,
              animationDelay: copo.delay,
            }}
          >
            ❄
          </span>
        ))}
      </div>

      {/* Encabezado girly tech */}
      <header className="relative z-10 border-b border-[#e5bfd0] bg-[#fff8fb]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#9d174d]/30 bg-[#fce7f3] px-3 py-1 text-xs font-semibold tracking-wide text-[#9d174d]">
                <span aria-hidden="true">✨</span> NorthPoleOS v2.0
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0f5132]/25 bg-[#ecfdf5] px-3 py-1 font-mono text-[11px] font-semibold text-[#0f5132]">
                <span className="h-2 w-2 rounded-full bg-[#10b981]" />
                CTO Santa: online
              </span>
            </div>
            <h1 className="mt-2.5 font-serif text-3xl font-bold tracking-tight text-[#831843] sm:text-4xl">
              La Correspondencia de Santa
            </h1>
          </div>

          <p className="max-w-md text-sm leading-relaxed text-[#523449]">
            Envía tu carta directo al servidor del Polo Norte y recibe al
            instante una postal firmada por el{" "}
            <strong className="font-semibold text-[#9d174d]">
              Ing. Santa Claus
            </strong>
            .
          </p>
        </div>
      </header>

      {/* Contenido principal en dos paneles */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Panel izquierdo: Formulario */}
          <section
            aria-labelledby="titulo-formulario"
            className="rounded-2xl border border-[#e5bfd0] bg-[#fffafd]/95 p-6 shadow-md sm:p-8 lg:col-span-5"
          >
            <div className="mb-6 flex items-start justify-between gap-2 border-b border-[#f3d5e2] pb-4">
              <div>
                <h2
                  id="titulo-formulario"
                  className="font-serif text-2xl font-bold text-[#0f5132]"
                >
                  Escribe tu carta
                </h2>
                <p className="mt-1 text-sm text-[#523449]">
                  Completa el payload para que los elfos DevOps lo envíen al
                  trineo.
                </p>
              </div>
              <span className="rounded-md bg-[#fce7f3] px-2 py-1 font-mono text-[11px] font-semibold text-[#9d174d]">
                POST
              </span>
            </div>

            <form onSubmit={manejarEnvio} className="space-y-5" noValidate>
              <div>
                <label
                  htmlFor="nombre"
                  className="block text-sm font-semibold text-[#2a1829]"
                >
                  Tu nombre
                </label>
                <input
                  id="nombre"
                  name="nombre"
                  type="text"
                  maxLength={80}
                  required
                  value={nombre}
                  onChange={(e) => {
                    setError(null);
                    setNombre(e.target.value);
                  }}
                  placeholder="Ej. Valeria Gómez"
                  className="mt-1.5 w-full rounded-xl border border-[#dfb5c8] bg-white px-4 py-2.5 text-base text-[#2a1829] placeholder-[#9c7d8e] shadow-xs transition focus:border-[#9d174d] focus:outline-none focus:ring-2 focus:ring-[#f472b6]/35"
                />
              </div>

              <div>
                <label
                  htmlFor="ciudad"
                  className="block text-sm font-semibold text-[#2a1829]"
                >
                  Tu ciudad
                </label>
                <input
                  id="ciudad"
                  name="ciudad"
                  type="text"
                  maxLength={80}
                  required
                  value={ciudad}
                  onChange={(e) => {
                    setError(null);
                    setCiudad(e.target.value);
                  }}
                  placeholder="Ej. Guadalajara"
                  className="mt-1.5 w-full rounded-xl border border-[#dfb5c8] bg-white px-4 py-2.5 text-base text-[#2a1829] placeholder-[#9c7d8e] shadow-xs transition focus:border-[#9d174d] focus:outline-none focus:ring-2 focus:ring-[#f472b6]/35"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="carta"
                    className="block text-sm font-semibold text-[#2a1829]"
                  >
                    Tu carta para Santa
                  </label>
                  <span
                    className={`font-mono text-xs font-semibold ${
                      carta.length >= MAX_CARTA_LENGTH
                        ? "text-[#9d174d]"
                        : "text-[#6b4d60]"
                    }`}
                  >
                    {carta.length}/{MAX_CARTA_LENGTH}
                  </span>
                </div>

                {/* Chips de sugerencias rápidas */}
                <div className="mt-2 flex flex-wrap gap-2">
                  {SUGERENCIAS_RAPIDAS.map((sugerencia) => (
                    <button
                      key={sugerencia.etiqueta}
                      type="button"
                      onClick={() => aplicarSugerencia(sugerencia.texto)}
                      className="rounded-full border border-[#e5bfd0] bg-[#fdf2f7] px-3 py-1 text-xs font-semibold text-[#831843] transition hover:border-[#9d174d] hover:bg-[#9d174d] hover:text-white focus:outline-none focus:ring-2 focus:ring-[#f472b6]/45"
                    >
                      + {sugerencia.etiqueta}
                    </button>
                  ))}
                </div>

                <textarea
                  id="carta"
                  name="carta"
                  rows={5}
                  maxLength={MAX_CARTA_LENGTH}
                  required
                  value={carta}
                  onChange={(e) => {
                    setError(null);
                    setCarta(e.target.value);
                  }}
                  placeholder="Querido Ing. Santa, este año quiero contarte..."
                  className="mt-2.5 w-full resize-y rounded-xl border border-[#dfb5c8] bg-white px-4 py-3 text-base leading-relaxed text-[#2a1829] placeholder-[#9c7d8e] shadow-xs transition focus:border-[#9d174d] focus:outline-none focus:ring-2 focus:ring-[#f472b6]/35"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#9d174d]/35 bg-[#fce7f3] px-4 py-3 text-sm font-semibold text-[#831843]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={enviando}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#9d174d] via-[#be185d] to-[#9d174d] px-5 py-3.5 text-base font-semibold text-white shadow-sm transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-[#f472b6] focus:ring-offset-2 focus:ring-offset-[#fffafd] disabled:cursor-not-allowed disabled:opacity-65"
              >
                {enviando
                  ? "Desplegando carta al Polo Norte..."
                  : "Enviar carta al Polo Norte ✨"}
              </button>
            </form>
          </section>

          {/* Panel derecho: Buzón postal navideño */}
          <section
            aria-labelledby="titulo-buzon"
            className="rounded-2xl border border-[#e5bfd0] bg-[#fffafd]/95 p-6 shadow-md sm:p-8 lg:col-span-7"
          >
            <div className="flex flex-col gap-4 border-b border-[#f3d5e2] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2
                  id="titulo-buzon"
                  className="font-serif text-2xl font-bold text-[#831843]"
                >
                  Buzón Postal Tech
                </h2>
                <p className="font-mono text-xs text-[#6b4d60]">
                  node: polo-norte-01 • correo aéreo encriptado con magia ✨
                </p>
              </div>

              {/* Pestañas */}
              <div
                role="tablist"
                aria-label="Vistas del buzón"
                className="inline-flex rounded-xl border border-[#e5bfd0] bg-[#fdf2f7] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tabActiva === "postal"}
                  onClick={() => setTabActiva("postal")}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    tabActiva === "postal"
                      ? "bg-[#9d174d] text-white shadow-xs"
                      : "text-[#523449] hover:text-[#2a1829]"
                  }`}
                >
                  Postal de Santa
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tabActiva === "recientes"}
                  onClick={() => setTabActiva("recientes")}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    tabActiva === "recientes"
                      ? "bg-[#0f5132] text-white shadow-xs"
                      : "text-[#523449] hover:text-[#2a1829]"
                  }`}
                >
                  Cartas recientes ({cartasRecientes.length})
                </button>
              </div>
            </div>

            {/* Contenido de pestaña: Postal de Santa */}
            {tabActiva === "postal" && (
              <div className="mt-6">
                {enviando ? (
                  <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#dfb5c8] bg-[#fdf2f7] p-8 text-center">
                    <div
                      aria-hidden="true"
                      className="mb-4 flex h-14 w-14 animate-bounce items-center justify-center rounded-full border border-[#e5bfd0] bg-white text-2xl shadow-xs"
                    >
                      💻
                    </div>
                    <p className="font-serif text-xl font-semibold text-[#831843]">
                      Los elfos están entregando tu carta...
                    </p>
                    <p className="mt-2 max-w-sm font-mono text-xs text-[#6b4d60]">
                      Compilando tu deseo en producción y sincronizando el GPS
                      de Rodolfo.
                    </p>
                  </div>
                ) : postalActual && contenidoPostal ? (
                  <article className="postcard-vintage-frame">
                    <div className="postcard-vintage-paper rounded-lg p-5 sm:p-7">
                      {/* Cabecera de postal */}
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#e5bfd0] pb-5">
                        <div>
                          <div className="inline-flex items-center gap-2 rounded-full border border-[#0f5132]/30 bg-[#ecfdf5] px-3 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#0f5132]">
                            <span>✨</span> 200 OK • Correo Aéreo Polo Norte
                          </div>
                          <p className="mt-2.5 text-sm text-[#523449]">
                            Para:{" "}
                            <strong className="font-serif text-base text-[#2a1829]">
                              {postalActual.nombre}
                            </strong>
                            <span className="mx-1.5 text-[#c0843d]">•</span>
                            <span className="font-semibold text-[#0f5132]">
                              {postalActual.ciudad}
                            </span>
                          </p>
                        </div>

                        {/* Matasellos circular + Estampilla dentada */}
                        <div className="flex items-center gap-3">
                          <div
                            aria-hidden="true"
                            className="hidden h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-dashed border-[#9d174d]/55 text-center font-mono text-[8px] font-bold uppercase leading-tight tracking-wider text-[#9d174d]/85 sm:flex"
                          >
                            <span>POLO NORTE</span>
                            <span className="my-0.5 text-[9px] text-[#c0843d]">
                              ★ 25 DIC ★
                            </span>
                            <span>DEPLOY OK</span>
                          </div>

                          <div className="stamp-serrated flex flex-col items-center rounded-xs bg-[#fdf2f7] px-3.5 py-2 text-center">
                            <span className="text-xl" aria-hidden="true">
                              🎀
                            </span>
                            <span className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#9d174d]">
                              Polo Norte
                            </span>
                            <span className="text-[9px] font-semibold uppercase tracking-widest text-[#9a6b24]">
                              Tech Lab
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Cuerpo manuscrito sobre líneas de postal */}
                      <div className="postcard-lined-paper mt-6 px-1 py-1">
                        <p className="whitespace-pre-line font-[family-name:var(--font-handwriting)] text-lg leading-[32px] text-[#2a1829] sm:text-[19px]">
                          {contenidoPostal.cuerpo}
                        </p>

                        <div className="mt-6 flex justify-end border-t border-[#e5bfd0] pt-4">
                          <p className="font-[family-name:var(--font-handwriting)] text-xl font-semibold text-[#9d174d] sm:text-2xl">
                            {contenidoPostal.firma}
                          </p>
                        </div>
                      </div>

                      {/* Extracto de la carta enviada (cuando está disponible) */}
                      {postalActual.carta && (
                        <div className="mt-6 rounded-lg border border-[#e5bfd0] bg-[#fdf2f7]/80 p-4 text-sm text-[#523449]">
                          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#0f5132]">
                            &gt; Tu carta enviada:
                          </p>
                          <p className="mt-1 italic text-[#2a1829]">
                            &ldquo;{postalActual.carta}&rdquo;
                          </p>
                        </div>
                      )}
                    </div>
                  </article>
                ) : (
                  <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#dfb5c8] bg-[#fdf2f7] p-8 text-center">
                    <span className="text-4xl" aria-hidden="true">
                      💌
                    </span>
                    <h3 className="mt-4 font-serif text-xl font-semibold text-[#2a1829]">
                      Tu postal de Santa aparecerá aquí
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-[#523449]">
                      Escribe tu nombre, tu ciudad y tu mensaje en el formulario
                      de la izquierda para recibir la respuesta manuscrita del{" "}
                      <strong className="text-[#831843]">
                        Ing. Santa Claus
                      </strong>
                      .
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Contenido de pestaña: Cartas recientes */}
            {tabActiva === "recientes" && (
              <div className="mt-6">
                {cargandoRecientes ? (
                  <div className="py-12 text-center font-mono text-xs text-[#6b4d60]">
                    Consultando logs de cartas del Polo Norte...
                  </div>
                ) : cartasRecientes.length === 0 ? (
                  <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#dfb5c8] bg-[#fdf2f7] p-8 text-center">
                    <span className="text-3xl" aria-hidden="true">
                      📮
                    </span>
                    <p className="mt-3 font-serif text-lg font-semibold text-[#2a1829]">
                      Aún no hay cartas en el buzón
                    </p>
                    <p className="mt-1 text-sm text-[#523449]">
                      Sé la primera persona en hacer un POST al Polo Norte.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-4">
                    {cartasRecientes.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-xl border border-[#e5bfd0] bg-[#fdf2f7]/80 p-4 transition hover:border-[#9d174d]/50"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#831843]">
                              {item.nombre}
                            </span>
                            <span className="text-xs text-[#c0843d]">•</span>
                            <span className="text-sm font-semibold text-[#0f5132]">
                              {item.ciudad}
                            </span>
                          </div>
                          <span className="font-mono text-xs text-[#6b4d60]">
                            {formatearFecha(item.createdAt)}
                          </span>
                        </div>

                        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#2a1829]">
                          {item.respuesta}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          {typeof item.nivel_espiritu_navideno === "number" ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0f5132]/25 bg-[#ecfdf5] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0f5132]">
                              <span>✨</span> Espíritu navideño:{" "}
                              {item.nivel_espiritu_navideno}/10
                            </span>
                          ) : (
                            <span />
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setPostalActual(item);
                              setTabActiva("postal");
                            }}
                            className="text-xs font-semibold text-[#9d174d] underline-offset-4 hover:text-[#0f5132] hover:underline"
                          >
                            Ver postal de Santa →
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
