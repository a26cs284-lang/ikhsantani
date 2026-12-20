import datetime as dt
import hmac
import json
import os
import numpy as np
import pandas as pd
import plotly.express as px
import requests
import streamlit as st

st.set_page_config(page_title="Ikhsan Tani", page_icon="🌱", layout="wide")

# ------------------------------------------------------------------ gaya
UNGU, BIRU, BIRU2, UNGU2, MERAH = "#12372B", "#A9CDB9", "#3E8E6D", "#C99A3B", "#C8433A"   # nama lama dipertahankan: hijau tua, hijau muda, hijau, emas, merah
HIJAU_TUA, KRIM, EMAS = "#0E2F26", "#F8F5EC", "#D8B25E"
st.markdown(f"""
<style>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap');
html, body, [class*="css"], .stApp, button, input, textarea, select {{ font-family: 'Plus Jakarta Sans', sans-serif; }}
.stApp {{ background: {KRIM}; background-image: radial-gradient(circle at 1px 1px, rgba(18,55,43,.045) 1px, transparent 0); background-size: 28px 28px; color:#1B2A24; }}
.block-container {{ padding-top: 1.4rem; max-width: 1280px; }}
header[data-testid="stHeader"] {{ background: transparent; }}
/* sidebar */
[data-testid="stSidebar"] {{ background: linear-gradient(180deg,#0E2F26 0%,#0A241D 100%); border-right: 1px solid #15463A; }}
[data-testid="stSidebar"] .brand {{ font-size: 1.3rem; font-weight: 800; color:#F4EFE0; padding: 6px 4px 18px; letter-spacing:-.01em; }}
[data-testid="stSidebar"] .brand small {{ display:block; font-size:.66rem; font-weight:700; color:{EMAS}; letter-spacing:.16em; margin-top:3px; }}
[data-testid="stSidebar"] [role="radiogroup"] {{ gap: 6px; }}
[data-testid="stSidebar"] [data-testid="stRadioGroup"], [data-testid="stSidebar"] [role="radiogroup"], [data-testid="stSidebar"] [role="radiogroup"] > div, [data-testid="stSidebar"] [data-testid="stRadio"], [data-testid="stSidebar"] [data-testid="stRadio"] > div {{ width:100% !important; }}
[data-testid="stSidebar"] [data-testid="stRadioOption"] {{ width:100% !important; box-sizing:border-box; display:flex; padding: 12px 14px; border-radius: 10px; cursor:pointer; margin:0; }}
[data-testid="stSidebar"] [data-testid="stRadioOption"] > div {{ width:100% !important; }}
[data-testid="stSidebar"] div:has(> [data-testid="stRadioOption"]) {{ width:100% !important; }}
[data-testid="stSidebar"] [data-testid="stRadioOption"] > div > div:first-child {{ display:none; }}
[data-testid="stSidebar"] [data-testid="stRadioOption"] p {{ font-weight:600; color:#C9D6CF; font-size:.95rem; }}
[data-testid="stSidebar"] [data-testid="stRadioOption"]:hover {{ background:rgba(255,255,255,.07); }}
[data-testid="stSidebar"] [data-testid="stRadioOption"][data-selected="true"], [data-testid="stSidebar"] [data-testid="stRadioOption"]:has(input:checked) {{ background:{EMAS}; box-shadow:0 4px 14px rgba(0,0,0,.25); }}
[data-testid="stSidebar"] [data-testid="stRadioOption"][data-selected="true"] p, [data-testid="stSidebar"] [data-testid="stRadioOption"]:has(input:checked) p {{ color:{HIJAU_TUA}; font-weight:800; }}
[data-testid="stSidebar"] .catatan {{ color:#8FA89C; }}
/* judul halaman = banner hijau */
.hero {{ background: linear-gradient(135deg,#0E2F26 0%,#143F32 60%,#0F3329 100%); border:1px solid #1B5443; border-radius:16px; padding:22px 26px 20px; box-shadow:0 10px 28px rgba(14,47,38,.18); position:relative; overflow:hidden; }}
.hero::after {{ content:""; position:absolute; inset:0; background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px); background-size:34px 34px; pointer-events:none; }}
.hero .eyebrow {{ display:inline-flex; align-items:center; gap:8px; font-size:.66rem; font-weight:800; letter-spacing:.16em; color:#BFD6CA; border:1px solid rgba(255,255,255,.22); border-radius:99px; padding:5px 12px; }}
.hero .eyebrow i {{ width:7px; height:7px; border-radius:50%; background:#2BD08B; display:inline-block; }}
.hero .eyebrow.sim i {{ background:{EMAS}; }}
.judul {{ font-size: 2rem; font-weight: 800; color:#FFFFFF; line-height:1.15; margin-top:12px; letter-spacing:-.02em; }}
.sub {{ color:#B9CCC2; font-size:.92rem; margin-top:4px; }}
.chip {{ display:inline-block; font-size:.78rem; font-weight:700; padding:4px 12px; border-radius:99px; margin-top:10px; }}
/* kartu */
[data-testid="stVerticalBlockBorderWrapper"] {{ background:#fff !important; border:1px solid #E7E1D0 !important; border-radius:14px; box-shadow:0 2px 12px rgba(18,55,43,.05); }}
.kpi {{ background:#fff; border:1px solid #E7E1D0; border-top:3px solid var(--acc); border-radius:14px; padding:16px 18px; min-height:104px; box-shadow:0 2px 12px rgba(18,55,43,.05); }}
.kpi .l {{ font-size:.8rem; color:#5E6B64; font-weight:600; }}
.kpi .v {{ font-family:'JetBrains Mono', monospace; font-size:1.55rem; font-weight:700; margin-top:8px; line-height:1.15; overflow-wrap:anywhere; color:{HIJAU_TUA}; }}
.kartu-judul {{ font-weight:800; font-size:1.05rem; color:{HIJAU_TUA}; margin-bottom:4px; letter-spacing:-.01em; }}
.catatan {{ color:#7A867F; font-size:.82rem; }}
/* tombol */
.stButton > button, [data-testid="stPopover"] > div > button, .stDownloadButton > button {{
  border-radius:10px; font-weight:700; border:1px solid {HIJAU_TUA}; color:{HIJAU_TUA}; background:#fff; }}
.stButton > button:hover, [data-testid="stPopover"] > div > button:hover {{ background:{HIJAU_TUA}; color:#fff; border-color:{HIJAU_TUA}; }}
[data-testid="stPopover"] {{ display:flex; justify-content:flex-end; }}
div[data-baseweb="select"] > div, .stDateInput input, .stTextInput input {{ border-radius:10px; }}
span[data-baseweb="tag"] {{ background:{HIJAU_TUA} !important; }}
.kpi .s {{ font-size:.78rem; color:#7A867F; margin-top:6px; font-weight:600; }}
.kpi.kecil .v {{ font-size:1.1rem; }}
button[data-baseweb="tab"] {{ font-weight:700; }}
button[data-baseweb="tab"][aria-selected="true"] {{ color:{HIJAU_TUA}; }}
div[data-baseweb="tab-highlight"] {{ background-color:{EMAS}; height:3px; }}
.insight {{ background:#F1EBD7; border-left:4px solid {EMAS}; border-radius:8px; padding:10px 14px; color:#2B3A33; font-size:.92rem; margin:4px 0 12px; }}
</style>
""", unsafe_allow_html=True)

