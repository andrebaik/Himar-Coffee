import os
from pathlib import Path
import streamlit as st
import pandas as pd
import plotly.express as px
from dotenv import load_dotenv

# Pastikan file .env di folder dashboard selalu termuat meski dijalankan dari root repo
load_dotenv(Path(__file__).resolve().parent / ".env")

# Page configuration
st.set_page_config(
    page_title="Himar Coffee - Dasbor Penjualan",
    page_icon="H",
    layout="wide",
    initial_sidebar_state="expanded",
)

# Custom Styling to match Himar Coffee brand
st.markdown("""
<style>
    :root {
        --paper: #f7f2e9;
        --surface: #fffdf8;
        --ink: #281a13;
        --muted: #6b625b;
        --accent: #b5532c;
        --sage: #6f8f72;
        --line: #ded2c1;
    }
    .stApp, [data-testid="stAppViewContainer"] {
        background: var(--paper);
        color: var(--ink);
    }
    [data-testid="stSidebar"] {
        background: #281a13;
    }
    [data-testid="stSidebar"] * {
        color: #fffdf8 !important;
    }
    .metric-card {
        background-color: var(--surface);
        border-top: 2px solid var(--accent);
        border-bottom: 1px solid var(--line);
        padding: 18px 0;
    }
    .metric-title {
        color: var(--muted);
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 1.2px;
    }
    .metric-value {
        color: var(--ink);
        font-size: 25px;
        font-weight: 700;
        line-height: 1.15;
        margin-top: 6px;
    }
    .stSelectbox label, .stDateInput label {
        color: var(--ink) !important;
        font-weight: 700 !important;
    }
    h1, h2, h3 {
        color: var(--ink) !important;
        letter-spacing: -0.04em;
    }
    [data-testid="stMetric"] {
        background: rgba(0,0,0,0);
        border: 0;
    }
</style>
""", unsafe_allow_html=True)

# Supabase Credentials
def get_credentials():
    url = os.getenv("SUPABASE_URL", "").strip()
    key = os.getenv("SUPABASE_KEY", "").strip()
    if url and key:
        return url, key

    try:
        if hasattr(st, "secrets") and "SUPABASE_URL" in st.secrets:
            url = st.secrets["SUPABASE_URL"]
            key = st.secrets.get("SUPABASE_KEY", "")
    except Exception:
        pass

    return url, key

SUPABASE_URL, SUPABASE_KEY = get_credentials()

@st.cache_data(ttl=60)
def load_sales_data():
    if not SUPABASE_URL or not SUPABASE_KEY:
        st.warning("Konfigurasi SUPABASE_URL dan SUPABASE_KEY tidak ditemukan. Menampilkan data simulasi.")
        # Fallback dummy data
        data = [
            {"menu_name": "The Lost Sheep", "category": "Signature Coffee", "unit_price": 35000, "quantity": 3, "total_amount": 105000, "transaction_date": "2024-10-20T10:00:00Z"},
            {"menu_name": "Merry Gloss", "category": "Signature Coffee", "unit_price": 35000, "quantity": 2, "total_amount": 70000, "transaction_date": "2024-10-21T11:30:00Z"},
            {"menu_name": "Matcha Milky", "category": "Milky Based", "unit_price": 23000, "quantity": 1, "total_amount": 23000, "transaction_date": "2024-10-22T14:15:00Z"},
        ]
        df = pd.DataFrame(data)
        df["transaction_date"] = pd.to_datetime(df["transaction_date"])
        return df

    try:
        from supabase import create_client
        supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
        rows = []
        batch_size = 1000
        for offset in range(0, 10000, batch_size):
            response = (
                supabase.table("sales")
                .select("*")
                .order("transaction_date", desc=True)
                .range(offset, offset + batch_size - 1)
                .execute()
            )
            chunk = response.data or []
            rows.extend(chunk)
            if len(chunk) < batch_size:
                break
        if not rows:
            return pd.DataFrame()
        df = pd.DataFrame(rows)
        df["transaction_date"] = pd.to_datetime(df["transaction_date"], format="ISO8601")
        return df
    except Exception as e:
        st.error(f"Gagal menghubungkan ke database: {e}")
        return pd.DataFrame()


@st.cache_data(ttl=30)
def load_online_orders():
    if not SUPABASE_URL or not SUPABASE_KEY:
        return pd.DataFrame()
    try:
        from supabase import create_client
        supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
        response = (
            supabase.table("orders")
            .select("order_code, customer_name, fulfillment_type, subtotal, delivery_fee, total, status, paid_at, created_at")
            .eq("status", "paid")
            .order("created_at", desc=True)
            .limit(500)
            .execute()
        )
        rows = response.data or []
        return pd.DataFrame(rows) if rows else pd.DataFrame()
    except Exception:
        return pd.DataFrame()

# Header
st.title("Himar Coffee Garut. Dasbor Penjualan")
st.markdown("Analitik performa penjualan, tren pendapatan, dan produk terlaris.")

# Load Data
df_raw = load_sales_data()
df_online = load_online_orders()

if not df_online.empty:
    online_rev = int(df_online["total"].sum())
    online_count = len(df_online)
    delivery_count = int((df_online["fulfillment_type"] == "delivery").sum())
    st.markdown(
        f"""
        <div style="background:#fffdf8;border:1px solid #ded2c1;border-left:4px solid #6f8f72;padding:12px 16px;margin-bottom:18px;font-size:13px;">
            <strong style="color:#4f6d52;text-transform:uppercase;letter-spacing:0.08em;font-size:11px;">Pesanan Online Website (Midtrans Paid)</strong><br/>
            <span>Tercatat <strong>{online_count} pesanan lunas</strong> senilai <strong>Rp{online_rev:,.0f}</strong> ({delivery_count} Himar Delivery · {online_count - delivery_count} Pickup).</span>
        </div>
        """.replace(",", "."),
        unsafe_allow_html=True,
    )

