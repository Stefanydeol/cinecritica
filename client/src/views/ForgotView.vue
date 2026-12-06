<script setup>
import { ref } from 'vue';
import { api } from '../api.js';
import { useAction } from '../composables.js';
import ActionForm from '../components/ActionForm.vue';
import Field from '../components/Field.vue';

const form = useAction();
const email = ref('');
const message = ref('');

const submit = () =>
  form.run(async () => {
    message.value = (await api('/auth/forgot', { method: 'POST', body: { email: email.value } })).message;
  });
</script>

<template>
  <div class="panel auth">
    <h1>Esqueci minha senha</h1>
    <p class="muted">Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha.</p>

    <ActionForm v-if="!message" :action="form" label="Enviar link" @submit="submit">
      <Field v-model="email" label="E-mail" type="email" autocomplete="email" />
    </ActionForm>
    <template v-else>
      <p>{{ message }}</p>
      <p class="muted">
        O link vale por 1 hora. Se este servidor ainda não tem e-mail configurado (uso local), o link aparece no terminal
        onde o servidor está rodando.
      </p>
    </template>

    <p class="muted links"><router-link to="/login"><b>Voltar para o login</b></router-link></p>
  </div>
</template>