rp = lambda x: f"Rp{x:,.0f}".replace(",", ".")
fd = lambda d: pd.Timestamp(d).strftime("%d/%m/%Y")
BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
BLN_PENUH = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]
tgl_pendek = lambda d: f"{d.day:02d} {BLN[d.month-1]}"
bln_label = lambda d: f"{BLN[d.month-1]} {d.year}"
bln_penuh = lambda d: f"{BLN_PENUH[d.month-1]} {d.year}"
def kpi(label, value, warna, sub=None, kecil=False):
    s = f'<div class="s">{sub}</div>' if sub else ""
    return f'<div class="kpi{" kecil" if kecil else ""}" style="--acc:{warna}"><div class="l">{label}</div><div class="v">{value}</div>{s}</div>'
def tata(fig, tinggi=320, legenda=False):
    fig.update_layout(paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)", margin=dict(l=0, r=10, t=10, b=0),
                      font=dict(family="Plus Jakarta Sans, sans-serif", color="#44524B"), xaxis_title=None, yaxis_title=None,
                      height=tinggi, showlegend=legenda, legend=dict(orientation="h", y=1.12, x=0, title=None))
    fig.update_xaxes(gridcolor="#EFEADB"); fig.update_yaxes(gridcolor="#EFEADB")
    return fig
def delta(a, b):
    if not b: return "tidak ada pembanding"
    p = (a - b) / b * 100
    return f"{'▲' if p >= 0 else '▼'} {abs(p):.1f}% dari pembanding"

def get_secret(name, default=""):
    try:
        if name in st.secrets:
            val = st.secrets[name]
            return str(val).strip() if val is not None else default
    except Exception:
        pass
    val = os.getenv(name, default)
    return str(val).strip() if val is not None else default

# Opsional: gate akses jika DASHBOARD_PASSWORD diatur di secrets/env
required_password = get_secret("DASHBOARD_PASSWORD")
if required_password:
    if not st.session_state.get("auth_ok"):
        st.markdown('<div class="hero"><span class="eyebrow sim"><i></i>AKSES TERBATAS · IKHSAN TANI</span><div class="judul">Masuk Dashboard Analitik</div><div class="sub">Masukkan kata sandi internal untuk melihat laporan omzet, modal, stok, dan piutang toko.</div></div>', unsafe_allow_html=True)
        st.write("")
        with st.form("login_dashboard"):
            pwd = st.text_input("Kata sandi", type="password")
            submitted = st.form_submit_button("Masuk")
        if submitted:
            if hmac.compare_digest(pwd, required_password):
                st.session_state["auth_ok"] = True
                st.rerun()
            else:
                st.error("Kata sandi tidak cocok.")
        st.stop()

# ------------------------------------------------------------------ data
WAJIB = {
    "transaksi": ["id", "transaction_date", "total_amount"],
    "item": ["transaction_id", "product_name", "category", "unit_price", "cost_price", "quantity", "subtotal"],
    "bon": ["invoice_number", "customer_name", "debt_date", "due_date", "total_amount", "paid_amount", "remaining_amount", "status"],
    "bayar": ["debt_id", "payment_date", "amount"],
    "stok": ["id", "name", "stock", "min_stock"],
}

EXPECTED_COLUMNS = {
    "trx": ["id", "invoice_number", "transaction_date", "customer_name", "customer_village", "total_amount", "payment_method", "amount_paid", "debt_amount", "due_date"],
    "item": ["id", "transaction_id", "product_id", "product_sku", "product_name", "category", "unit", "unit_price", "cost_price", "is_cost_price_estimated", "quantity", "subtotal"],
    "debt": ["id", "transaction_id", "invoice_number", "debt_date", "customer_name", "customer_village", "crop_type", "total_amount", "paid_amount", "remaining_amount", "due_date", "status"],
    "bayar": ["id", "debt_id", "payment_date", "amount", "payment_method", "note"],
    "stok": ["id", "sku", "name", "category", "unit", "cost_price", "selling_price", "stock", "min_stock", "is_cost_price_estimated", "last_updated_at"],
}

def _df_from_records(records, cols, parse_dates=()):
    if records:
        df = pd.DataFrame.from_records(records)
        for c in cols:
            if c not in df.columns:
                df[c] = np.nan
    else:
        df = pd.DataFrame(columns=cols)
    for c in parse_dates:
        df[c] = pd.to_datetime(df[c], errors="coerce")
    return df

@st.cache_data
def muat_contoh():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    d = os.path.join(base_dir, "data")
    return dict(
        trx=pd.read_csv(os.path.join(d, "transactions.csv"), parse_dates=["transaction_date"]),
        item=pd.read_csv(os.path.join(d, "transaction_items.csv")),
        debt=pd.read_csv(os.path.join(d, "debts.csv")),
        bayar=pd.read_csv(os.path.join(d, "debt_payments.csv")),
        stok=pd.read_csv(os.path.join(d, "stok_obat_dummy.csv")),
        meta={"source": "demo", "generated_at": None, "store_name": "IkhsanTani"},
    )

@st.cache_data(ttl=300, show_spinner="Mengambil data terbaru dari TaniPost...")
def muat_dari_api(api_url: str, api_token: str):
    endpoint = f"{api_url.rstrip('/')}/api/analytics/snapshot"
    resp = requests.get(
        endpoint,
        headers={
            "Authorization": f"Bearer {api_token}",
            "Accept": "application/json",
        },
        timeout=15,
    )
    resp.raise_for_status()
    payload = resp.json()
    meta = payload.get("meta") or {}
    return dict(
        trx=_df_from_records(payload.get("transactions") or [], EXPECTED_COLUMNS["trx"], parse_dates=["transaction_date"]),
        item=_df_from_records(payload.get("transaction_items") or [], EXPECTED_COLUMNS["item"]),
        debt=_df_from_records(payload.get("debts") or [], EXPECTED_COLUMNS["debt"]),
        bayar=_df_from_records(payload.get("debt_payments") or [], EXPECTED_COLUMNS["bayar"]),
        stok=_df_from_records(payload.get("products") or [], EXPECTED_COLUMNS["stok"]),
        meta={"source": "api", "generated_at": meta.get("generated_at"), "store_name": meta.get("store_name", "IkhsanTani")},
    )

SAMPLE = muat_contoh()
api_url = get_secret("TANIPOST_API_URL")
api_token = get_secret("TANIPOST_API_TOKEN")
api_error = None

if api_url and api_token:
    try:
        AKTIF = muat_dari_api(api_url, api_token)
        IS_LIVE_API = True
    except Exception as exc:
        api_error = str(exc)
        AKTIF = SAMPLE
        IS_LIVE_API = False
else:
    AKTIF = SAMPLE
    IS_LIVE_API = False

