import { X, ExternalLink } from 'lucide-react';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AboutModal({ isOpen, onClose }: AboutModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-[#E91E8C] text-white rounded-t-lg">
          <h2 className="text-lg font-bold">Acerca de MERCOMUNA Map</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/20 rounded transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 text-gray-700">
          <section>
            <h3 className="font-semibold text-gray-900 mb-2">¿Qué es este proyecto?</h3>
            <p className="text-sm leading-relaxed">
              Este es un mapa interactivo que muestra los comercios registrados en el programa
              MERCOMUNA de la Ciudad de México. Permite buscar y explorar negocios locales
              de manera visual y sencilla.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-gray-900 mb-2">Fuente de datos</h3>
            <p className="text-sm leading-relaxed">
              Los datos se obtienen del portal oficial de MERCOMUNA del Gobierno de la Ciudad de México:
            </p>
            <a
              href="https://comercios-mercomuna.cdmx.gob.mx/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-[#E91E8C] hover:underline mt-1"
            >
              comercios-mercomuna.cdmx.gob.mx
              <ExternalLink className="w-3 h-3" />
            </a>
          </section>

          <section>
            <h3 className="font-semibold text-gray-900 mb-2">Aviso importante</h3>
            <ul className="text-sm leading-relaxed space-y-2 list-disc list-inside text-gray-600">
              <li>
                Este es un <strong>proyecto personal</strong> sin fines de lucro,
                no afiliado al Gobierno de la Ciudad de México.
              </li>
              <li>
                La información mostrada puede no estar actualizada o contener errores.
                Las ubicaciones son aproximadas y se obtienen mediante geocodificación automática.
              </li>
              <li>
                <strong>No garantizamos</strong> la exactitud, integridad o actualidad
                de los datos presentados.
              </li>
              <li>
                Para información oficial y actualizada, consulta directamente el
                portal del gobierno.
              </li>
              <li>
                El uso de esta aplicación es bajo tu propia responsabilidad.
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-semibold text-gray-900 mb-2">Código fuente</h3>
            <p className="text-sm leading-relaxed">
              Este proyecto es de código abierto. Puedes ver el código, reportar problemas
              o contribuir en GitHub:
            </p>
            <a
              href="https://github.com/kalinbas/mercomuna-map"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-[#E91E8C] hover:underline mt-1"
            >
              github.com/kalinbas/mercomuna-map
              <ExternalLink className="w-3 h-3" />
            </a>
          </section>

          <section className="pt-2 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center">
              Desarrollado con React, Leaflet y datos abiertos de CDMX.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
