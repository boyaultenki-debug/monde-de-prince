// Compte et sauvegarde en ligne (Supabase).
// La partie reste aussi dans le navigateur : sans réseau on continue de jouer, et l'envoi
// se refait plus tard. Le serveur refuse qu'une partie moins avancée (moins d'heures)
// en écrase une plus avancée, sauf quand on le demande exprès (reset, import).
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { CLOUD } from '../data/config';

export interface CloudSave {
  data: unknown;
  hours: number;
}

export class Cloud {
  private sb: SupabaseClient;
  email: string | null = null;
  private uid: string | null = null;
  /** dernier envoi réussi (ms) */
  lastSync = 0;
  /** message d'erreur du dernier envoi (vide si tout va bien) */
  error = '';
  onChange: () => void = () => {};

  constructor() {
    this.sb = createClient(CLOUD.url, CLOUD.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'monde-prince-auth' } });
    this.sb.auth.onAuthStateChange((_e, session) => {
      this.email = session?.user.email ?? null;
      this.uid = session?.user.id ?? null;
      this.onChange();
    });
  }

  get signedIn() {
    return this.uid !== null;
  }

  /** Lit la session gardée dans le navigateur (sans réseau si elle est encore valide). */
  async init() {
    const { data } = await this.sb.auth.getSession();
    this.email = data.session?.user.email ?? null;
    this.uid = data.session?.user.id ?? null;
  }

  async signIn(email: string, password: string): Promise<string> {
    const { error } = await this.sb.auth.signInWithPassword({ email, password });
    if (error) return error.message.includes('Invalid login') ? 'E-mail ou mot de passe incorrect.' : error.message.includes('not confirmed') ? 'Compte pas encore confirmé : clique sur le lien reçu par e-mail.' : error.message;
    await this.init();
    return '';
  }

  /** Crée le compte. Renvoie '' si connecté tout de suite, 'confirm' s'il faut cliquer le lien de l'e-mail. */
  async signUp(email: string, password: string): Promise<string> {
    const { data, error } = await this.sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
    if (error) return error.message.includes('already') ? 'Ce compte existe déjà : connecte-toi.' : error.message.includes('Password') ? 'Mot de passe trop court (6 caractères minimum).' : error.message;
    if (!data.session) return 'confirm';
    await this.init();
    return '';
  }

  async signOut() {
    await this.sb.auth.signOut();
    this.email = this.uid = null;
  }

  /** La partie du serveur, ou null s'il n'y en a pas encore. */
  async pull(): Promise<CloudSave | null> {
    if (!this.uid) return null;
    const { data, error } = await this.sb.from('monde_prince_saves').select('data, hours').eq('user_id', this.uid).maybeSingle();
    if (error) throw new Error(error.message);
    return data as CloudSave | null;
  }

  /** Envoie la partie. Renvoie false si le serveur en a une plus avancée (rien n'est écrasé). */
  async push(data: unknown, hours: number, force = false): Promise<boolean> {
    if (!this.uid) return true;
    const { data: ok, error } = await this.sb.rpc('monde_prince_save', { p_data: data, p_hours: hours, p_force: force });
    if (error) {
      this.error = error.message;
      this.onChange();
      throw new Error(error.message);
    }
    this.error = '';
    if (ok) this.lastSync = Date.now();
    this.onChange();
    return !!ok;
  }
}

/** Attend une promesse au plus `ms` millisecondes (au-delà : null, on joue en local). */
export function within<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}