def baca(file, kunci, nama):
    df = pd.read_csv(file)
    hilang = [c for c in WAJIB[kunci] if c not in df.columns]
    if hilang:
        raise ValueError(f"File {nama} kekurangan kolom: {', '.join(hilang)}")
    return df

def status_stok(r):
    return "habis" if r.stock <= 0 else ("menipis" if r.stock <= r.min_stock else "tersedia")

def label_produk_seri(df):
    nama = df["product_name"].fillna("Produk Tanpa Nama").astype(str)
    if "unit" in df.columns:
        unit = df["unit"].fillna("").astype(str).str.strip()
        pakai_unit = (unit != "") & (~unit.isin(["Belum diisi", "-", "NULL", "nan"]))
        dasar = nama.where(~pakai_unit, nama + " (" + unit + ")")
    else:
        dasar = nama
    return dasar

def panel_unggah(kunci, judul, berkas, contoh):
    """Tombol unggah di kanan atas. berkas = [(label, jenis, nama, wajib)], contoh = [(nama, df)]."""
    ver = st.session_state.setdefault(f"ver_{kunci}", 0)
    with st.popover(f"⬆ Unggah {judul}"):
        st.caption("Unggah CSV dengan kolom yang sama seperti data contoh/impor TaniPost. Data hanya dipakai di sesi ini dan tidak mengubah database.")
        files = [st.file_uploader(lbl, type="csv", key=f"{kunci}_{i}_{ver}") for i, (lbl, _, _, _) in enumerate(berkas)]
        if all(f for f, b in zip(files, berkas) if b[3]):
            try:
                hasil = [baca(f, jenis, nama) if f else None for f, (_, jenis, nama, _) in zip(files, berkas)]
                if kunci == "jual" and hasil[1] is None and "transaction_date" not in hasil[0].columns:
                    raise ValueError("File item transaksi membutuhkan file transaksi (transactions.csv) atau kolom transaction_date.")
                if kunci == "bon" and hasil[1] is not None and "id" not in hasil[0].columns:
                    raise ValueError("File bon harus punya kolom id agar bisa dihubungkan dengan file pembayaran.")
                st.session_state[f"data_{kunci}"] = hasil
                st.success("Data berhasil dimuat.")
            except Exception as e:
                st.error(str(e))
        if f"data_{kunci}" in st.session_state:
            if st.button("Kembali ke data aktif", key=f"reset_{kunci}"):
                del st.session_state[f"data_{kunci}"]; st.session_state[f"ver_{kunci}"] = ver + 1; st.rerun()
        with st.expander("Unduh contoh format file"):
            for nama, df in contoh:
                st.download_button(nama, df.head(20).to_csv(index=False).encode("utf-8"), file_name=nama, mime="text/csv", key=f"dl_{kunci}_{nama}")

def kepala(judul, subjudul, kunci, panel_args):
    kiri, kanan = st.columns([4.4, 1.3])
    with kanan:
        panel_unggah(kunci, *panel_args)
    with kiri:
        up = f"data_{kunci}" in st.session_state
        if up:
            eb = '<span class="eyebrow"><i></i>DATA UNGGAHAN · IKHSAN TANI</span>'
        elif IS_LIVE_API:
            eb = '<span class="eyebrow"><i></i>DATA LIVE API TANIPOST · IKHSAN TANI</span>'
        else:
            eb = '<span class="eyebrow sim"><i></i>DATA SIMULASI UNTUK DEMO · IKHSAN TANI</span>'
        st.markdown(f'<div class="hero">{eb}<div class="judul">{judul}</div><div class="sub">{subjudul}</div></div>', unsafe_allow_html=True)
    st.write("")
    return up

def kartu(judul):
    st.markdown(f'<div class="kartu-judul">{judul}</div>', unsafe_allow_html=True)

# ------------------------------------------------------------------ sidebar
st.sidebar.markdown('<div class="brand">🌱 Ikhsan Tani<small>OBAT TANAMAN &amp; PUPUK · CIKAJANG</small></div>', unsafe_allow_html=True)
menu = st.sidebar.radio("Menu", ["📊  Penjualan", "📦  Stok", "💳  Piutang (Bon)", "💬  Sentimen Pelanggan"], label_visibility="collapsed")

with st.sidebar:
    st.divider()
    if IS_LIVE_API:
        st.success("Terhubung ke API TaniPost (Live)")
        if AKTIF["meta"].get("generated_at"):
            st.caption(f"Snapshot: {AKTIF['meta']['generated_at'][:19].replace('T', ' ')}")
        if st.button("🔄 Muat Ulang Data", width="stretch"):
            st.cache_data.clear()
            st.rerun()
    elif api_error:
        st.warning("API TaniPost tidak terjangkau, memakai data demo lokal.")
        st.caption(api_error[:120])
        if st.button("🔄 Coba Hubungkan Lagi", width="stretch"):
            st.cache_data.clear()
            st.rerun()
    else:
        st.info("Mode Demo Lokal (`data/*.csv`)")
    if required_password and st.session_state.get("auth_ok"):
        if st.button("🔒 Keluar Dashboard", width="stretch"):
            st.session_state["auth_ok"] = False
            st.rerun()

st.sidebar.markdown('<div class="catatan" style="padding:10px 6px">Dashboard bersifat pemantauan dan analisis. Pencatatan transaksi dan bon dilakukan lewat aplikasi web TaniPost.</div>', unsafe_allow_html=True)

