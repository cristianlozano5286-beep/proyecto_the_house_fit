-- =====================================================================
-- 08_tienda_catalogo.sql
-- Extiende la tabla productos para almacenar el catalogo completo de
-- The House Store (29 productos y combos con variantes y descuentos).
-- =====================================================================

BEGIN;

DROP VIEW IF EXISTS crud_productos;

ALTER TABLE productos
    ALTER COLUMN imagen TYPE TEXT,
    DROP CONSTRAINT IF EXISTS productos_categoria_check;

ALTER TABLE productos
    ADD CONSTRAINT productos_categoria_check
    CHECK (categoria IN (
        'Suplemento', 'Implemento', 'Ropa deportiva',
        'Suplementos', 'Fuerza', 'Ropa', 'Accesorios', 'Kits'
    ));

ALTER TABLE productos
    ADD COLUMN IF NOT EXISTS slug VARCHAR(80),
    ADD COLUMN IF NOT EXISTS subtitulo VARCHAR(200) NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS precio_antes NUMERIC(12,2),
    ADD COLUMN IF NOT EXISTS etiqueta VARCHAR(30) NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS icono VARCHAR(30) NOT NULL DEFAULT 'tub',
    ADD COLUMN IF NOT EXISTS imagen_url TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS incluye_slugs TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS opciones JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS destacados TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS especificaciones JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS rating NUMERIC(3,2) NOT NULL DEFAULT 4.80,
    ADD COLUMN IF NOT EXISTS resenas INT NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX IF NOT EXISTS idx_productos_slug ON productos(slug) WHERE slug IS NOT NULL;

CREATE OR REPLACE VIEW crud_productos AS SELECT * FROM productos;

-- Insertar el catalogo completo de 29 articulos de forma idempotente (sin borrar productos existentes)

INSERT INTO productos (
    slug, nombre, subtitulo, descripcion, categoria, precio, precio_antes, stock,
    icono, etiqueta, imagen, imagen_url, incluye_slugs, opciones, destacados,
    guia_nutricional, especificaciones, rating, resenas
) VALUES
('whey-isolate', 'Whey Isolate Pro', 'Proteína aislada de suero · 27 g por servicio',
 'Proteína de suero aislada por microfiltración, ultra baja en lactosa y grasa. Se disuelve en segundos y acelera tu recuperación después de cada sesión.',
 'Suplementos', 159900, NULL, 48, 'tub', 'Más vendido', 'assets/store/whey-isolate.jpg', '', '{}',
 '[{"nombre":"Tamaño","valores":[{"etiqueta":"2 lb"},{"etiqueta":"5 lb","delta":170000}]},{"nombre":"Sabor","valores":[{"etiqueta":"Chocolate suizo"},{"etiqueta":"Vainilla francesa"},{"etiqueta":"Fresa"},{"etiqueta":"Cookies & cream"}]}]'::jsonb,
 ARRAY['27 g de proteína aislada por servicio','6 g de BCAA naturales','Menos de 1 g de azúcar','Certificado libre de sustancias prohibidas'],
 'Mezcla 1 scoop (30 g) con 250 ml de agua o leche fría después de entrenar. En días de descanso, tómalo entre comidas.',
 '[{"k":"Servicios","v":"28 (2 lb) · 70 (5 lb)"},{"k":"Tipo","v":"Aislado de suero (WPI)"},{"k":"Origen","v":"Estados Unidos"}]'::jsonb,
 4.90, 1284),

('creatina', 'Creatina Monohidratada', 'Micronizada · 100 % pura',
 'Creatina monohidratada micronizada de grado farmacéutico. Más fuerza, más potencia y mejores repeticiones en tus series pesadas.',
 'Suplementos', 89900, NULL, 64, 'jar', 'Más vendido', 'assets/store/creatina.jpg', '', '{}',
 '[{"nombre":"Tamaño","valores":[{"etiqueta":"300 g"},{"etiqueta":"500 g","delta":40000},{"etiqueta":"1 kg","delta":110000}]}]'::jsonb,
 ARRAY['5 g por servicio, sin sabor','Micronizada para disolverse fácil','Aumenta fuerza y potencia','Sin rellenos ni aditivos'],
 'Toma 5 g al día, todos los días, con agua o junto a tu batido. No necesita fase de carga.',
 '[{"k":"Servicios","v":"60 · 100 · 200"},{"k":"Pureza","v":"99,9 %"}]'::jsonb,
 4.90, 2031),

