import { ChangeDetectorRef, Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { BlogService } from '../../services/blog';
import { GimnasiosService } from '../../services/gimnasios';
import { AuthService } from '../../services/auth';
import { mensajeDeError } from '../../services/api';
import { Resena } from '../../models/blog.models';

@Component({
  selector: 'app-resenas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './resenas.html',
  styleUrl: './resenas.css',
})
export class ResenasComponent implements OnInit {
  resenas: Resena[] = [];
  resenasFiltradas: Resena[] = [];
  gimnasios: { id: number; nombre: string; ciudad?: string }[] = [];
  gimnasiosParaForm: { id: number; nombre: string; ciudad?: string }[] = [];
  private gimnasiosPropiosIds = new Set<number>();
  esAdministrador = false;
  esCreadorGym = false;
  puedePublicarResena = false;
  usuarioActualId = 0;

  // Filtro activo de la lista
  filtroGimnasioId: number | null = null;
  soloMias = false;
  menuFiltroAbierto = false;

  // Formulario de nueva reseña
  gimnasioId: number | null = null;
  titulo = '';
  cuerpo = '';
  puntuacion = 5;
  hoverPuntuacion = 0;
  imagen = '⭐';
  menuGimnasioAbierto = false;
  guardando = false;

  // Notificaciones Toast
  toast: { tipo: 'exito' | 'error'; texto: string } | null = null;
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private blogService: BlogService,
    private gimnasiosService: GimnasiosService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
  ) {}

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.custom-dropdown-container')) {
      this.menuGimnasioAbierto = false;
      this.menuFiltroAbierto = false;
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.menuGimnasioAbierto = false;
    this.menuFiltroAbierto = false;
  }

  async ngOnInit(): Promise<void> {
    const rol = this.authService.obtenerRol();
    const sesion = this.authService.obtenerUsuario();
    this.esAdministrador = rol === 'Administrador';
    this.esCreadorGym = rol === 'Creador gym';
    this.usuarioActualId = Number(sesion?.id || 0);
    this.puedePublicarResena = this.authService.estaAutenticado();

    await Promise.allSettled([
      this.gimnasiosService.cargar(),
      this.blogService.cargar(),
    ]);

    const todos = this.gimnasiosService.listar();
    this.gimnasios = todos.map((g) => ({
      id: g.id,
      nombre: g.nombre,
      ciudad: g.ciudad,
    }));

    if (this.esCreadorGym && sesion?.id) {
      const propios = todos.filter((g) => g.propietarioId === sesion.id);
      this.gimnasiosPropiosIds = new Set(propios.map((g) => g.id));
      this.gimnasiosParaForm = propios.map((g) => ({
        id: g.id,
        nombre: g.nombre,
        ciudad: g.ciudad,
      }));
      if (this.gimnasiosParaForm.length > 0 && this.gimnasioId === null) {
        this.gimnasioId = this.gimnasiosParaForm[0].id;
      }
    } else {
      this.gimnasiosPropiosIds = new Set(todos.map((g) => g.id));
      this.gimnasiosParaForm = [...this.gimnasios];
    }

    const gymParam = Number(this.route.snapshot.queryParamMap.get('gimnasioId'));
    if (gymParam > 0 && this.gimnasios.some((g) => g.id === gymParam)) {
      this.filtroGimnasioId = gymParam;
      if (this.gimnasiosParaForm.some((g) => g.id === gymParam)) {
        this.gimnasioId = gymParam;
      }
    }

    this.cargar();
    this.cdr.markForCheck();
  }

  puedeEliminarResena(r: Resena): boolean {
    if (this.esAdministrador) return true;
    if (this.usuarioActualId > 0 && Number(r.usuarioId) === this.usuarioActualId) return true;
    if (this.esCreadorGym) return this.gimnasiosPropiosIds.has(Number(r.gimnasioId));
    return false;
  }

  cargar(): void {
    this.resenas = [...this.blogService.listarResenas()].sort((a, b) => Number(b.id) - Number(a.id));
    this.aplicarFiltro();
    this.cdr.markForCheck();
  }

  aplicarFiltro(): void {
    let lista = [...this.resenas];
    if (this.filtroGimnasioId !== null) {
      lista = lista.filter((r) => Number(r.gimnasioId) === Number(this.filtroGimnasioId));
    }
    if (this.soloMias && this.usuarioActualId > 0) {
      lista = lista.filter((r) => Number(r.usuarioId) === this.usuarioActualId);
    }
    this.resenasFiltradas = lista;
  }

  filtrarPorGimnasio(id: number | null): void {
    this.filtroGimnasioId = id;
    this.menuFiltroAbierto = false;
    this.aplicarFiltro();
  }

  alternarSoloMias(): void {
    this.soloMias = !this.soloMias;
    this.aplicarFiltro();
  }

  toggleMenuGimnasio(event?: Event): void {
    if (event) event.stopPropagation();
    this.menuGimnasioAbierto = !this.menuGimnasioAbierto;
    if (this.menuGimnasioAbierto) this.menuFiltroAbierto = false;
  }

  toggleMenuFiltro(event?: Event): void {
    if (event) event.stopPropagation();
    this.menuFiltroAbierto = !this.menuFiltroAbierto;
    if (this.menuFiltroAbierto) this.menuGimnasioAbierto = false;
  }

  seleccionarGimnasio(id: number | null): void {
    this.gimnasioId = id;
    this.menuGimnasioAbierto = false;
  }

  get gimnasioSeleccionadoTexto(): string {
    if (this.gimnasioId === null) return 'Selecciona un gimnasio';
    return this.nombreGimnasio(this.gimnasioId);
  }

  get filtroGimnasioTexto(): string {
    if (this.filtroGimnasioId === null) return 'Todas las sedes';
    return this.nombreGimnasio(this.filtroGimnasioId);
  }

  nombreGimnasio(id: number): string {
    return this.gimnasios.find((g) => Number(g.id) === Number(id))?.nombre ?? 'Gimnasio Afiliado';
  }

  ciudadGimnasio(id: number): string {
    return this.gimnasios.find((g) => Number(g.id) === Number(id))?.ciudad ?? 'Sede Principal';
  }

  setPuntuacion(val: number): void {
    this.puntuacion = val;
  }

  setHoverPuntuacion(val: number): void {
    this.hoverPuntuacion = val;
  }

  get ratingLabel(): string {
    const val = this.hoverPuntuacion || this.puntuacion;
    switch (val) {
      case 5:
        return '5.0 ★ Excelente experiencia';
      case 4:
        return '4.0 ★ Muy buen gimnasio';
      case 3:
        return '3.0 ★ Bueno, cumple expectativas';
      case 2:
        return '2.0 ★ Regular, aspectos a mejorar';
      case 1:
        return '1.0 ★ Malo, no recomendado';
      default:
        return '5.0 ★ Excelente experiencia';
    }
  }

  get promedioCalificacion(): string {
    if (this.resenas.length === 0) return '0.0';
    const suma = this.resenas.reduce((acc, r) => acc + Number(r.puntuacion || 0), 0);
    return (suma / this.resenas.length).toFixed(1);
  }

  get totalMisResenas(): number {
    if (this.usuarioActualId <= 0) return 0;
    return this.resenas.filter((r) => Number(r.usuarioId) === this.usuarioActualId).length;
  }

  getIniciales(nombre: string): string {
    if (!nombre) return 'US';
    const partes = nombre.trim().split(/\s+/);
    if (partes.length >= 2) {
      return (partes[0][0] + partes[1][0]).toUpperCase();
    }
    return nombre.slice(0, 2).toUpperCase();
  }

  formatearFecha(fechaStr?: string): string {
    if (!fechaStr) return 'Reciente';
    const soloFecha = fechaStr.slice(0, 10);
    const partes = soloFecha.split('-');
    if (partes.length === 3) {
      const d = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
      return d.toLocaleDateString('es-CO', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
    return fechaStr;
  }

  async agregarResena(): Promise<void> {
    if (!this.puedePublicarResena || this.guardando) return;
    if (!this.gimnasioId) {
      this.mostrarToast('error', 'Por favor selecciona el gimnasio que deseas valorar.');
      return;
    }
    if (!this.titulo.trim()) {
      this.mostrarToast('error', 'Escribe un título breve para tu reseña.');
      return;
    }
    if (!this.cuerpo.trim()) {
      this.mostrarToast('error', 'Por favor escribe tu comentario o experiencia.');
      return;
    }

    this.guardando = true;
    this.cdr.markForCheck();

    try {
      const gymNombre = this.nombreGimnasio(this.gimnasioId);
      await this.blogService.agregarResena({
        gimnasioId: this.gimnasioId,
        usuario: this.authService.obtenerNombre() || 'Atleta The House Fit',
        titulo: this.titulo.trim(),
        cuerpo: this.cuerpo.trim(),
        imagen: this.imagen || '⭐',
        puntuacion: Number(this.puntuacion),
      });

      this.mostrarToast('exito', `¡Tu reseña para ${gymNombre} ha sido publicada con éxito!`);
      this.titulo = '';
      this.cuerpo = '';
      this.gimnasioId = this.esCreadorGym && this.gimnasiosParaForm.length > 0 ? this.gimnasiosParaForm[0].id : null;
      this.puntuacion = 5;
      this.hoverPuntuacion = 0;
      this.cargar();
    } catch (error) {
      this.mostrarToast('error', mensajeDeError(error));
    } finally {
      this.guardando = false;
      this.cdr.markForCheck();
    }
  }

  async eliminarResena(r: Resena): Promise<void> {
    if (!this.puedeEliminarResena(r)) return;
    const confirmado = confirm('¿Estás seguro de que deseas eliminar esta reseña?');
    if (!confirmado) return;
    try {
      await this.blogService.eliminarResena(r.id);
      this.mostrarToast('exito', 'Reseña eliminada correctamente.');
      this.cargar();
    } catch (error) {
      this.mostrarToast('error', mensajeDeError(error));
    } finally {
      this.cdr.markForCheck();
    }
  }

  mostrarToast(tipo: 'exito' | 'error', texto: string): void {
    this.toast = { tipo, texto };
    this.cdr.markForCheck();
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => {
      this.toast = null;
      this.cdr.markForCheck();
    }, 4500);
  }

  cerrarToast(): void {
    this.toast = null;
    this.cdr.markForCheck();
  }

  enfocarFormulario(): void {
    const elem = document.getElementById('inputTitulo');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth', block: 'center' });
      elem.focus();
    }
  }
}