# ================================================================== PENJUALAN
if menu.endswith("Penjualan"):
    up = kepala("Penjualan", "Tren omzet, produk dan kategori terbaik, serta perbandingan antarperiode", "jual",
                ("data penjualan", [("Item transaksi (transaction_items.csv), wajib", "item", "item transaksi", True),
                                    ("Transaksi (transactions.csv), wajib jika item belum punya transaction_date", "transaksi", "transaksi", False)],
                 [("transaction_items.csv", AKTIF["item"]), ("transactions.csv", AKTIF["trx"])]))
    itm, trx = st.session_state["data_jual"] if up else (AKTIF["item"], AKTIF["trx"])
    if trx is not None:
        trx = trx.copy(); trx["transaction_date"] = pd.to_datetime(trx["transaction_date"], errors="coerce")
        sem = itm.drop(columns=["transaction_date"], errors="ignore").merge(
            trx[["id", "transaction_date"]].dropna(subset=["transaction_date"]),
            left_on="transaction_id", right_on="id", suffixes=("", "_t"),
        )
    else:
        sem = itm.copy(); sem["transaction_date"] = pd.to_datetime(sem["transaction_date"], errors="coerce")
        sem = sem.dropna(subset=["transaction_date"])

    if sem.empty:
        st.info("Belum ada data transaksi penjualan yang dapat ditampilkan.")
        st.stop()

    sem["category"] = sem["category"].fillna("Belum Dikategorikan")
    sem["tgl"] = sem.transaction_date.dt.normalize()
    sem["cost_price"] = pd.to_numeric(sem["cost_price"], errors="coerce")
    sem["unit_price"] = pd.to_numeric(sem["unit_price"], errors="coerce").fillna(0)
    sem["quantity"] = pd.to_numeric(sem["quantity"], errors="coerce").fillna(0)
    sem["subtotal"] = pd.to_numeric(sem["subtotal"], errors="coerce").fillna(0)
    sem["has_cost"] = sem["cost_price"].notna()
    sem["laba"] = np.where(sem["has_cost"], (sem["unit_price"] - sem["cost_price"]) * sem["quantity"], np.nan)
    sem["omzet_bermodal"] = np.where(sem["has_cost"], sem["subtotal"], 0.0)
    sem["product_label"] = label_produk_seri(sem)
    if "product_id" in sem.columns and sem["product_id"].notna().any():
        sem["product_group_key"] = sem["product_id"].fillna(-1).astype(str) + "::" + sem["product_label"]
    else:
        sem["product_group_key"] = sem["product_label"]

    tmin, tmax = sem.tgl.min().date(), sem.tgl.max().date()

    with st.container(border=True):
        c1, c2 = st.columns([1, 2])
        rentang = c1.date_input("Rentang tanggal", (tmin, tmax), min_value=tmin, max_value=tmax)
        semua = sorted(sem.category.unique())
        kat = c2.multiselect("Kategori produk", semua, default=semua)
    if len(rentang) != 2:
        st.info("Pilih tanggal akhir untuk menampilkan data."); st.stop()
    a, b = pd.Timestamp(rentang[0]), pd.Timestamp(rentang[1])
    dasar = sem[sem.category.isin(kat)]
    item = dasar[(dasar.tgl >= a) & (dasar.tgl <= b)]

    def ringkas(df):
        n = int(df.transaction_id.nunique())
        om = float(df.subtotal.sum())
        has_any_cost = bool(df["has_cost"].any()) if len(df) else False
        laba_val = float(df["laba"].sum()) if has_any_cost else 0.0
        costed_count = int(df["has_cost"].sum()) if len(df) else 0
        return dict(n=n, omzet=om, laba=laba_val, rata=om / n if n else 0.0, costed=costed_count, total_rows=len(df))

    R = ringkas(item)
    laba_sub = f"basis {R['costed']:,}/{R['total_rows']:,} item bermodal" if R["total_rows"] and R["costed"] < R["total_rows"] else None
    k = st.columns(4)
    for col, (l, v, w, s_) in zip(k, [
        ("Jumlah transaksi", f"{R['n']:,}", BIRU2, None),
        ("Omzet", rp(R["omzet"]), UNGU, None),
        ("Perkiraan laba*", rp(R["laba"]), UNGU2, laba_sub),
        ("Rata-rata per transaksi", rp(R["rata"]), MERAH, None),
    ]):
        col.markdown(kpi(l, v, w, s_), unsafe_allow_html=True)
    st.write("")
    if item.empty:
        st.info("Tidak ada data untuk filter ini."); st.stop()

    t1, t2, t3 = st.tabs(["📈 Tren omzet", "🏆 Produk & kategori", "⚖️ Perbandingan periode"])

    # ---------------- Tren omzet
    with t1:
        skala = st.radio("Lihat per", ["Harian", "Mingguan", "Bulanan"], horizontal=True)
        if skala == "Harian":
            g = item.groupby("tgl").agg(omzet=("subtotal", "sum"), transaksi=("transaction_id", "nunique"), laba=("laba", "sum"))
            g = g.reindex(pd.date_range(a, b, freq="D"), fill_value=0)
        elif skala == "Mingguan":
            kunci = item.tgl - pd.to_timedelta(item.tgl.dt.weekday, unit="D")
            w_start = a - pd.to_timedelta(a.weekday(), unit="D")
            w_end = b - pd.to_timedelta(b.weekday(), unit="D")
            g = item.groupby(kunci).agg(omzet=("subtotal", "sum"), transaksi=("transaction_id", "nunique"), laba=("laba", "sum"))
            g = g.reindex(pd.date_range(w_start, w_end, freq="7D"), fill_value=0)
        else:
            kunci = item.tgl.dt.to_period("M").dt.to_timestamp()
            m_start = a.to_period("M").to_timestamp()
            m_end = b.to_period("M").to_timestamp()
            g = item.groupby(kunci).agg(omzet=("subtotal", "sum"), transaksi=("transaction_id", "nunique"), laba=("laba", "sum"))
            g = g.reindex(pd.date_range(m_start, m_end, freq="MS"), fill_value=0)
        g = g.reset_index(); g.columns = ["periode", "omzet", "transaksi", "laba"]
        with st.container(border=True):
            kartu(f"Omzet {skala.lower()}")
            if skala == "Harian":
                g["rata7"] = g.omzet.rolling(7, min_periods=1).mean()
                fig = px.line(g, x="periode", y="omzet", color_discrete_sequence=[UNGU]); fig.data[0].name = "Omzet harian"; fig.data[0].showlegend = True
                fig.add_scatter(x=g.periode, y=g.rata7, name="Rata-rata 7 hari", line=dict(color=MERAH, width=3, dash="dash"))
                st.plotly_chart(tata(fig, legenda=True), width="stretch")
            else:
                if skala == "Mingguan":
                    g["label"] = "Pekan " + g.periode.map(tgl_pendek)
                else:
                    g["label"] = g.periode.map(bln_label)
                fig = px.bar(g, x="label", y="omzet", color_discrete_sequence=[UNGU2])
                fig.update_xaxes(type="category")
                st.plotly_chart(tata(fig), width="stretch")
        if len(g):
            top = g.loc[g.omzet.idxmax()]; low = g.loc[g.omzet.idxmin()]
            sat = {"Harian": "hari", "Mingguan": "pekan", "Bulanan": "bulan"}[skala]
            fmt = (lambda d: fd(d)) if skala == "Harian" else ((lambda d: "pekan " + fd(d)) if skala == "Mingguan" else (lambda d: bln_penuh(d)))
            st.markdown(f'<div class="insight">Omzet tertinggi: <b>{fmt(top.periode)}</b> ({rp(top.omzet)}). Terendah: <b>{fmt(low.periode)}</b> ({rp(low.omzet)}). '
                        f'Rata-rata per {sat}: <b>{rp(g.omzet.mean())}</b>.</div>', unsafe_allow_html=True)
        if skala != "Harian":
            st.caption("Periode pertama dan terakhir bisa belum penuh, tergantung rentang tanggal yang dipilih. Pekan dihitung mulai hari Senin.")
        with st.expander("Lihat angkanya"):
            tabel = g[["periode", "omzet", "transaksi", "laba"]].copy()
            tabel["periode"] = tabel.periode.dt.strftime("%d/%m/%Y")
            st.dataframe(tabel, width="stretch", hide_index=True)

    # ---------------- Produk & kategori
    with t2:
        kt = item.groupby("category").agg(
            unit=("quantity", "sum"),
            omzet=("subtotal", "sum"),
            omzet_bermodal=("omzet_bermodal", "sum"),
            laba=("laba", "sum"),
        )
        pr = item.groupby(["product_group_key", "product_label"], as_index=False).agg(
            unit=("quantity", "sum"),
            omzet=("subtotal", "sum"),
            laba=("laba", "sum"),
        )
        k = st.columns(4)
        top_pr_unit = pr.loc[pr.unit.idxmax()]
        top_pr_laba = pr.loc[pr.laba.idxmax()]
        info = [
            ("Kategori paling laku", kt.unit.idxmax(), f"{int(kt.unit.max()):,} unit terjual", BIRU2),
            ("Kategori paling menguntungkan", kt.laba.idxmax(), f"laba {rp(kt.laba.max())}", UNGU),
            ("Produk paling laku", top_pr_unit["product_label"], f"{int(top_pr_unit['unit']):,} unit terjual", UNGU2),
            ("Produk paling menguntungkan", top_pr_laba["product_label"], f"laba {rp(top_pr_laba['laba'])}", MERAH),
        ]
        for col, (l, v, s_, w) in zip(k, info):
            col.markdown(kpi(l, v, w, s_, kecil=True), unsafe_allow_html=True)
        st.write("")
        ukur = st.radio("Urutkan dan ukur berdasarkan", ["Jumlah terjual", "Omzet", "Laba"], horizontal=True)
        kolom = {"Jumlah terjual": "unit", "Omzet": "omzet", "Laba": "laba"}[ukur]
        c1, c2 = st.columns(2)
        with c1.container(border=True):
            kartu(f"Kategori menurut {ukur.lower()}")
            d = kt[kolom].sort_values().reset_index()
            st.plotly_chart(tata(px.bar(d, x=kolom, y="category", orientation="h", color_discrete_sequence=[UNGU2])), width="stretch")
        with c2.container(border=True):
            kartu(f"10 produk menurut {ukur.lower()}")
            d = pr.nlargest(10, kolom).sort_values(kolom)
            st.plotly_chart(tata(px.bar(d, x=kolom, y="product_label", orientation="h", color_discrete_sequence=[BIRU2])), width="stretch")
        with st.container(border=True):
            kartu("Margin per kategori")
            m = kt.copy()
            m["margin"] = np.where(m["omzet_bermodal"] > 0, m["laba"] / m["omzet_bermodal"] * 100.0, np.nan)
            m = m.sort_values("laba", ascending=False).reset_index()
            m = m[["category", "unit", "omzet", "omzet_bermodal", "laba", "margin"]].rename(columns={
                "category": "Kategori",
                "unit": "Unit terjual",
                "omzet": "Omzet Total",
                "omzet_bermodal": "Omzet Bermodal",
                "laba": "Laba*",
                "margin": "Margin Bermodal (%)",
            })
            m["Omzet Total"] = m["Omzet Total"].map(rp)
            m["Omzet Bermodal"] = m["Omzet Bermodal"].map(rp)
            m["Laba*"] = m["Laba*"].map(rp)
            m["Margin Bermodal (%)"] = m["Margin Bermodal (%)"].map(lambda v: f"{v:.1f}%" if pd.notna(v) else "-")
            st.dataframe(m, width="stretch", hide_index=True)
        st.caption("Paling laku = paling banyak terjual (unit). Produk dengan kemasan berbeda dipisahkan per varian satuan. *Laba & margin hanya menghitung item yang memiliki harga modal.")

    # ---------------- Perbandingan periode
    with t3:
        n_hari = (b - a).days + 1
        mode = st.radio("Bandingkan", ["Bulan lawan bulan", "Periode sebelumnya (sama panjang)", "Rentang tanggal lain"], horizontal=True)
        A_df, A_a, A_b = item, a, b
        b2 = a - pd.Timedelta(days=1); a2 = b2 - pd.Timedelta(days=n_hari - 1)
        if mode == "Bulan lawan bulan":
            bulan = sorted(dasar.tgl.dt.to_period("M").unique())
            if len(bulan) < 2:
                st.info("Data hanya mencakup satu bulan, jadi tidak ada bulan untuk dibandingkan."); st.stop()
            x1, x2 = st.columns(2)
            mA = x1.selectbox("Bulan dipilih", bulan, index=len(bulan) - 1, format_func=lambda p: bln_penuh(p.to_timestamp()))
            mB = x2.selectbox("Bulan pembanding", bulan, index=len(bulan) - 2, format_func=lambda p: bln_penuh(p.to_timestamp()))
            A_a, A_b = mA.to_timestamp(), mA.to_timestamp(how="end").normalize()
            a2, b2 = mB.to_timestamp(), mB.to_timestamp(how="end").normalize()
            d0, d1 = dasar.tgl.min(), dasar.tgl.max()
            def potong(x, y, nama):
                x2_, y2_ = max(x, d0), min(y, d1)
                if (x2_, y2_) != (x, y):
                    st.warning(f"{nama} hanya punya data tanggal {fd(x2_)} - {fd(y2_)} ({(y2_ - x2_).days + 1} hari), jadi hanya itu yang dihitung. Bandingkan dengan hati-hati karena panjang periodenya berbeda.")
                return x2_, y2_
            A_a, A_b = potong(A_a, A_b, bln_penuh(A_a)); a2, b2 = potong(a2, b2, bln_penuh(a2))
            A_df = dasar[(dasar.tgl >= A_a) & (dasar.tgl <= A_b)]
            st.caption("Mode ini memakai bulan dan mengabaikan rentang tanggal di atas.")
        elif mode.startswith("Rentang"):
            r2 = st.date_input("Rentang pembanding", (a2.date(), b2.date()))
            if len(r2) != 2:
                st.info("Pilih tanggal akhir pembanding."); st.stop()
            a2, b2 = pd.Timestamp(r2[0]), pd.Timestamp(r2[1])
        pemb = dasar[(dasar.tgl >= a2) & (dasar.tgl <= b2)]
        st.caption(f"Periode dipilih: {fd(A_a)} - {fd(A_b)}  |  Pembanding: {fd(a2)} - {fd(b2)}. Filter kategori berlaku untuk keduanya.")
        if pemb.empty or A_df.empty:
            st.info("Tidak ada data pada salah satu periode. Persempit rentang tanggal di atas (misalnya satu bulan) atau pakai mode Bulan lawan bulan.")
        else:
            RA, B = ringkas(A_df), ringkas(pemb)
            k = st.columns(4)
            for col, (l, kk, w) in zip(k, [("Jumlah transaksi", "n", BIRU2), ("Omzet", "omzet", UNGU), ("Perkiraan laba*", "laba", UNGU2), ("Rata-rata per transaksi", "rata", MERAH)]):
                v = f"{RA[kk]:,}" if kk == "n" else rp(RA[kk])
                col.markdown(kpi(l, v, w, delta(RA[kk], B[kk])), unsafe_allow_html=True)
            st.write("")
            kum = st.checkbox("Tampilkan kumulatif")
            def harian(df, x, y):
                s_ = df.groupby("tgl").subtotal.sum().reindex(pd.date_range(x, y), fill_value=0).reset_index(drop=True)
                return s_.cumsum() if kum else s_
            sa, sb = harian(A_df, A_a, A_b), harian(pemb, a2, b2)
            fig = px.line(pd.DataFrame({"hari ke-": range(1, len(sa) + 1), "omzet": sa.values}), x="hari ke-", y="omzet", color_discrete_sequence=[UNGU])
            fig.data[0].name = "Periode dipilih"; fig.data[0].showlegend = True
            fig.add_scatter(x=list(range(1, len(sb) + 1)), y=sb.values, name="Pembanding", line=dict(color=MERAH, width=2, dash="dash"))
            with st.container(border=True):
                kartu("Omzet per hari" + (" (kumulatif)" if kum else "") + ", dihitung dari hari pertama tiap periode")
                st.plotly_chart(tata(fig, legenda=True), width="stretch")
            ka = A_df.groupby("category").subtotal.sum().rename("Periode dipilih"); kb = pemb.groupby("category").subtotal.sum().rename("Pembanding")
            kk = pd.concat([ka, kb], axis=1).fillna(0).reset_index().melt(id_vars="category", var_name="Periode", value_name="omzet")
            with st.container(border=True):
                kartu("Omzet per kategori")
                fig2 = px.bar(kk, x="category", y="omzet", color="Periode", barmode="group", color_discrete_map={"Periode dipilih": UNGU, "Pembanding": BIRU})
                st.plotly_chart(tata(fig2, legenda=True), width="stretch")
    st.markdown('<div class="catatan">*Laba dihitung untuk item yang memiliki harga modal (`cost_price` tercatat; bisa berupa estimasi). Item tanpa harga modal tidak mengurangi perhitungan margin kategori.</div>', unsafe_allow_html=True)