('pre-workout', 'Pre-Workout Ignite', 'Energía, foco y bombeo',
 'Fórmula pre-entreno con cafeína de liberación sostenida, citrulina y beta-alanina. Entra al gimnasio con la cabeza clara y sal con récords.',
 'Suplementos', 119900, NULL, 32, 'tub', 'Nuevo', 'assets/store/pre-workout.jpg', '', '{}',
 '[{"nombre":"Sabor","valores":[{"etiqueta":"Frutos rojos"},{"etiqueta":"Mango maracuyá"},{"etiqueta":"Limonada azul"}]}]'::jsonb,
 ARRAY['200 mg de cafeína por servicio','6 g de L-citrulina','3,2 g de beta-alanina','Sin bajón de energía'],
 'Mezcla 1 scoop con 300 ml de agua 20–30 minutos antes de entrenar. No exceder 1 servicio al día.',
 '[{"k":"Servicios","v":"30"},{"k":"Cafeína","v":"200 mg"}]'::jsonb,
 4.80, 642),

('bcaa', 'BCAA 2:1:1 Recovery', 'Aminoácidos + electrolitos',
 'Aminoácidos de cadena ramificada en proporción 2:1:1 con electrolitos para hidratarte y proteger tu músculo durante el entrenamiento.',
 'Suplementos', 99900, NULL, 40, 'jar', '', 'assets/store/bcaa.jpg', '', '{}',
 '[{"nombre":"Sabor","valores":[{"etiqueta":"Sandía"},{"etiqueta":"Uva"},{"etiqueta":"Limón"}]}]'::jsonb,
 ARRAY['7 g de BCAA por servicio','Electrolitos añadidos','Cero azúcar','Ideal durante el entrenamiento'],
 'Mezcla 1 scoop en 500 ml de agua y bébelo durante tu sesión.',
 '[{"k":"Servicios","v":"40"}]'::jsonb,
 4.70, 388),

('mass-gainer', 'Mass Gainer Titan', '1.250 kcal por servicio',
 'Ganador de masa con carbohidratos complejos y 50 g de proteína por servicio. Para quienes necesitan subir de peso de forma limpia.',
 'Suplementos', 189900, 219900, 18, 'pouch', 'Oferta', 'assets/store/mass-gainer.jpg', '', '{}',
 '[{"nombre":"Tamaño","valores":[{"etiqueta":"6 lb"},{"etiqueta":"12 lb","delta":150000}]},{"nombre":"Sabor","valores":[{"etiqueta":"Chocolate"},{"etiqueta":"Vainilla"}]}]'::jsonb,
 ARRAY['50 g de proteína por servicio','Carbohidratos de avena y arroz','Enzimas digestivas','Sin azúcares añadidos'],
 'Mezcla 2 scoops con 500 ml de leche entre comidas o después de entrenar.',
 '[{"k":"Servicios","v":"8 · 16"}]'::jsonb,
 4.60, 215),

('barras-proteina', 'Barras de Proteína', 'Caja x12 · 20 g de proteína',
 'Snack alto en proteína con cobertura de chocolate. Perfecto para llevar en la maleta y no saltarte ninguna comida.',
 'Suplementos', 79900, NULL, 120, 'bar', '', 'assets/store/barras-proteina.jpg', '', '{}',
 '[{"nombre":"Sabor","valores":[{"etiqueta":"Chocolate maní"},{"etiqueta":"Cookies & cream"},{"etiqueta":"Caramelo salado"}]}]'::jsonb,
 ARRAY['20 g de proteína por barra','Solo 2 g de azúcar','Alta en fibra','Caja de 12 unidades'],
 'Consume 1 barra como snack entre comidas o después de entrenar.',
 '[{"k":"Unidades","v":"12"},{"k":"Peso por barra","v":"60 g"}]'::jsonb,
 4.80, 903),

