import { useState, useEffect } from "react";
import axios from "axios";

// ========== KONFIGURASI API ==========
const API_URL = 'http://localhost/nongky-api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' }
});

// ========== KATEGORI MENU ==========
const MENU_CATEGORIES = ["All", "Coffee", "Non-Coffee", "Food", "Snack"];

// ========== FORMAT RUPIAH ==========
const formatRupiah = (angka) => {
  if (angka === undefined || angka === null) return "Rp 0";
  return "Rp " + Number(angka).toLocaleString('id-ID');
};

const fmt = (n) => formatRupiah(n);

// ========== CETAK STRUK ==========
function printReceipt(tx) {
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:0;height:0;border:0;';
  document.body.appendChild(iframe);
  const fmtStruk = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
  const itemLines = (tx.items || []).map(item => 
    `<div style="font-size:8pt;margin-top:2px">${item.name}</div>
     <div style="display:flex;justify-content:space-between;font-size:8pt;padding-left:2mm">
       <span>${item.qty} x ${fmtStruk(item.price)}</span><span>${fmtStruk(item.qty*item.price)}</span></div>`
  ).join('');
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
    @page{size:40mm auto;margin:0}*{margin:0;padding:0;box-sizing:border-box}
    body{font-family:Arial;font-size:5pt;width:40mm;line-height:1.4;color:#000}
    .toko{font-size:10pt;font-weight:bold;text-align:center}.info{font-size:7.5pt;text-align:center}
    .dash{border-top:1px dashed #000;margin:3px 0}.lr{display:flex;justify-content:space-between;font-size:8pt;margin:1px 0}
    .total{display:flex;justify-content:space-between;font-size:9pt;font-weight:bold;margin:2px 0}
    .footer{text-align:center;font-size:8pt;font-weight:bold;margin-top:4px}
  </style></head><body>
    <div class="toko">NONGKY CAFFE</div>
    <div class="info">Jl. Kp. Pulo Kapuk No.5b</div>
    <div class="info">Mekarmukti, Cikarang Utara</div><div class="info">Telp: 082114223680</div>
    <div class="dash"></div>
    <div class="lr"><span>No: ${tx.id}</span><span>${tx.date} ${tx.time||''}</span></div>
    <div class="lr"><span>Kasir: ${tx.cashier||'Admin'}</span><span>${tx.payMethod||'Cash'}</span></div>
    <div class="dash"></div>${itemLines}<div class="dash"></div>
    <div class="total"><span>TOTAL</span><span>${fmtStruk(tx.total)}</span></div>
    <div class="lr"><span>Bayar</span><span>${fmtStruk(tx.paid)}</span></div>
    <div class="lr"><span>Kembalian</span><span>${fmtStruk(Math.max(0,tx.change||0))}</span></div>
    <div class="dash"></div>
    <div class="footer">Terima Kasih!<br>Selamat Belanja Kembali</div>
    <div class="info" style="margin-top:2px">*** Struk Bukti Pembayaran ***</div>
  </body></html>`;
  iframe.onload = () => {
    iframe.contentWindow.focus(); iframe.contentWindow.print();
    setTimeout(() => document.body.contains(iframe) && document.body.removeChild(iframe), 2000);
  };
  iframe.contentWindow.document.open(); iframe.contentWindow.document.write(html); iframe.contentWindow.document.close();
}

// ========== CETAK LAPORAN ==========
function printAllTransactions(transactions, dateFrom, dateTo) {
  if (!transactions || transactions.length === 0) { alert('Tidak ada transaksi!'); return; }
  const totalSemua = transactions.reduce((s,t) => s+(t.total||0), 0);
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
    @page{size:A4;margin:10mm}body{font-family:Arial;font-size:11pt;line-height:1.5}
    h2{text-align:center;margin-bottom:4px}.sub{text-align:center;font-size:10pt;color:#666;margin-bottom:10px}
    table{width:100%;border-collapse:collapse;margin-top:10px}th,td{border:1px solid #000;padding:6px;font-size:10pt}
    th{background:#f0e4d0}.total-row{font-weight:bold;font-size:12pt;background:#fff8f0}
    .footer{text-align:center;margin-top:16px;font-size:10pt}
  </style></head><body>
    <h2>NONGKY CAFFE</h2>
    <div class="sub">Laporan: <b>${dateFrom}</b> s/d <b>${dateTo}</b></div>
    <div class="sub">Total: <b>${transactions.length} Transaksi</b> | Sales: <b>${fmt(totalSemua)}</b></div>
    <tr><thead><th>No</th><th>ID</th><th>Tanggal</th><th>Items</th><th>Total</th><th>Bayar</th></thead><tbody>
    ${transactions.map((tx,i)=>`<tr><td>${i+1}</td><td>${tx.id}</td><td>${tx.date} ${tx.time||''}</td><td>${(tx.items||[]).map(i=>`${i.name}(${i.qty})`).join(', ')}</td><td style="text-align:right">${fmt(tx.total)}</td><td>${tx.payMethod||'Cash'}</td></tr>`).join('')}
    </tbody><tfoot><tr class="total-row"><td colspan="4" style="text-align:right"><b>TOTAL</b></td><td style="text-align:right"><b>${fmt(totalSemua)}</b></td><td></td></tr></tfoot>
  60/table>
    <div class="footer">Dicetak: ${new Date().toLocaleString('id-ID')}</div>
  </body></html>`;
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:0;height:0;border:0;';
  document.body.appendChild(iframe);
  iframe.onload = () => {
    iframe.contentWindow.focus(); iframe.contentWindow.print();
    setTimeout(()=>document.body.contains(iframe)&&document.body.removeChild(iframe),2000);
  };
  iframe.contentWindow.document.open(); iframe.contentWindow.document.write(html); iframe.contentWindow.document.close();
}

// ========== KOMPONEN ==========
function MenuCard({ item, onAdd }) {
  const [flash, setFlash] = useState(false);
  return (
    <div onClick={() => { if(item.stock>0){ setFlash(true); setTimeout(()=>setFlash(false),300); onAdd(item); } }} style={{
      background:flash?"#f5e6d0":"#fffaf5", border:"1.5px solid #e8d5b5", borderRadius:12,
      padding:"14px 10px", textAlign:"center", cursor:item.stock>0?"pointer":"not-allowed",
      opacity:item.stock<=0?0.45:1, transition:"all 0.18s", userSelect:"none"
    }}>
      <div style={{fontSize:28}}>{item.icon}</div>
      <div style={{fontWeight:700,fontSize:13,color:"#2c1a06",marginTop:4}}>{item.name}</div>
      <div style={{color:"#c8602e",fontWeight:700,fontSize:13,marginTop:4}}>{fmt(item.price)}</div>
      <div style={{fontSize:10,color:item.stock<=5?"#e03":"#aaa",marginTop:2}}>Stok: {item.stock}</div>
    </div>
  );
}

const qBtn = { background:"#f0e4d0", border:"none", borderRadius:6, width:26, height:26, cursor:"pointer", fontWeight:700, color:"#4a2c0a", fontSize:16 };
function OrderRow({ item, onQtyChange, onRemove }) {
  return (
    <div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 0",borderBottom:"1px solid #f0e4d0"}}>
      <span style={{fontSize:18}}>{item.icon}</span>
      <div style={{flex:1}}><div style={{fontSize:13,fontWeight:600,color:"#2c1a06"}}>{item.name}</div><div style={{fontSize:12,color:"#c8602e"}}>{fmt(item.price)}</div></div>
      <div style={{display:"flex",alignItems:"center",gap:4}}>
        <button onClick={()=>onQtyChange(item.id,-1)} style={qBtn}>−</button>
        <span style={{width:24,textAlign:"center",fontWeight:700}}>{item.qty}</span>
        <button onClick={()=>onQtyChange(item.id,1)} style={qBtn}>+</button>
      </div>
      <div style={{width:80,textAlign:"right",fontWeight:700,color:"#4a2c0a"}}>{fmt(item.price*item.qty)}</div>
      <button onClick={()=>onRemove(item.id)} style={{background:"none",border:"none",cursor:"pointer",color:"#c8602e",fontSize:16}}>✕</button>
    </div>
  );
}

// ========== MAIN APP ==========
export default function CoffeePOS() {
  const [tab, setTab] = useState("pos");
  const [menuCat, setMenuCat] = useState("All");
  const [menu, setMenu] = useState([]);
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [payMethod, setPayMethod] = useState("Cash");
  const [paidInput, setPaidInput] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [modal, setModal] = useState(null);
  const [selectedTx, setSelectedTx] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [dateFrom, setDateFrom] = useState(new Date().toISOString().slice(0,10));
  const [dateTo, setDateTo] = useState(new Date().toISOString().slice(0,10));

  // Inventory state
  const [editItem, setEditItem] = useState(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editIcon, setEditIcon] = useState("");
  const [editStock, setEditStock] = useState("");
  const [invSearch, setInvSearch] = useState("");
  const [invCat, setInvCat] = useState("All");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newCategory, setNewCategory] = useState("Coffee");
  const [newIcon, setNewIcon] = useState("☕");
  const [newStock, setNewStock] = useState("999");

  // Load menu
  const loadMenu = () => {
    setLoading(true);
    api.get('/menu.php')
      .then(res => { if(res.data.success) setMenu(res.data.data); })
      .catch(err => console.error('Gagal load menu:', err))
      .finally(() => setLoading(false));
  };
  useEffect(() => { loadMenu(); }, []);

  // Load transactions
  const loadTransactions = (from, to) => {
    const f = from || new Date().toISOString().slice(0,10);
    const t = to || f;
    api.get(`/transactions.php?date_from=${f}&date_to=${t}`)
      .then(res => { if(res.data.success) setTransactions(res.data.data); })
      .catch(err => console.error(err));
  };
  useEffect(() => { if(tab==="history"||tab==="report") loadTransactions(dateFrom, dateTo); }, [tab, dateFrom, dateTo]);

  // Delete transaction
  const deleteTransaction = async (txId) => {
    if (!window.confirm(`⚠️ Yakin hapus transaksi ${txId}?\n\nData tidak bisa dikembalikan!`)) return;
    
    try {
      const res = await api.delete(`/transactions.php?id=${txId}`);
      if (res.data.success) {
        alert('✅ Transaksi berhasil dihapus!');
        loadTransactions(dateFrom, dateTo);
      } else {
        alert('❌ Gagal hapus: ' + res.data.message);
      }
    } catch(err) {
      console.error(err);
      alert('❌ Gagal konek server!');
    }
  };

  // Kalkulasi
  const subtotal = cart.reduce((s,i)=>s+i.price*i.qty,0);
  const discAmt = Math.min(discount, subtotal);
  const total = subtotal - discAmt;
  const paid = Number(paidInput) || 0;
  const change = paid - total;

  const addToCart = (item) => setCart(prev => { const ex=prev.find(c=>c.id===item.id); if(ex) return prev.map(c=>c.id===item.id?{...c,qty:c.qty+1}:c); return [...prev,{...item,qty:1}]; });
  const changeQty = (id, delta) => setCart(prev => prev.map(c=>c.id===id?{...c,qty:Math.max(1,c.qty+delta)}:c));
  const removeFromCart = (id) => setCart(prev => prev.filter(c=>c.id!==id));
  const clearCart = () => { setCart([]); setDiscount(0); setPaidInput(""); };

  // Bayar
  const confirmPay = async () => {
    if (total===0 || (payMethod==="Cash" && change<0)) return;
    const today = new Date();
    const txId = "TRX"+String(today.getFullYear()).slice(2)+String(today.getMonth()+1).padStart(2,"0")+String(today.getDate()).padStart(2,"0")+String(today.getHours()).padStart(2,"0")+String(today.getMinutes()).padStart(2,"0")+String(today.getSeconds()).padStart(2,"0");
    const finalPaid = payMethod==="Cash" ? paid : total;
    const finalChange = payMethod==="Cash" ? change : 0;
    const txData = { id:txId, date:today.toISOString().slice(0,10), time:today.toTimeString().slice(0,8), subtotal, discount:discAmt, total, paid:finalPaid, change:finalChange, payment_method:payMethod, items:cart.map(i=>({id:i.id,name:i.name,price:i.price,qty:i.qty,icon:i.icon,category:i.category})) };
    try {
      const res = await api.post('/transactions.php', txData);
      if (res.data.success) {
        setMenu(prev=>prev.map(m=>{const ci=cart.find(c=>c.id===m.id);return ci?{...m,stock:m.stock-ci.qty}:m;}));
        printReceipt({id:txId,date:txData.date,time:txData.time,items:cart,total,paid:finalPaid,change:finalChange,payMethod,cashier:'Admin'});
        clearCart(); setModal(null);
      } else alert('❌ Gagal: '+res.data.message);
    } catch(err) { console.error(err); alert('❌ Gagal konek server!'); }
  };

  // ========== INVENTORY FUNCTIONS (CRUD DATABASE) ==========
  
  // Simpan edit menu ke database
  const saveEditItem = async () => {
    if (!editItem) return;
    
    const updatedItem = {
      id: editItem.id,
      name: editName,
      price: Number(editPrice),
      category: editCategory,
      icon: editIcon,
      stock: Number(editStock)
    };
    
    try {
      const res = await api.put('/menu.php', updatedItem);
      if (res.data.success) {
        setMenu(prev => prev.map(m => m.id === editItem.id ? updatedItem : m));
        setEditItem(null);
        alert('✅ Menu berhasil diupdate!');
      } else {
        alert('❌ Gagal update: ' + res.data.message);
      }
    } catch(err) {
      console.error(err);
      alert('❌ Gagal konek server!');
    }
  };

  // Hapus menu dari database
  const deleteItem = async (item) => {
    if (!window.confirm(`⚠️ Yakin hapus "${item.name}"?\n\nData tidak bisa dikembalikan!`)) return;
    
    try {
      const res = await api.delete(`/menu.php?id=${item.id}`);
      if (res.data.success) {
        setMenu(prev => prev.filter(m => m.id !== item.id));
        alert('✅ Menu berhasil dihapus!');
      } else {
        alert('❌ Gagal hapus: ' + res.data.message);
      }
    } catch(err) {
      console.error(err);
      alert('❌ Gagal konek server!');
    }
  };

  // Tambah menu baru ke database
  const addNewItem = async () => {
    if (!newName || !newPrice) {
      alert('❌ Nama dan Harga wajib diisi!');
      return;
    }
    
    const newItem = {
      name: newName,
      price: Number(newPrice),
      category: newCategory,
      icon: newIcon,
      stock: Number(newStock)
    };
    
    try {
      const res = await api.post('/menu.php', newItem);
      if (res.data.success) {
        loadMenu(); // Reload menu dari database
        setShowAddModal(false);
        setNewName(""); setNewPrice(""); setNewCategory("Coffee"); setNewIcon("☕"); setNewStock("999");
        alert('✅ Menu baru berhasil ditambahkan!');
      } else {
        alert('❌ Gagal tambah: ' + res.data.message);
      }
    } catch(err) {
      console.error(err);
      alert('❌ Gagal konek server!');
    }
  };

  const openEditModal = (item) => {
    setEditItem(item);
    setEditName(item.name);
    setEditPrice(String(item.price));
    setEditCategory(item.category);
    setEditIcon(item.icon);
    setEditStock(String(item.stock));
  };

  const filteredMenu = menu.filter(m=>(menuCat==="All"||m.category===menuCat)&&(search===""||m.name.toLowerCase().includes(search.toLowerCase())));
  const filteredInventory = menu.filter(m => (invCat==="All"||m.category===invCat) && (invSearch===""||m.name.toLowerCase().includes(invSearch.toLowerCase())));

  // Data grafik
  const salesPerDate = {}; const paymentCount = {}; const itemCount = {};
  transactions.forEach(tx=>{
    if(!salesPerDate[tx.date]) salesPerDate[tx.date]=0; salesPerDate[tx.date]+=(tx.total||0);
    const m=tx.payMethod||'Cash'; if(!paymentCount[m]) paymentCount[m]=0; paymentCount[m]++;
    (tx.items||[]).forEach(i=>{if(!itemCount[i.name]) itemCount[i.name]={qty:0,sales:0}; itemCount[i.name].qty+=(i.qty||0); itemCount[i.name].sales+=(i.price*i.qty)||0;});
  });
  const dates = Object.keys(salesPerDate).sort();
  const maxSales = Math.max(...Object.values(salesPerDate),1);
  const topItems = Object.entries(itemCount).sort((a,b)=>b[1].qty-a[1].qty).slice(0,5);
  const maxQty = topItems.length>0?topItems[0][1].qty:1;
  const paymentTotal = Object.values(paymentCount).reduce((a,b)=>a+b,0);
  const pColors = { Cash:"#257146", QRIS:"#2196F3", Debit:"#FF9800", Transfer:"#9C27B0" };
  const pIcons = { Cash:"💵", QRIS:"📱", Debit:"💳", Transfer:"🏦" };

  const C = { bg:"#faf4eb", side:"#fff8f0", dark:"#2c1a06", mid:"#4a2c0a", accent:"#c8602e", light:"#f5e6d0", border:"#e8d5b5" };

  return (
    <div style={{display:"flex",height:"100vh",background:C.bg,fontFamily:"Arial, sans-serif",overflow:"hidden"}}>
      
      {/* SIDEBAR */}
      <div style={{width:72,background:C.mid,display:"flex",flexDirection:"column",alignItems:"center",padding:"20px 0",gap:6}}>
        <div style={{fontSize:26,marginBottom:16}}>☕</div>
        {[
          {id:"pos",icon:"🧾",label:"POS"},
          {id:"history",icon:"📋",label:"History"},
          {id:"inventory",icon:"📦",label:"Inventory"}
        ].map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)} style={{
            background:tab===t.id?"rgba(255,255,255,0.18)":"transparent",border:"none",borderRadius:12,width:52,height:52,
            cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:10,gap:2
          }}><span style={{fontSize:22}}>{t.icon}</span>{t.label}</button>
        ))}
      </div>

      <div style={{flex:1,display:"flex",overflow:"hidden"}}>

        {/* ========== TAB POS ========== */}
        {tab==="pos" && (<>
          <div style={{flex:1,display:"flex",flexDirection:"column",padding:20,overflow:"hidden"}}>
            <div style={{marginBottom:10}}>
              <div style={{fontFamily:"serif",fontSize:22,fontWeight:700,color:C.dark}}>NONGKY CAFFE</div>
              <div style={{fontSize:12,color:"#a0856a"}}>{new Date().toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div>
            </div>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Cari menu..." style={{padding:"8px 14px",borderRadius:10,border:"1.5px solid "+C.border,fontSize:13,width:"100%",marginBottom:12,outline:"none"}} />
            <div style={{display:"flex",gap:6,marginBottom:16,flexWrap:"wrap"}}>
              {MENU_CATEGORIES.map(c=><button key={c} onClick={()=>setMenuCat(c)} style={{padding:"6px 16px",borderRadius:20,border:"1.5px solid "+(menuCat===c?C.mid:C.border),background:menuCat===c?C.mid:"#fff",color:menuCat===c?"#fff":C.mid,fontWeight:600,fontSize:13,cursor:"pointer"}}>{c}</button>)}
            </div>
            {loading?<div style={{textAlign:"center",padding:40,color:"#a0856a"}}>⏳ Loading...</div>:
            <div style={{flex:1,overflowY:"auto",display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(120px, 1fr))",gap:12}}>{filteredMenu.map(item=><MenuCard key={item.id} item={item} onAdd={addToCart} />)}</div>}
          </div>
          {/* CART */}
          <div style={{width:340,background:C.side,borderLeft:"1.5px solid "+C.border,display:"flex",flexDirection:"column",padding:20}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
              <div style={{fontFamily:"serif",fontWeight:700,fontSize:17,color:C.dark}}>Pesanan</div>
              {cart.length>0&&<button onClick={clearCart} style={{fontSize:12,color:C.accent,background:"none",border:"none",cursor:"pointer",fontWeight:600}}>Hapus Semua</button>}
            </div>
            <div style={{flex:1,overflowY:"auto"}}>{cart.length===0?<div style={{textAlign:"center",color:"#c0a882",marginTop:60,fontSize:14}}>Belum ada pesanan</div>:cart.map(item=><OrderRow key={item.id} item={item} onQtyChange={changeQty} onRemove={removeFromCart} />)}</div>
            <div style={{borderTop:"1.5px solid "+C.border,paddingTop:14,marginTop:10}}>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:13,color:"#7a5c3c"}}><span>Subtotal</span><span style={{fontWeight:600}}>{fmt(subtotal)}</span></div>
              <div style={{display:"flex",alignItems:"center",gap:8,marginTop:6}}><span style={{fontSize:13,color:"#7a5c3c"}}>Diskon</span><input type="number" value={discount||""} onChange={e=>setDiscount(Number(e.target.value))} placeholder="0" style={{width:100,padding:"5px 8px",borderRadius:8,border:"1.5px solid "+C.border,fontSize:13,textAlign:"right",outline:"none"}} /></div>
              <div style={{display:"flex",justifyContent:"space-between",fontWeight:700,fontSize:16,color:C.accent,borderTop:"1.5px dashed "+C.border,paddingTop:10,marginTop:10}}><span>Total</span><span>{fmt(total)}</span></div>
              
              {/* METODE BAYAR */}
              <div style={{display:"flex",gap:6,marginTop:12}}>
                {["Cash","QRIS","Debit","Transfer"].map(m=>(
                  <button key={m} onClick={()=>setPayMethod(m)} style={{flex:1,padding:"8px 0",borderRadius:8,border:"1.5px solid "+(payMethod===m?C.mid:C.border),background:payMethod===m?C.mid:"#fff",color:payMethod===m?"#fff":C.mid,fontWeight:600,fontSize:11,cursor:"pointer"}}>
                    {m==="Cash"?"💵":m==="QRIS"?"📱":m==="Debit"?"💳":"🏦"} {m}
                  </button>
                ))}
              </div>

              <button onClick={()=>{if(cart.length>0)setModal("pay")}} style={{width:"100%",marginTop:8,padding:"14px 0",borderRadius:12,border:"none",cursor:cart.length>0?"pointer":"not-allowed",background:cart.length>0?C.accent:"#ccc",color:"#fff",fontWeight:700,fontSize:15}}>Bayar {cart.length>0?fmt(total):""}</button>
            </div>
          </div>
        </>)}

        {/* ========== TAB HISTORY ========== */}
        {tab==="history" && (
          <div style={{flex:1,padding:24,overflowY:"auto"}}>
            <div style={{fontFamily:"serif",fontSize:22,fontWeight:700,color:C.dark,marginBottom:4}}>Riwayat Transaksi</div>
            <div style={{fontSize:13,color:"#a0856a",marginBottom:20}}>Data tersimpan di database MySQL</div>
            
            <div style={{display:"flex",gap:10,marginBottom:14,alignItems:"center",flexWrap:"wrap"}}>
              <label style={{fontWeight:600,color:C.mid,fontSize:13}}>📅 Dari:</label>
              <input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} style={{padding:"8px 14px",borderRadius:8,border:"1.5px solid "+C.border,outline:"none",fontSize:13}} />
              <label style={{fontWeight:600,color:C.mid,fontSize:13}}>Sampai:</label>
              <input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} style={{padding:"8px 14px",borderRadius:8,border:"1.5px solid "+C.border,outline:"none",fontSize:13}} />
              <button onClick={()=>{const t=new Date().toISOString().slice(0,10);setDateFrom(t);setDateTo(t);}} style={{padding:"8px 14px",borderRadius:8,border:"1.5px solid "+C.accent,background:"#fff",cursor:"pointer",fontWeight:600,color:C.accent,fontSize:12}}>Hari Ini</button>
              <button onClick={()=>{const d=new Date();setDateFrom(new Date(d.getFullYear(),d.getMonth(),1).toISOString().slice(0,10));setDateTo(new Date(d.getFullYear(),d.getMonth()+1,0).toISOString().slice(0,10));}} style={{padding:"8px 14px",borderRadius:8,border:"1.5px solid "+C.mid,background:"#fff",cursor:"pointer",fontWeight:600,color:C.mid,fontSize:12}}>Bulan Ini</button>
            </div>

            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14,marginBottom:20}}>
              {[
                {label:"Total Penjualan",value:fmt(transactions.reduce((s,t)=>s+(t.total||0),0)),icon:"💰",color:"#257146",action:null},
                {label:"Jumlah Transaksi",value:transactions.length+" trx",icon:"🧾",color:C.mid,action:null},
                {label:"Range",value:dateFrom.slice(5)+" → "+dateTo.slice(5),icon:"📅",color:"#c8602e",action:null},
                {label:"Cetak Laporan",value:"🖨️ Print",icon:"📄",color:"#2196F3",action:()=>printAllTransactions(transactions,dateFrom,dateTo)},
              ].map(s=><div key={s.label} onClick={s.action} style={{background:"#fff",borderRadius:14,border:"1.5px solid "+C.border,padding:"16px 20px",cursor:s.action?"pointer":"default"}}><div style={{fontSize:22,marginBottom:6}}>{s.icon}</div><div style={{fontSize:16,fontWeight:700,color:s.color,fontFamily:"serif"}}>{s.value}</div><div style={{fontSize:12,color:"#a0856a",marginTop:2}}>{s.label}</div></div>)}
            </div>

            <div style={{background:"#fff",borderRadius:14,border:"1.5px solid "+C.border,overflow:"hidden"}}>
              <table style={{width:"100%",borderCollapse:"collapse"}}>
                <thead><tr style={{background:C.light,fontSize:12,color:"#7a5c3c"}}><th style={{padding:"10px 14px",textAlign:"left",fontWeight:600}}>No. Transaksi</th><th style={{padding:"10px 14px",textAlign:"left",fontWeight:600}}>Tanggal</th><th style={{padding:"10px 14px",textAlign:"left",fontWeight:600}}>Item</th><th style={{padding:"10px 14px",textAlign:"left",fontWeight:600}}>Total</th><th style={{padding:"10px 14px",textAlign:"left",fontWeight:600}}>Bayar</th><th style={{padding:"10px 14px",textAlign:"left",fontWeight:600}}>Aksi</th></tr></thead>
                <tbody>
                  {transactions.length===0?<tr><td colSpan={6} style={{padding:32,textAlign:"center",color:"#c0a882"}}>Belum ada transaksi</td></tr>:
                  transactions.map(tx=><tr key={tx.id} style={{borderBottom:"1px solid "+C.border,fontSize:13,cursor:"pointer"}} onClick={()=>{setSelectedTx(tx);setModal("txDetail");}}><td style={{padding:"10px 14px",fontWeight:600,color:C.mid}}>{tx.id}</td><td style={{padding:"10px 14px",color:"#a0856a",fontSize:12}}>{tx.date} {tx.time}</td><td style={{padding:"10px 14px"}}>{tx.items?.map(i=>`${i.name}(${i.qty})`).join(", ")}</td><td style={{padding:"10px 14px",fontWeight:700,color:C.accent}}>{fmt(tx.total)}</td><td style={{padding:"10px 14px"}}>{tx.payMethod}</td>
                  <td style={{padding:"10px 14px"}}>
                    <div style={{display:"flex",gap:6}}>
                      <button onClick={e=>{e.stopPropagation();printReceipt(tx);}} style={{padding:"4px 12px",borderRadius:6,border:"1.5px solid "+C.mid,background:"none",cursor:"pointer",fontWeight:600,color:C.mid,fontSize:12}}>🖨 Cetak</button>
                      <button onClick={e=>{e.stopPropagation();deleteTransaction(tx.id);}} style={{padding:"4px 12px",borderRadius:6,border:"1.5px solid #c0392b",background:"none",cursor:"pointer",fontWeight:600,color:"#c0392b",fontSize:12}}>🗑 Delete</button>
                    </div>
                  </td>
                  </tr>)}
                </tbody>
              </table>
            </div>

            {/* GRAFIK */}
            {transactions.length>0 && (<>
              <div style={{marginTop:20,background:"#fff",borderRadius:14,border:"1.5px solid "+C.border,padding:20}}>
                <div style={{fontFamily:"serif",fontSize:18,fontWeight:700,color:C.dark,marginBottom:16}}>📊 Grafik Penjualan Harian</div>
                <div style={{display:"flex",alignItems:"flex-end",gap:8,height:200,padding:"0 10px",overflowX:"auto"}}>
                  {dates.map(date=>{const sales=salesPerDate[date];const h=(sales/maxSales)*160;const bc=h>120?C.accent:h>60?C.mid:"#8B7355";return <div key={date} style={{flex:1,minWidth:40,display:"flex",flexDirection:"column",alignItems:"center"}}><div style={{width:"100%",height:h+"px",background:bc,borderRadius:"4px 4px 0 0",cursor:"pointer"}} title={fmt(sales)}></div><div style={{fontSize:10,color:"#7a5c3c",marginTop:6,transform:"rotate(-45deg)",transformOrigin:"top left",whiteSpace:"nowrap"}}>{date.slice(5)}</div></div>})}
                </div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20,marginTop:20}}>
                <div style={{background:"#fff",borderRadius:14,border:"1.5px solid "+C.border,padding:20}}>
                  <div style={{fontFamily:"serif",fontSize:18,fontWeight:700,color:C.dark,marginBottom:16}}>🥧 Metode Pembayaran</div>
                  <div style={{display:"flex",alignItems:"center",gap:20,justifyContent:"center",flexWrap:"wrap"}}>
                    <div style={{position:"relative",width:130,height:130}}>
                      <svg width="130" height="130" viewBox="0 0 36 36">
                        {(()=>{let cum=0;return Object.entries(paymentCount).map(([m,ct])=>{const pct=(ct/paymentTotal)*100;const s=cum;cum+=pct;return <circle key={m} cx="18" cy="18" r="15.9" fill="none" stroke={pColors[m]||"#999"} strokeWidth="4" strokeDasharray={`${pct} ${100-pct}`} strokeDashoffset={25-(s*0.36*10)} transform="rotate(-90 18 18)" />;})})()}
                      </svg>
                      <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",textAlign:"center"}}><div style={{fontSize:18,fontWeight:700}}>{paymentTotal}</div><div style={{fontSize:9,color:"#a0856a"}}>Total</div></div>
                    </div>
                    <div style={{display:"flex",flexDirection:"column",gap:6}}>{Object.entries(paymentCount).map(([m,ct])=><div key={m} style={{display:"flex",alignItems:"center",gap:6,fontSize:12}}><div style={{width:12,height:12,background:pColors[m]||"#999",borderRadius:3}}></div><span>{pIcons[m]} {m}</span><span style={{fontWeight:700}}>{ct}</span></div>)}</div>
                  </div>
                </div>
                <div style={{background:"#fff",borderRadius:14,border:"1.5px solid "+C.border,padding:20}}>
                  <div style={{fontFamily:"serif",fontSize:18,fontWeight:700,color:C.dark,marginBottom:16}}>🏆 Top 5 Menu Terlaris</div>
                  {topItems.map(([name,data],i)=><div key={name} style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}><div style={{width:22,fontWeight:700,color:C.accent,fontSize:13}}>#{i+1}</div><div style={{flex:1}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:12,fontWeight:600}}>{name}</span><span style={{fontSize:12,fontWeight:700,color:C.accent}}>{data.qty}x | {fmt(data.sales)}</span></div><div style={{height:5,background:C.light,borderRadius:3}}><div style={{height:"100%",width:`${(data.qty/maxQty)*100}%`,background:i===0?C.accent:i===1?C.mid:"#8B7355",borderRadius:3}}></div></div></div></div>)}
                </div>
              </div>
            </>)}
          </div>
        )}

        {/* ========== TAB INVENTORY ========== */}
        {tab==="inventory" && (
          <div style={{flex:1,padding:24,overflowY:"auto"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
              <div>
                <div style={{fontFamily:"serif",fontSize:22,fontWeight:700,color:C.dark}}>📦 Inventory Menu</div>
                <div style={{fontSize:13,color:"#a0856a"}}>Kelola data menu & harga</div>
              </div>
              <button onClick={()=>setShowAddModal(true)} style={{
                padding:"10px 20px",borderRadius:10,border:"none",background:"#257146",color:"#fff",
                cursor:"pointer",fontWeight:700,fontSize:14,display:"flex",alignItems:"center",gap:6
              }}>+ Tambah Menu</button>
            </div>

            {/* Filter */}
            <div style={{display:"flex",gap:10,marginTop:16,marginBottom:16,alignItems:"center",flexWrap:"wrap"}}>
              <input value={invSearch} onChange={e=>setInvSearch(e.target.value)} placeholder="🔍 Cari menu..." style={{padding:"8px 14px",borderRadius:8,border:"1.5px solid "+C.border,fontSize:13,width:200,outline:"none"}} />
              {MENU_CATEGORIES.map(c=><button key={c} onClick={()=>setInvCat(c)} style={{padding:"6px 14px",borderRadius:20,border:"1.5px solid "+(invCat===c?C.mid:C.border),background:invCat===c?C.mid:"#fff",color:invCat===c?"#fff":C.mid,fontWeight:600,fontSize:12,cursor:"pointer"}}>{c}</button>)}
            </div>

            {/* Table */}
            <div style={{background:"#fff",borderRadius:14,border:"1.5px solid "+C.border,overflow:"hidden"}}>
              <table style={{width:"100%",borderCollapse:"collapse"}}>
                <thead><tr style={{background:C.light,fontSize:12,color:"#7a5c3c"}}>
                  <th style={{padding:"10px 14px",textAlign:"left",fontWeight:600}}>Icon</th>
                  <th style={{padding:"10px 14px",textAlign:"left",fontWeight:600}}>Nama</th>
                  <th style={{padding:"10px 14px",textAlign:"left",fontWeight:600}}>Kategori</th>
                  <th style={{padding:"10px 14px",textAlign:"right",fontWeight:600}}>Harga</th>
                  <th style={{padding:"10px 14px",textAlign:"center",fontWeight:600}}>Stok</th>
                  <th style={{padding:"10px 14px",textAlign:"center",fontWeight:600}}>Aksi</th>
                </tr></thead>
                <tbody>
                  {filteredInventory.map(item=>(
                    <tr key={item.id} style={{borderBottom:"1px solid "+C.border,fontSize:13}}>
                      <td style={{padding:"10px 14px",fontSize:22}}>{item.icon}</td>
                      <td style={{padding:"10px 14px",fontWeight:600,color:C.dark}}>{item.name}</td>
                      <td style={{padding:"10px 14px",color:"#a0856a"}}>{item.category}</td>
                      <td style={{padding:"10px 14px",textAlign:"right",fontWeight:700,color:C.accent}}>{fmt(item.price)}</td>
                      <td style={{padding:"10px 14px",textAlign:"center"}}>
                        <span style={{background:item.stock<=5?"#ffe4e1":item.stock<=15?"#fff3cd":"#e6f4ea",color:item.stock<=5?"#c0392b":item.stock<=15?"#856404":"#257146",borderRadius:20,padding:"2px 10px",fontSize:11,fontWeight:600}}>{item.stock}</span>
                      </td>
                      <td style={{padding:"10px 14px",textAlign:"center"}}>
                        <div style={{display:"flex",gap:6,justifyContent:"center"}}>
                          <button onClick={()=>openEditModal(item)} style={{padding:"6px 14px",borderRadius:8,border:"1.5px solid "+C.mid,background:"transparent",cursor:"pointer",fontWeight:600,color:C.mid,fontSize:12}}>✏️ Edit</button>
                          <button onClick={()=>deleteItem(item)} style={{padding:"6px 14px",borderRadius:8,border:"1.5px solid #c0392b",background:"transparent",cursor:"pointer",fontWeight:600,color:"#c0392b",fontSize:12}}>🗑️ Delete</button>
                        </div>
                      </td>
                     </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ========== MODAL BAYAR ========== */}
      {modal==="pay" && (
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:100,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={()=>setModal(null)}>
          <div onClick={e=>e.stopPropagation()} style={{background:"#fff",borderRadius:18,padding:28,width:400,maxHeight:"80vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>
            <div style={{fontSize:20,fontWeight:700,color:C.dark,marginBottom:18,fontFamily:"serif"}}>Konfirmasi Pembayaran</div>
            <div style={{marginBottom:12,padding:10,background:C.light,borderRadius:8,textAlign:"center",fontWeight:600,color:C.mid,fontSize:14}}>{payMethod==="Cash"?"💵 Pembayaran Cash":payMethod==="QRIS"?"📱 Pembayaran QRIS":payMethod==="Debit"?"💳 Debit":"🏦 Transfer"}</div>
            {cart.map(i=><div key={i.id} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:"1px solid #eee",fontSize:13}}><span>{i.name} × {i.qty}</span><span style={{fontWeight:600}}>{fmt(i.price*i.qty)}</span></div>)}
            {discAmt>0&&<div style={{display:"flex",justifyContent:"space-between",marginTop:10,fontSize:13,color:"#7a5c3c"}}><span>Diskon</span><span>-{fmt(discAmt)}</span></div>}
            <div style={{display:"flex",justifyContent:"space-between",marginTop:10,fontSize:18,fontWeight:700,color:C.accent,borderTop:"2px solid "+C.border,paddingTop:10}}><span>Total</span><span>{fmt(total)}</span></div>
            
            {payMethod==="Cash"&&<>
              <label style={{display:"block",marginTop:14,fontWeight:600,color:C.mid,fontSize:13}}>Uang Diterima</label>
              <input type="number" value={paidInput} onChange={e=>setPaidInput(e.target.value)} placeholder="Masukkan nominal..." style={{width:"100%",marginTop:6,padding:"10px",borderRadius:10,border:"1.5px solid "+C.border,fontSize:15,outline:"none",boxSizing:"border-box"}} />
              <div style={{display:"flex",gap:6,marginTop:8,flexWrap:"wrap"}}>{[20000,50000,100000,150000,200000].map(a=><button key={a} onClick={()=>setPaidInput(String(a))} style={{padding:"5px 10px",borderRadius:8,border:"1.5px solid "+C.border,background:"#fdf8f2",cursor:"pointer",fontSize:12,fontWeight:600,color:C.mid}}>{fmt(a)}</button>)}</div>
              {paid>0&&<div style={{marginTop:10,padding:10,borderRadius:10,background:change>=0?"#e6f4ea":"#ffe4e1"}}><div style={{fontSize:20,fontWeight:700,color:change>=0?"#257146":"#c0392b"}}>Kembalian: {fmt(Math.max(0,change))}</div></div>}
            </>}
            {payMethod==="QRIS"&&<div style={{marginTop:10,padding:20,background:"#e3f2fd",borderRadius:10,textAlign:"center"}}><div style={{fontSize:50}}>📱</div><div style={{fontWeight:700,color:"#1565C0",fontSize:16}}>Scan QRIS</div><div style={{fontSize:13,color:"#666",marginTop:4}}>Total: <b>{fmt(total)}</b></div></div>}
            {(payMethod==="Debit"||payMethod==="Transfer")&&<div style={{marginTop:10,padding:20,background:"#fff3e0",borderRadius:10,textAlign:"center"}}><div style={{fontSize:50}}>{payMethod==="Debit"?"💳":"🏦"}</div><div style={{fontWeight:700,color:"#E65100",fontSize:16}}>{payMethod==="Debit"?"Debit Card":"Transfer Bank"}</div><div style={{fontSize:13,color:"#666",marginTop:4}}>Total: <b>{fmt(total)}</b></div></div>}
            
            <button onClick={confirmPay} disabled={payMethod==="Cash"&&change<0} style={{width:"100%",marginTop:18,padding:"14px 0",borderRadius:12,border:"none",cursor:(payMethod!=="Cash"||change>=0)?"pointer":"not-allowed",background:(payMethod!=="Cash"||change>=0)?C.accent:"#ccc",color:"#fff",fontWeight:700,fontSize:15}}>✓ Konfirmasi & Cetak Struk</button>
          </div>
        </div>
      )}

      {/* ========== MODAL DETAIL TX ========== */}
      {modal==="txDetail"&&selectedTx&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:100,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={()=>setModal(null)}>
          <div onClick={e=>e.stopPropagation()} style={{background:"#fff",borderRadius:18,padding:28,width:400,maxHeight:"80vh",overflowY:"auto"}}>
            <div style={{fontSize:20,fontWeight:700,marginBottom:4}}>{selectedTx.id}</div>
            <div style={{fontSize:12,color:"#a0856a",marginBottom:16}}>{selectedTx.date} {selectedTx.time} | {selectedTx.payMethod}</div>
            {selectedTx.items?.map(i=><div key={i.id} style={{display:"flex",justifyContent:"space-between",fontSize:13,padding:"6px 0",borderBottom:"1px solid #eee"}}><span>{i.icon} {i.name} × {i.qty}</span><span style={{fontWeight:600}}>{fmt(i.price*i.qty)}</span></div>)}
            <div style={{marginTop:10}}><div style={{display:"flex",justifyContent:"space-between",fontSize:16,fontWeight:700,color:C.accent,marginTop:6}}><span>Total</span><span>{fmt(selectedTx.total)}</span></div></div>
            <div style={{display:"flex",gap:8,marginTop:12}}><button onClick={()=>{printReceipt(selectedTx);setModal(null);}} style={{flex:1,padding:"10px 0",borderRadius:10,border:"1.5px solid #257146",background:"none",cursor:"pointer",fontWeight:600,color:"#257146"}}>🖨 Cetak Ulang</button><button onClick={()=>setModal(null)} style={{flex:1,padding:"10px 0",borderRadius:10,border:"1.5px solid "+C.border,background:"none",cursor:"pointer",fontWeight:600,color:C.mid}}>Tutup</button></div>
          </div>
        </div>
      )}

      {/* ========== MODAL EDIT MENU ========== */}
      {editItem && (
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:100,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={()=>setEditItem(null)}>
          <div onClick={e=>e.stopPropagation()} style={{background:"#fff",borderRadius:18,padding:28,width:420,boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>
            <div style={{fontSize:20,fontWeight:700,color:C.dark,marginBottom:18,fontFamily:"serif"}}>✏️ Edit Menu</div>
            <div style={{fontSize:14,color:C.mid,marginBottom:16}}>ID: {editItem.id}</div>
            
            <label style={{fontSize:13,fontWeight:600,color:C.mid,display:"block",marginBottom:4}}>Nama Menu</label>
            <input value={editName} onChange={e=>setEditName(e.target.value)} style={{width:"100%",padding:"10px",borderRadius:8,border:"1.5px solid "+C.border,fontSize:14,marginBottom:12,outline:"none",boxSizing:"border-box"}} />
            
            <label style={{fontSize:13,fontWeight:600,color:C.mid,display:"block",marginBottom:4}}>Harga (Rp)</label>
            <input type="number" value={editPrice} onChange={e=>setEditPrice(e.target.value)} style={{width:"100%",padding:"10px",borderRadius:8,border:"1.5px solid "+C.border,fontSize:14,marginBottom:12,outline:"none",boxSizing:"border-box"}} />
            
            <label style={{fontSize:13,fontWeight:600,color:C.mid,display:"block",marginBottom:4}}>Kategori</label>
            <select value={editCategory} onChange={e=>setEditCategory(e.target.value)} style={{width:"100%",padding:"10px",borderRadius:8,border:"1.5px solid "+C.border,fontSize:14,marginBottom:12,outline:"none",boxSizing:"border-box",background:"#fff"}}>
              <option value="Coffee">☕ Coffee</option>
              <option value="Non-Coffee">🧋 Non-Coffee</option>
              <option value="Food">🍳 Food</option>
              <option value="Snack">🥟 Snack</option>
            </select>
            
            <label style={{fontSize:13,fontWeight:600,color:C.mid,display:"block",marginBottom:4}}>Icon (Emoji)</label>
            <input value={editIcon} onChange={e=>setEditIcon(e.target.value)} placeholder="☕🍵🧋" style={{width:"100%",padding:"10px",borderRadius:8,border:"1.5px solid "+C.border,fontSize:14,marginBottom:12,outline:"none",boxSizing:"border-box"}} />
            
            <label style={{fontSize:13,fontWeight:600,color:C.mid,display:"block",marginBottom:4}}>Stok</label>
            <input type="number" value={editStock} onChange={e=>setEditStock(e.target.value)} style={{width:"100%",padding:"10px",borderRadius:8,border:"1.5px solid "+C.border,fontSize:14,marginBottom:16,outline:"none",boxSizing:"border-box"}} />
            
            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>setEditItem(null)} style={{flex:1,padding:"12px 0",borderRadius:10,border:"1.5px solid "+C.border,background:"none",cursor:"pointer",fontWeight:600,color:C.mid}}>Batal</button>
              <button onClick={saveEditItem} style={{flex:2,padding:"12px 0",borderRadius:10,border:"none",background:C.accent,color:"#fff",cursor:"pointer",fontWeight:700}}>💾 Simpan Perubahan</button>
            </div>
          </div>
        </div>
      )}

      {/* ========== MODAL TAMBAH MENU BARU ========== */}
      {showAddModal && (
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:100,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={()=>setShowAddModal(false)}>
          <div onClick={e=>e.stopPropagation()} style={{background:"#fff",borderRadius:18,padding:28,width:420,boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>
            <div style={{fontSize:20,fontWeight:700,color:"#257146",marginBottom:18,fontFamily:"serif"}}>➕ Tambah Menu Baru</div>
            
            <label style={{fontSize:13,fontWeight:600,color:C.mid,display:"block",marginBottom:4}}>Nama Menu *</label>
            <input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Contoh: Es Kopi Susu" style={{width:"100%",padding:"10px",borderRadius:8,border:"1.5px solid "+C.border,fontSize:14,marginBottom:12,outline:"none",boxSizing:"border-box"}} />
            
            <label style={{fontSize:13,fontWeight:600,color:C.mid,display:"block",marginBottom:4}}>Harga (Rp) *</label>
            <input type="number" value={newPrice} onChange={e=>setNewPrice(e.target.value)} placeholder="Contoh: 15000" style={{width:"100%",padding:"10px",borderRadius:8,border:"1.5px solid "+C.border,fontSize:14,marginBottom:12,outline:"none",boxSizing:"border-box"}} />
            
            <label style={{fontSize:13,fontWeight:600,color:C.mid,display:"block",marginBottom:4}}>Kategori</label>
            <select value={newCategory} onChange={e=>setNewCategory(e.target.value)} style={{width:"100%",padding:"10px",borderRadius:8,border:"1.5px solid "+C.border,fontSize:14,marginBottom:12,outline:"none",boxSizing:"border-box",background:"#fff"}}>
              <option value="Coffee">☕ Coffee</option>
              <option value="Non-Coffee">🧋 Non-Coffee</option>
              <option value="Food">🍳 Food</option>
              <option value="Snack">🥟 Snack</option>
            </select>
            
            <label style={{fontSize:13,fontWeight:600,color:C.mid,display:"block",marginBottom:4}}>Icon (Emoji)</label>
            <input value={newIcon} onChange={e=>setNewIcon(e.target.value)} placeholder="☕" style={{width:"100%",padding:"10px",borderRadius:8,border:"1.5px solid "+C.border,fontSize:14,marginBottom:12,outline:"none",boxSizing:"border-box"}} />
            
            <label style={{fontSize:13,fontWeight:600,color:C.mid,display:"block",marginBottom:4}}>Stok Awal</label>
            <input type="number" value={newStock} onChange={e=>setNewStock(e.target.value)} placeholder="999" style={{width:"100%",padding:"10px",borderRadius:8,border:"1.5px solid "+C.border,fontSize:14,marginBottom:16,outline:"none",boxSizing:"border-box"}} />
            
            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>setShowAddModal(false)} style={{flex:1,padding:"12px 0",borderRadius:10,border:"1.5px solid "+C.border,background:"none",cursor:"pointer",fontWeight:600,color:C.mid}}>Batal</button>
              <button onClick={addNewItem} style={{flex:2,padding:"12px 0",borderRadius:10,border:"none",background:"#257146",color:"#fff",cursor:"pointer",fontWeight:700}}>✅ Simpan Menu Baru</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