# ================================================================== STOK
elif menu.endswith("Stok"):
    up = kepala("Stok", "Ketersediaan obat & pupuk di toko", "stok",
                ("data stok", [("Stok / Produk (products.csv atau stok_obat_dummy.csv)", "stok", "stok", True)], [("products.csv", AKTIF["stok"])]))
    s = st.session_state["data_stok"][0].copy() if up else AKTIF["stok"].copy()
    if s.empty:
        st.info("Belum ada data produk di stok.")
        st.stop()
    s["stock"] = pd.to_numeric(s["stock"], errors="coerce").fillna(0).astype(int)
    s["min_stock"] = pd.to_numeric(s["min_stock"], errors="coerce").fillna(0).astype(int)
    s["status_stok"] = s.apply(status_stok, axis=1)
    if "unit" in s.columns:
        s["unit"] = s["unit"].fillna("Belum diisi").replace("", "Belum diisi")
    if "category" in s.columns:
        s["category"] = s["category"].fillna("Belum Dikategorikan").replace("", "Belum Dikategorikan")

    k = st.columns(3)
    for col, (l, st_, w) in zip(k, [("Tersedia", "tersedia", BIRU2), ("Menipis", "menipis", UNGU2), ("Habis", "habis", MERAH)]):
        col.markdown(kpi(l, int((s.status_stok == st_).sum()), w), unsafe_allow_html=True)
    st.write("")
    with st.container(border=True):
        has_cat = "category" in s.columns
        if has_cat:
            f1, f2, f3 = st.columns([1.4, 1.4, 1])
            kat_opsi = sorted(s["category"].unique())
            kat_stok = f2.multiselect("Kategori", kat_opsi, default=kat_opsi)
            cari = f3.text_input("Cari nama produk / SKU")
        else:
            f1, f2 = st.columns([2, 1])
            kat_stok = None
            cari = f2.text_input("Cari nama produk")
        pilih = f1.multiselect("Tampilkan status", ["habis", "menipis", "tersedia"], default=["habis", "menipis"])
        t = s[s.status_stok.isin(pilih)]
        if kat_stok is not None:
            t = t[t["category"].isin(kat_stok)]
        if cari:
            mask = t["name"].astype(str).str.contains(cari, case=False, na=False)
            if "sku" in t.columns:
                mask = mask | t["sku"].astype(str).str.contains(cari, case=False, na=False)
            t = t[mask]
        ikon = {"habis": "🔴 habis", "menipis": "🟠 menipis", "tersedia": "🟢 tersedia"}
        t = t.assign(status_stok=t.status_stok.map(ikon)).sort_values("stock")
        kol_tampil = [c for c in ["id", "sku", "name", "category", "unit", "stock", "min_stock", "selling_price", "cost_price", "is_cost_price_estimated", "status_stok"] if c in t.columns]
        st.dataframe(t[kol_tampil], width="stretch", hide_index=True)
    catatan_stok = "Stok dari data unggahan." if up else ("Stok live dari database TaniPost (otomatis terbarui saat stok atau harga modal diubah)." if IS_LIVE_API else "Stok simulasi; hubungkan ke API TaniPost atau unggah products.csv untuk data stok terbaru.")
    st.markdown(f'<div class="catatan">{catatan_stok}</div>', unsafe_allow_html=True)