('multivitaminico', 'Multivitamínico Daily Pro', '24 vitaminas y minerales',
 'Cubre tus micronutrientes diarios con una sola cápsula. Formulado para personas que entrenan duro.',
 'Suplementos', 69900, NULL, 75, 'pill', '', 'assets/store/multivitaminico.jpg', '', '{}',
 '[{"nombre":"Tamaño","valores":[{"etiqueta":"60 cápsulas"},{"etiqueta":"120 cápsulas","delta":45000}]}]'::jsonb,
 ARRAY['24 micronutrientes esenciales','Vitamina D3 + K2','Zinc y magnesio','1 cápsula al día'],
 'Toma 1 cápsula al día con el desayuno.',
 '[{"k":"Presentación","v":"Cápsulas vegetales"}]'::jsonb,
 4.70, 344),

('electrolitos', 'Electrolitos Hydra', 'Tabletas efervescentes',
 'Hidratación rápida con sodio, potasio y magnesio. Perfecto para sesiones largas, running o días de calor.',
 'Suplementos', 59900, NULL, 90, 'tube', 'Nuevo', 'assets/store/electrolitos.jpg', '', '{}',
 '[{"nombre":"Sabor","valores":[{"etiqueta":"Naranja"},{"etiqueta":"Limón"},{"etiqueta":"Frutos tropicales"}]}]'::jsonb,
 ARRAY['Sodio, potasio y magnesio','Cero calorías','Efervescente, sabor suave','Tubo de 20 tabletas'],
 'Disuelve 1 tableta en 500 ml de agua durante o después del ejercicio.',
 '[{"k":"Tabletas","v":"20"}]'::jsonb,
 4.60, 129),

('mancuernas-ajustables', 'Mancuernas Ajustables', 'De 2 a 24 kg en un segundo',
 'Quince pares de mancuernas en uno. Gira el selector y cambia el peso al instante. Tu home gym, resuelto.',
 'Fuerza', 1290000, NULL, 9, 'dumbbell', 'Edición limitada', 'assets/store/mancuernas-ajustables.jpg', '', '{}',
 '[{"nombre":"Peso","valores":[{"etiqueta":"Par 24 kg"},{"etiqueta":"Par 32 kg","delta":400000}]}]'::jsonb,
 ARRAY['15 pesos distintos por mancuerna','Selector de un solo giro','Base de almacenamiento incluida','Garantía de 2 años'],
 '',
 '[{"k":"Rango","v":"2–24 kg · 2–32 kg"},{"k":"Material","v":"Acero y polímero"}]'::jsonb,
 4.90, 187),

('kettlebell', 'Kettlebell de Competición', 'Acero fundido · tamaño estándar',
 'Todas las pesas tienen el mismo tamaño, sin importar el peso. Técnica consistente para swings, snatches y cleans.',
 'Fuerza', 189900, NULL, 26, 'kettlebell', '', 'assets/store/kettlebell.jpg', '', '{}',
 '[{"nombre":"Peso","valores":[{"etiqueta":"12 kg"},{"etiqueta":"16 kg","delta":40000},{"etiqueta":"20 kg","delta":80000},{"etiqueta":"24 kg","delta":120000}]}]'::jsonb,
 ARRAY['Tamaño estándar de competición','Agarre texturizado','Base plana y estable','Acero de una sola pieza'],
 '',
 '[{"k":"Material","v":"Acero fundido"}]'::jsonb,
 4.80, 256),

('cinturon', 'Cinturón de Levantamiento', 'Cuero genuino · 10 mm',
 'Soporte lumbar firme para tus sentadillas y peso muerto más pesados. Cuero que se adapta a tu cuerpo con el uso.',
 'Fuerza', 249900, NULL, 22, 'belt', '', 'assets/store/cinturon.jpg', '', '{}',
 '[{"nombre":"Talla","valores":[{"etiqueta":"S"},{"etiqueta":"M"},{"etiqueta":"L"},{"etiqueta":"XL"}]}]'::jsonb,
 ARRAY['Cuero genuino de 10 mm','Hebilla de acero de un solo diente','Ancho uniforme de 10 cm','Aprobado para competencia'],
 '',
 '[{"k":"Grosor","v":"10 mm"},{"k":"Ancho","v":"10 cm"}]'::jsonb,
 4.90, 312),

