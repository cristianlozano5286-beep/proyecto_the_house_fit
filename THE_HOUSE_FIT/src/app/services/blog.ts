import { Injectable, signal } from '@angular/core';
import { Noticia, Resena } from '../models/blog.models';
import { ApiService, reemplazarLista } from './api';

@Injectable({ providedIn: 'root' })
export class BlogService {
  private resenas: Resena[] = [];
  private noticias: Noticia[] = [];
  readonly resenasVersion = signal(0);

  constructor(private api: ApiService) {}

  async cargar(): Promise<void> {
    const [resResenas, resNoticias] = await Promise.allSettled([
      this.api.obtener<Resena[]>('/resenas'),
      this.api.obtener<Noticia[]>('/noticias'),
    ]);

    if (resResenas.status === 'fulfilled' && Array.isArray(resResenas.value)) {
      reemplazarLista(this.resenas, resResenas.value);
      this.resenasVersion.update((v) => v + 1);
    }

    if (resNoticias.status === 'fulfilled' && Array.isArray(resNoticias.value)) {
      reemplazarLista(this.noticias, resNoticias.value);
    }
  }

  // ----- Reseñas -----
  listarResenas(): Resena[] {
    return this.resenas;
  }

  resenasPorGimnasio(gimnasioId: number): Resena[] {
    return this.resenas.filter((r) => Number(r.gimnasioId) === Number(gimnasioId));
  }

  promedioPuntuacion(gimnasioId: number): number {
    const lista = this.resenasPorGimnasio(gimnasioId);
    if (!lista.length) return 0;
    const total = lista.reduce((acum, r) => acum + Number(r.puntuacion || 0), 0);
    return Number((total / lista.length).toFixed(1));
  }

  async agregarResena(resena: Omit<Resena, 'id' | 'fecha'>): Promise<Resena> {
    const creada = await this.api.crear<Resena>('/resenas', {
      gimnasioId: Number(resena.gimnasioId),
      titulo: resena.titulo.trim(),
      cuerpo: resena.cuerpo.trim(),
      imagen: resena.imagen || '⭐',
      puntuacion: Number(resena.puntuacion),
    });
    this.resenas.push(creada);
    this.resenasVersion.update((v) => v + 1);
    return creada;
  }

  async eliminarResena(id: number): Promise<void> {
    await this.api.borrar('/resenas/' + id);
    reemplazarLista(
      this.resenas,
      this.resenas.filter((r) => Number(r.id) !== Number(id)),
    );
    this.resenasVersion.update((v) => v + 1);
  }

  // ----- Noticias -----
  listarNoticias(): Noticia[] {
    return this.noticias;
  }

  agregarNoticia(noticia: Omit<Noticia, 'id' | 'fecha'>): void {
    const nueva: Noticia = { ...noticia, id: Date.now(), fecha: new Date().toISOString().slice(0, 10) };
    this.noticias.push(nueva);

    this.api
      .crear<Noticia>('/noticias', noticia)
      .then((creada) => Object.assign(nueva, creada))
      .catch((error) => console.warn(error));
  }

  actualizarNoticia(id: number, cambios: Partial<Noticia>): void {
    const item = this.noticias.find((n) => n.id === id);
    if (item) {
      Object.assign(item, cambios);
      this.api.actualizar('/noticias/' + id, cambios).catch((error) => console.warn(error));
    }
  }

  eliminarNoticia(id: number): void {
    reemplazarLista(
      this.noticias,
      this.noticias.filter((n) => n.id !== id),
    );
    this.api.borrar('/noticias/' + id).catch((error) => console.warn(error));
  }
}
