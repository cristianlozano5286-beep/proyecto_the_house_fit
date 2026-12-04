// =====================================================================
// Catálogo de THE HOUSE STORE
// Toda la información de cada producto vive aquí; el HTML solo la muestra.
// Las imágenes se buscan en public/assets/store/<slug>.png. Si no existen,
// la tienda muestra automáticamente un render de estudio en SVG (icono).
// =====================================================================

export type CategoriaTienda = 'Suplementos' | 'Fuerza' | 'Ropa' | 'Accesorios' | 'Kits';

export type EtiquetaProducto = 'Nuevo' | 'Oferta' | 'Más vendido' | 'Edición limitada';

export interface ValorOpcion {
  etiqueta: string;
  /** Valor a sumar al precio base cuando se elige esta opción. */
  delta?: number;
  /** Color de muestra (solo para opciones de tipo Color). */
  color?: string;
  /** Imagen específica para esta variante (tamaño, peso, medida, color). */
  imagenUrl?: string;
}

export interface OpcionProducto {
  nombre: 'Sabor' | 'Tamaño' | 'Talla' | 'Color' | 'Peso';
  valores: ValorOpcion[];
}

export interface Especificacion {
  k: string;
  v: string;
}

export interface ProductoTienda {
  id: number;
  slug: string;
  /** Opcional: URL de internet (https://...) o ruta local. Si se omite, usa assets/store/<slug>.jpg */
  imagenUrl?: string;
  /** Slugs de los productos incluidos cuando es un combo/kit. */
  incluyeSlugs?: string[];
  nombre: string;
  subtitulo: string;
  descripcion: string;
  categoria: CategoriaTienda;
  precio: number;
  precioAntes?: number;
  stock: number;
  icono: string;
  etiqueta?: EtiquetaProducto;
  opciones: OpcionProducto[];
  destacados: string[];
  modoUso?: string;
  especificaciones: Especificacion[];
  rating: number;
  resenas: number;
}

const COLORES_ROPA: ValorOpcion[] = [
  { etiqueta: 'Negro medianoche', color: '#111114' },
  { etiqueta: 'Grafito', color: '#4a4a50' },
  { etiqueta: 'Naranja ignición', color: '#ff4500' },
  { etiqueta: 'Arena', color: '#d8cfc0' },
];

const TALLAS: ValorOpcion[] = [
  { etiqueta: 'XS' }, { etiqueta: 'S' }, { etiqueta: 'M' }, { etiqueta: 'L' }, { etiqueta: 'XL' },
];

