import { Component, DoCheck, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api';
import { AuthService } from '../../services/auth';
import { PagosService } from '../../services/pagos';
import { WompiWidgetService } from '../../services/wompi-widget';
import {
  CATALOGO_TIENDA,
  CategoriaTienda,
  ICONOS_TIENDA,
  OpcionProducto,
  ProductoTienda,
} from './tienda.catalogo';

type FiltroCategoria = 'Todo' | CategoriaTienda | 'Ofertas';
type PasoBolsa = 'bolsa' | 'pago' | 'exito';
type MetodoPago = 'nequi' | 'daviplata' | 'paypal' | 'tarjeta' | 'pse' | 'efecty';

interface ItemBolsa {
  clave: string;
  slug: string;
  seleccion: Record<string, string>;
  cantidad: number;
}

interface DatosPago {
  nombre: string;
  email: string;
  telefono: string;
  numeroTarjeta: string;
  nombreTarjeta: string;
  vencimiento: string;
  cvv: string;
  tipoDocumento: string;
  numeroDocumento: string;
  banco: string;
}

interface CategoriaRail {
  id: FiltroCategoria;
  etiqueta: string;
  icono: string;
}

const STORAGE_BOLSA = 'thf_bolsa_v2';
const UMBRAL_ENVIO_GRATIS = 150000;
const COSTO_ENVIO = 9900;

@Component({
  selector: 'app-tienda',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tienda.html',
  styleUrls: ['./tienda.css'],
})
export class TiendaComponent implements OnInit, DoCheck, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly pagosService = inject(PagosService);
  private readonly wompiWidget = inject(WompiWidgetService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  productos: ProductoTienda[] = [...CATALOGO_TIENDA];
  readonly iconos = ICONOS_TIENDA;
  readonly umbralEnvioGratis = UMBRAL_ENVIO_GRATIS;

  readonly categoriasRail: CategoriaRail[] = [
    { id: 'Todo', etiqueta: 'Todo', icono: 'grid' },
    { id: 'Suplementos', etiqueta: 'Suplementos', icono: 'tub' },
    { id: 'Fuerza', etiqueta: 'Fuerza', icono: 'dumbbell' },
    { id: 'Ropa', etiqueta: 'Ropa', icono: 'tshirt' },
    { id: 'Accesorios', etiqueta: 'Accesorios', icono: 'shaker' },
    { id: 'Kits', etiqueta: 'Kits', icono: 'gift' },
    { id: 'Ofertas', etiqueta: 'Ofertas', icono: 'tag' },
  ];

  readonly opcionesOrden = [
    { valor: 'destacados', etiqueta: 'Destacados' },
    { valor: 'precio-asc', etiqueta: 'Precio: menor a mayor' },
    { valor: 'precio-desc', etiqueta: 'Precio: mayor a menor' },
    { valor: 'rating', etiqueta: 'Mejor valorados' },
    { valor: 'nombre', etiqueta: 'Nombre A-Z' },
  ];

  readonly metodosPago: { id: MetodoPago; nombre: string; sub: string }[] = [
    { id: 'nequi', nombre: 'Nequi', sub: 'Pago móvil' },
    { id: 'daviplata', nombre: 'Daviplata', sub: 'Billetera' },
    { id: 'tarjeta', nombre: 'Tarjeta', sub: 'Crédito o débito' },
    { id: 'pse', nombre: 'PSE', sub: 'Débito bancario' },
    { id: 'paypal', nombre: 'PayPal', sub: 'Internacional' },
    { id: 'efecty', nombre: 'Efecty', sub: 'Punto físico' },
  ];

  readonly bancos = [
    'Bancolombia', 'Banco de Bogotá', 'Davivienda', 'BBVA Colombia',
    'Banco de Occidente', 'Banco Popular', 'Scotiabank Colpatria', 'Banco AV Villas', 'Nu Colombia',
  ];

  // ---------- Estado de catálogo ----------
  categoriaActiva: FiltroCategoria = 'Todo';
  terminoBusqueda = '';
  orden = 'destacados';
  productosFiltrados: ProductoTienda[] = [];

  // ---------- Imágenes con error ----------
  private imagenesFallidas = new Set<string>();

  // ---------- Ficha de producto ----------
  productoDetalle: ProductoTienda | null = null;
  seleccion: Record<string, string> = {};
  ultimaOpcionModificada: string | null = null;
  mostrarGuiaTallas = false;
  cantidadDetalle = 1;
  seccionAbierta: 'destacados' | 'uso' | 'specs' | null = 'destacados';

  // ---------- Bolsa ----------
  bolsa: ItemBolsa[] = [];
  bolsaAbierta = false;
  pasoBolsa: PasoBolsa = 'bolsa';

  // ---------- Pago ----------
  metodoPago: MetodoPago = 'nequi';
  datosPago: DatosPago = this.datosPagoVacios();
  procesandoPago = false;
  procesandoWompi = false;
  wompiAbierto = false;
  avisoWompi = '';
  errorPago = '';
  numeroOrden = '';
  wompiTransaccionId = '';
  totalPagado = 0;

  // ---------- Toast ----------
  toastVisible = false;
  toastTexto = '';
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  private bloqueoScrollActivo = false;

  // =====================================================================
  // Ciclo de vida
  // =====================================================================
  ngOnInit(): void {
    this.restaurarBolsa();
    this.aplicarFiltros();
    void this.cargarProductosDesdeBD();
  }

  private async cargarProductosDesdeBD(): Promise<void> {
    try {
      const lista = await this.api.obtener<any[]>('/productos');
      if (!Array.isArray(lista) || lista.length === 0) return;

      const desdeBD = lista.map((raw) => this.mapearProductoBD(raw));
      const porSlugBD = new Map(
        desdeBD.filter((p) => !!p.slug && !p.slug.startsWith('prod-')).map((p) => [p.slug, p]),
      );

      // Si otra BD local aún no corrió 08_tienda_catalogo.sql, conserva el catálogo completo y los combos
      // en lugar de sobrescribirlo con pocos productos sin slug.
      const baseSlugs = new Set(CATALOGO_TIENDA.map((p) => p.slug));
      const catalogoFusionado: ProductoTienda[] = CATALOGO_TIENDA.map((base) => {
        const bd = porSlugBD.get(base.slug);
        if (!bd) return base;
        const opcionesFusionadas: OpcionProducto[] = (bd.opciones?.length ? bd.opciones : base.opciones).map((op) => {
          const baseOp = base.opciones.find((b) => b.nombre === op.nombre);
          if (!baseOp) return op;
          return {
            ...op,
            valores: op.valores.map((v) => {
              const baseVal = baseOp.valores.find((bv) => bv.etiqueta === v.etiqueta);
              return {
                ...v,
                imagenUrl: v.imagenUrl || baseVal?.imagenUrl,
                color: v.color || baseVal?.color,
              };
            }),
          };
        });
        return {
          ...base,
          ...bd,
          imagenUrl: bd.imagenUrl || base.imagenUrl,
          opciones: opcionesFusionadas,
          incluyeSlugs: bd.incluyeSlugs?.length ? bd.incluyeSlugs : base.incluyeSlugs,
          destacados: bd.destacados?.length ? bd.destacados : base.destacados,
          especificaciones: bd.especificaciones?.length ? bd.especificaciones : base.especificaciones,
          modoUso: bd.modoUso || base.modoUso,
        };
      });

      for (const extra of desdeBD) {
        if (!baseSlugs.has(extra.slug)) {
          catalogoFusionado.push(extra);
        }
      }

      this.productos = catalogoFusionado;
      this.aplicarFiltros();
    } catch {
      // Mantiene el catálogo inicial si el backend no responde
    }
  }

  private mapearProductoBD(raw: any): ProductoTienda {
    const slug = String(raw?.slug || `prod-${raw?.id || Date.now()}`);
    const imagenRaw = String(raw?.imagen || '').trim();
    const imagenUrl =
      String(raw?.imagenUrl || '').trim() ||
      (imagenRaw.startsWith('http') || imagenRaw.startsWith('assets/') ? imagenRaw : undefined);

    const normalizarCategoria = (cat: string): CategoriaTienda => {
      if (cat === 'Suplemento') return 'Suplementos';
      if (cat === 'Implemento') return 'Fuerza';
      if (cat === 'Ropa deportiva') return 'Ropa';
      if (cat === 'Suplementos' || cat === 'Fuerza' || cat === 'Ropa' || cat === 'Accesorios' || cat === 'Kits') {
        return cat;
      }
      return 'Suplementos';
    };

    const parseJsonArray = <T>(val: any): T[] => {
      if (Array.isArray(val)) return val as T[];
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      }
      return [];
    };

    return {
      id: Number(raw?.id ?? 0),
      slug,
      imagenUrl,
      nombre: String(raw?.nombre || ''),
      subtitulo: String(raw?.subtitulo || ''),
      descripcion: String(raw?.descripcion || ''),
      categoria: normalizarCategoria(String(raw?.categoria || '')),
      precio: Number(raw?.precio ?? 0),
      precioAntes: raw?.precioAntes != null ? Number(raw.precioAntes) : undefined,
      stock: Number(raw?.stock ?? 0),
      icono: String(raw?.icono || 'tub'),
      etiqueta: raw?.etiqueta ? raw.etiqueta : undefined,
      incluyeSlugs: Array.isArray(raw?.incluyeSlugs) ? raw.incluyeSlugs : undefined,
      opciones: parseJsonArray(raw?.opciones),
      destacados: Array.isArray(raw?.destacados) ? raw.destacados : [],
      modoUso: raw?.guiaNutricional ? String(raw.guiaNutricional) : undefined,
      especificaciones: parseJsonArray(raw?.especificaciones),
      rating: Number(raw?.rating ?? 4.8),
      resenas: Number(raw?.resenas ?? 0),
    };
  }

  ngDoCheck(): void {
    const abierto = this.hayModalAbierto;
    if (abierto !== this.bloqueoScrollActivo) {
      this.bloqueoScrollActivo = abierto;
      this.aplicarBloqueoScroll(abierto);
    }
  }

  ngOnDestroy(): void {
    this.aplicarBloqueoScroll(false);
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  get hayModalAbierto(): boolean {
    return this.bolsaAbierta || !!this.productoDetalle;
  }

  private aplicarBloqueoScroll(activo: boolean): void {
    if (typeof document === 'undefined') return;
    const html = document.documentElement;
    const body = document.body;
    if (activo) {
      const anchoScrollbar = window.innerWidth - html.clientWidth;
      body.style.paddingRight = anchoScrollbar > 0 ? `${anchoScrollbar}px` : '';
      html.classList.add('thf-modal-open');
      body.classList.add('thf-modal-open');
    } else {
      body.style.paddingRight = '';
      html.classList.remove('thf-modal-open');
      body.classList.remove('thf-modal-open');
    }
  }

  // =====================================================================
  // Secciones curadas
  // =====================================================================
  get loUltimo(): ProductoTienda[] {
    return this.productos.filter((p) => p.etiqueta === 'Nuevo' || p.etiqueta === 'Edición limitada' || p.etiqueta === 'Más vendido').slice(0, 10);
  }

  get kits(): ProductoTienda[] {
    return this.productos.filter((p) => p.categoria === 'Kits');
  }

  contarCategoria(id: FiltroCategoria): number {
    if (id === 'Todo') return this.productos.length;
    if (id === 'Ofertas') return this.productos.filter((p) => !!p.precioAntes).length;
    return this.productos.filter((p) => p.categoria === id).length;
  }

  productoPortada(id: FiltroCategoria): ProductoTienda {
    const mapa: Record<string, string> = {
      Todo: 'whey-isolate', Suplementos: 'creatina', Fuerza: 'kettlebell', Ropa: 'hoodie',
      Accesorios: 'shaker', Kits: 'kit-volumen', Ofertas: 'mass-gainer',
    };
    return this.productos.find((p) => p.slug === mapa[id]) ?? this.productos[0];
  }

  // =====================================================================
  // Filtros
  // =====================================================================
  seleccionarCategoria(id: FiltroCategoria, desplazar = true): void {
    this.categoriaActiva = id;
    this.aplicarFiltros();
    if (desplazar && typeof document !== 'undefined') {
      document.getElementById('st-catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  limpiarFiltros(): void {
    this.categoriaActiva = 'Todo';
    this.terminoBusqueda = '';
    this.orden = 'destacados';
    this.aplicarFiltros();
  }

  aplicarFiltros(): void {
    let lista = [...this.productos];

    if (this.categoriaActiva === 'Ofertas') {
      lista = lista.filter((p) => !!p.precioAntes);
    } else if (this.categoriaActiva !== 'Todo') {
      lista = lista.filter((p) => p.categoria === this.categoriaActiva);
    }

    const termino = this.normalizar(this.terminoBusqueda);
    if (termino) {
      lista = lista.filter((p) =>
        this.normalizar(`${p.nombre} ${p.subtitulo} ${p.descripcion} ${p.categoria} ${p.destacados.join(' ')}`).includes(termino),
      );
    }

    switch (this.orden) {
      case 'precio-asc': lista.sort((a, b) => a.precio - b.precio); break;
      case 'precio-desc': lista.sort((a, b) => b.precio - a.precio); break;
      case 'rating': lista.sort((a, b) => b.rating - a.rating || b.resenas - a.resenas); break;
      case 'nombre': lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')); break;
      default: break;
    }

    this.productosFiltrados = lista;
  }

  private redirigirARegistroTienda(): void {
    this.productoDetalle = null;
    this.bolsaAbierta = false;
    this.bloqueoScrollActivo = false;
    this.aplicarBloqueoScroll(false);
    void this.router.navigate(['/register'], {
      queryParams: { destino: '/tienda', motivo: 'tienda' },
    });
  }

  private normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  // =====================================================================
  // Carruseles horizontales
  // =====================================================================
  desplazar(rail: HTMLElement, direccion: 1 | -1): void {
    rail.scrollBy({ left: direccion * Math.max(rail.clientWidth * 0.8, 320), behavior: 'smooth' });
  }

  // =====================================================================
  // Imágenes
  // =====================================================================
  rutaImagen(p: ProductoTienda): string {
    return p.imagenUrl?.trim() || `assets/store/${p.slug}.jpg`;
  }

  rutaImagenDetalle(p: ProductoTienda, seleccion: Record<string, string>): string {
    if (p.slug === 'mass-gainer' && seleccion['Tamaño'] === '12 lb' && seleccion['Sabor'] === 'Vainilla') {
      return 'assets/store/mass-gainer-vainilla-12lb.jpg';
    }
    if (p.opciones?.length) {
      const ordenadas = [...p.opciones].sort((a, b) => {
        if (this.ultimaOpcionModificada) {
          if (a.nombre === this.ultimaOpcionModificada) return -1;
          if (b.nombre === this.ultimaOpcionModificada) return 1;
        }
        const prio = (n: string) => (n === 'Sabor' || n === 'Color' ? 0 : n === 'Tamaño' || n === 'Peso' ? 1 : 2);
        return prio(a.nombre) - prio(b.nombre);
      });
      for (const op of ordenadas) {
        const elegido = seleccion[op.nombre];
        if (!elegido) continue;
        const val = op.valores.find((v) => v.etiqueta === elegido);
        if (val?.imagenUrl?.trim()) {
          return val.imagenUrl.trim();
        }
      }
    }
    return this.rutaImagen(p);
  }

  esFotoOscura(slug: string): boolean {
    return slug === 'mancuernas-ajustables';
  }

  productosDeCombo(p: ProductoTienda): ProductoTienda[] {
    if (!p.incluyeSlugs?.length) return [];
    return p.incluyeSlugs
      .map((slug) => this.productos.find((item) => item.slug === slug))
      .filter((item): item is ProductoTienda => !!item);
  }

  porcentajeDescuento(p: ProductoTienda): number {
    if (!p.precioAntes || p.precioAntes <= p.precio) return 0;
    return Math.round(((p.precioAntes - p.precio) / p.precioAntes) * 100);
  }

  imagenLista(slug: string): boolean {
    return !this.imagenesFallidas.has(slug);
  }

  marcarImagen(slug: string, ok: boolean): void {
    if (ok) this.imagenesFallidas.delete(slug);
    else this.imagenesFallidas.add(slug);
  }

  // =====================================================================
  // Ficha de producto
  // =====================================================================
  abrirProducto(p: ProductoTienda): void {
    this.productoDetalle = p;
    this.cantidadDetalle = 1;
    this.seccionAbierta = 'destacados';
    this.ultimaOpcionModificada = null;
    this.mostrarGuiaTallas = false;
    this.seleccion = {};
    for (const op of p.opciones) {
      this.seleccion[op.nombre] = op.valores[0]?.etiqueta ?? '';
    }
  }

  cerrarProducto(): void {
    this.productoDetalle = null;
    this.mostrarGuiaTallas = false;
  }

  elegirOpcion(op: OpcionProducto, valor: string): void {
    this.ultimaOpcionModificada = op.nombre;
    this.seleccion = { ...this.seleccion, [op.nombre]: valor };
  }

  toggleGuiaTallas(): void {
    this.mostrarGuiaTallas = !this.mostrarGuiaTallas;
  }

  tipoGuiaTallas(p: ProductoTienda): 'superior' | 'inferior' | 'calzado' | 'accesorio' {
    if (p.slug === 'tenis') return 'calzado';
    if (p.slug === 'leggings' || p.slug === 'shorts') return 'inferior';
    if (p.slug === 'cinturon' || p.slug === 'guantes') return 'accesorio';
    return 'superior';
  }

  datosGuiaTallas(p: ProductoTienda): {
    titulo: string;
    nota: string;
    columnas: string[];
    filas: { talla: string; valores: string[] }[];
  } {
    const tipo = this.tipoGuiaTallas(p);
    if (tipo === 'calzado') {
      return {
        titulo: 'Guía de tallas de calzado (cm)',
        nota: 'Mide tu pie apoyando el talón contra la pared hasta la punta del dedo más largo.',
        columnas: ['Talla EU', 'Largo pie (A)', 'Ancho horma (B)'],
        filas: [
          { talla: '38', valores: ['24.0 cm', '9.2 cm'] },
          { talla: '39', valores: ['24.7 cm', '9.4 cm'] },
          { talla: '40', valores: ['25.5 cm', '9.6 cm'] },
          { talla: '41', valores: ['26.2 cm', '9.8 cm'] },
          { talla: '42', valores: ['27.0 cm', '10.0 cm'] },
          { talla: '43', valores: ['27.7 cm', '10.2 cm'] },
          { talla: '44', valores: ['28.5 cm', '10.5 cm'] },
        ],
      };
    }
    if (tipo === 'inferior') {
      return {
        titulo: 'Guía de tallas inferior (cm)',
        nota: 'Mide el contorno de cintura natural (A) y la parte más amplia de la cadera (B).',
        columnas: ['Talla', 'Cintura (A)', 'Cadera (B)', 'Largo (C)'],
        filas: [
          { talla: 'XS', valores: ['62–67 cm', '86–91 cm', '90 cm'] },
          { talla: 'S', valores: ['68–74 cm', '92–97 cm', '92 cm'] },
          { talla: 'M', valores: ['75–81 cm', '98–103 cm', '94 cm'] },
          { talla: 'L', valores: ['82–88 cm', '104–110 cm', '96 cm'] },
          { talla: 'XL', valores: ['89–96 cm', '111–118 cm', '98 cm'] },
        ],
      };
    }
    if (tipo === 'accesorio') {
      const esCinturon = p.slug === 'cinturon';
      return {
        titulo: esCinturon ? 'Guía de tallas de cinturón (cm)' : 'Guía de tallas de guantes (cm)',
        nota: esCinturon
          ? 'Mide el contorno de tu abdomen a la altura del ombligo con cinta métrica.'
          : 'Mide el contorno de tu palma abierta sin incluir el pulgar.',
        columnas: esCinturon ? ['Talla', 'Contorno cintura (A)'] : ['Talla', 'Contorno palma (A)'],
        filas: esCinturon
          ? [
              { talla: 'S', valores: ['68–79 cm'] },
              { talla: 'M', valores: ['80–91 cm'] },
              { talla: 'L', valores: ['92–103 cm'] },
              { talla: 'XL', valores: ['104–116 cm'] },
            ]
          : [
              { talla: 'S', valores: ['17.5–19.0 cm'] },
              { talla: 'M', valores: ['19.1–20.5 cm'] },
              { talla: 'L', valores: ['20.6–22.0 cm'] },
              { talla: 'XL', valores: ['22.1–24.0 cm'] },
            ],
      };
    }
    return {
      titulo: 'Guía de tallas superior (cm)',
      nota: 'Medidas de la prenda en plano. Si estás entre dos tallas, elige la mayor para ajuste holgado.',
      columnas: ['Talla', 'Pecho (A)', 'Largo (B)', 'Hombros (C)'],
      filas: [
        { talla: 'XS', valores: ['88–93 cm', '66 cm', '42 cm'] },
        { talla: 'S', valores: ['94–99 cm', '69 cm', '44 cm'] },
        { talla: 'M', valores: ['100–106 cm', '72 cm', '46 cm'] },
        { talla: 'L', valores: ['107–113 cm', '75 cm', '48 cm'] },
        { talla: 'XL', valores: ['114–121 cm', '78 cm', '51 cm'] },
      ],
    };
  }

  alternarSeccion(s: 'destacados' | 'uso' | 'specs'): void {
    this.seccionAbierta = this.seccionAbierta === s ? null : s;
  }

  cambiarCantidadDetalle(delta: number): void {
    if (!this.productoDetalle) return;
    const max = Math.max(this.productoDetalle.stock, 1);
    this.cantidadDetalle = Math.min(Math.max(this.cantidadDetalle + delta, 1), max);
  }

  precioDesde(p: ProductoTienda): number {
    return p.precio;
  }

  tieneVariacionPrecio(p: ProductoTienda): boolean {
    return p.opciones.some((op) => op.valores.some((v) => (v.delta ?? 0) > 0));
  }

  precioConSeleccion(p: ProductoTienda, seleccion: Record<string, string>): number {
    let total = p.precio;
    for (const op of p.opciones) {
      const valor = op.valores.find((v) => v.etiqueta === seleccion[op.nombre]);
      total += valor?.delta ?? 0;
    }
    return total;
  }

  precioAntesConSeleccion(p: ProductoTienda, seleccion: Record<string, string>): number | null {
    if (!p.precioAntes) return null;
    return p.precioAntes + (this.precioConSeleccion(p, seleccion) - p.precio);
  }

  get precioDetalle(): number {
    return this.productoDetalle ? this.precioConSeleccion(this.productoDetalle, this.seleccion) : 0;
  }

  coloresDe(p: ProductoTienda): string[] {
    const op = p.opciones.find((o) => o.nombre === 'Color');
    return op ? op.valores.map((v) => v.color ?? '#888') : [];
  }

  tituloOpcion(nombre: string): string {
    const textos: Record<string, string> = {
      Sabor: 'Sabor. ¿Cuál se te antoja?',
      Tamaño: 'Tamaño. ¿Cuánto necesitas?',
      Talla: 'Talla. Encuentra tu ajuste.',
      Color: 'Color. Elige tu estilo.',
      Peso: 'Peso. Elige tu carga.',
    };
    return textos[nombre] ?? nombre;
  }

  estrellas(rating: number): number[] {
    return [1, 2, 3, 4, 5].map((i) => Math.max(0, Math.min(1, rating - (i - 1))));
  }

  // =====================================================================
  // Bolsa
  // =====================================================================
  private claveItem(slug: string, seleccion: Record<string, string>): string {
    const partes = Object.keys(seleccion).sort().map((k) => `${k}:${seleccion[k]}`);
    return `${slug}|${partes.join('|')}`;
  }

  productoDe(item: ItemBolsa): ProductoTienda | undefined {
    return this.productos.find((p) => p.slug === item.slug);
  }

  precioItem(item: ItemBolsa): number {
    const p = this.productoDe(item);
    return p ? this.precioConSeleccion(p, item.seleccion) : 0;
  }

  descripcionSeleccion(item: ItemBolsa): string {
    return Object.values(item.seleccion).filter(Boolean).join(' · ');
  }

  agregarDesdeDetalle(): void {
    const p = this.productoDetalle;
    if (!p || p.stock <= 0) return;
    this.agregar(p, { ...this.seleccion }, this.cantidadDetalle);
    this.cerrarProducto();
  }

  agregarRapido(p: ProductoTienda, evento?: Event): void {
    evento?.stopPropagation();
    if (p.stock <= 0) return;
    if (p.opciones.length > 0) {
      this.abrirProducto(p);
      return;
    }
    this.agregar(p, {}, 1);
  }

  private agregar(p: ProductoTienda, seleccion: Record<string, string>, cantidad: number): void {
    if (!this.authService.estaAutenticado()) {
      this.redirigirARegistroTienda();
      return;
    }
    const clave = this.claveItem(p.slug, seleccion);
    const existente = this.bolsa.find((i) => i.clave === clave);
    const enBolsa = this.unidadesEnBolsa(p.slug);
    const disponible = Math.max(p.stock - enBolsa, 0);
    const aSumar = Math.min(cantidad, disponible);
    if (aSumar <= 0) {
      this.mostrarToast(`No hay más unidades disponibles de ${p.nombre}`);
      return;
    }
    if (existente) existente.cantidad += aSumar;
    else this.bolsa.push({ clave, slug: p.slug, seleccion, cantidad: aSumar });
    this.guardarBolsa();
    this.mostrarToast(`${p.nombre} se añadió a tu bolsa`);
  }

  private unidadesEnBolsa(slug: string): number {
    return this.bolsa.filter((i) => i.slug === slug).reduce((s, i) => s + i.cantidad, 0);
  }

  cambiarCantidad(item: ItemBolsa, delta: number): void {
    const p = this.productoDe(item);
    if (!p) return;
    const nueva = item.cantidad + delta;
    if (nueva <= 0) {
      this.quitar(item);
      return;
    }
    if (delta > 0 && this.unidadesEnBolsa(item.slug) >= p.stock) return;
    item.cantidad = nueva;
    this.guardarBolsa();
  }

  quitar(item: ItemBolsa): void {
    this.bolsa = this.bolsa.filter((i) => i.clave !== item.clave);
    this.guardarBolsa();
  }

  get unidadesBolsa(): number {
    return this.bolsa.reduce((s, i) => s + i.cantidad, 0);
  }

  get subtotal(): number {
    return this.bolsa.reduce((s, i) => s + this.precioItem(i) * i.cantidad, 0);
  }

  get ahorro(): number {
    return this.bolsa.reduce((s, i) => {
      const p = this.productoDe(i);
      if (!p) return s;
      const antes = this.precioAntesConSeleccion(p, i.seleccion);
      return antes ? s + (antes - this.precioItem(i)) * i.cantidad : s;
    }, 0);
  }

  get envio(): number {
    return this.subtotal === 0 || this.subtotal >= UMBRAL_ENVIO_GRATIS ? 0 : COSTO_ENVIO;
  }

  get total(): number {
    return this.subtotal + this.envio;
  }

  get faltaEnvioGratis(): number {
    return Math.max(UMBRAL_ENVIO_GRATIS - this.subtotal, 0);
  }

  get progresoEnvio(): number {
    return Math.min((this.subtotal / UMBRAL_ENVIO_GRATIS) * 100, 100);
  }

  abrirBolsa(): void {
    this.bolsaAbierta = true;
    if (this.pasoBolsa === 'exito') this.pasoBolsa = 'bolsa';
    this.errorPago = '';
  }

  cerrarBolsa(): void {
    if (this.procesandoPago) return;
    this.bolsaAbierta = false;
    if (this.pasoBolsa === 'exito') this.pasoBolsa = 'bolsa';
  }

  irAPago(): void {
    if (this.bolsa.length === 0) return;
    if (!this.authService.estaAutenticado()) {
      this.redirigirARegistroTienda();
      return;
    }
    this.pasoBolsa = 'pago';
    this.errorPago = '';
    this.avisoWompi = '';
  }

  volverABolsa(): void {
    if (this.procesandoPago) return;
    this.pasoBolsa = 'bolsa';
  }

  private claveBolsa(): string {
    const correo = this.authService.obtenerCorreo().trim().toLowerCase() || 'invitado';
    return `${STORAGE_BOLSA}_${correo}`;
  }

  private guardarBolsa(): void {
    try {
      localStorage.setItem(this.claveBolsa(), JSON.stringify(this.bolsa));
    } catch {
      /* almacenamiento no disponible */
    }
  }

  private restaurarBolsa(): void {
    try {
      const crudo = localStorage.getItem(this.claveBolsa());
      if (!crudo) {
        this.bolsa = [];
        return;
      }
      const items = JSON.parse(crudo) as ItemBolsa[];
      this.bolsa = Array.isArray(items)
        ? items.filter((i) => i && typeof i.slug === 'string' && i.cantidad > 0 && this.productos.some((p) => p.slug === i.slug && p.stock > 0))
        : [];
    } catch {
      this.bolsa = [];
    }
  }

  // =====================================================================
  // Pago
  // =====================================================================
  private datosPagoVacios(): DatosPago {
    return {
      nombre: '', email: '', telefono: '', numeroTarjeta: '', nombreTarjeta: '',
      vencimiento: '', cvv: '', tipoDocumento: 'CC', numeroDocumento: '', banco: '',
    };
  }

  private correoValido(correo: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim());
  }

  formatearTarjeta(): void {
    const digitos = this.datosPago.numeroTarjeta.replace(/\D/g, '').slice(0, 16);
    this.datosPago.numeroTarjeta = digitos.replace(/(\d{4})(?=\d)/g, '$1 ');
  }

  formatearVencimiento(): void {
    const d = this.datosPago.vencimiento.replace(/\D/g, '').slice(0, 4);
    this.datosPago.vencimiento = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  }

  get pagoValido(): boolean {
    const d = this.datosPago;
    switch (this.metodoPago) {
      case 'nequi':
      case 'daviplata':
        return /^3\d{9}$/.test(d.telefono) && d.nombre.trim().length > 3;
      case 'paypal':
        return this.correoValido(d.email) && d.nombre.trim().length > 3;
      case 'tarjeta':
        return d.numeroTarjeta.replace(/\s/g, '').length === 16 &&
          d.nombreTarjeta.trim().length > 3 &&
          /^(0[1-9]|1[0-2])\/\d{2}$/.test(d.vencimiento) &&
          /^\d{3,4}$/.test(d.cvv) &&
          this.correoValido(d.email);
      case 'pse':
        return d.banco !== '' && d.numeroDocumento.trim().length >= 6 && this.correoValido(d.email);
      case 'efecty':
        return d.numeroDocumento.trim().length >= 6 && d.nombre.trim().length > 3 && this.correoValido(d.email);
      default:
        return false;
    }
  }

  async pagarConWidgetWompi(): Promise<void> {
    if (!this.authService.estaAutenticado()) {
      this.redirigirARegistroTienda();
      return;
    }
    if (this.bolsa.length === 0 || this.procesandoPago || this.procesandoWompi) return;

    this.procesandoWompi = true;
    this.errorPago = '';
    this.avisoWompi = '';

    const referencia = `HF-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const resumen = this.bolsa
      .map((i) => {
        const p = this.productoDe(i);
        const variante = this.descripcionSeleccion(i);
        return `${i.cantidad}x ${p?.nombre ?? i.slug}${variante ? ` (${variante})` : ''}`;
      })
      .join(', ');
    const monto = this.total;

    const sesion = await this.wompiWidget.solicitarSesion(
      monto,
      `Tienda The House Fit (${referencia}): ${resumen}`,
      referencia,
    );

    if (typeof sesion === 'string') {
      this.procesandoWompi = false;
      this.errorPago = sesion || 'No fue posible iniciar la sesión con Wompi.';
      return;
    }

    if (!sesion.habilitado) {
      this.procesandoWompi = false;
      this.avisoWompi =
        sesion.mensaje ||
        'Configura wompi_public_key y wompi_integrity_secret en thehousefit_mid/conf/app.conf para abrir el Widget oficial de Wompi Sandbox.';
      return;
    }

    this.wompiAbierto = true;
    const respuestaWidget = await this.wompiWidget.abrirWidget(sesion, {
      email: this.datosPago.email || this.authService.obtenerCorreo(),
      fullName: this.datosPago.nombre || this.datosPago.nombreTarjeta || this.authService.obtenerNombre(),
      phoneNumber: this.datosPago.telefono,
      legalId: this.datosPago.numeroDocumento,
      legalIdType: this.datosPago.tipoDocumento || 'CC',
    });
    this.wompiAbierto = false;

    if (respuestaWidget.estado === 'CANCELLED') {
      this.procesandoWompi = false;
      this.avisoWompi = respuestaWidget.mensaje || 'Pago cancelado antes de completarse en Wompi.';
      return;
    }

    if (respuestaWidget.estado !== 'APPROVED' || !respuestaWidget.transaccionId) {
      this.procesandoWompi = false;
      this.errorPago =
        respuestaWidget.mensaje ||
        `Wompi devolvió estado ${respuestaWidget.estado}. Puedes intentarlo nuevamente con otro método de prueba.`;
      return;
    }

    const metodoReal = respuestaWidget.metodoPago
      ? `Wompi Sandbox · ${respuestaWidget.metodoPago.toUpperCase()}`
      : 'Wompi Sandbox · Widget';

    const resultado = await this.pagosService.confirmarPagoPasarela({
      concepto: `Tienda The House Fit (${respuestaWidget.referencia}): ${resumen}`,
      monto,
      metodoNombre: metodoReal,
      pasarela: sesion.ambiente === 'produccion' ? 'Wompi' : 'Wompi Sandbox',
      referencia: respuestaWidget.referencia,
      wompiTransaccionId: respuestaWidget.transaccionId,
      cedula: this.datosPago.numeroDocumento || undefined,
      correo: this.datosPago.email || this.authService.obtenerCorreo() || undefined,
    });

    this.procesandoWompi = false;

    if (typeof resultado === 'string') {
      this.errorPago = resultado || 'No pudimos verificar el pago con Wompi.';
      return;
    }

    this.numeroOrden = respuestaWidget.referencia;
    this.wompiTransaccionId = respuestaWidget.transaccionId;
    this.totalPagado = monto;
    this.bolsa = [];
    this.guardarBolsa();
    this.datosPago = this.datosPagoVacios();
    this.pasoBolsa = 'exito';
  }

  async procesarPago(): Promise<void> {
    if (!this.authService.estaAutenticado()) {
      this.redirigirARegistroTienda();
      return;
    }
    if (this.bolsa.length === 0 || this.procesandoPago || this.procesandoWompi || !this.pagoValido) return;

    this.procesandoPago = true;
    this.errorPago = '';
    this.avisoWompi = '';
    this.wompiTransaccionId = '';

    const referencia = 'HF-' + Math.floor(100000 + Math.random() * 900000);
    const resumen = this.bolsa
      .map((i) => {
        const p = this.productoDe(i);
        const variante = this.descripcionSeleccion(i);
        return `${i.cantidad}x ${p?.nombre ?? i.slug}${variante ? ` (${variante})` : ''}`;
      })
      .join(', ');
    const monto = this.total;
    const datos = { ...this.datosPago };

    // Pequeña espera para simular la autorización de la pasarela
    await new Promise((r) => setTimeout(r, 1200));

    const resultado = await this.pagosService.confirmarPagoPasarela({
      concepto: `Tienda The House Fit (${referencia}): ${resumen}`,
      monto,
      metodoNombre: `Wompi Sandbox · ${this.metodoPago.toUpperCase()}`,
      pasarela: 'Wompi Sandbox',
      referencia,
      usuario: (datos.nombre || datos.nombreTarjeta) || undefined,
      cedula: datos.numeroDocumento || undefined,
      correo: datos.email || undefined,
    });

    this.procesandoPago = false;

    if (typeof resultado === 'string') {
      this.errorPago = resultado || 'No pudimos procesar el pago. Inténtalo de nuevo.';
      return;
    }

    this.numeroOrden = referencia;
    this.totalPagado = monto;
    this.bolsa = [];
    this.guardarBolsa();
    this.datosPago = this.datosPagoVacios();
    this.pasoBolsa = 'exito';
  }

  // =====================================================================
  // Toast
  // =====================================================================
  private mostrarToast(texto: string): void {
    this.toastTexto = texto;
    this.toastVisible = true;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => (this.toastVisible = false), 3200);
  }

  cerrarToast(): void {
    this.toastVisible = false;
  }

  // =====================================================================
  // Utilidades
  // =====================================================================
  formatearPrecio(valor: number): string {
    return valor.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
  }

  trackProducto(_: number, p: ProductoTienda): string {
    return p.slug;
  }

  trackItem(_: number, i: ItemBolsa): string {
    return i.clave;
  }
}
