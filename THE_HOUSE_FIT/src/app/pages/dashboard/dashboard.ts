import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';
import { GimnasiosService } from '../../services/gimnasios';
import { Gimnasio, Instructor } from '../../models/catalogo.models';
import { InstructoresService } from '../../services/instructores';
import { ProductosService } from '../../services/productos';
import { BlogService } from '../../services/blog';
import { ContenidoService } from '../../services/contenido';
import { MembresiasContabilidadService } from '../../services/membresias-contabilidad';

export type VistaDashboardV29 = 'general' | 'metas' | 'guardados' | 'comunidad';

export interface MetaDeportivaV29 {
  id: number;
  titulo: string;
  subtitulo: string;
  grupo: 'prioridad' | 'hoy' | 'proximas' | 'completadas';
  etiqueta: string;
  colorEtiqueta: 'coral' | 'amber' | 'emerald' | 'sky';
  responsable: string;
  completada: boolean;
  ruta: string;
}

export interface ItemGuardadoV29 {
  id: number;
  tipo: 'sede' | 'rutina' | 'audio' | 'nota';
  tipoLabel: string;
  titulo: string;
  subtitulo: string;
  valorDestacado?: string;
  duracion?: string;
  esCoralGradiente?: boolean;
  ondas?: number[];
  ruta: string;
  metaExtra: string;
}

