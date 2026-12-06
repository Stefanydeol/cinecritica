<script setup>
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../api.js';
import { session, toast } from '../store.js';
import { useAction } from '../composables.js';
import ActionForm from '../components/ActionForm.vue';
import Field from '../components/Field.vue';

const props = defineProps({ mode: { type: String, default: 'login' } }); // 'login' ou 'register'

const router = useRouter();
const isLogin = computed(() => props.mode === 'login');
const form = useAction();
const name = ref('');
const email = ref('');
const password = ref('');

const submit = () =>
  form.run(async () => {
    const body = { name: name.value, email: email.value, password: password.value }; // o login ignora o nome
    const { user } = await api(isLogin.value ? '/auth/login' : '/auth/register', { method: 'POST', body });
    session.user = user;
    toast(`Bem-vindo(a), ${user.name.split(' ')[0]}!`);
    router.push('/perfil');
  });
</script>

<template>
  <div class="panel auth">
    <h1>{{ isLogin ? 'Entrar' : 'Criar conta' }}</h1>
    <p class="muted">{{ isLogin ? 'Acesse seu perfil e suas avaliações.' : 'Crie seu perfil para avaliar filmes.' }}</p>

    <ActionForm :action="form" :label="isLogin ? 'Entrar' : 'Cadastrar'" @submit="submit">
      <Field v-if="!isLogin" v-model="name" label="Nome" autocomplete="name" />
      <Field v-model="email" label="E-mail" type="email" autocomplete="email" />
      <Field v-model="password" label="Senha" type="password" :autocomplete="isLogin ? 'current-password' : 'new-password'" />
    </ActionForm>

    <p v-if="isLogin" class="muted links"><router-link to="/esqueci-senha">Esqueci minha senha</router-link></p>
    <p class="muted links">
      {{ isLogin ? 'Não tem conta?' : 'Já tem conta?' }}
      <router-link :to="isLogin ? '/cadastro' : '/login'"><b>{{ isLogin ? 'Cadastre-se' : 'Entrar' }}</b></router-link>
    </p>
  </div>
</template>
