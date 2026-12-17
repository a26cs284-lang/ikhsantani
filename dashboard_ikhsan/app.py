import datetime as dt
import pandas as pd
import plotly.express as px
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

# ------------------------------------------------------------------ data
WAJIB = {
    "transaksi": ["id", "transaction_date", "total_amount"],
    "item": ["transaction_id", "product_name", "category", "unit_price", "cost_price", "quantity", "subtotal"],
    "bon": ["invoice_number", "customer_name", "debt_date", "due_date", "total_amount", "paid_amount", "remaining_amount", "status"],
    "bayar": ["debt_id", "payment_date", "amount"],
    "stok": ["id", "name", "stock", "min_stock"],
}

@st.cache_data
def muat_contoh():
    d = "data/"
    return dict(trx=pd.read_csv(d + "transactions.csv", parse_dates=["transaction_date"]),
                item=pd.read_csv(d + "transaction_items.csv"),
                debt=pd.read_csv(d + "debts.csv"),
                bayar=pd.read_csv(d + "debt_payments.csv"),
                stok=pd.read_csv(d + "stok_obat_dummy.csv"))
SAMPLE = muat_contoh()

def baca(file, kunci, nama):
    df = pd.read_csv(file)
    hilang = [c for c in WAJIB[kunci] if c not in df.columns]
    if hilang:
        raise ValueError(f"File {nama} kekurangan kolom: {', '.join(hilang)}")
    return df

def status_stok(r):
    return "habis" if r.stock <= 0 else ("menipis" if r.stock <= r.min_stock else "tersedia")

def panel_unggah(kunci, judul, berkas, contoh):
    """Tombol unggah di kanan atas. berkas = [(label, jenis, nama, wajib)], contoh = [(nama, df)]."""
    ver = st.session_state.setdefault(f"ver_{kunci}", 0)
    with st.popover(f"⬆ Unggah {judul}"):
        st.caption("Unggah CSV dengan kolom yang sama seperti data contoh. Data hanya dipakai di sesi ini dan tidak mengubah database.")
        files = [st.file_uploader(lbl, type="csv", key=f"{kunci}_{i}_{ver}") for i, (lbl, _, _, _) in enumerate(berkas)]
        if all(f for f, b in zip(files, berkas) if b[3]):
            try:
                hasil = [baca(f, jenis, nama) if f else None for f, (_, jenis, nama, _) in zip(files, berkas)]
                if kunci == "jual" and hasil[1] is None and "transaction_date" not in hasil[0].columns:
                    raise ValueError("File item transaksi harus punya kolom transaction_date, atau unggah juga file transaksi.")
                if kunci == "bon" and hasil[1] is not None and "id" not in hasil[0].columns:
                    raise ValueError("File bon harus punya kolom id agar bisa dihubungkan dengan file pembayaran.")
                st.session_state[f"data_{kunci}"] = hasil
                st.success("Data berhasil dimuat.")
            except Exception as e:
                st.error(str(e))
        if f"data_{kunci}" in st.session_state:
            if st.button("Kembali ke data contoh", key=f"reset_{kunci}"):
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
        eb = '<span class="eyebrow"><i></i>DATA UNGGAHAN · IKHSAN TANI</span>' if up else '<span class="eyebrow sim"><i></i>DATA SIMULASI UNTUK DEMO · IKHSAN TANI</span>'
        st.markdown(f'<div class="hero">{eb}<div class="judul">{judul}</div><div class="sub">{subjudul}</div></div>', unsafe_allow_html=True)
    st.write("")
    return f"data_{kunci}" in st.session_state

def kartu(judul):
    st.markdown(f'<div class="kartu-judul">{judul}</div>', unsafe_allow_html=True)

# ------------------------------------------------------------------ sidebar
st.sidebar.markdown('<div class="brand">🌱 Ikhsan Tani<small>OBAT TANAMAN &amp; PUPUK · CIKAJANG</small></div>', unsafe_allow_html=True)
menu = st.sidebar.radio("Menu", ["📊  Penjualan", "📦  Stok", "💳  Piutang (Bon)"], label_visibility="collapsed")
st.sidebar.markdown('<div class="catatan" style="padding:18px 6px">Dashboard bersifat pemantauan dan analisis. Pencatatan transaksi dan bon dilakukan lewat aplikasi web.</div>', unsafe_allow_html=True)

