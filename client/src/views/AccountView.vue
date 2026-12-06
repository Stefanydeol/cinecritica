<script setup>
import { ref, reactive, computed } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../api.js';
import { session, toast } from '../store.js';
import { useAction } from '../composables.js';
import ActionForm from '../components/ActionForm.vue';
import Field from '../components/Field.vue';

const router = useRouter();

// --- Dados pessoais (trocar o e-mail exige a senha atual) ---
const profile = useAction();
const name = ref(session.user.name);
const email = ref(session.user.email);
const emailPassword = ref('');
const emailChanged = computed(() => email.value.trim().toLowerCase() !== session.user?.email);

const saveProfile = () =>
  profile.run(async () => {
    const body = { name: name.value, email: email.value, current_password: emailPassword.value };
    session.user = (await api('/account', { method: 'PUT', body })).user;
    emailPassword.value = '';
    toast('Dados atualizados.');
  });

// --- Senha ---
const password = useAction();
const pw = reactive({ current: '', next: '', confirm: '' });

const savePassword = () =>
  password.run(async () => {
    if (pw.next !== pw.confirm) throw new Error('A confirmação da nova senha não confere.');
    await api('/account/password', { method: 'PUT', body: { current_password: pw.current, new_password: pw.next } });
    Object.assign(pw, { current: '', next: '', confirm: '' });
    toast('Senha alterada. Outras sessões abertas foram encerradas.');
  });

// --- Excluir conta ---
const removal = useAction();
const showDelete = ref(false);
const deletePassword = ref('');

function cancelDelete() {
  showDelete.value = false;
  deletePassword.value = '';
  removal.error = '';
}

const deleteAccount = () =>
  removal.run(async () => {
    await api('/account', { method: 'DELETE', body: { password: deletePassword.value } });
    session.user = null;
    toast('Sua conta foi excluída.');
    router.push('/');
  });
</script>

<template>
  <h1>Minha conta</h1>
  <p class="muted">Edite seus dados, troque a senha ou exclua sua conta.</p>

  <h2>Dados pessoais</h2>
  <ActionForm class="panel account-form" :action="profile" label="Salvar alterações" @submit="saveProfile">
    <Field v-model="name" label="Nome" autocomplete="name" />
    <Field v-model="email" label="E-mail" type="email" autocomplete="email" />
    <Field v-if="emailChanged" v-model="emailPassword" label="Senha atual (necessária para trocar o e-mail)" type="password" autocomplete="current-password" />
  </ActionForm>

  <h2>Alterar senha</h2>
  <ActionForm class="panel account-form" :action="password" label="Alterar senha" @submit="savePassword">
    <Field v-model="pw.current" label="Senha atual" type="password" autocomplete="current-password" />
    <Field v-model="pw.next" label="Nova senha (mínimo 6 caracteres)" type="password" autocomplete="new-password" />
    <Field v-model="pw.confirm" label="Repita a nova senha" type="password" autocomplete="new-password" />
  </ActionForm>

  <h2>Excluir conta</h2>
  <div class="panel danger-zone">
    <p>
      Ao excluir sua conta, <b>suas avaliações, sua lista "Quero assistir" e sua lista de assistidos são apagadas
      definitivamente</b>. Isso não pode ser desfeito.
    </p>
    <button v-if="!showDelete" type="button" class="btn danger" @click="showDelete = true">Excluir minha conta…</button>
    <form v-else novalidate @submit.prevent="deleteAccount">
      <Field v-model="deletePassword" label="Digite sua senha para confirmar" type="password" autocomplete="current-password" />
      <p class="error">{{ removal.error }}</p>
      <div class="actions">
        <button class="btn danger" :disabled="removal.busy || !deletePassword">Excluir definitivamente</button>
        <button type="button" class="btn" @click="cancelDelete">Cancelar</button>
      </div>
    </form>
  </div>
</template>