('bandas-resistencia', 'Set de Bandas Pro', '5 niveles de resistencia en tela',
 'Bandas de tela antideslizantes para glúteos, piernas y movilidad. No se enrollan, no pellizcan y duran años.',
 'Fuerza', 129900, 149900, 4, 'band', 'Oferta', 'assets/store/bandas-resistencia.jpg', '', '{}',
 '[]'::jsonb,
 ARRAY['5 niveles: extra ligero a extra fuerte','Tela con silicona antideslizante','Bolsa de transporte incluida','Guía de ejercicios'],
 '',
 '[{"k":"Unidades","v":"5 bandas"}]'::jsonb,
 4.70, 541),

('cuerda-velocidad', 'Cuerda de Velocidad Aero', 'Rodamientos de alta velocidad',
 'Mangos de aluminio y cable de acero recubierto. Diseñada para double-unders y cardio de alta intensidad.',
 'Fuerza', 79900, NULL, 55, 'rope', '', 'assets/store/cuerda-velocidad.jpg', '', '{}',
 '[{"nombre":"Color","valores":[{"etiqueta":"Negro","color":"#111114"},{"etiqueta":"Naranja","color":"#ff4500"}]}]'::jsonb,
 ARRAY['Rodamientos sellados','Cable ajustable','Mangos de aluminio','Cable de repuesto incluido'],
 '',
 '[{"k":"Longitud","v":"Ajustable hasta 3 m"}]'::jsonb,
 4.60, 198),

('foam-roller', 'Foam Roller Recovery', 'Liberación miofascial',
 'Superficie de alta densidad con relieve para liberar tensión muscular antes y después de entrenar.',
 'Fuerza', 99900, NULL, 38, 'roller', '', 'assets/store/foam-roller.jpg', '', '{}',
 '[{"nombre":"Tamaño","valores":[{"etiqueta":"33 cm"},{"etiqueta":"45 cm","delta":20000}]}]'::jsonb,
 ARRAY['Espuma EVA de alta densidad','Núcleo rígido que no se deforma','Soporta hasta 150 kg','Guía de movilidad'],
 '',
 '[{"k":"Diámetro","v":"14 cm"}]'::jsonb,
 4.70, 233),

('camiseta', 'Camiseta Dry-Fit Performance', 'Tejido técnico de secado rápido',
 'Ligera, elástica y transpirable. El corte atlético acompaña cada movimiento sin pegarse a la piel.',
 'Ropa', 89900, NULL, 140, 'tshirt', 'Más vendido', 'assets/store/camiseta.jpg', '', '{}',
 '[{"nombre":"Color","valores":[{"etiqueta":"Negro medianoche","color":"#111114"},{"etiqueta":"Grafito","color":"#4a4a50"},{"etiqueta":"Naranja ignición","color":"#ff4500"},{"etiqueta":"Arena","color":"#d8cfc0"}]},{"nombre":"Talla","valores":[{"etiqueta":"XS"},{"etiqueta":"S"},{"etiqueta":"M"},{"etiqueta":"L"},{"etiqueta":"XL"}]}]'::jsonb,
 ARRAY['Secado ultrarrápido','Costuras planas anti-roce','Tratamiento antiolor','Corte atlético'],
 '',
 '[{"k":"Composición","v":"88 % poliéster · 12 % elastano"}]'::jsonb,
 4.80, 1102),

('hoodie', 'Hoodie Oversize THF', 'Algodón pesado 420 g',
 'Silueta oversize, capucha doble capa y felpa interior suave. Para llegar y salir del gym con estilo.',
 'Ropa', 189900, NULL, 60, 'hoodie', 'Nuevo', 'assets/store/hoodie.jpg', '', '{}',
 '[{"nombre":"Color","valores":[{"etiqueta":"Negro medianoche","color":"#111114"},{"etiqueta":"Grafito","color":"#4a4a50"},{"etiqueta":"Naranja ignición","color":"#ff4500"},{"etiqueta":"Arena","color":"#d8cfc0"}]},{"nombre":"Talla","valores":[{"etiqueta":"XS"},{"etiqueta":"S"},{"etiqueta":"M"},{"etiqueta":"L"},{"etiqueta":"XL"}]}]'::jsonb,
 ARRAY['Algodón premium de 420 g','Corte oversize','Bolsillo canguro','Puños con rib'],
 '',
 '[{"k":"Composición","v":"80 % algodón · 20 % poliéster"}]'::jsonb,
 4.90, 486),

