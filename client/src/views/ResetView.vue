<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../api.js';
import { toast } from '../store.js';
import { useAction } from '../composables.js';
import ActionForm from '../components/ActionForm.vue';
import Field from '../components/Field.vue';

const router = useRouter();
const token = String(useRoute().query.token || '');
const form = useAction();
const password = ref('');
const confirm = ref('');

const submit = () =>
  form.run(async () => {
    if (password.value !== confirm.value) throw new Error('A confirmação da senha não confere.');
    await api('/auth/reset', { method: 'POST', body: { token, password: password.value } });
    toast('Senha redefinida! Entre com a nova senha.');
    router.push('/login');
  });
</script>

<template>
  <div class="panel auth">
    <h1>Criar nova senha</h1>

    <ActionForm v-if="token" :action="form" label="Salvar nova senha" @submit="submit">
      <Field v-model="password" label="Nova senha (mínimo 6 caracteres)" type="password" autocomplete="new-password" />
      <Field v-model="confirm" label="Repita a nova senha" type="password" autocomplete="new-password" />
    </ActionForm>
    <p v-else>Este link está incompleto.</p>

    <p class="muted links"><router-link to="/esqueci-senha"><b>Pedir novo link</b></router-link></p>
  </div>
</template>
