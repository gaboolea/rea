"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { clp } from "@/lib/format";

const ideas = [
  "Pasear a mi perro",
  "Armar un mueble",
  "Limpiar mi patio",
  "Trasladar unas cajas",
  "Retirar un paquete",
  "Instalar una cortina",
];

export function NeedForm() {
  const [v, setV] = useState("");
  return (
    <form action="/publicar" className="mt-8">
      <label htmlFor="need" className="mb-2 block font-semibold text-white">
        ¿Qué necesitas que hagan por ti?
      </label>
      <div className="flex flex-col gap-2 rounded-2xl bg-white p-2 sm:flex-row">
        <input
          id="need"
          name="titulo"
          value={v}
          onChange={(e) => setV(e.target.value)}
          maxLength={90}
          placeholder="Ej.: Pasear a mi perro el sábado"
          className="min-h-13 min-w-0 flex-1 rounded-xl bg-transparent px-3 text-lg text-ink caret-green placeholder:text-[#5d7185] focus:outline-none"
        />
        <button className="btn btn-primary min-h-13 px-6">
          Publicar una tarea
        </button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {ideas.map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              setV(i);
              document.getElementById("need")?.focus();
            }}
            className="rounded-lg border border-[#3b5873] px-3 py-1.5 text-[0.93rem] text-haze transition-colors hover:border-mint hover:text-white"
          >
            {i}
          </button>
        ))}
      </div>
    </form>
  );
}

const polar = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [
    +(110 + r * Math.cos(a)).toFixed(3),
    +(110 + r * Math.sin(a)).toFixed(3),
  ];
};

/** El reloj es la calculadora: las horas que ofreces se pintan en la esfera. */
export function TimeDial({ commissionBps }: { commissionBps: number }) {
  const [hours, setHours] = useState(6);
  const [rate, setRate] = useState(6000);
  const deg = Math.min((hours / 24) * 360, 359.99);
  const [x, y] = polar(deg, 92);
  const month = Math.round((hours * rate * 52) / 12 / 100) * 100;
  const net = Math.round((month * (10000 - commissionBps)) / 10000);
  return (
    <div className="rounded-[1.6rem] bg-navy p-6 text-white sm:p-8">
      <div className="flex items-center gap-5 sm:gap-7">
        <svg
          viewBox="0 0 220 220"
          className="w-[42%] max-w-48 shrink-0"
          aria-hidden
        >
          <circle cx="110" cy="110" r="104" fill="var(--color-deep)" />
          <path
            d={`M110 110V18A92 92 0 ${deg > 180 ? 1 : 0} 1 ${x} ${y}Z`}
            fill="var(--color-mint)"
          />
          {Array.from({ length: 24 }, (_, i) => {
            const [a, b] = polar(i * 15, 101),
              [c, d] = polar(i * 15, i % 6 ? 96 : 90);
            return (
              <path
                key={i}
                d={`M${a} ${b}L${c} ${d}`}
                stroke="#7e98af"
                strokeWidth={i % 6 ? 1.5 : 3}
              />
            );
          })}
          <path
            d={`M110 110V30M110 110L${polar(deg, 72).join(" ")}`}
            stroke="#fff"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx="110" cy="110" r="8" fill="#fff" />
        </svg>
        <p className="min-w-0 leading-tight" aria-live="polite">
          <span className="text-haze">Tu tiempo libre vale</span>
          <b className="num mt-1 block font-display text-[clamp(2rem,5vw,3rem)] leading-none">
            {clp(month)}
          </b>
          <span className="mt-1.5 block text-haze">al mes</span>
        </p>
      </div>
      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        <label className="block font-medium">
          <span className="flex justify-between gap-2">
            Horas por semana <b className="num">{hours}</b>
          </span>
          <input
            type="range"
            min={1}
            max={24}
            value={hours}
            onChange={(e) => setHours(+e.target.value)}
            className="mt-2 h-8 w-full accent-mint"
          />
        </label>
        <label className="block font-medium">
          <span className="flex justify-between gap-2">
            Cobro por hora <b className="num">{clp(rate)}</b>
          </span>
          <input
            type="range"
            min={3000}
            max={25000}
            step={500}
            value={rate}
            onChange={(e) => setRate(+e.target.value)}
            className="mt-2 h-8 w-full accent-mint"
          />
        </label>
      </div>
      <p className="mt-3 text-sm text-haze">
        Es un cálculo con tus valores, no una promesa de ingresos.{" "}
        {commissionBps > 0 &&
          `Con la comisión del ${commissionBps / 100}% serían ${clp(net)}.`}
      </p>
      <Link href="/explorar" className="btn btn-mint mt-5 w-full">
        Quiero ganar dinero <ArrowRight size={18} aria-hidden />
      </Link>
    </div>
  );
}