('leggings', 'Leggings Sculpt', 'Tiro alto · compresión media',
 'Tejido opaco con compresión media que esculpe y sostiene. Pasan la prueba de la sentadilla.',
 'Ropa', 159900, NULL, 70, 'leggings', '', 'assets/store/leggings.jpg', '', '{}',
 '[{"nombre":"Color","valores":[{"etiqueta":"Negro medianoche","color":"#111114"},{"etiqueta":"Grafito","color":"#4a4a50"},{"etiqueta":"Naranja ignición","color":"#ff4500"}]},{"nombre":"Talla","valores":[{"etiqueta":"XS"},{"etiqueta":"S"},{"etiqueta":"M"},{"etiqueta":"L"},{"etiqueta":"XL"}]}]'::jsonb,
 ARRAY['100 % opacos (squat proof)','Cintura alta sin costuras','Bolsillo lateral para el celular','Compresión media'],
 '',
 '[{"k":"Composición","v":"75 % nylon · 25 % elastano"}]'::jsonb,
 4.80, 734),

('shorts', 'Shorts Training 2 en 1', 'Con licra interior',
 'Short exterior ultraligero con licra interior de compresión. Libertad total para piernas, cardio y HIIT.',
 'Ropa', 119900, NULL, 85, 'shorts', '', 'assets/store/shorts.jpg', '', '{}',
 '[{"nombre":"Color","valores":[{"etiqueta":"Negro medianoche","color":"#111114"},{"etiqueta":"Grafito","color":"#4a4a50"},{"etiqueta":"Naranja ignición","color":"#ff4500"}]},{"nombre":"Talla","valores":[{"etiqueta":"XS"},{"etiqueta":"S"},{"etiqueta":"M"},{"etiqueta":"L"},{"etiqueta":"XL"}]}]'::jsonb,
 ARRAY['Licra interior de compresión','Bolsillo con cierre','Tejido de 4 vías','Detalles reflectivos'],
 '',
 '[{"k":"Largo","v":"7 pulgadas"}]'::jsonb,
 4.70, 410),

('tenis', 'Tenis Training Apex', 'Estabilidad para levantar, ligereza para saltar',
 'Talón estable y plano para tus levantamientos y una mediasuela reactiva para el cardio. Un solo par para todo tu entrenamiento.',
 'Ropa', 459900, NULL, 0, 'shoe', '', 'assets/store/tenis.jpg', '', '{}',
 '[{"nombre":"Color","valores":[{"etiqueta":"Negro / Naranja","color":"#111114"},{"etiqueta":"Blanco hueso","color":"#ece8e1"}]},{"nombre":"Talla","valores":[{"etiqueta":"38"},{"etiqueta":"39"},{"etiqueta":"40"},{"etiqueta":"41"},{"etiqueta":"42"},{"etiqueta":"43"},{"etiqueta":"44"}]}]'::jsonb,
 ARRAY['Talón plano y estable','Mediasuela reactiva','Malla transpirable','Suela de caucho antideslizante'],
 '',
 '[{"k":"Drop","v":"4 mm"},{"k":"Peso","v":"290 g (talla 42)"}]'::jsonb,
 4.80, 267),

('shaker', 'Shaker Smart 700 ml', 'Mezcla perfecta, cero grumos',
 'Rejilla mezcladora integrada, tapa hermética y compartimento para tu dosis extra de proteína.',
 'Accesorios', 49900, NULL, 200, 'shaker', '', 'assets/store/shaker.jpg', '', '{}',
 '[{"nombre":"Color","valores":[{"etiqueta":"Negro","color":"#111114"},{"etiqueta":"Naranja","color":"#ff4500"},{"etiqueta":"Transparente","color":"#cfd3d8"}]}]'::jsonb,
 ARRAY['Libre de BPA','Tapa a prueba de fugas','Compartimento para polvo','Apto para lavavajillas'],
 '',
 '[{"k":"Capacidad","v":"700 ml"}]'::jsonb,
 4.70, 1520),

