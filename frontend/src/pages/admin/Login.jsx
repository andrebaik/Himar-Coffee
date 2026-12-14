import React, { useEffect, useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '../../features/admin/AuthProvider.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import HimarWordmark from '../../components/fx/HimarWordmark.jsx';

const inputClass =
  'min-h-12 w-full rounded-2xl border border-line-strong bg-roast pl-11 pr-4 text-base text-foam placeholder:text-husk/80 transition-colors focus:border-sand sm:text-sm';

export default function Login() {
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
    <div className="grid min-h-screen bg-roast text-foam lg:grid-cols-[0.95fr_1.05fr]">
      <div className="hidden border-r border-line bg-roast-deep p-12 lg:flex lg:flex-col lg:justify-between xl:p-16">
        <Link
          to="/"
          className="inline-flex min-h-11 w-fit items-center gap-3 text-sand"
          aria-label="Himar Coffee, ke web publik"
        >
          <HimarEmblem title="" className="h-11 w-auto" />
          <HimarWordmark title="" className="h-5 w-auto" />
        </Link>

        <div className="max-w-md">
          <p className="display text-[clamp(2.5rem,3.8vw,3.5rem)] leading-[0.95]">
            Atur kedai dari satu layar.
          </p>
          <p className="prose-night mt-6 text-base">
            Pantau antrean kasir, pesanan online, QR meja, katalog menu, dan jadwal event Himar
            Coffee Garut.
          </p>
        </div>

        <p className="text-xs leading-5 text-husk">
          Masuk dengan akun admin Himar yang terdaftar di Supabase Auth.
        </p>
      </div>

      <main className="flex flex-col justify-center px-5 py-8 sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between gap-4 lg:hidden">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-2.5 text-sand"
              aria-label="Himar Coffee, ke web publik"
            >
              <HimarEmblem title="" className="h-9 w-auto" />
              <HimarWordmark title="" className="h-4 w-auto" />
            </Link>
            <Link to="/" className="link-night text-sm">
              Web publik
            </Link>
          </div>

          <Link to="/" className="link-night mb-6 hidden text-sm lg:inline-flex">
            Kembali ke web publik
          </Link>

          <section
            aria-labelledby="admin-login-title"
            className="rounded-[var(--radius-sheet)] border border-line bg-crema p-6 sm:p-8"
          >
            <h1 id="admin-login-title" className="headline text-3xl">
              Masuk ruang kerja
            </h1>
            <p className="mt-2 text-sm leading-6 text-husk">
              Gunakan email dan kata sandi admin untuk membuka panel Himar.
            </p>

            {errorMessage && (
              <div
                role="alert"
                className="mt-6 flex items-start gap-3 rounded-2xl border border-sand/45 bg-roast px-4 py-3 text-sm leading-6 text-sand"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 grid gap-5" noValidate>
              <div>
                <label htmlFor="admin-email" className="block text-sm font-semibold text-foam">
                  Email
                </label>
                <div className="relative mt-2">
                  <Mail
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-husk"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="nama@email.com"
                    autoComplete="email"
                    aria-invalid={Boolean(errorMessage && (!email.trim() || !/\S+@\S+\.\S+/.test(email.trim())))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-sm font-semibold text-foam">
                  Kata sandi
                </label>
                <div className="relative mt-2">
                  <Lock
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-husk"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Masukkan kata sandi"
                    autoComplete="current-password"
                    aria-invalid={Boolean(errorMessage && !password)}
                    className={`${inputClass} pr-14`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-husk transition hover:text-sand"
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-sand mt-2 min-h-12 w-full text-base disabled:opacity-50"
              >
                {isSubmitting ? 'Memeriksa akses...' : 'Masuk'}
              </button>
            </form>
          </section>

          <p className="mt-5 text-center text-xs leading-5 text-husk lg:hidden">
            Akses khusus akun admin Himar yang terdaftar di Supabase Auth.
          </p>
        </div>
      </main>
    </div>
  );
}