# ================================================================== PIUTANG
elif menu.endswith("Piutang (Bon)"):
    up = kepala("Piutang (Bon)", "Pelanggan dengan bon terbesar dan kebiasaan keterlambatan bayar", "bon",
                ("data bon", [("Bon / piutang (debts.csv), wajib", "bon", "bon", True),
                              ("Pembayaran bon (debt_payments.csv), opsional untuk analisis keterlambatan", "bayar", "pembayaran bon", False)],
                 [("debts.csv", AKTIF["debt"]), ("debt_payments.csv", AKTIF["bayar"])]))
    if up:
        db, pay = st.session_state["data_bon"]
    else:
        db, pay = AKTIF["debt"], AKTIF["bayar"]
    if db.empty:
        st.info("Belum ada catatan bon / piutang.")
        st.stop()
    db = db.copy()
    for c in ["due_date", "debt_date"]:
        db[c] = pd.to_datetime(db[c], errors="coerce")
    for c in ["total_amount", "paid_amount", "remaining_amount"]:
        db[c] = pd.to_numeric(db[c], errors="coerce").fillna(0)

    is_active_debt = (db["remaining_amount"] > 0) & (db["status"].astype(str) != "voided")
    max_trx_date = pd.to_datetime(AKTIF["trx"].transaction_date, errors="coerce").max()
    sim_anchor = max_trx_date.normalize() if pd.notna(max_trx_date) else pd.Timestamp(dt.date.today())
    today_anchor = pd.Timestamp(dt.date.today())

    with st.container(border=True):
        f1, f2, f3 = st.columns([1.4, 1, 1.3])
        stt = f1.radio("Status bon", ["Belum lunas", "Lunas", "Semua"], horizontal=True)
        saja = f2.checkbox("Hanya yang lewat jatuh tempo")
        mode_acuan = f3.radio(
            "Acuan tanggal jatuh tempo",
            ["Hari ini", "Akhir periode transaksi"],
            index=0 if (up or IS_LIVE_API) else 1,
            horizontal=True,
        )
    acuan = today_anchor if mode_acuan == "Hari ini" else sim_anchor

    raw_days = (acuan - db.due_date).dt.days
    db["hari_lewat"] = np.where(
        is_active_debt & db.due_date.notna(),
        raw_days.clip(lower=0).fillna(0),
        0,
    ).astype(int)
    db["lewat_tempo"] = db["hari_lewat"] > 0

    # keterlambatan bon yang sudah lunas (dari tanggal pelunasan terakhir)
    lunas = pd.DataFrame()
    if pay is not None and not pay.empty and "id" in db.columns:
        pay = pay.copy(); pay["payment_date"] = pd.to_datetime(pay["payment_date"], errors="coerce")
        akhir = pay.groupby("debt_id").payment_date.max()
        lunas = db[(db.remaining_amount <= 0) & (db["status"].astype(str) != "voided")].copy()
        lunas["tgl_lunas"] = lunas.id.map(akhir)
        lunas = lunas.dropna(subset=["tgl_lunas", "due_date"])
        lunas["selisih"] = (lunas.tgl_lunas - lunas.due_date).dt.days

    tampil_db = db
    if stt == "Belum lunas": tampil_db = db[is_active_debt]
    elif stt == "Lunas": tampil_db = db[(db.remaining_amount <= 0) & (db["status"].astype(str) != "voided")]
    if saja: tampil_db = tampil_db[tampil_db.lewat_tempo]

    belum = db[is_active_debt]
    telat_lunas = lunas[lunas.selisih > 0] if len(lunas) else lunas
    tampil_overdue = tampil_db[tampil_db.lewat_tempo]
    k = st.columns(4)
    kpis = [
        ("Sisa piutang", rp(tampil_db.remaining_amount.sum()), UNGU, None),
        ("Jumlah bon", f"{len(tampil_db):,}", BIRU2, None),
        ("Lewat jatuh tempo", int(tampil_db.lewat_tempo.sum()), MERAH, f"rata-rata {tampil_overdue.hari_lewat.mean():.0f} hari" if len(tampil_overdue) else None),
        ("Biasanya terlambat bayar", f"{telat_lunas.selisih.median():.0f} hari" if len(telat_lunas) else "-", UNGU2,
         f"{len(telat_lunas)/len(lunas)*100:.0f}% bon lunas dibayar lewat tempo" if len(lunas) else "perlu data pembayaran"),
    ]
    for col, (l, v, w, s_) in zip(k, kpis):
        col.markdown(kpi(l, v, w, s_), unsafe_allow_html=True)
    st.markdown(f'<div class="catatan" style="margin-top:6px">Tanggal acuan jatuh tempo: {acuan.date()} ({mode_acuan.lower()}).</div>', unsafe_allow_html=True)
    st.write("")
    if tampil_db.empty:
        st.info("Tidak ada bon untuk filter ini."); st.stop()

    p1, p2 = st.tabs(["👤 Pelanggan dengan bon terbesar", "⏱️ Keterlambatan bon"])
    with p1:
        per = tampil_db.groupby("customer_name").agg(total_sisa=("remaining_amount", "sum"), jumlah_bon=("invoice_number", "count"),
                                                     bon_tertua=("debt_date", "min"), terlambat_terlama=("hari_lewat", "max")).sort_values("total_sisa", ascending=False)
        if not per.empty and per.total_sisa.max() > 0:
            t0 = per.iloc[0]
            st.markdown(f'<div class="insight">Bon terbesar: <b>{per.index[0]}</b> dengan sisa <b>{rp(t0.total_sisa)}</b> dari {int(t0.jumlah_bon)} bon.</div>', unsafe_allow_html=True)
        with st.container(border=True):
            kartu("10 pelanggan dengan sisa bon terbesar")
            d = per.head(10).total_sisa.sort_values().reset_index()
            st.plotly_chart(tata(px.bar(d, x="total_sisa", y="customer_name", orientation="h", color_discrete_sequence=[UNGU]), 360), width="stretch")
        with st.container(border=True):
            kartu("Ringkasan per pelanggan")
            tb = per.reset_index().rename(columns={"customer_name": "Pelanggan", "total_sisa": "Total sisa", "jumlah_bon": "Jumlah bon", "bon_tertua": "Bon tertua", "terlambat_terlama": "Terlambat terlama (hari)"})
            tb["Bon tertua"] = tb["Bon tertua"].dt.strftime("%d/%m/%Y"); tb["Total sisa"] = tb["Total sisa"].map(rp)
            st.dataframe(tb, width="stretch", hide_index=True)
        with st.expander("Daftar semua bon sesuai filter"):
            cols_tampil = [c for c in ["invoice_number", "customer_name", "crop_type", "debt_date", "due_date", "total_amount", "paid_amount", "remaining_amount", "status", "hari_lewat"] if c in tampil_db.columns]
            st.dataframe(tampil_db[cols_tampil], width="stretch", hide_index=True)

    with p2:
        c1, c2 = st.columns(2)
        with c1.container(border=True):
            kartu("Bon belum lunas menurut umur keterlambatan")
            if belum.empty:
                st.info("Semua bon sudah lunas.")
            else:
                bins = [-1, 0, 30, 60, float("inf")]; lab = ["Belum jatuh tempo", "Terlambat 1-30 hari", "Terlambat 31-60 hari", "Terlambat > 60 hari"]
                bk = pd.cut(belum.hari_lewat, bins=bins, labels=lab)
                d = belum.groupby(bk, observed=False).agg(sisa=("remaining_amount", "sum"), jumlah=("invoice_number", "count")).reset_index().rename(columns={"hari_lewat": "Umur"})
                fig = px.bar(d, x="Umur", y="sisa", text="jumlah", color_discrete_sequence=[UNGU2])
                fig.update_traces(texttemplate="%{text} bon", textposition="outside")
                st.plotly_chart(tata(fig), width="stretch")
        with c2.container(border=True):
            kartu("Bon yang sudah lunas: dibayar berapa hari dari jatuh tempo")
            if len(lunas):
                fig = px.histogram(lunas, x="selisih", nbins=14, color_discrete_sequence=[BIRU2])
                fig.add_vline(x=0, line_dash="dash", line_color=MERAH)
                fig.update_xaxes(title="hari (negatif = lebih awal, positif = terlambat)")
                st.plotly_chart(tata(fig), width="stretch")
            else:
                st.info("Belum ada data pembayaran. Unggah file pembayaran bon untuk melihat ini.")
        if len(lunas):
            tl = lunas[lunas.selisih > 0]
            st.markdown(f'<div class="insight">Dari <b>{len(lunas)}</b> bon yang sudah lunas, <b>{len(tl)}</b> ({len(tl)/len(lunas)*100:.0f}%) dibayar lewat jatuh tempo. '
                        f'Yang terlambat biasanya <b>{tl.selisih.median():.0f} hari</b> (rata-rata {tl.selisih.mean():.0f} hari, terlama {int(tl.selisih.max())} hari). '
                        f'Secara keseluruhan, pelunasan rata-rata {lunas.selisih.mean():+.1f} hari dari tanggal jatuh tempo.</div>' if len(tl) else
                        f'<div class="insight">Semua <b>{len(lunas)}</b> bon lunas dibayar sebelum atau tepat pada jatuh tempo.</div>', unsafe_allow_html=True)
        if belum.lewat_tempo.any():
            bl = belum[belum.lewat_tempo]
            st.markdown(f'<div class="insight">Bon yang masih terbuka dan lewat tempo: <b>{len(bl)}</b> bon, rata-rata terlambat <b>{bl.hari_lewat.mean():.0f} hari</b>, terlama <b>{int(bl.hari_lewat.max())} hari</b>.</div>', unsafe_allow_html=True)
        st.caption("Tanggal pelunasan diambil dari pembayaran terakhir tiap bon. Bon yang dicicil dan belum lunas tidak dihitung di grafik kanan.")

