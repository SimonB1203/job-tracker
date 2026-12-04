import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { AuthLayout } from '../components/AuthLayout';
import { Button, FormError, TextField } from '../components/ui';
import { ApiError } from '../lib/api';
import { useMe, useRegister } from '../lib/auth';

export function RegisterPage() {
  const { data: user } = useMe();
  const register = useRegister();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (user) return <Navigate to="/" replace />;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    register.mutate(
      { email, password, name: name.trim() || undefined },
      { onSuccess: () => navigate('/') },
    );
  }

  // Les erreurs de validation de l'API s'affichent sous le bon champ
  const error = register.error instanceof ApiError ? register.error : undefined;
  const isFieldError = error?.code === 'VALIDATION_ERROR';

  return (
    <AuthLayout title="Créer un compte">
      <title>Créer un compte · Job Tracker</title>
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormError message={isFieldError ? undefined : register.error?.message} />
        <TextField
          label="Nom (facultatif)"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <TextField
          label="E-mail"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error?.fieldError('email')}
        />
        <TextField
          label="Mot de passe"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={error?.fieldError('password')}
        />
        <Button type="submit" className="w-full" disabled={register.isPending}>
          {register.isPending ? 'Création…' : 'Créer mon compte'}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        Déjà un compte ?{' '}
        <Link to="/login" className="font-medium text-slate-900 underline">
          Se connecter
        </Link>
      </p>
    </AuthLayout>
  );
}
