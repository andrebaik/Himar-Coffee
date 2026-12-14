import React, { useEffect, useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../features/admin/AuthProvider.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import HimarWordmark from '../../components/fx/HimarWordmark.jsx';
import useAdminTheme from '../../features/admin/useAdminTheme.js';

export default function Login() {
  useAdminTheme();
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Masuk admin | Himar Coffee Garut';
  }, []);

  if (user) return <Navigate to="/adminhimar/orders" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');

    if (!email.trim()) return setErrorMessage('Email wajib diisi.');
    if (!/\S+@\S+\.\S+/.test(email.trim())) return setErrorMessage('Format email tidak valid.');
    if (!password) return setErrorMessage('Kata sandi wajib diisi.');

    setIsSubmitting(true);
    const result = await login(email.trim(), password);
    setIsSubmitting(false);

    if (result.success) navigate('/adminhimar/orders');
    else setErrorMessage(result.error);
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-roast px-5 py-10 text-foam">
      <div className="adm-panel w-full max-w-[22rem] p-6">
        <Link
          to="/"
          className="mb-8 flex w-fit items-center gap-2.5 text-sand"
          aria-label="Himar Coffee, ke web publik"
        >
          <HimarEmblem title="" className="h-9 w-auto" />
          <HimarWordmark title="" className="h-4 w-auto" />
        </Link>

        <h1 className="text-2xl font-bold text-foam">Masuk admin</h1>

        {errorMessage && (
          <p role="alert" className="mt-4 border-l-2 border-bara py-0.5 pl-3 text-sm text-bara">
            {errorMessage}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-5 grid gap-4" noValidate>
          <div>
            <label htmlFor="admin-email" className="adm-label mb-1.5">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@email.com"
              autoComplete="email"
              aria-invalid={Boolean(errorMessage && (!email.trim() || !/\S+@\S+\.\S+/.test(email.trim())))}
              className="adm-input"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="adm-label mb-1.5">
              Kata sandi
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                aria-invalid={Boolean(errorMessage && !password)}
                className="adm-input pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-0 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center text-husk hover:text-foam"
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={isSubmitting} className="adm-btn-primary mt-1 w-full">
            {isSubmitting ? 'Memeriksa akses...' : 'Masuk'}
          </button>
        </form>

        <Link to="/" className="mt-6 inline-flex min-h-10 items-center text-sm text-husk underline-offset-4 hover:text-foam hover:underline">
          Kembali ke web publik
        </Link>
      </div>
    </main>
  );
}
