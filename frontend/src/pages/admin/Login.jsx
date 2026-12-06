import React, { useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Coffee,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../../features/admin/AuthProvider.jsx';

const highlights = [
  { icon: Coffee, label: 'Kelola katalog menu dan varian' },
  { icon: CalendarDays, label: 'Publikasikan jadwal event' },
  { icon: MessageSquare, label: 'Baca percakapan pelanggan' },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (user) return <Navigate to="/admin/menus" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');

    if (!email.trim()) return setErrorMessage('Email wajib diisi.');
    if (!/\S+@\S+\.\S+/.test(email.trim())) return setErrorMessage('Format email tidak valid.');
    if (!password) return setErrorMessage('Kata sandi wajib diisi.');

    setIsSubmitting(true);
    const result = await login(email.trim(), password);
    setIsSubmitting(false);

    if (result.success) navigate('/admin/menus');
    else setErrorMessage(result.error);
  };

  return (
    <div className="grid min-h-screen bg-cream lg:grid-cols-[1.02fr_0.98fr]">
      <div className="relative hidden overflow-hidden bg-espresso p-10 text-cream lg:flex lg:flex-col lg:justify-between lg:p-16">
        <div
          className="pointer-events-none absolute -right-28 -top-32 h-[28rem] w-[28rem] rounded-full bg-terracotta/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-24 h-[24rem] w-[24rem] rounded-full bg-sage/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-3">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-espresso p-1 shadow-soft">
              <img src="/logo-himar-mark.png" alt="" className="h-full w-full object-contain" />
            </span>
            <span>
              <img src="/logo-himar-wordmark.png" alt="Himar Coffee" className="h-auto w-40 object-contain" />
              <span className="mt-1.5 block text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-cream/50">
                Garut
              </span>
            </span>
          </Link>
        </div>

        <div className="relative max-w-lg">
          <span className="eyebrow eyebrow-light">Ruang kerja admin</span>
          <h1 className="mt-6 font-display text-5xl leading-[0.98] text-cream xl:text-6xl">
            Atur apa yang pelanggan temukan di Himar.
          </h1>
          <p className="mt-6 max-w-md text-sm leading-7 text-cream/65">
            Kelola menu, jadwal event, dan percakapan pelanggan dari satu tempat.
          </p>

          <ul className="mt-9 grid gap-3">
            {highlights.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="flex items-center gap-3 rounded-2xl border border-cream/10 bg-cream/[0.06] px-4 py-3 text-sm text-cream/80 backdrop-blur-sm"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream/10 text-cream">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs leading-5 text-cream/40">
          Gunakan akun admin yang sudah terdaftar di Supabase Auth.
        </p>
      </div>

      <div className="flex items-center justify-center px-5 py-12 md:px-10">
        <div className="w-full max-w-md">
          <div className="flex items-center justify-between gap-4">
            <Link to="/" className="link-arrow text-muted hover:text-espresso">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Kembali ke web publik
            </Link>
            <Link to="/" className="flex items-center gap-2 lg:hidden" aria-label="Himar Coffee">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-espresso p-1">
                <img src="/logo-himar-mark.png" alt="" className="h-full w-full object-contain" />
              </span>
            </Link>
          </div>

          <div className="mt-12">
            <span className="eyebrow">Masuk</span>
            <h2 className="mt-5 font-display text-4xl leading-[1.02] text-espresso md:text-5xl">
              Selamat datang kembali.
            </h2>
            <p className="mt-4 text-sm leading-7 text-muted">
              Masuk untuk memperbarui menu dan jadwal yang tampil di web Himar.
            </p>
          </div>

          {errorMessage && (
            <div
              className="mt-7 flex items-start gap-3 rounded-2xl border border-terracotta/25 bg-terracotta/5 px-4 py-3 text-sm leading-6 text-espresso-soft"
              role="alert"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 grid gap-5">
            <div>
              <label htmlFor="admin-email" className="field-label">
                Email
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-terracotta"
                  aria-hidden="true"
                />
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nama@email.com"
                  className="input pl-11"
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="field-label">
                Kata sandi
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-terracotta"
                  aria-hidden="true"
                />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="input pl-11 pr-14"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-1 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-cream-deep hover:text-espresso"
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

            <button type="submit" disabled={isSubmitting} className="btn btn-primary btn-lg mt-2 w-full">
              {isSubmitting ? 'Memeriksa akses…' : 'Masuk ke ruang kerja'}
            </button>
          </form>

          <p className="mt-8 text-center text-[0.68rem] leading-5 text-muted">
            Akses khusus pengelola Himar Coffee Garut.
          </p>
        </div>
      </div>
    </div>
  );
}