# ================================================================== PENJUALAN
if menu.endswith("Penjualan"):
    up = kepala("Penjualan", "Tren omzet, produk dan kategori terbaik, serta perbandingan antarperiode", "jual",
                ("data penjualan", [("Item transaksi (transaction_items.csv), wajib", "item", "item transaksi", True),
                                    ("Transaksi (transactions.csv), opsional jika item sudah punya kolom transaction_date", "transaksi", "transaksi", False)],
                 [("transaction_items.csv", SAMPLE["item"].assign(transaction_date=SAMPLE["item"].transaction_id.map(SAMPLE["trx"].set_index("id").transaction_date)))]))
    itm, trx = st.session_state["data_jual"] if up else (SAMPLE["item"], SAMPLE["trx"])
    if trx is not None:
        trx = trx.copy(); trx["transaction_date"] = pd.to_datetime(trx["transaction_date"])
        sem = itm.drop(columns=["transaction_date"], errors="ignore").merge(trx[["id", "transaction_date"]], left_on="transaction_id", right_on="id", suffixes=("", "_t"))
    else:
        sem = itm.copy(); sem["transaction_date"] = pd.to_datetime(sem["transaction_date"])
    sem["category"] = sem["category"].fillna("Belum Dikategorikan")
    sem["tgl"] = sem.transaction_date.dt.normalize()
    sem["laba"] = (sem.unit_price - sem.cost_price) * sem.quantity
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
        n = df.transaction_id.nunique(); om = df.subtotal.sum()
        return dict(n=n, omzet=om, laba=df.laba.sum(), rata=om / n if n else 0)
    R = ringkas(item)
    k = st.columns(4)
    for col, (l, v, w) in zip(k, [("Jumlah transaksi", f"{R['n']:,}", BIRU2), ("Omzet", rp(R["omzet"]), UNGU),
                                  ("Perkiraan laba*", rp(R["laba"]), UNGU2), ("Rata-rata per transaksi", rp(R["rata"]), MERAH)]):
        col.markdown(kpi(l, v, w), unsafe_allow_html=True)
    st.write("")
    if item.empty:
        st.info("Tidak ada data untuk filter ini."); st.stop()

    t1, t2, t3 = st.tabs(["📈 Tren omzet", "🏆 Produk & kategori", "⚖️ Perbandingan periode"])

    # ---------------- Tren omzet
    with t1:
        skala = st.radio("Lihat per", ["Harian", "Mingguan", "Bulanan"], horizontal=True)
        if skala == "Harian":
            g = item.groupby("tgl").agg(omzet=("subtotal", "sum"), transaksi=("transaction_id", "nunique"), laba=("laba", "sum"))
            g = g.reindex(pd.date_range(a, b), fill_value=0)
        elif skala == "Mingguan":
            kunci = item.tgl - pd.to_timedelta(item.tgl.dt.weekday, unit="D")
            g = item.groupby(kunci).agg(omzet=("subtotal", "sum"), transaksi=("transaction_id", "nunique"), laba=("laba", "sum"))
        else:
            kunci = item.tgl.dt.to_period("M").dt.to_timestamp()
            g = item.groupby(kunci).agg(omzet=("subtotal", "sum"), transaksi=("transaction_id", "nunique"), laba=("laba", "sum"))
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
        kt = item.groupby("category").agg(unit=("quantity", "sum"), omzet=("subtotal", "sum"), laba=("laba", "sum"))
        pr = item.groupby("product_name").agg(unit=("quantity", "sum"), omzet=("subtotal", "sum"), laba=("laba", "sum"))
        k = st.columns(4)
        info = [("Kategori paling laku", kt.unit.idxmax(), f"{int(kt.unit.max()):,} unit terjual", BIRU2),
                ("Kategori paling menguntungkan", kt.laba.idxmax(), f"laba {rp(kt.laba.max())}", UNGU),
                ("Produk paling laku", pr.unit.idxmax(), f"{int(pr.unit.max()):,} unit terjual", UNGU2),
                ("Produk paling menguntungkan", pr.laba.idxmax(), f"laba {rp(pr.laba.max())}", MERAH)]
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
            d = pr[kolom].nlargest(10).sort_values().reset_index()
            st.plotly_chart(tata(px.bar(d, x=kolom, y="product_name", orientation="h", color_discrete_sequence=[BIRU2])), width="stretch")
        with st.container(border=True):
            kartu("Margin per kategori")
            m = kt.assign(margin=lambda x: x.laba / x.omzet * 100).sort_values("laba", ascending=False).reset_index()
            m = m.rename(columns={"category": "Kategori", "unit": "Unit terjual", "omzet": "Omzet", "laba": "Laba*", "margin": "Margin (%)"})
            m["Omzet"] = m["Omzet"].map(rp); m["Laba*"] = m["Laba*"].map(rp); m["Margin (%)"] = m["Margin (%)"].map(lambda v: f"{v:.1f}%")
            st.dataframe(m, width="stretch", hide_index=True)
        st.caption("Paling laku = paling banyak terjual (unit). Paling menguntungkan = laba terbesar. *Laba memakai modal estimasi.")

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
    st.markdown('<div class="catatan">*Laba memakai modal estimasi (harga jual dikurangi margin per kategori), bukan modal asli.</div>', unsafe_allow_html=True)