export interface HiloComunidadV29 {
  id: number;
  nombre: string;
  cargo: string;
  sedeNombre: string;
  categoria: 'coach' | 'resena' | 'sede';
  avatarIniciales: string;
  hora: string;
  noLeidos: number;
  insigniaValor: string;
  etapaSede: string;
  rutaAccion: string;
  documentoAdjunto: string;
  mensajes: {
    autor: 'remoto' | 'propio';
    texto: string;
    hora: string;
  }[];
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class DashboardComponent implements OnInit {
  usuario: string = 'Usuario';
  rol: string = 'Usuario';

  // Selector interactivo estilo Ember Dashboard V29
  vistaActiva: VistaDashboardV29 = 'general';
  busquedaGlobal: string = '';
  periodoGrafica: '6m' | 'trimestre' | 'semana' = '6m';
  barraSeleccionada: string = 'Jun';
  indiceHeroGym: number = 0;
  indiceFotoHero: number = 0;

  private readonly fallbackFotosHero: string[] = [
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=900&q=80',
  ];

  Estadisticas = {
    Gimnasios: 0,
    Instructores: 0,
    Productos: 0,
    Usuarios: 0,
    Rutinas: 0,
    MembresiasActivas: 0,
  };

  GraficaBase = {
    '6m': [
      { mes: 'Ene', valor: 55, meta: '55%', detalle: '142 accesos' },
      { mes: 'Feb', valor: 68, meta: '68%', detalle: '178 accesos' },
      { mes: 'Mar', valor: 74, meta: '74%', detalle: '196 accesos' },
      { mes: 'Abr', valor: 82, meta: '82%', detalle: '224 accesos' },
      { mes: 'May', valor: 78, meta: '78%', detalle: '210 accesos' },
      { mes: 'Jun', valor: 94, meta: '94%', detalle: '268 accesos' },
    ],
    trimestre: [
      { mes: 'Sem 1', valor: 64, meta: '64%', detalle: '62 sesiones' },
      { mes: 'Sem 2', valor: 79, meta: '79%', detalle: '78 sesiones' },
      { mes: 'Sem 3', valor: 86, meta: '86%', detalle: '89 sesiones' },
      { mes: 'Sem 4', valor: 95, meta: '95%', detalle: '104 sesiones' },
    ],
    semana: [
      { mes: 'Lun', valor: 72, meta: '72%', detalle: 'Fuerza Superior' },
      { mes: 'Mar', valor: 84, meta: '84%', detalle: 'CrossFit & HIIT' },
      { mes: 'Mié', valor: 68, meta: '68%', detalle: 'Movilidad & Core' },
      { mes: 'Jue', valor: 91, meta: '91%', detalle: 'Pierna & Potencia' },
      { mes: 'Vie', valor: 96, meta: '96%', detalle: 'Full Body Pro' },
      { mes: 'Sáb', valor: 88, meta: '88%', detalle: 'Cardio & Box' },
    ],
  };

  // Tira semanal interactiva (Today column de V29)
  diaSeleccionado: number = 14;
  diasSemana = [
    { numero: 10, corto: 'Mar', eventos: 2 },
    { numero: 11, corto: 'Mié', eventos: 3 },
    { numero: 12, corto: 'Jue', eventos: 2 },
    { numero: 13, corto: 'Vie', eventos: 4 },
    { numero: 14, corto: 'Sáb', eventos: 3 },
    { numero: 15, corto: 'Dom', eventos: 1 },
    { numero: 16, corto: 'Lun', eventos: 3 },
  ];

  anillosSemana = [
    { label: 'Asistencia', valor: 88, meta: '12 ses.', dashOffset: 19 },
    { label: 'Rutinas Pro', valor: 76, meta: '4 planes', dashOffset: 38 },
    { label: 'Energía Red', valor: 94, meta: 'Top 5%', dashOffset: 10 },
  ];

  // Vista 2 (Tasks V29 -> Metas & Agenda)
  filtroMetas: 'todas' | 'prioridad' | 'hoy' | 'proximas' | 'completadas' = 'todas';
  mostrarInputNuevaMeta = false;
  nuevaMetaTexto = '';
  metasDeportivas: MetaDeportivaV29[] = [];

  // Vista 3 (Saved V29 -> Guardados & Colecciones)
  filtroGuardados: 'todo' | 'sede' | 'rutina' | 'audio' | 'nota' = 'todo';
  reproduciendoAudioId: number | null = null;
  itemsGuardados: ItemGuardadoV29[] = [];

  get coleccionesDestacadas() {
    const totalSedes = this.Estadisticas.Gimnasios || 0;
    const sedesFav = this.itemsGuardados.filter((i) => i.tipo === 'sede').length;
    const usrId = Number(this.authService.obtenerUsuario()?.id || 0);
    const misResenas = usrId > 0
      ? this.blogService.listarResenas().filter((r) => Number(r.usuarioId) === usrId).length
      : 0;
    const totalMetas = this.metasDeportivas.length;
    const metasHechas = this.metasDeportivas.filter((m) => m.completada).length;

    return [
      {
        nombre: 'Sedes favoritas guardadas',
        cantidad: `${sedesFav} de ${totalSedes}`,
        progreso: totalSedes > 0 ? Math.min(100, Math.round((sedesFav / totalSedes) * 100)) : 0,
        color: 'coral',
      },
      {
        nombre: 'Mis reseñas publicadas',
        cantidad: `${misResenas} ${misResenas === 1 ? 'reseña' : 'reseñas'}`,
        progreso: Math.min(100, misResenas * 20),
        color: 'emerald',
      },
      {
        nombre: 'Metas personales cumplidas',
        cantidad: `${metasHechas} de ${totalMetas}`,
        progreso: totalMetas > 0 ? Math.round((metasHechas / totalMetas) * 100) : 0,
        color: 'sky',
      },
    ];
  }

  // Vista 4 (Messages V29 -> Comunidad & Coaches)
  filtroComunidad: 'todos' | 'coach' | 'resena' | 'sede' = 'todos';
  hiloSeleccionadoId: number = 1;
  nuevoMensajeComunidad: string = '';
  hilosComunidad: HiloComunidadV29[] = [];

  usuarios: { id: number; nombre: string; correo: string; rol: string; estado: string }[] = [];
  anuncioCreadoReciente = false;
  anuncioEditadoReciente = false;

  constructor(
    private authService: AuthService,
    private gimnasiosService: GimnasiosService,
    private instructoresService: InstructoresService,
    private productosService: ProductosService,
    private blogService: BlogService,
    private contenidoService: ContenidoService,
    private membresiasService: MembresiasContabilidadService,
    private cdr: ChangeDetectorRef,
  ) {}

  cerrarAvisoAnuncio(): void {
    this.anuncioCreadoReciente = false;
    sessionStorage.removeItem('thehousefit_anuncio_creado');
  }

  cambiarVista(vista: VistaDashboardV29): void {
    this.vistaActiva = vista;
  }

  cambiarPeriodoGrafica(periodo: '6m' | 'trimestre' | 'semana'): void {
    this.periodoGrafica = periodo;
    const lista = this.Grafica;
    if (lista.length > 0) {
      this.barraSeleccionada = lista[lista.length - 1].mes;
    }
  }

  seleccionarDiaSemana(dia: number): void {
    this.diaSeleccionado = dia;
  }

  get Grafica() {
    return this.GraficaBase[this.periodoGrafica];
  }

  get detalleBarraSeleccionada(): string {
    const item = this.Grafica.find((b) => b.mes === this.barraSeleccionada);
    return item ? `${item.meta} · ${item.detalle}` : 'Asistencia verificada en sedes';
  }

  get esAdmin(): boolean {
    return this.rol === 'Administrador' || this.rol === 'Creador gym';
  }

  get esCreadorGym(): boolean {
    return this.rol === 'Creador gym';
  }

  get esEntrenador(): boolean {
    return this.rol === 'Entrenador';
  }

  get esUsuario(): boolean {
    return this.rol === 'Usuario';
  }

  async ngOnInit(): Promise<void> {
    this.usuario = this.authService.obtenerNombre() || 'Usuario';
    this.rol = this.authService.obtenerRol() || 'Usuario';

    if (sessionStorage.getItem('thehousefit_anuncio_creado') === 'true') {
      this.anuncioCreadoReciente = true;
      sessionStorage.removeItem('thehousefit_anuncio_creado');
    }
    if (sessionStorage.getItem('thehousefit_anuncio_editado') === 'true') {
      this.anuncioCreadoReciente = true;
      this.anuncioEditadoReciente = true;
      sessionStorage.removeItem('thehousefit_anuncio_editado');
    }

    this.restaurarMetasUsuario();
    this.recalcularMetricas();

    const tareas: Promise<void>[] = [
      this.gimnasiosService.cargar(),
      this.gimnasiosService.cargarFavoritos(),
      this.blogService.cargar(),
    ];
    if (this.rol === 'Administrador' || this.rol === 'Creador gym') {
      tareas.push(this.membresiasService.cargar());
    }
    await Promise.allSettled(tareas);
    this.recalcularMetricas();
    this.cdr.markForCheck();
  }

  private recalcularMetricas(): void {
    this.Estadisticas.Gimnasios = this.esCreadorGym
      ? this.misGimnasios.length
      : this.gimnasiosService.listar().length;
    this.Estadisticas.Instructores = this.instructoresService.listar().length;
    this.Estadisticas.Productos = this.productosService.listar().length;
    this.Estadisticas.Rutinas = this.contenidoService.listarRutinas().length;

    const idsSedes = this.misGimnasios.map((g) => g.id);
    const nombresSedes = this.misGimnasios.map((g) => g.nombre);
    const afiliadosSedes =
      this.esAdmin
        ? this.membresiasService.listarPorGimnasios(idsSedes, nombresSedes)
        : [];
    this.Estadisticas.MembresiasActivas = afiliadosSedes.length;

    const usuariosSistema = this.authService.listarUsuariosSistema();
    this.Estadisticas.Usuarios = usuariosSistema.length;

    this.usuarios = usuariosSistema.map((u, idx) => ({
      id: idx + 1,
      nombre: u.nombre,
      correo: u.correo,
      rol: u.rol,
      estado: u.correoVerificado ? 'Activo' : 'Pendiente',
    }));

    this.construirGuardadosYComunidad();
  }

  private construirGuardadosYComunidad(): void {
    const sedesGuardadas = this.gimnasiosService.listarFavoritos();

    this.itemsGuardados = sedesGuardadas.map((sede, idx) => ({
      id: sede.id,
      tipo: 'sede',
      tipoLabel: 'Sede Guardada',
      titulo: sede.nombre,
      subtitulo: `${sede.barrio ? sede.barrio + ' · ' : ''}${sede.ciudad}`,
      valorDestacado: `$${sede.precio.toLocaleString('es-CO')}`,
      esCoralGradiente: idx === 0,
      ruta: '/gimnasios',
      metaExtra: sede.horario || 'Sede verificada en The House Fit',
    }));
  }

  private claveMetasUsuario(): string {
    const correo = this.authService.obtenerCorreo().trim().toLowerCase() || 'anon';
    return `thf_metas_${correo}`;
  }

  private restaurarMetasUsuario(): void {
    try {
      const crudo = localStorage.getItem(this.claveMetasUsuario());
      if (!crudo) {
        this.metasDeportivas = [];
        return;
      }
      const lista = JSON.parse(crudo);
      this.metasDeportivas = Array.isArray(lista) ? lista : [];
    } catch {
      this.metasDeportivas = [];
    }
  }

  private guardarMetasUsuario(): void {
    try {
      localStorage.setItem(this.claveMetasUsuario(), JSON.stringify(this.metasDeportivas));
    } catch {
      /* almacenamiento no disponible */
    }
  }

  obtenerInicialesTexto(nombre: string): string {
    const partes = (nombre || 'TF').trim().split(/\s+/);
    if (partes.length >= 2) {
      return (partes[0][0] + partes[1][0]).toUpperCase();
    }
    return nombre.slice(0, 2).toUpperCase();
  }

  get topSedesDestacadas(): {
    id: number;
    nombre: string;
    ciudad: string;
    precio: string;
    rating: number;
    ratingTexto: string;
    totalResenas: number;
    porcentajeRating: number;
  }[] {
    const base = this.misGimnasios.length > 0 ? this.misGimnasios : this.gimnasiosService.listar();
    const resenas = this.blogService.listarResenas();

    const filtradas = base.filter(
      (g) =>
        !this.busquedaGlobal.trim() ||
        g.nombre.toLowerCase().includes(this.busquedaGlobal.toLowerCase()) ||
        g.ciudad.toLowerCase().includes(this.busquedaGlobal.toLowerCase()),
    );

    const conRating = filtradas.map((g) => {
      const deSede = resenas.filter((r) => Number(r.gimnasioId) === Number(g.id));
      const promedio =
        deSede.length > 0
          ? deSede.reduce((acc, r) => acc + Number(r.puntuacion || 0), 0) / deSede.length
          : 0;

      return {
        id: g.id,
        nombre: g.nombre,
        ciudad: g.ciudad,
        precio: `$${g.precio.toLocaleString('es-CO')}`,
        rating: promedio,
        ratingTexto: deSede.length > 0 ? promedio.toFixed(1) : '0.0',
        totalResenas: deSede.length,
        porcentajeRating: deSede.length > 0 ? Math.min(100, Math.max(0, (promedio / 5) * 100)) : 0,
      };
    });

    return conRating
      .sort((a, b) => b.rating - a.rating || b.totalResenas - a.totalResenas)
      .slice(0, 6);
  }

  get totalResenasRed(): number {
    return this.blogService.listarResenas().length;
  }

  get calificacionRedPromedio(): string {
    const resenas = this.blogService.listarResenas();
    if (resenas.length === 0) return '0.0';
    const suma = resenas.reduce((acc, r) => acc + Number(r.puntuacion || 0), 0);
    return (suma / resenas.length).toFixed(1);
  }

  get agendaDiaActual() {
    const offset = this.diaSeleccionado % 2 === 0;
    return [
      {
        hora: offset ? '07:00' : '08:00',
        titulo: this.esAdmin ? 'Apertura & Control de Ingreso por Cédula' : 'Sesión Fuerza & Hipertrofia Guiada',
        sub: this.esAdmin ? 'Portería digital y pases activos' : '60 min · Zona de Peso Libre',
        tag: 'En agenda',
        ruta: this.esAdmin ? '/contabilidad-gestion' : '/mi-espacio/entrenamiento',
      },
      {
        hora: offset ? '17:30' : '18:00',
        titulo: 'Rutinas Pro & Acondicionamiento Físico',
        sub: 'Planes guiados · Fuerza y cardio',
        tag: 'Recomendado',
        ruta: '/rutinas',
      },
      {
        hora: '19:30',
        titulo: this.esAdmin ? 'Balance Diario de Membresías & Tienda' : 'Chequeo IMC & Suplementación Post-Entreno',
        sub: this.esAdmin ? 'Reporte consolidado de sedes' : 'The House Fit Lab & Tienda Pro',
        tag: 'Meta diaria',
        ruta: this.esAdmin ? '/contabilidad-gestion' : '/imc',
      },
    ];
  }

  // Métodos interactivos para Vista 2 (Metas V29)
  alternarMetaCompletada(meta: MetaDeportivaV29): void {
    meta.completada = !meta.completada;
    meta.grupo = meta.completada ? 'completadas' : 'hoy';
    meta.etiqueta = meta.completada ? 'Completado' : 'En curso';
    meta.colorEtiqueta = meta.completada ? 'emerald' : 'coral';
    this.guardarMetasUsuario();
  }

  agregarMetaRapida(): void {
    const limpio = this.nuevaMetaTexto.trim();
    if (!limpio) return;
    this.metasDeportivas.unshift({
      id: Date.now(),
      titulo: limpio,
      subtitulo: 'Meta personal registrada en tu panel',
      grupo: 'prioridad',
      etiqueta: 'Prioridad Hoy',
      colorEtiqueta: 'coral',
      responsable: this.obtenerPrimerNombre(),
      completada: false,
      ruta: '/mi-espacio/entrenamiento',
    });
    this.nuevaMetaTexto = '';
    this.mostrarInputNuevaMeta = false;
    this.guardarMetasUsuario();
  }

  metasPorGrupo(grupo: 'prioridad' | 'hoy' | 'proximas' | 'completadas'): MetaDeportivaV29[] {
    const q = this.busquedaGlobal.trim().toLowerCase();
    return this.metasDeportivas.filter((m) => {
      const coincideGrupo = m.grupo === grupo;
      const coincideFiltro = this.filtroMetas === 'todas' || m.grupo === this.filtroMetas;
      const coincideTexto =
        !q || m.titulo.toLowerCase().includes(q) || m.subtitulo.toLowerCase().includes(q);
      return coincideGrupo && coincideFiltro && coincideTexto;
    });
  }

  conteoMetasPorGrupo(grupo: 'prioridad' | 'hoy' | 'proximas' | 'completadas'): number {
    return this.metasDeportivas.filter((m) => m.grupo === grupo).length;
  }

  // Métodos interactivos para Vista 3 (Guardados V29)
  conteoGuardadosPorTipo(tipo: 'sede' | 'rutina' | 'audio' | 'nota'): number {
    return this.itemsGuardados.filter((i) => i.tipo === tipo).length;
  }

  get itemsGuardadosFiltrados(): ItemGuardadoV29[] {
    const q = this.busquedaGlobal.trim().toLowerCase();
    return this.itemsGuardados.filter((item) => {
      const cumpleTipo = this.filtroGuardados === 'todo' || item.tipo === this.filtroGuardados;
      const cumpleBusqueda =
        !q ||
        item.titulo.toLowerCase().includes(q) ||
        item.subtitulo.toLowerCase().includes(q) ||
        item.tipoLabel.toLowerCase().includes(q);
      return cumpleTipo && cumpleBusqueda;
    });
  }

  alternarAudioPreview(event: Event, id: number): void {
    event.preventDefault();
    event.stopPropagation();
    this.reproduciendoAudioId = this.reproduciendoAudioId === id ? null : id;
  }

  // Métodos interactivos para Vista 4 (Comunidad V29)
  get hilosComunidadFiltrados(): HiloComunidadV29[] {
    const q = this.busquedaGlobal.trim().toLowerCase();
    return this.hilosComunidad.filter((h) => {
      const cumpleCat = this.filtroComunidad === 'todos' || h.categoria === this.filtroComunidad;
      const cumpleTexto =
        !q ||
        h.nombre.toLowerCase().includes(q) ||
        h.sedeNombre.toLowerCase().includes(q) ||
        h.cargo.toLowerCase().includes(q);
      return cumpleCat && cumpleTexto;
    });
  }

  get hiloActivo(): HiloComunidadV29 {
    return (
      this.hilosComunidad.find((h) => h.id === this.hiloSeleccionadoId) ||
      this.hilosComunidad[0]
    );
  }

  seleccionarHilo(hilo: HiloComunidadV29): void {
    this.hiloSeleccionadoId = hilo.id;
    hilo.noLeidos = 0;
  }

  enviarMensajeComunidad(): void {
    const texto = this.nuevoMensajeComunidad.trim();
    if (!texto || !this.hiloActivo) return;
    this.hiloActivo.mensajes.push({
      autor: 'propio',
      texto,
      hora: 'Ahora',
    });
    this.nuevoMensajeComunidad = '';
  }

  obtenerPrimerNombre(): string {
    return this.usuario.split(' ')[0] || this.usuario;
  }

  obtenerTotalUsuarios(): number {
    return this.usuarios.length;
  }

  get misGimnasios(): Gimnasio[] {
    const lista = this.gimnasiosService.listar();
    return this.esCreadorGym
      ? lista.filter((g) => this.gimnasiosService.puedeGestionar(g))
      : lista;
  }

  get sedesHero(): Gimnasio[] {
    const base = this.misGimnasios.length ? this.misGimnasios : this.gimnasiosService.listar();
    const termino = this.busquedaGlobal.trim().toLowerCase();
    const filtradas = termino
      ? base.filter((g) =>
          `${g.nombre} ${g.ciudad} ${g.barrio} ${(g.servicios || []).join(' ')}`
            .toLowerCase()
            .includes(termino)
        )
      : base;
    return (filtradas.length ? filtradas : base).slice(0, 5);
  }

  get indiceHeroActivo(): number {
    const total = this.sedesHero.length;
    if (total === 0) return 0;
    return this.indiceHeroGym % total;
  }

  get gymHeroActivo(): Gimnasio | null {
    const lista = this.sedesHero;
    if (!lista.length) return null;
    return lista[this.indiceHeroActivo];
  }

  get sedesOfertaDestacadas(): Gimnasio[] {
    const base = this.misGimnasios.length ? this.misGimnasios : this.gimnasiosService.listar();
    const termino = this.busquedaGlobal.trim().toLowerCase();
    const filtradas = termino
      ? base.filter((g) =>
          `${g.nombre} ${g.ciudad} ${g.barrio} ${(g.servicios || []).join(' ')}`
            .toLowerCase()
            .includes(termino)
        )
      : base;
    return (filtradas.length ? filtradas : base).slice(0, 4);
  }

  seleccionarGymHero(idx: number, track?: HTMLElement): void {
    const total = this.sedesHero.length;
    if (total === 0) return;
    const clamped = Math.max(0, Math.min(total - 1, idx));
    this.indiceHeroGym = clamped;
    this.indiceFotoHero = 0;
    if (track && track.clientWidth > 0) {
      track.scrollTo({ left: clamped * track.clientWidth, behavior: 'smooth' });
    }
  }

  alDeslizarHero(event: Event): void {
    const track = event.target as HTMLElement | null;
    if (!track || track.clientWidth <= 0) return;
    const total = this.sedesHero.length;
    if (total <= 1) return;
    const idx = Math.max(0, Math.min(total - 1, Math.round(track.scrollLeft / track.clientWidth)));
    if (this.indiceHeroGym !== idx) {
      this.indiceHeroGym = idx;
      this.indiceFotoHero = 0;
      this.cdr.markForCheck();
    }
  }

  alternarFotoHero(fotoIdx: number): void {
    this.indiceFotoHero = this.indiceFotoHero === fotoIdx ? 0 : fotoIdx;
  }

  private esUrlImagen(val: string | undefined): boolean {
    if (!val) return false;
    return /^(https?:\/\/|data:image\/|assets\/|\/)/i.test(val.trim());
  }

  galeriaHeroDe(gym: Gimnasio | null): string[] {
    const candidatas: string[] = [];
    if (gym?.fotos?.length) {
      for (const f of gym.fotos) {
        if (this.esUrlImagen(f) && !candidatas.includes(f)) candidatas.push(f);
      }
    }
    if (this.esUrlImagen(gym?.imagen) && !candidatas.includes(gym!.imagen)) {
      candidatas.push(gym!.imagen);
    }
    for (const fb of this.fallbackFotosHero) {
      if (candidatas.length >= 3) break;
      if (!candidatas.includes(fb)) candidatas.push(fb);
    }
    return candidatas;
  }

  fotoDeGym(gym: Gimnasio | null, fotoIdx = 0): string {
    const galeria = this.galeriaHeroDe(gym);
    return galeria[fotoIdx] || galeria[0] || this.fallbackFotosHero[0];
  }

  formatearPrecioGym(gym: Gimnasio | null): string {
    if (!gym || !gym.precio) return '$120.000 COP / mes';
    const moneda = (gym.moneda || 'COP').toUpperCase();
    return `$${gym.precio.toLocaleString('es-CO')} ${moneda} / mes`;
  }

  get avataresHero(): string[] {
    const nombres = this.instructoresService.listar().map((i) => i.nombre).filter(Boolean);
    if (this.usuario) nombres.unshift(this.usuario);
    const iniciales = nombres
      .map((n) => n.trim().charAt(0).toUpperCase())
      .filter(Boolean);
    const base = Array.from(new Set([...iniciales, 'K', 'S', 'M']));
    return base.slice(0, 3);
  }

  ultimasResenas() {
    return [...this.blogService.listarResenas()].reverse().slice(0, 3);
  }
}