('duffel', 'Maletín Duffel Pro', '40 L · compartimento para tenis',
 'Material impermeable, compartimento ventilado para el calzado y bolsillo acolchado para tu portátil.',
 'Accesorios', 249900, NULL, 30, 'bag', '', 'assets/store/duffel.jpg', '', '{}',
 '[{"nombre":"Color","valores":[{"etiqueta":"Negro","color":"#111114"},{"etiqueta":"Grafito","color":"#4a4a50"}]}]'::jsonb,
 ARRAY['Capacidad de 40 litros','Compartimento ventilado para tenis','Base impermeable','Correa acolchada'],
 '',
 '[{"k":"Medidas","v":"55 × 28 × 28 cm"}]'::jsonb,
 4.80, 302),

('guantes', 'Guantes Grip Pro', 'Agarre seguro, manos protegidas',
 'Palma acolchada con silicona y muñequera de soporte. Despídete de los callos.',
 'Accesorios', 79900, NULL, 66, 'glove', '', 'assets/store/guantes.jpg', '', '{}',
 '[{"nombre":"Talla","valores":[{"etiqueta":"S"},{"etiqueta":"M"},{"etiqueta":"L"},{"etiqueta":"XL"}]}]'::jsonb,
 ARRAY['Palma con silicona antideslizante','Muñequera ajustable','Tejido transpirable','Previene callos y ampollas'],
 '',
 '[{"k":"Material","v":"Neopreno y microfibra"}]'::jsonb,
 4.60, 455),

('straps', 'Straps de Levantamiento', 'Para tus jalones más pesados',
 'Correas de algodón reforzado con acolchado de neopreno para remos, peso muerto y dominadas pesadas.',
 'Accesorios', 49900, NULL, 3, 'straps', '', 'assets/store/straps.jpg', '', '{}',
 '[]'::jsonb,
 ARRAY['Algodón reforzado','Acolchado de neopreno','Longitud de 60 cm','Par incluido'],
 '',
 '[{"k":"Longitud","v":"60 cm"}]'::jsonb,
 4.80, 289),

('botella-termica', 'Botella Térmica 1 L', '24 h frío · 12 h caliente',
 'Acero inoxidable de doble pared al vacío. Tu agua helada desde el calentamiento hasta el último set.',
 'Accesorios', 89900, NULL, 80, 'bottle', '', 'assets/store/botella-termica.jpg', '', '{}',
 '[{"nombre":"Color","valores":[{"etiqueta":"Negro mate","color":"#111114"},{"etiqueta":"Naranja","color":"#ff4500"},{"etiqueta":"Arena","color":"#d8cfc0"}]}]'::jsonb,
 ARRAY['Doble pared al vacío','Acero inoxidable 18/8','Tapa con asa','Libre de BPA'],
 '',
 '[{"k":"Capacidad","v":"1 litro"}]'::jsonb,
 4.90, 618),

('kit-volumen', 'Combo Masa Muscular Pro', '4 productos · Whey Isolate + Creatina + Mass Gainer + Shaker',
 'El paquete definitivo para ganar masa muscular limpia: proteína aislada, creatina micronizada, ganador de masa y shaker hermético con 20 % de descuento.',
 'Kits', 389900, 489600, 20, 'gift', 'Oferta', 'assets/store/kit-volumen.jpg', '',
 ARRAY['whey-isolate','creatina','mass-gainer','shaker'],
 '[{"nombre":"Sabor","valores":[{"etiqueta":"Chocolate suizo"},{"etiqueta":"Vainilla francesa"}]}]'::jsonb,
 ARRAY['Whey Isolate Pro 2 lb','Creatina Monohidratada 300 g','Mass Gainer Titan 6 lb','Shaker Smart 700 ml · Ahorras $99.700'],
 'Toma 1 scoop de Whey o 2 de Mass Gainer después de entrenar y 5 g de creatina todos los días.',
 '[{"k":"Incluye","v":"4 productos"},{"k":"Descuento","v":"20 % OFF"}]'::jsonb,
 4.90, 377),