# ================================================================== STOK
elif menu.endswith("Stok"):
    up = kepala("Stok", "Ketersediaan obat di toko", "stok",
                ("data stok", [("Stok (id, name, stock, min_stock)", "stok", "stok", True)], [("stok.csv", SAMPLE["stok"])]))
    s = st.session_state["data_stok"][0].copy() if up else SAMPLE["stok"].copy()
    s["status_stok"] = s.apply(status_stok, axis=1)
    if "unit" in s.columns: s["unit"] = s["unit"].fillna("-")
    k = st.columns(3)
    for col, (l, st_, w) in zip(k, [("Tersedia", "tersedia", BIRU2), ("Menipis", "menipis", UNGU2), ("Habis", "habis", MERAH)]):
        col.markdown(kpi(l, int((s.status_stok == st_).sum()), w), unsafe_allow_html=True)
    st.write("")
    with st.container(border=True):
        f1, f2 = st.columns([2, 1])
        pilih = f1.multiselect("Tampilkan status", ["habis", "menipis", "tersedia"], default=["habis", "menipis"])
        cari = f2.text_input("Cari nama produk")
        t = s[s.status_stok.isin(pilih)]
        if cari: t = t[t["name"].str.contains(cari, case=False, na=False)]
        ikon = {"habis": "🔴 habis", "menipis": "🟠 menipis", "tersedia": "🟢 tersedia"}
        t = t.assign(status_stok=t.status_stok.map(ikon)).sort_values("stock")
        st.dataframe(t, width="stretch", hide_index=True)
    st.markdown('<div class="catatan">' + ("Stok simulasi; akan diganti stok asli dari pemilik toko." if not up else "Stok dari data unggahan.") + "</div>", unsafe_allow_html=True)

