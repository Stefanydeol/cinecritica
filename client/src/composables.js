import { reactive, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

// Executa uma ação assíncrona controlando "ocupado" e a mensagem de erro (que também vai para onError, se houver)
export function useAction(onError) {
  const state = reactive({ busy: false, error: '' });
  state.run = async (action) => {
    state.busy = true;
    state.error = '';
    try {
      return await action();
    } catch (e) {
      state.error = e.message;
      onError?.(e.message);
    } finally {
      state.busy = false;
    }
  };
  return state;
}

// Carrega dados com `loader` ao abrir e sempre que `source` mudar (se `source` virar false, fica em pausa)
export function useLoad(loader, source = () => null) {
  const state = reactive({ data: null, loading: true, error: '' });
  state.load = async () => {
    state.error = '';
    try {
      state.data = await loader();
    } catch (e) {
      state.error = e.message;
    } finally {
      state.loading = false;
    }
  };
  watch(source, (value) => value !== false && state.load(), { immediate: true });
  return state;
}

// Filtros e página ficam na URL (sobrevivem a recarregar a página). `set` troca só o que mudou;
// valores vazios ou iguais ao padrão saem da URL.
export function useUrlQuery(path, defaults = {}) {
  const route = useRoute();
  const router = useRouter();
  const page = computed(() => parseInt(route.query.page) || 1);
  function set(changes) {
    const query = { ...route.query, ...changes };
    for (const key in query) {
      if (!String(query[key] ?? '') || String(query[key]) === String(defaults[key])) delete query[key];
    }
    router.push({ path, query });
  }
  return { route, page, set };
}
