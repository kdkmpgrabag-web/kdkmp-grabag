import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import {
  Activity, AlertCircle, Check, ChevronDown, Download, FileSpreadsheet,
  Home, LogOut, Menu, Pencil, Plus, Search, Shield, Trash2, Users,
  UserRound, X, RefreshCw, LockKeyhole, Database, ClipboardList
} from 'lucide-react';
import './style.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase = url && key ? createClient(url, key) : null;

const emptyForm = {
  nik: '', no_kk: '', nama_pelanggan: '', nama_kepala_keluarga: '',
  alamat: '', dusun: '', no_hp: ''
};

function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [booting, setBooting] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState([]);
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    if (!supabase) { setBooting(false); return; }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setBooting(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) setProfile(null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadProfile();
  }, [session]);

  async function loadProfile() {
    const { data, error } = await supabase.from('petugas')
      .select('id,nama,role,aktif').eq('id', session.user.id).maybeSingle();
    if (error) setError('Tidak dapat membaca profil petugas: ' + error.message);
    else if (!data || !data.aktif) setError('Akun belum terdaftar sebagai petugas aktif. Hubungi Admin KDKMP Grabag.');
    else { setProfile(data); loadCustomers(); }
  }

  async function signIn(e) {
    e.preventDefault(); setLoginError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setLoginError('Login gagal. Periksa email dan password.');
  }

  async function signOut() {
    await supabase.auth.signOut();
    setRows([]); setProfile(null); setError('');
  }

  async function loadCustomers() {
    setLoading(true); setError('');
    const { data, error } = await supabase.from('pelanggan')
      .select('id,nik,no_kk,nama_pelanggan,nama_kepala_keluarga,alamat,dusun,no_hp,created_at,updated_at')
      .order('created_at', { ascending: false }).limit(2000);
    if (error) setError('Gagal memuat pelanggan: ' + error.message);
    else setRows(data || []);
    setLoading(false);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(r =>
      [r.nik, r.no_kk, r.nama_pelanggan, r.nama_kepala_keluarga, r.alamat, r.dusun]
        .some(v => (v || '').toLowerCase().includes(q))
    );
  }, [rows, query]);

  const uniqueKK = useMemo(() => new Set(rows.map(r => r.no_kk)).size, [rows]);

  function openAdd() {
    setEditing(null); setForm(emptyForm); setError(''); setModal(true);
  }
  function openEdit(row) {
    setEditing(row); setForm({
      nik: row.nik || '', no_kk: row.no_kk || '',
      nama_pelanggan: row.nama_pelanggan || '',
      nama_kepala_keluarga: row.nama_kepala_keluarga || '',
      alamat: row.alamat || '', dusun: row.dusun || '', no_hp: row.no_hp || ''
    }); setError(''); setModal(true);
  }

  async function saveCustomer(e) {
    e.preventDefault(); setSaving(true); setError(''); setNotice('');
    if (!/^\d{16}$/.test(form.nik) || !/^\d{16}$/.test(form.no_kk)) {
      setError('NIK dan nomor KK harus terdiri dari tepat 16 angka.'); setSaving(false); return;
    }
    const payload = { ...form, nik: form.nik.trim(), no_kk: form.no_kk.trim(),
      nama_pelanggan: form.nama_pelanggan.trim(), nama_kepala_keluarga: form.nama_kepala_keluarga.trim(),
      alamat: form.alamat.trim(), dusun: form.dusun.trim(), no_hp: form.no_hp.trim() || null };
    let result;
    if (editing) result = await supabase.from('pelanggan').update(payload).eq('id', editing.id);
    else result = await supabase.from('pelanggan').insert({ ...payload, created_by: session.user.id });
    if (result.error) {
      if (result.error.code === '23505') setError('NIK ini sudah terdaftar. Periksa data pelanggan sebelum menyimpan.');
      else setError('Gagal menyimpan: ' + result.error.message);
    } else {
      setModal(false); setNotice(editing ? 'Data pelanggan berhasil diperbarui.' : 'Pelanggan berhasil ditambahkan.');
      await loadCustomers();
    }
    setSaving(false);
  }

  async function deleteCustomer(row) {
    if (!window.confirm(`Hapus data ${row.nama_pelanggan}? Tindakan ini hanya untuk Admin.`)) return;
    const { error } = await supabase.from('pelanggan').delete().eq('id', row.id);
    if (error) setError('Tidak dapat menghapus data: ' + error.message);
    else { setNotice('Data pelanggan dihapus.'); loadCustomers(); }
  }

  async function loadHistory() {
    const { data, error } = await supabase.from('riwayat_perubahan')
      .select('id,pelanggan_id,aksi,petugas_id,waktu').order('waktu', { ascending: false }).limit(100);
    if (error) setError('Riwayat hanya tersedia untuk Admin: ' + error.message);
    else { setHistory(data || []); setShowHistory(true); }
  }

  function exportCSV() {
    const headers = ['NIK','Nomor KK','Nama Pelanggan','Kepala Keluarga','Alamat','Dusun','Nomor HP'];
    const values = filtered.map(r => [r.nik,r.no_kk,r.nama_pelanggan,r.nama_kepala_keluarga,r.alamat,r.dusun,r.no_hp]);
    const csv = [headers, ...values].map(row => row.map(v => `"${String(v ?? '').replaceAll('"','""')}"`).join(',')).join('\r\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'data-pelanggan-lpg-kdkmp-grabag.csv'; a.click(); URL.revokeObjectURL(a.href);
  }

  if (!supabase) return <Setup />;
  if (booting) return <div className="center"><div className="spinner"/>Memeriksa sesi...</div>;
  if (!session) return <Login email={email} setEmail={setEmail} password={password} setPassword={setPassword} onSubmit={signIn} error={loginError}/>;
  if (!profile) return <div className="center"><div className="spinner"/><p>{error || 'Memuat profil petugas...'}</p><button className="secondary" onClick={signOut}>Keluar</button></div>;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenu ? 'open' : ''}`}>
      <div className="brand"><div className="brand-icon">K</div><div><b>KDKMP GRABAG</b><small>Pendataan LPG 3 Kg</small></div></div>
      <div className="nav-label">MENU UTAMA</div>
      <button className="nav active"><Home size={18}/> Dashboard</button>
      <button className="nav" onClick={openAdd}><Plus size={18}/> Tambah pelanggan</button>
      <button className="nav" onClick={() => document.getElementById('searchbox')?.focus()}><Search size={18}/> Cari pelanggan</button>
      {profile.role === 'admin' && <button className="nav" onClick={loadHistory}><Activity size={18}/> Riwayat perubahan</button>}
      <div className="sidebar-bottom"><div className="user-mini"><div className="avatar"><UserRound size={18}/></div><div><b>{profile.nama}</b><small>{profile.role === 'admin' ? 'Administrator' : 'Petugas'}</small></div></div><button className="nav logout" onClick={signOut}><LogOut size={18}/> Keluar</button></div>
    </aside>
    {mobileMenu && <div className="scrim" onClick={() => setMobileMenu(false)}/>}
    <main className="main">
      <header className="topbar"><button className="icon-button mobile-only" onClick={() => setMobileMenu(!mobileMenu)}><Menu/></button><div><span className="eyebrow">SISTEM INFORMASI KOPERASI</span><h1>Dashboard</h1></div><div className="top-user"><span className="status-dot"/> Online <b>{profile.nama}</b></div></header>
      <section className="content">
        <div className="welcome"><div><span>SELAMAT DATANG</span><h2>Pendataan Pelanggan LPG 3 Kg</h2><p>Kelola data pelanggan KDKMP Grabag dengan mudah dan aman.</p></div><div className="welcome-mark"><Database size={38}/></div></div>
        {error && <div className="alert error"><AlertCircle size={18}/>{error}<button onClick={() => setError('')}><X size={16}/></button></div>}
        {notice && <div className="alert success"><Check size={18}/>{notice}<button onClick={() => setNotice('')}><X size={16}/></button></div>}
        <div className="stats">
          <div className="stat-card"><div className="stat-icon green"><Users/></div><div><small>TOTAL PELANGGAN</small><strong>{rows.length}</strong><span>Data terdaftar</span></div></div>
          <div className="stat-card"><div className="stat-icon blue"><Home/></div><div><small>TOTAL KARTU KELUARGA</small><strong>{uniqueKK}</strong><span>Nomor KK unik</span></div></div>
          <div className="stat-card"><div className="stat-icon amber"><ClipboardList/></div><div><small>HASIL PENCARIAN</small><strong>{filtered.length}</strong><span>Sesuai kata kunci</span></div></div>
        </div>
        <div className="section-head"><div><h3>Data pelanggan</h3><p>Cari berdasarkan NIK, nomor KK, nama, atau alamat.</p></div><div className="actions"><button className="secondary" onClick={loadCustomers}><RefreshCw size={16}/> Segarkan</button><button className="secondary" onClick={exportCSV}><Download size={16}/> Ekspor CSV</button><button className="primary" onClick={openAdd}><Plus size={17}/> Tambah pelanggan</button></div></div>
        <div className="search-wrap"><Search size={19}/><input id="searchbox" value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari NIK, nomor KK, nama pelanggan, atau dusun..."/>{query && <button onClick={() => setQuery('')}><X size={17}/></button>}</div>
        <div className="table-card">
          <div className="table-top"><b>Daftar pelanggan</b><span>{filtered.length} data ditampilkan (maks. 2.000)</span></div>
          {loading ? <div className="empty"><div className="spinner"/>Memuat data...</div> : filtered.length === 0 ? <div className="empty"><Users size={32}/><b>Belum ada data pelanggan</b><span>Tambahkan pelanggan pertama untuk memulai pendataan.</span><button className="primary" onClick={openAdd}><Plus size={16}/> Tambah pelanggan</button></div> :
          <div className="table-scroll"><table><thead><tr><th>NIK</th><th>Nama pelanggan</th><th>Nomor KK</th><th>Alamat / Dusun</th><th>Nomor HP</th><th>Aksi</th></tr></thead><tbody>
            {filtered.map(r => <tr key={r.id}><td className="mono">{r.nik}</td><td><b>{r.nama_pelanggan}</b><small className="sub">{r.nama_kepala_keluarga ? 'KK: '+r.nama_kepala_keluarga : ''}</small></td><td className="mono">{r.no_kk}</td><td>{r.alamat}<small className="sub">{r.dusun || ''}</small></td><td>{r.no_hp || '—'}</td><td><div className="row-actions"><button title="Edit" onClick={() => openEdit(r)}><Pencil size={16}/></button>{profile.role === 'admin' && <button className="danger-icon" title="Hapus" onClick={() => deleteCustomer(r)}><Trash2 size={16}/></button>}</div></td></tr>)}
          </tbody></table></div>}
        </div>
        <footer>© {new Date().getFullYear()} KDKMP Grabag · Data pelanggan bersifat rahasia.</footer>
      </section>
    </main>
    {modal && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setModal(false)}><form className="modal" onSubmit={saveCustomer}><div className="modal-head"><div><span className="eyebrow">FORMULIR PELANGGAN</span><h2>{editing ? 'Edit data pelanggan' : 'Tambah pelanggan baru'}</h2></div><button type="button" className="icon-button" onClick={() => setModal(false)}><X/></button></div>
      <div className="form-grid">
        <label>NIK <em>Wajib · 16 digit</em><input required inputMode="numeric" maxLength="16" pattern="[0-9]{16}" value={form.nik} onChange={e => setForm({...form,nik:e.target.value.replace(/\D/g,'')})} placeholder="Masukkan 16 digit NIK"/></label>
        <label>Nomor KK <em>Wajib · 16 digit</em><input required inputMode="numeric" maxLength="16" pattern="[0-9]{16}" value={form.no_kk} onChange={e => setForm({...form,no_kk:e.target.value.replace(/\D/g,'')})} placeholder="Masukkan 16 digit nomor KK"/></label>
        <label>Nama pelanggan <em>Wajib</em><input required value={form.nama_pelanggan} onChange={e => setForm({...form,nama_pelanggan:e.target.value})} placeholder="Nama sesuai identitas"/></label>
        <label>Nama kepala keluarga<input value={form.nama_kepala_keluarga} onChange={e => setForm({...form,nama_kepala_keluarga:e.target.value})} placeholder="Nama kepala keluarga"/></label>
        <label className="full">Alamat lengkap <em>Wajib</em><textarea required rows="2" value={form.alamat} onChange={e => setForm({...form,alamat:e.target.value})} placeholder="RT/RW, jalan, dan alamat lengkap"/></label>
        <label>Dusun / wilayah<input value={form.dusun} onChange={e => setForm({...form,dusun:e.target.value})} placeholder="Nama dusun"/></label>
        <label>Nomor HP<input inputMode="tel" value={form.no_hp} onChange={e => setForm({...form,no_hp:e.target.value})} placeholder="Opsional"/></label>
      </div>
      {error && <div className="alert error">{error}</div>}
      <div className="modal-foot"><button type="button" className="secondary" onClick={() => setModal(false)}>Batal</button><button className="primary" disabled={saving}>{saving ? 'Menyimpan...' : <><Check size={16}/> Simpan data</>}</button></div>
    </form></div>}
    {showHistory && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setShowHistory(false)}><div className="modal"><div className="modal-head"><div><span className="eyebrow">AUDIT ADMIN</span><h2>Riwayat perubahan</h2></div><button className="icon-button" onClick={() => setShowHistory(false)}><X/></button></div><div className="history-list">{history.length ? history.map(h => <div className="history-item" key={h.id}><b>{h.aksi}</b><span>{h.pelanggan_id}</span><small>{new Date(h.waktu).toLocaleString('id-ID')}</small></div>) : <p>Belum ada riwayat.</p>}</div></div></div>}
  </div>;
}

function Login({ email, setEmail, password, setPassword, onSubmit, error }) {
  return <div className="login-page"><div className="login-card"><div className="login-brand"><div className="brand-icon large">K</div><div><b>KDKMP GRABAG</b><small>Sistem Pendataan LPG 3 Kg</small></div></div><div className="login-title"><span>SELAMAT DATANG</span><h1>Masuk ke akun Anda</h1><p>Gunakan akun Admin atau Petugas koperasi.</p></div><form onSubmit={onSubmit}><label>Email<input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} placeholder="nama@email.com"/></label><label>Password<input type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Masukkan password"/></label>{error && <div className="alert error"><AlertCircle size={17}/>{error}</div>}<button className="primary login-submit">Masuk <ChevronDown size={17}/></button></form><div className="login-note"><Shield size={16}/> Akses terbatas untuk petugas KDKMP Grabag.</div></div><div className="login-footer">KDKMP Grabag · Pendataan pelanggan LPG 3 Kg</div></div>;
}

function Setup() {
  return <div className="login-page"><div className="login-card"><div className="login-brand"><div className="brand-icon large">K</div><div><b>KDKMP GRABAG</b><small>Sistem Pendataan LPG 3 Kg</small></div></div><div className="alert error"><AlertCircle/> Konfigurasi Supabase belum ditemukan.</div><h2>Hubungkan database</h2><p>Buat file <b>.env</b> di folder proyek dengan isi berikut, lalu isi URL dan Publishable Key milik proyek Anda.</p><pre>VITE_SUPABASE_URL=https://project.supabase.co<br/>VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...</pre><p className="muted">Jangan memasukkan Secret Key ke aplikasi browser.</p></div></div>;
}

createRoot(document.getElementById('root')).render(<App />);
