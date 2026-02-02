# Mapa de Comercios MERCOMUNA

Mapa interactivo de ~25,000 comercios registrados en MERCOMUNA en la Ciudad de México. Desarrollado con React + Leaflet.

## Estructura del Proyecto

```
mercomuna-map/
├── data-pipeline/          # Scripts de Python para extracción de datos
│   ├── scripts/
│   │   ├── scrape_businesses.py   # Extrae datos del portal web
│   │   ├── geocode.py             # Geocodifica direcciones
│   │   └── generate_output.py     # Genera JSON final
│   ├── data/
│   │   ├── cdmx_boundary.geojson  # Polígono de límites de CDMX
│   │   ├── scraped/               # Datos extraídos
│   │   ├── geocoded/              # Datos geocodificados
│   │   └── final/                 # JSON para producción
│   ├── cache/                     # Caché de APIs de geocodificación
│   └── requirements.txt
└── app/                    # Aplicación React
    ├── src/
    │   ├── components/            # Componentes React
    │   ├── hooks/                 # Hooks personalizados
    │   ├── context/               # Proveedores de contexto
    │   └── types/                 # Tipos TypeScript
    └── public/data/               # JSON de comercios
```

## Pipeline de Datos

### Configuración

```bash
cd data-pipeline
pip install -r requirements.txt
```

### Variables de Entorno

```bash
export GOOGLE_API_KEY="tu-api-key-de-google"
export MAPBOX_ACCESS_TOKEN="tu-token-de-mapbox"
```

### Extracción de Comercios

Extrae los listados de comercios de https://comercios-mercomuna.cdmx.gob.mx/

```bash
python scripts/scrape_businesses.py
```

Opciones:
- `--start N` - Comenzar desde la página N
- `--end N` - Detener en la página N (para pruebas)
- `--reset` - Reiniciar progreso

### Geocodificación de Direcciones

Geocodifica direcciones usando Google y Mapbox APIs con múltiples estrategias:

1. Intenta Google Geocoding API primero (mayor precisión)
2. Usa Mapbox como respaldo
3. Toma el mejor resultado de ambos proveedores
4. Valida coordenadas dentro del polígono de CDMX
5. Corrige outliers usando centros de colonia/alcaldía

```bash
python scripts/geocode.py
```

Opciones:
- `--limit N` - Procesar solo N comercios (para pruebas)
- `--reset` - Limpiar caché y reiniciar

### Generar Salida Final

Genera el archivo `businesses.json` final con metadatos y opciones de filtrado.

```bash
python scripts/generate_output.py
```

Luego copiar a la app:
```bash
cp data/final/businesses.json ../app/public/data/
```

## Aplicación React

### Configuración

```bash
cd app
pnpm install
```

### Desarrollo

```bash
pnpm run dev
```

### Producción

```bash
pnpm run build
```

## Funcionalidades

- **Mapa Interactivo**: OpenStreetMap con agrupación de marcadores (clustering)
- **Búsqueda**: Búsqueda difusa por nombre, dirección o colonia
- **Lista de Comercios**: Lista desplazable con detalles de cada comercio
- **Selección**: Click en lista centra el mapa y abre el popup del marcador
- **Ubicación**: Botón para centrar en tu ubicación actual
- **Indicador de Precisión**: Advertencia para ubicaciones aproximadas
- **Responsive**: Funciona en escritorio y móvil

## Stack Tecnológico

- **Pipeline de Datos**: Python 3, BeautifulSoup, requests
- **Geocodificación**: Google Geocoding API, Mapbox Geocoding API
- **Frontend**: React 19, TypeScript, Vite
- **Mapa**: Leaflet, react-leaflet, Supercluster
- **Estilos**: Tailwind CSS v4
- **Búsqueda**: Fuse.js

## Niveles de Confianza de Geocodificación

| Nivel | Descripción |
|-------|-------------|
| `high` | Ubicación exacta (ROOFTOP o relevancia > 0.8) |
| `medium` | Interpolación de rango (relevancia 0.5-0.8) |
| `low` | Centro de colonia |
| `borough` | Centro de alcaldía |

## Fuente de Datos

Los datos de comercios se extraen del portal oficial de MERCOMUNA:
- https://sapci.cdmx.gob.mx/mercomuna
- https://comercios-mercomuna.cdmx.gob.mx/