export const CATALOGO_TIENDA: ProductoTienda[] = [
  // ------------------------------ SUPLEMENTOS ------------------------------
  {
    id: 1,
    slug: 'whey-isolate',
    nombre: 'Whey Isolate Pro',
    subtitulo: 'Proteína aislada de suero · 27 g por servicio',
    descripcion:
      'Proteína de suero aislada por microfiltración, ultra baja en lactosa y grasa. Se disuelve en segundos y acelera tu recuperación después de cada sesión.',
    categoria: 'Suplementos',
    precio: 159900,
    stock: 48,
    icono: 'tub',
    etiqueta: 'Más vendido',
    opciones: [
      {
        nombre: 'Tamaño',
        valores: [
          { etiqueta: '2 lb', imagenUrl: 'assets/store/whey-isolate.jpg' },
          { etiqueta: '5 lb', delta: 170000, imagenUrl: 'assets/store/whey-isolate-5lb.jpg' },
        ],
      },
      {
        nombre: 'Sabor',
        valores: [
          { etiqueta: 'Chocolate suizo', imagenUrl: 'assets/store/whey-isolate.jpg' },
          { etiqueta: 'Vainilla francesa', imagenUrl: 'assets/store/whey-vainilla.jpg' },
          { etiqueta: 'Fresa', imagenUrl: 'assets/store/whey-fresa.jpg' },
          { etiqueta: 'Cookies & cream', imagenUrl: 'assets/store/whey-cookies.jpg' },
        ],
      },
    ],
    destacados: ['27 g de proteína aislada por servicio', '6 g de BCAA naturales', 'Menos de 1 g de azúcar', 'Certificado libre de sustancias prohibidas'],
    modoUso: 'Mezcla 1 scoop (30 g) con 250 ml de agua o leche fría después de entrenar. En días de descanso, tómalo entre comidas.',
    especificaciones: [{ k: 'Servicios', v: '28 (2 lb) · 70 (5 lb)' }, { k: 'Tipo', v: 'Aislado de suero (WPI)' }, { k: 'Origen', v: 'Estados Unidos' }],
    rating: 4.9,
    resenas: 1284,
  },
  {
    id: 2,
    slug: 'creatina',
    nombre: 'Creatina Monohidratada',
    subtitulo: 'Micronizada · 100 % pura',
    descripcion:
      'Creatina monohidratada micronizada de grado farmacéutico. Más fuerza, más potencia y mejores repeticiones en tus series pesadas.',
    categoria: 'Suplementos',
    precio: 89900,
    stock: 64,
    icono: 'jar',
    etiqueta: 'Más vendido',
    opciones: [
      {
        nombre: 'Tamaño',
        valores: [
          { etiqueta: '300 g', imagenUrl: 'assets/store/creatina.jpg' },
          { etiqueta: '500 g', delta: 40000, imagenUrl: 'assets/store/creatina-500g.webp' },
          { etiqueta: '1 kg', delta: 110000, imagenUrl: 'assets/store/creatina-1kg.webp' },
        ],
      },
    ],
    destacados: ['5 g por servicio, sin sabor', 'Micronizada para disolverse fácil', 'Aumenta fuerza y potencia', 'Sin rellenos ni aditivos'],
    modoUso: 'Toma 5 g al día, todos los días, con agua o junto a tu batido. No necesita fase de carga.',
    especificaciones: [{ k: 'Servicios', v: '60 · 100 · 200' }, { k: 'Pureza', v: '99,9 %' }],
    rating: 4.9,
    resenas: 2031,
  },
  {
    id: 3,
    slug: 'pre-workout',
    nombre: 'Pre-Workout Ignite',
    subtitulo: 'Energía, foco y bombeo',
    descripcion:
      'Fórmula pre-entreno con cafeína de liberación sostenida, citrulina y beta-alanina. Entra al gimnasio con la cabeza clara y sal con récords.',
    categoria: 'Suplementos',
    precio: 119900,
    stock: 32,
    icono: 'tub',
    etiqueta: 'Nuevo',
    opciones: [
      {
        nombre: 'Sabor',
        valores: [
          { etiqueta: 'Frutos rojos', imagenUrl: 'assets/store/pre-workout.jpg' },
          { etiqueta: 'Mango maracuyá', imagenUrl: 'assets/store/pre-workout-mango.jpg' },
          { etiqueta: 'Limonada azul', imagenUrl: 'assets/store/pre-workout-azul.jpg' },
        ],
      },
    ],
    destacados: ['200 mg de cafeína por servicio', '6 g de L-citrulina', '3,2 g de beta-alanina', 'Sin bajón de energía'],
    modoUso: 'Mezcla 1 scoop con 300 ml de agua 20–30 minutos antes de entrenar. No exceder 1 servicio al día.',
    especificaciones: [{ k: 'Servicios', v: '30' }, { k: 'Cafeína', v: '200 mg' }],
    rating: 4.8,
    resenas: 642,
  },
  {
    id: 4,
    slug: 'bcaa',
    nombre: 'BCAA 2:1:1 Recovery',
    subtitulo: 'Aminoácidos + electrolitos',
    descripcion: 'Aminoácidos de cadena ramificada en proporción 2:1:1 con electrolitos para hidratarte y proteger tu músculo durante el entrenamiento.',
    categoria: 'Suplementos',
    precio: 99900,
    stock: 40,
    icono: 'jar',
    opciones: [
      {
        nombre: 'Sabor',
        valores: [
          { etiqueta: 'Sandía', imagenUrl: 'assets/store/bcaa-sandia.jpg' },
          { etiqueta: 'Uva', imagenUrl: 'assets/store/bcaa-uva.jpg' },
          { etiqueta: 'Limón', imagenUrl: 'assets/store/bcaa-limon.jpg' },
        ],
      },
    ],
    destacados: ['7 g de BCAA por servicio', 'Electrolitos añadidos', 'Cero azúcar', 'Ideal durante el entrenamiento'],
    modoUso: 'Mezcla 1 scoop en 500 ml de agua y bébelo durante tu sesión.',
    especificaciones: [{ k: 'Servicios', v: '40' }],
    rating: 4.7,
    resenas: 388,
  },
  {
    id: 5,
    slug: 'mass-gainer',
    nombre: 'Mass Gainer Titan',
    subtitulo: '1.250 kcal por servicio',
    descripcion: 'Ganador de masa con carbohidratos complejos y 50 g de proteína por servicio. Para quienes necesitan subir de peso de forma limpia.',
    categoria: 'Suplementos',
    precio: 189900,
    precioAntes: 219900,
    stock: 18,
    icono: 'pouch',
    etiqueta: 'Oferta',
    opciones: [
      {
        nombre: 'Tamaño',
        valores: [
          { etiqueta: '6 lb', imagenUrl: 'assets/store/mass-gainer.jpg' },
          { etiqueta: '12 lb', delta: 150000, imagenUrl: 'assets/store/mass-gainer-12lb.png' },
        ],
      },
      {
        nombre: 'Sabor',
        valores: [
          { etiqueta: 'Chocolate', imagenUrl: 'assets/store/mass-gainer.jpg' },
          { etiqueta: 'Vainilla', imagenUrl: 'assets/store/mass-gainer-vainilla.jpg' },
        ],
      },
    ],
    destacados: ['50 g de proteína por servicio', 'Carbohidratos de avena y arroz', 'Enzimas digestivas', 'Sin azúcares añadidos'],
    modoUso: 'Mezcla 2 scoops con 500 ml de leche entre comidas o después de entrenar.',
    especificaciones: [{ k: 'Servicios', v: '8 · 16' }],
    rating: 4.6,
    resenas: 215,
  },
  {
    id: 6,
    slug: 'barras-proteina',
    nombre: 'Barras de Proteína',
    subtitulo: 'Caja x12 · 20 g de proteína',
    descripcion: 'Snack alto en proteína con cobertura de chocolate. Perfecto para llevar en la maleta y no saltarte ninguna comida.',
    categoria: 'Suplementos',
    precio: 79900,
    stock: 120,
    icono: 'bar',
    opciones: [
      {
        nombre: 'Sabor',
        valores: [
          { etiqueta: 'Chocolate maní', imagenUrl: 'assets/store/barras-proteina.jpg' },
          { etiqueta: 'Cookies & cream', imagenUrl: 'assets/store/barras-cookies.jpg' },
          { etiqueta: 'Caramelo salado', imagenUrl: 'assets/store/barras-caramelo.jpg' },
        ],
      },
    ],
    destacados: ['20 g de proteína por barra', 'Solo 2 g de azúcar', 'Alta en fibra', 'Caja de 12 unidades'],
    modoUso: 'Consume 1 barra como snack entre comidas o después de entrenar.',
    especificaciones: [{ k: 'Unidades', v: '12' }, { k: 'Peso por barra', v: '60 g' }],
    rating: 4.8,
    resenas: 903,
  },
  {
    id: 7,
    slug: 'multivitaminico',
    nombre: 'Multivitamínico Daily Pro',
    subtitulo: '24 vitaminas y minerales',
    descripcion: 'Cubre tus micronutrientes diarios con una sola cápsula. Formulado para personas que entrenan duro.',
    categoria: 'Suplementos',
    precio: 69900,
    stock: 75,
    icono: 'pill',
    opciones: [
      {
        nombre: 'Tamaño',
        valores: [
          { etiqueta: '60 cápsulas', imagenUrl: 'assets/store/multivitaminico.jpg' },
          { etiqueta: '120 cápsulas', delta: 45000, imagenUrl: 'assets/store/multivitaminico-120.jpg' },
        ],
      },
    ],
    destacados: ['24 micronutrientes esenciales', 'Vitamina D3 + K2', 'Zinc y magnesio', '1 cápsula al día'],
    modoUso: 'Toma 1 cápsula al día con el desayuno.',
    especificaciones: [{ k: 'Presentación', v: 'Cápsulas vegetales' }],
    rating: 4.7,
    resenas: 344,
  },
  {
    id: 8,
    slug: 'electrolitos',
    nombre: 'Electrolitos Hydra',
    subtitulo: 'Tabletas efervescentes',
    descripcion: 'Hidratación rápida con sodio, potasio y magnesio. Perfecto para sesiones largas, running o días de calor.',
    categoria: 'Suplementos',
    precio: 59900,
    stock: 90,
    icono: 'tube',
    etiqueta: 'Nuevo',
    opciones: [
      {
        nombre: 'Sabor',
        valores: [
          { etiqueta: 'Naranja', imagenUrl: 'assets/store/electrolitos-naranja.jpg' },
          { etiqueta: 'Limón', imagenUrl: 'assets/store/electrolitos-limon.jpg' },
          { etiqueta: 'Frutos tropicales', imagenUrl: 'assets/store/electrolitos-tropical.jpg' },
        ],
      },
    ],
    destacados: ['Sodio, potasio y magnesio', 'Cero calorías', 'Efervescente, sabor suave', 'Tubo de 20 tabletas'],
    modoUso: 'Disuelve 1 tableta en 500 ml de agua durante o después del ejercicio.',
    especificaciones: [{ k: 'Tabletas', v: '20' }],
    rating: 4.6,
    resenas: 129,
  },

  // ------------------------------ FUERZA ------------------------------
  {
    id: 9,
    slug: 'mancuernas-ajustables',
    nombre: 'Mancuernas Ajustables',
    subtitulo: 'De 2 a 24 kg en un segundo',
    descripcion: 'Quince pares de mancuernas en uno. Gira el selector y cambia el peso al instante. Tu home gym, resuelto.',
    categoria: 'Fuerza',
    precio: 1290000,
    stock: 9,
    icono: 'dumbbell',
    etiqueta: 'Edición limitada',
    opciones: [
      {
        nombre: 'Peso',
        valores: [
          { etiqueta: 'Par 24 kg', imagenUrl: 'assets/store/mancuernas-ajustables.jpg' },
          { etiqueta: 'Par 32 kg', delta: 400000, imagenUrl: 'assets/store/mancuernas-32kg.png' },
        ],
      },
    ],
    destacados: ['15 pesos distintos por mancuerna', 'Selector de un solo giro', 'Base de almacenamiento incluida', 'Garantía de 2 años'],
    especificaciones: [{ k: 'Rango', v: '2–24 kg · 2–32 kg' }, { k: 'Material', v: 'Acero y polímero' }],
    rating: 4.9,
    resenas: 187,
  },
  {
    id: 10,
    slug: 'kettlebell',
    nombre: 'Kettlebell de Competición',
    subtitulo: 'Acero fundido · tamaño estándar',
    descripcion: 'Todas las pesas tienen el mismo tamaño, sin importar el peso. Técnica consistente para swings, snatches y cleans.',
    categoria: 'Fuerza',
    precio: 189900,
    stock: 26,
    icono: 'kettlebell',
    opciones: [
      {
        nombre: 'Peso',
        valores: [
          { etiqueta: '12 kg', imagenUrl: 'assets/store/kettlebell.jpg' },
          { etiqueta: '16 kg', delta: 40000, imagenUrl: 'assets/store/kettlebell-16kg.jpg' },
          { etiqueta: '20 kg', delta: 80000, imagenUrl: 'assets/store/kettlebell-20kg.jpg' },
          { etiqueta: '24 kg', delta: 120000, imagenUrl: 'assets/store/kettlebell-24kg.jpg' },
        ],
      },
    ],
    destacados: ['Tamaño estándar de competición', 'Agarre texturizado', 'Base plana y estable', 'Acero de una sola pieza'],
    especificaciones: [{ k: 'Material', v: 'Acero fundido' }],
    rating: 4.8,
    resenas: 256,
  },
  {
    id: 11,
    slug: 'cinturon',
    nombre: 'Cinturón de Levantamiento',
    subtitulo: 'Cuero genuino · 10 mm',
    descripcion: 'Soporte lumbar firme para tus sentadillas y peso muerto más pesados. Cuero que se adapta a tu cuerpo con el uso.',
    categoria: 'Fuerza',
    precio: 249900,
    stock: 22,
    icono: 'belt',
    opciones: [{ nombre: 'Talla', valores: [{ etiqueta: 'S' }, { etiqueta: 'M' }, { etiqueta: 'L' }, { etiqueta: 'XL' }] }],
    destacados: ['Cuero genuino de 10 mm', 'Hebilla de acero de un solo diente', 'Ancho uniforme de 10 cm', 'Aprobado para competencia'],
    especificaciones: [{ k: 'Grosor', v: '10 mm' }, { k: 'Ancho', v: '10 cm' }],
    rating: 4.9,
    resenas: 312,
  },
  {
    id: 12,
    slug: 'bandas-resistencia',
    nombre: 'Set de Bandas Pro',
    subtitulo: '5 niveles de resistencia en tela',
    descripcion: 'Bandas de tela antideslizantes para glúteos, piernas y movilidad. No se enrollan, no pellizcan y duran años.',
    categoria: 'Fuerza',
    precio: 129900,
    precioAntes: 149900,
    stock: 4,
    icono: 'band',
    etiqueta: 'Oferta',
    opciones: [],
    destacados: ['5 niveles: extra ligero a extra fuerte', 'Tela con silicona antideslizante', 'Bolsa de transporte incluida', 'Guía de ejercicios'],
    especificaciones: [{ k: 'Unidades', v: '5 bandas' }],
    rating: 4.7,
    resenas: 541,
  },
  {
    id: 13,
    slug: 'cuerda-velocidad',
    nombre: 'Cuerda de Velocidad Aero',
    subtitulo: 'Rodamientos de alta velocidad',
    descripcion: 'Mangos de aluminio y cable de acero recubierto. Diseñada para double-unders y cardio de alta intensidad.',
    categoria: 'Fuerza',
    precio: 79900,
    stock: 55,
    icono: 'rope',
    opciones: [{ nombre: 'Color', valores: [{ etiqueta: 'Negro', color: '#111114' }, { etiqueta: 'Naranja', color: '#ff4500' }] }],
    destacados: ['Rodamientos sellados', 'Cable ajustable', 'Mangos de aluminio', 'Cable de repuesto incluido'],
    especificaciones: [{ k: 'Longitud', v: 'Ajustable hasta 3 m' }],
    rating: 4.6,
    resenas: 198,
  },
  {
    id: 14,
    slug: 'foam-roller',
    nombre: 'Foam Roller Recovery',
    subtitulo: 'Liberación miofascial',
    descripcion: 'Superficie de alta densidad con relieve para liberar tensión muscular antes y después de entrenar.',
    categoria: 'Fuerza',
    precio: 99900,
    stock: 38,
    icono: 'roller',
    opciones: [{ nombre: 'Tamaño', valores: [{ etiqueta: '33 cm' }, { etiqueta: '45 cm', delta: 20000 }] }],
    destacados: ['Espuma EVA de alta densidad', 'Núcleo rígido que no se deforma', 'Soporta hasta 150 kg', 'Guía de movilidad'],
    especificaciones: [{ k: 'Diámetro', v: '14 cm' }],
    rating: 4.7,
    resenas: 233,
  },

  // ------------------------------ ROPA ------------------------------
  {
    id: 15,
    slug: 'camiseta',
    nombre: 'Camiseta Dry-Fit Performance',
    subtitulo: 'Tejido técnico de secado rápido',
    descripcion: 'Ligera, elástica y transpirable. El corte atlético acompaña cada movimiento sin pegarse a la piel.',
    categoria: 'Ropa',
    precio: 89900,
    stock: 140,
    icono: 'tshirt',
    etiqueta: 'Más vendido',
    opciones: [
      { nombre: 'Color', valores: COLORES_ROPA },
      { nombre: 'Talla', valores: TALLAS },
    ],
    destacados: ['Secado ultrarrápido', 'Costuras planas anti-roce', 'Tratamiento antiolor', 'Corte atlético'],
    especificaciones: [{ k: 'Composición', v: '88 % poliéster · 12 % elastano' }],
    rating: 4.8,
    resenas: 1102,
  },
  {
    id: 16,
    slug: 'hoodie',
    nombre: 'Hoodie Oversize THF',
    subtitulo: 'Algodón pesado 420 g',
    descripcion: 'Silueta oversize, capucha doble capa y felpa interior suave. Para llegar y salir del gym con estilo.',
    categoria: 'Ropa',
    precio: 189900,
    stock: 60,
    icono: 'hoodie',
    etiqueta: 'Nuevo',
    opciones: [
      { nombre: 'Color', valores: COLORES_ROPA },
      { nombre: 'Talla', valores: TALLAS },
    ],
    destacados: ['Algodón premium de 420 g', 'Corte oversize', 'Bolsillo canguro', 'Puños con rib'],
    especificaciones: [{ k: 'Composición', v: '80 % algodón · 20 % poliéster' }],
    rating: 4.9,
    resenas: 486,
  },
  {
    id: 17,
    slug: 'leggings',
    nombre: 'Leggings Sculpt',
    subtitulo: 'Tiro alto · compresión media',
    descripcion: 'Tejido opaco con compresión media que esculpe y sostiene. Pasan la prueba de la sentadilla.',
    categoria: 'Ropa',
    precio: 159900,
    stock: 70,
    icono: 'leggings',
    opciones: [
      { nombre: 'Color', valores: COLORES_ROPA.slice(0, 3) },
      { nombre: 'Talla', valores: TALLAS },
    ],
    destacados: ['100 % opacos (squat proof)', 'Cintura alta sin costuras', 'Bolsillo lateral para el celular', 'Compresión media'],
    especificaciones: [{ k: 'Composición', v: '75 % nylon · 25 % elastano' }],
    rating: 4.8,
    resenas: 734,
  },
  {
    id: 18,
    slug: 'shorts',
    nombre: 'Shorts Training 2 en 1',
    subtitulo: 'Con licra interior',
    descripcion: 'Short exterior ultraligero con licra interior de compresión. Libertad total para piernas, cardio y HIIT.',
    categoria: 'Ropa',
    precio: 119900,
    stock: 85,
    icono: 'shorts',
    opciones: [
      { nombre: 'Color', valores: COLORES_ROPA.slice(0, 3) },
      { nombre: 'Talla', valores: TALLAS },
    ],
    destacados: ['Licra interior de compresión', 'Bolsillo con cierre', 'Tejido de 4 vías', 'Detalles reflectivos'],
    especificaciones: [{ k: 'Largo', v: '7 pulgadas' }],
    rating: 4.7,
    resenas: 410,
  },
  {
    id: 19,
    slug: 'tenis',
    nombre: 'Tenis Training Apex',
    subtitulo: 'Estabilidad para levantar, ligereza para saltar',
    descripcion: 'Talón estable y plano para tus levantamientos y una mediasuela reactiva para el cardio. Un solo par para todo tu entrenamiento.',
    categoria: 'Ropa',
    precio: 459900,
    stock: 0,
    icono: 'shoe',
    opciones: [
      { nombre: 'Color', valores: [{ etiqueta: 'Negro / Naranja', color: '#111114' }, { etiqueta: 'Blanco hueso', color: '#ece8e1' }] },
      { nombre: 'Talla', valores: [{ etiqueta: '38' }, { etiqueta: '39' }, { etiqueta: '40' }, { etiqueta: '41' }, { etiqueta: '42' }, { etiqueta: '43' }, { etiqueta: '44' }] },
    ],
    destacados: ['Talón plano y estable', 'Mediasuela reactiva', 'Malla transpirable', 'Suela de caucho antideslizante'],
    especificaciones: [{ k: 'Drop', v: '4 mm' }, { k: 'Peso', v: '290 g (talla 42)' }],
    rating: 4.8,
    resenas: 267,
  },

  // ------------------------------ ACCESORIOS ------------------------------
  {
    id: 20,
    slug: 'shaker',
    nombre: 'Shaker Smart 700 ml',
    subtitulo: 'Mezcla perfecta, cero grumos',
    descripcion: 'Rejilla mezcladora integrada, tapa hermética y compartimento para tu dosis extra de proteína.',
    categoria: 'Accesorios',
    precio: 49900,
    stock: 200,
    icono: 'shaker',
    opciones: [{ nombre: 'Color', valores: [{ etiqueta: 'Negro', color: '#111114' }, { etiqueta: 'Naranja', color: '#ff4500' }, { etiqueta: 'Transparente', color: '#cfd3d8' }] }],
    destacados: ['Libre de BPA', 'Tapa a prueba de fugas', 'Compartimento para polvo', 'Apto para lavavajillas'],
    especificaciones: [{ k: 'Capacidad', v: '700 ml' }],
    rating: 4.7,
    resenas: 1520,
  },
  {
    id: 21,
    slug: 'duffel',
    nombre: 'Maletín Duffel Pro',
    subtitulo: '40 L · compartimento para tenis',
    descripcion: 'Material impermeable, compartimento ventilado para el calzado y bolsillo acolchado para tu portátil.',
    categoria: 'Accesorios',
    precio: 249900,
    stock: 30,
    icono: 'bag',
    opciones: [{ nombre: 'Color', valores: [{ etiqueta: 'Negro', color: '#111114' }, { etiqueta: 'Grafito', color: '#4a4a50' }] }],
    destacados: ['Capacidad de 40 litros', 'Compartimento ventilado para tenis', 'Base impermeable', 'Correa acolchada'],
    especificaciones: [{ k: 'Medidas', v: '55 × 28 × 28 cm' }],
    rating: 4.8,
    resenas: 302,
  },
  {
    id: 22,
    slug: 'guantes',
    nombre: 'Guantes Grip Pro',
    subtitulo: 'Agarre seguro, manos protegidas',
    descripcion: 'Palma acolchada con silicona y muñequera de soporte. Despídete de los callos.',
    categoria: 'Accesorios',
    precio: 79900,
    stock: 66,
    icono: 'glove',
    opciones: [{ nombre: 'Talla', valores: [{ etiqueta: 'S' }, { etiqueta: 'M' }, { etiqueta: 'L' }, { etiqueta: 'XL' }] }],
    destacados: ['Palma con silicona antideslizante', 'Muñequera ajustable', 'Tejido transpirable', 'Previene callos y ampollas'],
    especificaciones: [{ k: 'Material', v: 'Neopreno y microfibra' }],
    rating: 4.6,
    resenas: 455,
  },
  {
    id: 23,
    slug: 'straps',
    nombre: 'Straps de Levantamiento',
    subtitulo: 'Para tus jalones más pesados',
    descripcion: 'Correas de algodón reforzado con acolchado de neopreno para remos, peso muerto y dominadas pesadas.',
    categoria: 'Accesorios',
    precio: 49900,
    stock: 3,
    icono: 'straps',
    opciones: [],
    destacados: ['Algodón reforzado', 'Acolchado de neopreno', 'Longitud de 60 cm', 'Par incluido'],
    especificaciones: [{ k: 'Longitud', v: '60 cm' }],
    rating: 4.8,
    resenas: 289,
  },
  {
    id: 24,
    slug: 'botella-termica',
    nombre: 'Botella Térmica 1 L',
    subtitulo: '24 h frío · 12 h caliente',
    descripcion: 'Acero inoxidable de doble pared al vacío. Tu agua helada desde el calentamiento hasta el último set.',
    categoria: 'Accesorios',
    precio: 89900,
    stock: 80,
    icono: 'bottle',
    opciones: [{ nombre: 'Color', valores: [{ etiqueta: 'Negro mate', color: '#111114' }, { etiqueta: 'Naranja', color: '#ff4500' }, { etiqueta: 'Arena', color: '#d8cfc0' }] }],
    destacados: ['Doble pared al vacío', 'Acero inoxidable 18/8', 'Tapa con asa', 'Libre de BPA'],
    especificaciones: [{ k: 'Capacidad', v: '1 litro' }],
    rating: 4.9,
    resenas: 618,
  },

  // ------------------------------ COMBOS Y KITS ------------------------------
  {
    id: 25,
    slug: 'kit-volumen',
    nombre: 'Combo Masa Muscular Pro',
    subtitulo: '4 productos · Whey Isolate + Creatina + Mass Gainer + Shaker',
    descripcion: 'El paquete definitivo para ganar masa muscular limpia: proteína aislada, creatina micronizada, ganador de masa y shaker hermético con 20 % de descuento.',
    categoria: 'Kits',
    precio: 389900,
    precioAntes: 489600,
    stock: 20,
    icono: 'gift',
    etiqueta: 'Oferta',
    incluyeSlugs: ['whey-isolate', 'creatina', 'mass-gainer', 'shaker'],
    opciones: [{ nombre: 'Sabor', valores: [{ etiqueta: 'Chocolate suizo' }, { etiqueta: 'Vainilla francesa' }] }],
    destacados: ['Whey Isolate Pro 2 lb', 'Creatina Monohidratada 300 g', 'Mass Gainer Titan 6 lb', 'Shaker Smart 700 ml · Ahorras $99.700'],
    modoUso: 'Toma 1 scoop de Whey o 2 de Mass Gainer después de entrenar y 5 g de creatina todos los días.',
    especificaciones: [{ k: 'Incluye', v: '4 productos' }, { k: 'Descuento', v: '20 % OFF' }],
    rating: 4.9,
    resenas: 377,
  },
  {
    id: 26,
    slug: 'kit-cardio',
    nombre: 'Combo Cardio & Resistencia',
    subtitulo: '4 productos · Electrolitos + Cuerda Aero + Botella 1 L + Shorts',
    descripcion: 'Diseñado para sesiones de HIIT, running y cardio intenso. Hidratación mineral, cuerda de velocidad, termo de acero y shorts 2 en 1.',
    categoria: 'Kits',
    precio: 279900,
    precioAntes: 349600,
    stock: 18,
    icono: 'gift',
    etiqueta: 'Nuevo',
    incluyeSlugs: ['electrolitos', 'cuerda-velocidad', 'botella-termica', 'shorts'],
    opciones: [{ nombre: 'Talla', valores: TALLAS }],
    destacados: ['Electrolitos Hydra (20 tabletas)', 'Cuerda de Velocidad Aero', 'Botella Térmica 1 L', 'Shorts Training 2 en 1 · Ahorras $69.700'],
    modoUso: 'Disuelve 1 tableta de electrolitos en tu botella térmica de 1 L para mantener el rendimiento durante todo el circuito.',
    especificaciones: [{ k: 'Incluye', v: '4 productos' }, { k: 'Descuento', v: '20 % OFF' }],
    rating: 4.9,
    resenas: 214,
  },
  {
    id: 27,
    slug: 'kit-fuerza',
    nombre: 'Combo Fuerza Powerlifting',
    subtitulo: '4 productos · Cinturón Cuero + Straps + Guantes + Pre-Workout',
    descripcion: 'Equipamiento de carga pesada y energía explosiva para romper marcas en sentadilla, peso muerto y press.',
    categoria: 'Kits',
    precio: 399900,
    precioAntes: 499600,
    stock: 15,
    icono: 'gift',
    etiqueta: 'Oferta',
    incluyeSlugs: ['cinturon', 'straps', 'guantes', 'pre-workout'],
    opciones: [
      { nombre: 'Talla', valores: [{ etiqueta: 'S' }, { etiqueta: 'M' }, { etiqueta: 'L' }, { etiqueta: 'XL' }] },
      { nombre: 'Sabor', valores: [{ etiqueta: 'Frutos rojos' }, { etiqueta: 'Mango maracuyá' }] },
    ],
    destacados: ['Cinturón de Levantamiento 10 mm', 'Straps de Levantamiento', 'Guantes Grip Pro', 'Pre-Workout Ignite · Ahorras $99.700'],
    modoUso: 'Toma 1 scoop de Pre-Workout 25 minutos antes de tu sesión pesada y protege tus muñecas y zona lumbar.',
    especificaciones: [{ k: 'Incluye', v: '4 productos' }, { k: 'Descuento', v: '20 % OFF' }],
    rating: 4.9,
    resenas: 196,
  },
  {
    id: 28,
    slug: 'kit-home-gym',
    nombre: 'Combo Home Gym Total',
    subtitulo: '4 productos · Kettlebell + Bandas Pro + Cuerda + Foam Roller',
    descripcion: 'Arma tu espacio de entrenamiento completo en casa: fuerza funcional, resistencia en tela, cardio y recuperación muscular.',
    categoria: 'Kits',
    precio: 399900,
    precioAntes: 499600,
    stock: 14,
    icono: 'gift',
    etiqueta: 'Nuevo',
    incluyeSlugs: ['kettlebell', 'bandas-resistencia', 'cuerda-velocidad', 'foam-roller'],
    opciones: [{ nombre: 'Peso', valores: [{ etiqueta: '12 kg' }, { etiqueta: '16 kg', delta: 40000 }] }],
    destacados: ['Kettlebell de Competición', 'Set de 5 Bandas Pro', 'Cuerda de Velocidad Aero', 'Foam Roller Recovery · Ahorras $99.700'],
    especificaciones: [{ k: 'Incluye', v: '4 productos' }, { k: 'Descuento', v: '20 % OFF' }],
    rating: 4.8,
    resenas: 142,
  },
  {
    id: 29,
    slug: 'kit-atleta',
    nombre: 'Combo Atleta Urbano',
    subtitulo: '3 productos · Camiseta Dry-Fit + Maletín Duffel 40 L + Botella 1 L',
    descripcion: 'Todo lo que necesitas para ir de la oficina al gimnasio con estilo limpio, compartimento para tenis e hidratación fría 24 horas.',
    categoria: 'Kits',
    precio: 349900,
    precioAntes: 429700,
    stock: 22,
    icono: 'gift',
    etiqueta: 'Más vendido',
    incluyeSlugs: ['camiseta', 'duffel', 'botella-termica'],
    opciones: [
      { nombre: 'Color', valores: COLORES_ROPA.slice(0, 3) },
      { nombre: 'Talla', valores: TALLAS },
    ],
    destacados: ['Camiseta Dry-Fit Performance', 'Maletín Duffel Pro 40 L', 'Botella Térmica 1 L', 'Ahorras $79.800'],
    especificaciones: [{ k: 'Incluye', v: '3 productos' }, { k: 'Descuento', v: '19 % OFF' }],
    rating: 4.9,
    resenas: 289,
  },
];

