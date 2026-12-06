import { reactive } from 'vue';
import { api } from './api.js';

// Usuário logado (compartilhado por todos os componentes)
export const session = reactive({ user: null });

export async function loadSession() {
  session.user = (await api('/auth/me').catch(() => ({ user: null }))).user;
}

// Aviso rápido (toast)
export const toastState = reactive({ message: '', show: false });
let timer;

export function toast(message) {
  Object.assign(toastState, { message, show: true });
  clearTimeout(timer);
  timer = setTimeout(() => (toastState.show = false), 2600);
}
