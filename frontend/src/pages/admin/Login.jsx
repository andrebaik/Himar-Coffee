import React, { useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '../../features/admin/AuthProvider.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import HimarWordmark from '../../components/fx/HimarWordmark.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    <div className="grid min-h-screen bg-roast lg:grid-cols-[0.9fr_1.1fr]">
      <div className="hidden bg-roast-deep p-10 text-foam lg:flex lg:flex-col lg:justify-between lg:p-16">
        <div>
          <Link to="/" className="inline-flex items-center gap-3 text-sand" aria-label="Himar Coffee, ke web publik">
            <HimarEmblem title="" className="h-11 w-auto" />
            <HimarWordmark title="" className="h-5 w-auto" />
          </Link>
        </div>
        <div className="max-w-md">
          <p className="text-xs font-bold text-facet">Ruang kerja admin</p>
          <h1 className="display mt-5 text-5xl">Atur apa yang pelanggan temukan di Himar.</h1>
          <p className="mt-6 text-sm leading-7 text-foam/65">Pantau pesanan masuk, kelola menu, jadwal event, dan percakapan pelanggan dari satu tempat.</p>
        </div>
        <p className="text-xs text-foam/42">Gunakan akun admin yang sudah terdaftar di Supabase Auth.</p>
      </div>

      <div className="flex items-center justify-center px-5 py-12 md:px-10">
        <div className="w-full max-w-md">
          <Link to="/" className="text-xs font-bold text-husk transition hover:text-sand">Kembali ke web publik</Link>
          <div className="mt-12">
            <p className="text-xs font-bold text-facet">Masuk</p>
            <h2 className="headline mt-3 text-4xl">Selamat datang kembali.</h2>
            <p className="mt-5 text-sm leading-7 text-husk">Masuk untuk memperbarui menu dan jadwal yang tampil di web Himar.</p>
          </div>

          {errorMessage && <div className="mt-8 border-l-2 border-sand bg-crema-high px-4 py-3 text-sm leading-6 text-husk" role="alert">{errorMessage}</div>}

          <form onSubmit={handleSubmit} className="mt-8 grid gap-5">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-bold text-foam">Email</label>
              <div className="relative mt-3">
                <Mail className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-sand" aria-hidden="true" />
                <input id="admin-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@email.com" className="min-h-12 w-full border-b border-line-strong bg-transparent pl-8 pr-2 text-sm text-foam placeholder:text-husk/70 focus:border-sand focus:outline-none" autoComplete="email" />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-bold text-foam">Kata sandi</label>
              <div className="relative mt-3">
                <Lock className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-sand" aria-hidden="true" />
                <input id="admin-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan kata sandi" className="min-h-12 w-full border-b border-line-strong bg-transparent pl-8 pr-12 text-sm text-foam placeholder:text-husk/70 focus:border-sand focus:outline-none" autoComplete="current-password" />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute right-0 top-1/2 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center text-husk transition hover:text-sand" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={isSubmitting} className="btn-sand mt-3 min-h-12 disabled:cursor-wait disabled:opacity-50">
              {isSubmitting ? 'Memeriksa akses' : 'Masuk ke ruang kerja'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