if df_raw.empty:
    st.info("Belum ada data penjualan tercatat di sistem.")
else:
    # Sidebar Filters
    st.sidebar.header("Filter Data")

    # Date range filter
    min_date = df_raw["transaction_date"].min().date()
    max_date = df_raw["transaction_date"].max().date()

    selected_date_range = st.sidebar.date_input(
        "Rentang Tanggal",
        value=(min_date, max_date),
        min_value=min_date,
        max_value=max_date,
    )

    # Category filter
    all_categories = ["Semua Kategori"] + sorted(df_raw["category"].dropna().unique().tolist())
    selected_category = st.sidebar.selectbox("Kategori Menu", all_categories)

    # Apply Filters
    df = df_raw.copy()

    if isinstance(selected_date_range, (tuple, list)) and len(selected_date_range) == 2:
        start_d, end_d = selected_date_range
        df = df[(df["transaction_date"].dt.date >= start_d) & (df["transaction_date"].dt.date <= end_d)]

    if selected_category != "Semua Kategori":
        df = df[df["category"] == selected_category]

    # Metrics
    total_revenue = df["total_amount"].sum()
    total_qty_sold = df["quantity"].sum()
    total_transactions = len(df)
    avg_order_value = total_revenue / total_transactions if total_transactions > 0 else 0

    best_seller = "Belum ada"
    if not df.empty:
        top_item = df.groupby("menu_name")["quantity"].sum().sort_values(ascending=False)
        if not top_item.empty:
            best_seller = f"{top_item.index[0]} ({top_item.iloc[0]} cup)"

    col1, col2, col3, col4 = st.columns(4)

    with col1:
        st.markdown(f"""
        <div class="metric-card">
            <div class="metric-title">Total Pendapatan</div>
            <div class="metric-value">Rp{total_revenue:,.0f}</div>
        </div>
        """.replace(",", "."), unsafe_allow_html=True)

    with col2:
        st.markdown(f"""
        <div class="metric-card">
            <div class="metric-title">Produk Terjual</div>
            <div class="metric-value">{total_qty_sold} item</div>
        </div>
        """, unsafe_allow_html=True)

    with col3:
        st.markdown(f"""
        <div class="metric-card">
            <div class="metric-title">Rata-rata Order (AOV)</div>
            <div class="metric-value">Rp{avg_order_value:,.0f}</div>
        </div>
        """.replace(",", "."), unsafe_allow_html=True)

    with col4:
        st.markdown(f"""
        <div class="metric-card">
            <div class="metric-title">Menu Terlaris</div>
            <div class="metric-value" style="font-size: 18px; line-height: 1.3;">{best_seller}</div>
        </div>
        """, unsafe_allow_html=True)

    st.markdown("<br>", unsafe_allow_html=True)

    # Visualizations
    chart_col1, chart_col2 = st.columns([2, 1])

    with chart_col1:
        st.subheader("Tren Pendapatan Harian")
        if not df.empty:
            df_daily = df.copy()
            df_daily["date"] = df_daily["transaction_date"].dt.date
            daily_rev = df_daily.groupby("date")["total_amount"].sum().reset_index()

            fig_trend = px.area(
                daily_rev,
                x="date",
                y="total_amount",
                labels={"date": "Tanggal", "total_amount": "Total Pendapatan (Rp)"},
                color_discrete_sequence=["#B5532C"]
            )
            fig_trend.update_layout(
                plot_bgcolor="white",
                paper_bgcolor="rgba(0,0,0,0)",
                margin=dict(l=20, r=20, t=20, b=20),
            )
            st.plotly_chart(fig_trend, width="stretch")

    with chart_col2:
        st.subheader("Penjualan per Kategori")
        if not df.empty:
            cat_summary = df.groupby("category")["total_amount"].sum().reset_index()
            fig_pie = px.pie(
                cat_summary,
                values="total_amount",
                names="category",
                color_discrete_sequence=["#B5532C", "#6F8F72", "#2B1B12", "#D4A373", "#CCD5AE"],
                hole=0.4
            )
            fig_pie.update_layout(
                paper_bgcolor="rgba(0,0,0,0)",
                margin=dict(l=10, r=10, t=10, b=10)
            )
            st.plotly_chart(fig_pie, width="stretch")

    # Top Menu items
    st.subheader("5 Menu Paling Banyak Dipesan")
    if not df.empty:
        top_menus = (
            df.groupby("menu_name")["quantity"]
            .sum()
            .reset_index()
            .sort_values(by="quantity", ascending=True)
            .tail(5)
        )
        fig_bar = px.bar(
            top_menus,
            x="quantity",
            y="menu_name",
            orientation="h",
            labels={"quantity": "Jumlah Terjual (Cup/Porsi)", "menu_name": "Menu"},
            color_discrete_sequence=["#6F8F72"]
        )
        fig_bar.update_layout(
            plot_bgcolor="white",
            paper_bgcolor="rgba(0,0,0,0)",
            margin=dict(l=20, r=20, t=20, b=20)
        )
        st.plotly_chart(fig_bar, width="stretch")

    # Data Table
    with st.expander("Lihat Riwayat Transaksi Lengkap"):
        df_display = df[["transaction_date", "menu_name", "category", "unit_price", "quantity", "total_amount"]].copy()
        df_display["transaction_date"] = df_display["transaction_date"].dt.strftime("%d-%m-%Y %H:%M")
        df_display.columns = ["Waktu Transaksi", "Nama Menu", "Kategori", "Harga Satuan", "Kuantitas", "Total Harga"]
        st.dataframe(df_display, width="stretch")