/** Trazos SVG (viewBox 0 0 24 24) usados como render de estudio de respaldo. */
export const ICONOS_TIENDA: Record<string, string[]> = {
  tub: ['M7 8h10v11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z', 'M6 4.5h12V8H6z', 'M7 12h10'],
  jar: ['M8 7h8v13a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z', 'M9 3.5h6V7H9z', 'M8 12.5h8'],
  pouch: ['M6 6h12l-1 14a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z', 'M6 9h12', 'M10 3.5h4'],
  bar: ['M3 9h18v6H3z', 'M7 9v6', 'M17 9v6'],
  pill: ['M10.5 3.5a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7z', 'M7 7l7 7'],
  tube: ['M9 3h6v18H9z', 'M9 7h6', 'M9 17h6'],
  dumbbell: ['M6.5 7v10', 'M17.5 7v10', 'M3.5 9.5v5', 'M20.5 9.5v5', 'M6.5 12h11'],
  kettlebell: ['M9 8.5a3 3 0 0 1 6 0', 'M8 8.5h8', 'M6 15a6 6 0 1 0 12 0a6 6 0 0 0-12 0'],
  belt: ['M2 10h20v4H2z', 'M10 8.5h4v7h-4z'],
  band: ['M12 4.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 0 0 0-15', 'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8'],
  rope: ['M5 3.5v5', 'M19 3.5v5', 'M5 8.5c0 9 14 9 14 0'],
  roller: ['M5 8h14v8H5z', 'M9 8v8', 'M12 8v8', 'M15 8v8'],
  glove: ['M8 21v-8L6 10V6a1 1 0 0 1 2 0v4', 'M8 9V4a1 1 0 0 1 2 0v5', 'M10 9V3.5a1 1 0 0 1 2 0V9', 'M12 9V4.5a1 1 0 0 1 2 0V11l2-2a1 1 0 0 1 1.5 1.3L15 15v6'],
  straps: ['M4 5h16', 'M5 5v14h4V10', 'M19 5v14h-4V10'],
  tshirt: ['M8.5 3.5 3 6.5l2 4 3-1.2V20.5h8V9.3l3 1.2 2-4-5.5-3a3.5 3.5 0 0 1-7 0z'],
  hoodie: ['M8 4.5a4 4 0 0 1 8 0l5 2.8-2 4-3-1.2v10.4H8V10.1l-3 1.2-2-4z', 'M10 4.5v3.5l2 2 2-2V4.5', 'M9.5 16h5'],
  leggings: ['M7 3.5h10l1 17h-4.2L12 10.5l-1.8 10H6z', 'M7 6.5h10'],
  shorts: ['M5 5h14l1 11h-6.5L12 11l-1.5 5H4z', 'M5 8h14'],
  shoe: ['M2.5 17h19v2.5h-19z', 'M3 17l1.2-7 4.8 1 3 3 6 1a3 3 0 0 1 3 2'],
  shaker: ['M8 8h8l-1 13H9z', 'M9 3.5h6V8H9z', 'M8.5 12h7'],
  bag: ['M3 9h18v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z', 'M8 9V6.5a4 4 0 0 1 8 0V9', 'M3 13h18'],
  bottle: ['M9 7h6v14H9z', 'M10 3h4v4h-4z', 'M9 11h6'],
  gift: ['M3 9h18v4H3z', 'M5 13h14v8H5z', 'M12 9v12', 'M12 9c-1.5-3.5-6-4-6-1.2S10.5 9 12 9c1.5 0 6 .6 6-1.2S13.5 5.5 12 9'],
  grid: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'],
  tag: ['M3 12V3h9l9 9-9 9z', 'M7.5 7.5h.01'],
};