# ================================================================== PIUTANG
else:
    up = kepala("Piutang (Bon)", "Pelanggan dengan bon terbesar dan kebiasaan keterlambatan bayar", "bon",
                ("data bon", [("Bon / piutang (debts.csv), wajib", "bon", "bon", True),
                              ("Pembayaran bon (debt_payments.csv), opsional untuk analisis keterlambatan", "bayar", "pembayaran bon", False)],
                 [("debts.csv", SAMPLE["debt"]), ("debt_payments.csv", SAMPLE["bayar"])]))
    if up:
        db, pay = st.session_state["data_bon"]
    else:
        db, pay = SAMPLE["debt"], SAMPLE["bayar"]
    db = db.copy()
    for c in ["due_date", "debt_date"]: db[c] = pd.to_datetime(db[c], errors="coerce")
    acuan = pd.Timestamp(dt.date.today()) if up else pd.to_datetime(SAMPLE["trx"].transaction_date).max().normalize()
    db["hari_lewat"] = ((acuan - db.due_date).dt.days).where(db.remaining_amount > 0, 0).clip(lower=0).fillna(0).astype(int)
    db["lewat_tempo"] = db.hari_lewat > 0

    # keterlambatan bon yang sudah lunas (dari tanggal pelunasan terakhir)
    lunas = pd.DataFrame()
    if pay is not None and "id" in db.columns:
        pay = pay.copy(); pay["payment_date"] = pd.to_datetime(pay["payment_date"], errors="coerce")
        akhir = pay.groupby("debt_id").payment_date.max()
        lunas = db[db.remaining_amount <= 0].copy()
        lunas["tgl_lunas"] = lunas.id.map(akhir)
        lunas = lunas.dropna(subset=["tgl_lunas", "due_date"])
        lunas["selisih"] = (lunas.tgl_lunas - lunas.due_date).dt.days

    with st.container(border=True):
        f1, f2 = st.columns(2)
        stt = f1.radio("Status bon", ["Belum lunas", "Lunas", "Semua"], horizontal=True)
        saja = f2.checkbox("Hanya yang lewat jatuh tempo")
    tampil_db = db
    if stt == "Belum lunas": tampil_db = db[db.remaining_amount > 0]
    elif stt == "Lunas": tampil_db = db[db.remaining_amount <= 0]
    if saja: tampil_db = tampil_db[tampil_db.lewat_tempo]
    belum = db[db.remaining_amount > 0]
    telat_lunas = lunas[lunas.selisih > 0] if len(lunas) else lunas
    k = st.columns(4)
    kpis = [("Sisa piutang", rp(tampil_db.remaining_amount.sum()), UNGU, None), ("Jumlah bon", f"{len(tampil_db):,}", BIRU2, None),
            ("Lewat jatuh tempo", int(tampil_db.lewat_tempo.sum()), MERAH, f"rata-rata {belum[belum.lewat_tempo].hari_lewat.mean():.0f} hari" if belum.lewat_tempo.any() else None),
            ("Biasanya terlambat bayar", f"{telat_lunas.selisih.median():.0f} hari" if len(telat_lunas) else "-", UNGU2,
             f"{len(telat_lunas)/len(lunas)*100:.0f}% bon lunas dibayar lewat tempo" if len(lunas) else "perlu data pembayaran")]
    for col, (l, v, w, s_) in zip(k, kpis):
        col.markdown(kpi(l, v, w, s_), unsafe_allow_html=True)
    st.markdown(f'<div class="catatan" style="margin-top:6px">Tanggal acuan jatuh tempo: {acuan.date()}' + (" (hari ini)." if up else " (akhir periode data simulasi).") + "</div>", unsafe_allow_html=True)
    st.write("")
    if tampil_db.empty:
        st.info("Tidak ada bon untuk filter ini."); st.stop()

    p1, p2 = st.tabs(["👤 Pelanggan dengan bon terbesar", "⏱️ Keterlambatan bon"])
    with p1:
        per = tampil_db.groupby("customer_name").agg(total_sisa=("remaining_amount", "sum"), jumlah_bon=("invoice_number", "count"),
                                                     bon_tertua=("debt_date", "min"), terlambat_terlama=("hari_lewat", "max")).sort_values("total_sisa", ascending=False)
        if per.total_sisa.max() > 0:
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
            st.dataframe(tampil_db[["invoice_number", "customer_name", "debt_date", "due_date", "total_amount", "paid_amount", "remaining_amount", "status", "hari_lewat"]], width="stretch", hide_index=True)

    with p2:
        c1, c2 = st.columns(2)
        with c1.container(border=True):
            kartu("Bon belum lunas menurut umur keterlambatan")
            bins = [-1, 0, 30, 60, 10**6]; lab = ["Belum jatuh tempo", "Terlambat 1-30 hari", "Terlambat 31-60 hari", "Terlambat > 60 hari"]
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