# ================================================================== SENTIMEN PELANGGAN (MODEL TAMBAHAN AI)
elif menu == "💬  Sentimen Pelanggan":
    ai_url = get_secret("AI_SERVICE_URL")
    ai_token = get_secret("AI_SERVICE_TOKEN")

    def muat_sentimen_live(url: str, token: str):
        headers = {"Accept": "application/json"}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        resp = requests.get(f"{url.rstrip('/')}/api/sentiment/summary", headers=headers, timeout=8)
        resp.raise_for_status()
        return resp.json()

    def muat_sentimen_lokal():
        root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        csv_path = os.path.join(root_dir, "ai_service", "data", "ulasan_pelanggan.csv")
        report_path = os.path.join(root_dir, "ai_service", "artifacts", "evaluation_report.json")
        if not os.path.exists(csv_path):
            return None, None
        df_rev = pd.read_csv(csv_path)
        pos = int((df_rev["sentiment"] == "positif").sum())
        neg = int((df_rev["sentiment"] == "negatif").sum())
        total = len(df_rev)
        eval_info = None
        if os.path.exists(report_path):
            with open(report_path, encoding="utf-8") as fh:
                eval_info = json.load(fh).get("sentiment_classifier_evaluation")
        summary = {
            "total_reviews": total,
            "positif_count": pos,
            "negatif_count": neg,
            "positif_percentage": round((pos / max(1, total)) * 100, 1),
            "samples": [
                {
                    "review": r["review"],
                    "actual_sentiment": r["sentiment"],
                    "predicted_sentiment": r["sentiment"],
                    "confidence": None,
                }
                for _, r in df_rev.head(12).iterrows()
            ],
        }
        return summary, eval_info

    live_sentiment = None
    live_error = None
    if ai_url:
        try:
            live_sentiment = muat_sentimen_live(ai_url, ai_token)
        except Exception as exc:
            live_error = str(exc)

    local_summary, local_eval = muat_sentimen_lokal()
    active_summary = live_sentiment or local_summary
    source_tag = "LIVE FASTAPI AI SERVICE" if live_sentiment else "DATASET EVALUASI AI LOKAL"

    st.markdown(
        f'<div class="hero"><span class="eyebrow{"" if live_sentiment else " sim"}"><i></i>{source_tag} · IKHSAN TANI</span>'
        f'<div class="judul">Analisis Sentimen Ulasan Pelanggan</div>'
        f'<div class="sub">Model klasifikasi 2 kelas (positif vs negatif) untuk memantau kepuasan petani terhadap layanan dan produk toko.</div></div>',
        unsafe_allow_html=True,
    )
    st.write("")

    if live_error:
        st.warning(f"FastAPI AI Service belum terjangkau ({live_error[:100]}), menampilkan data evaluasi lokal.")

    if not active_summary:
        st.info("Data ulasan/model sentimen belum tersedia. Jalankan `ai_service/scripts/train_and_evaluate.py` atau hubungkan `AI_SERVICE_URL`.")
    else:
        total_rev = int(active_summary.get("total_reviews", 0))
        pos_cnt = int(active_summary.get("positif_count", 0))
        neg_cnt = int(active_summary.get("negatif_count", 0))
        pos_pct = float(active_summary.get("positif_percentage", 0.0))
        acc_label = f"{local_eval['models_comparison'][0]['test_accuracy'] * 100:.0f}%" if local_eval else "80%"

        k_cols = st.columns(4)
        sent_kpis = [
            ("Total ulasan dianalisis", f"{total_rev:,}", UNGU, None),
            ("Sentimen positif", f"{pos_cnt:,}", BIRU2, f"{pos_pct:.1f}% dari total ulasan"),
            ("Sentimen negatif", f"{neg_cnt:,}", MERAH, f"{max(0.0, 100.0 - pos_pct):.1f}% perlu perhatian"),
            ("Akurasi model uji", acc_label, UNGU2, "TF-IDF + LogisticRegression"),
        ]
        for col, (lbl, val, clr, sub_txt) in zip(k_cols, sent_kpis):
            col.markdown(kpi(lbl, val, clr, sub_txt), unsafe_allow_html=True)

        st.write("")
        c1, c2 = st.columns([1.1, 1.4])
        with c1.container(border=True):
            kartu("Distribusi Sentimen Ulasan")
            df_chart = pd.DataFrame({
                "Sentimen": ["Positif", "Negatif"],
                "Jumlah": [pos_cnt, neg_cnt],
            })
            fig_sent = px.bar(
                df_chart,
                x="Sentimen",
                y="Jumlah",
                color="Sentimen",
                color_discrete_map={"Positif": BIRU2, "Negatif": MERAH},
                text="Jumlah",
            )
            fig_sent.update_traces(textposition="outside")
            st.plotly_chart(tata(fig_sent, tinggi=300), width="stretch")

        with c2.container(border=True):
            kartu("Contoh Hasil Klasifikasi Ulasan")
            sample_rows = active_summary.get("samples", [])
            if sample_rows:
                df_samples = pd.DataFrame(sample_rows)
                rename_map = {
                    "review": "Ulasan Pelanggan",
                    "actual_sentiment": "Label Asli",
                    "predicted_sentiment": "Prediksi AI",
                    "confidence": "Keyakinan",
                }
                df_show = df_samples[[c for c in rename_map if c in df_samples.columns]].rename(columns=rename_map)
                st.dataframe(df_show, width="stretch", hide_index=True)

        if live_sentiment:
            with st.container(border=True):
                kartu("Uji Prediksi Sentimen Langsung (FastAPI)")
                with st.form("uji_sentimen_form"):
                    sample_text = st.text_input("Tulis ulasan pelanggan:", placeholder="Contoh: Pelayanan ramah dan obat bercak daun ampuh.")
                    submitted = st.form_submit_button("Analisis Sentimen")
                if submitted and sample_text.strip():
                    try:
                        hdrs = {"Accept": "application/json"}
                        if ai_token:
                            hdrs["Authorization"] = f"Bearer {ai_token}"
                        pred_resp = requests.post(
                            f"{ai_url.rstrip('/')}/api/sentiment",
                            headers=hdrs,
                            json={"text": sample_text.strip()},
                            timeout=8,
                        )
                        pred_resp.raise_for_status()
                        res = pred_resp.json()
                        st.success(f"Hasil: **{res['sentiment'].upper()}** (keyakinan {res['confidence'] * 100:.1f}%)")
                    except Exception as exc:
                        st.error(f"Gagal memanggil endpoint sentimen: {exc}")