('kit-cardio', 'Combo Cardio & Resistencia', '4 productos · Electrolitos + Cuerda Aero + Botella 1 L + Shorts',
 'Diseñado para sesiones de HIIT, running y cardio intenso. Hidratación mineral, cuerda de velocidad, termo de acero y shorts 2 en 1.',
 'Kits', 279900, 349600, 18, 'gift', 'Nuevo', 'assets/store/electrolitos.jpg', '',
 ARRAY['electrolitos','cuerda-velocidad','botella-termica','shorts'],
 '[{"nombre":"Talla","valores":[{"etiqueta":"XS"},{"etiqueta":"S"},{"etiqueta":"M"},{"etiqueta":"L"},{"etiqueta":"XL"}]}]'::jsonb,
 ARRAY['Electrolitos Hydra (20 tabletas)','Cuerda de Velocidad Aero','Botella Térmica 1 L','Shorts Training 2 en 1 · Ahorras $69.700'],
 'Disuelve 1 tableta de electrolitos en tu botella térmica de 1 L para mantener el rendimiento durante todo el circuito.',
 '[{"k":"Incluye","v":"4 productos"},{"k":"Descuento","v":"20 % OFF"}]'::jsonb,
 4.90, 214),

('kit-fuerza', 'Combo Fuerza Powerlifting', '4 productos · Cinturón Cuero + Straps + Guantes + Pre-Workout',
 'Equipamiento de carga pesada y energía explosiva para romper marcas en sentadilla, peso muerto y press.',
 'Kits', 399900, 499600, 15, 'gift', 'Oferta', 'assets/store/cinturon.jpg', '',
 ARRAY['cinturon','straps','guantes','pre-workout'],
 '[{"nombre":"Talla","valores":[{"etiqueta":"S"},{"etiqueta":"M"},{"etiqueta":"L"},{"etiqueta":"XL"}]},{"nombre":"Sabor","valores":[{"etiqueta":"Frutos rojos"},{"etiqueta":"Mango maracuyá"}]}]'::jsonb,
 ARRAY['Cinturón de Levantamiento 10 mm','Straps de Levantamiento','Guantes Grip Pro','Pre-Workout Ignite · Ahorras $99.700'],
 'Toma 1 scoop de Pre-Workout 25 minutos antes de tu sesión pesada y protege tus muñecas y zona lumbar.',
 '[{"k":"Incluye","v":"4 productos"},{"k":"Descuento","v":"20 % OFF"}]'::jsonb,
 4.90, 196),

('kit-home-gym', 'Combo Home Gym Total', '4 productos · Kettlebell + Bandas Pro + Cuerda + Foam Roller',
 'Arma tu espacio de entrenamiento completo en casa: fuerza funcional, resistencia en tela, cardio y recuperación muscular.',
 'Kits', 399900, 499600, 14, 'gift', 'Nuevo', 'assets/store/kit-home-gym.jpg', '',
 ARRAY['kettlebell','bandas-resistencia','cuerda-velocidad','foam-roller'],
 '[{"nombre":"Peso","valores":[{"etiqueta":"12 kg"},{"etiqueta":"16 kg","delta":40000}]}]'::jsonb,
 ARRAY['Kettlebell de Competición','Set de 5 Bandas Pro','Cuerda de Velocidad Aero','Foam Roller Recovery · Ahorras $99.700'],
 '',
 '[{"k":"Incluye","v":"4 productos"},{"k":"Descuento","v":"20 % OFF"}]'::jsonb,
 4.80, 142),

('kit-atleta', 'Combo Atleta Urbano', '3 productos · Camiseta Dry-Fit + Maletín Duffel 40 L + Botella 1 L',
 'Todo lo que necesitas para ir de la oficina al gimnasio con estilo limpio, compartimento para tenis e hidratación fría 24 horas.',
 'Kits', 349900, 429700, 22, 'gift', 'Más vendido', 'assets/store/camiseta.jpg', '',
 ARRAY['camiseta','duffel','botella-termica'],
 '[{"nombre":"Color","valores":[{"etiqueta":"Negro medianoche","color":"#111114"},{"etiqueta":"Grafito","color":"#4a4a50"},{"etiqueta":"Naranja ignición","color":"#ff4500"}]},{"nombre":"Talla","valores":[{"etiqueta":"XS"},{"etiqueta":"S"},{"etiqueta":"M"},{"etiqueta":"L"},{"etiqueta":"XL"}]}]'::jsonb,
 ARRAY['Camiseta Dry-Fit Performance','Maletín Duffel Pro 40 L','Botella Térmica 1 L','Ahorras $79.800'],
 '',
 '[{"k":"Incluye","v":"3 productos"},{"k":"Descuento","v":"19 % OFF"}]'::jsonb,
 4.90, 289)
ON CONFLICT (slug) WHERE slug IS NOT NULL DO NOTHING;

COMMIT;
