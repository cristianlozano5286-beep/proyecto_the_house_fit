import { Injectable, signal } from '@angular/core';
import { Noticia, Resena } from '../models/blog.models';
import { ApiService, mensajeDeError, reemplazarLista } from './api';

@Injectable({ providedIn: 'root' })
export class BlogService {
  private resenas: Resena[] = [];
  private noticias: Noticia[] = [];
  readonly resenasVersion = signal(0);
  private resenasSincronizadas = false;
  private noticiasSincronizadas = false;

  constructor(private api: ApiService) {}

  async cargar(): Promise<void> {
    const [resResenas, resNoticias] = await Promise.allSettled([
      this.api.obtener<Resena[]>('/resenas'),
      this.api.obtener<Noticia[]>('/noticias'),
    ]);

    if (resResenas.status === 'fulfilled' && Array.isArray(resResenas.value)) {
      reemplazarLista(this.resenas, resResenas.value);
      this.resenasVersion.update((v) => v + 1);
      this.resenasSincronizadas = true;
    }

    if (resNoticias.status === 'fulfilled' && Array.isArray(resNoticias.value)) {
      reemplazarLista(this.noticias, resNoticias.value);
      this.noticiasSincronizadas = true;
    }
  }

  resenasDesdeServidor(): boolean {
    return this.resenasSincronizadas;
  }

  noticiasDesdeServidor(): boolean {
    return this.noticiasSincronizadas;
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
    try {
      const creada = await this.api.crear<Resena>('/resenas', {
        gimnasioId: Number(resena.gimnasioId),
        titulo: resena.titulo.trim(),
        cuerpo: resena.cuerpo.trim(),
        imagen: resena.imagen || '⭐',
        puntuacion: Number(resena.puntuacion),
      });
      this.resenas.push(creada);
      this.resenasVersion.update((v) => v + 1);
      this.resenasSincronizadas = true;
      return creada;
    } catch (error) {
      throw new Error(mensajeDeError(error));
    }
  }

  async eliminarResena(id: number): Promise<void> {
    try {
      await this.api.borrar('/resenas/' + id);
      reemplazarLista(
        this.resenas,
        this.resenas.filter((r) => Number(r.id) !== Number(id)),
      );
      this.resenasVersion.update((v) => v + 1);
      this.resenasSincronizadas = true;
    } catch (error) {
      throw new Error(mensajeDeError(error));
    }
  }

  // ----- Noticias -----
  listarNoticias(): Noticia[] {
    return this.noticias;
  }

  async agregarNoticia(noticia: Omit<Noticia, 'id' | 'fecha'>): Promise<Noticia> {
    try {
      const creada = await this.api.crear<Noticia>('/noticias', noticia);
      this.noticias.push(creada);
      this.noticiasSincronizadas = true;
      return creada;
    } catch (error) {
      throw new Error(mensajeDeError(error));
    }
  }

  async actualizarNoticia(id: number, cambios: Partial<Noticia>): Promise<Noticia> {
    try {
      const actualizada = await this.api.actualizar<Noticia>('/noticias/' + id, cambios);
      const item = this.noticias.find((n) => n.id === id);
      if (item) {
        Object.assign(item, actualizada);
      } else {
        this.noticias.push(actualizada);
      }
      this.noticiasSincronizadas = true;
      return actualizada;
    } catch (error) {
      throw new Error(mensajeDeError(error));
    }
  }

  async eliminarNoticia(id: number): Promise<void> {
    try {
      await this.api.borrar('/noticias/' + id);
      reemplazarLista(
        this.noticias,
        this.noticias.filter((n) => n.id !== id),
      );
      this.noticiasSincronizadas = true;
    } catch (error) {
      throw new Error(mensajeDeError(error));
    }
  }
}
