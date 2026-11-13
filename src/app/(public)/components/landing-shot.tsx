import Image from "next/image";

type LandingShotProps = {
  /** Ruta bajo `public/landing/<nombre>.webp`. Sin ella se muestra el marco vacio. */
  src?: string;
  /** Describe la pantalla; se usa como texto alternativo y como contenido del marco vacio. */
  alt: string;
  /** Solo la imagen principal del hero (#180); las demas se cargan en diferido. */
  preload?: boolean;
};

/** Captura de pagina completa (1280 x 800) dentro de un marco de navegador hecho con CSS (#180). */
export function LandingShot({ src, alt, preload = false }: LandingShotProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xl shadow-foreground/10">
      <div aria-hidden="true" className="flex items-center gap-1.5 border-b border-border bg-secondary px-3 py-2">
        <span className="size-2.5 rounded-full bg-input" />
        <span className="size-2.5 rounded-full bg-input" />
        <span className="size-2.5 rounded-full bg-input" />
      </div>
      <div className="relative aspect-[16/10] w-full bg-muted">
        {src ? (
          <Image
            src={src}
            alt={alt}
            fill
            preload={preload}
            fetchPriority={preload ? "high" : undefined}
            sizes="(min-width: 1024px) 600px, 100vw"
            className="object-cover object-top"
          />
        ) : (
          <div role="img" aria-label={alt} className="flex h-full items-center justify-center p-6 text-center">
            <span className="max-w-xs text-sm text-muted-foreground">{alt}</span>
          </div>
        )}
      </div>
    </div>
  );
}

type LandingDetailProps = {
  src: string;
  alt: string;
  /** Tamano real del fichero, para reservar el hueco y evitar saltos al cargar. */
  width: number;
  height: number;
};

/** Detalle recortado de una pantalla (una tarjeta), generado por `npm run capturas` a doble densidad. */
export function LandingDetail({ src, alt, width, height }: LandingDetailProps) {
  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes="(min-width: 768px) 560px, 100vw"
      className="block h-auto w-full rounded-lg"
    />
  );
}
