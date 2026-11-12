import Image from "next/image";

type LandingShotProps = {
  /** Ruta bajo `public/landing/<nombre>.webp`. Sin ella se muestra el marco vacio. */
  src?: string;
  /** Describe la pantalla; se usa como texto alternativo y como contenido del marco vacio. */
  alt: string;
};

export function LandingShot({ src, alt }: LandingShotProps) {
  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-muted shadow-sm">
      {src ? (
        <Image src={src} alt={alt} fill sizes="(min-width: 1024px) 560px, 100vw" className="object-cover object-top" />
      ) : (
        <div role="img" aria-label={alt} className="flex h-full items-center justify-center p-6 text-center">
          <span className="max-w-xs text-sm text-muted-foreground">{alt}</span>
        </div>
      )}
    </div>
  );
}
