import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Search, MapPin, BedDouble, IndianRupee, Phone, MessageCircle, Plus, LogIn, LogOut, Home, X, Image as ImageIcon } from "lucide-react";
import { supabase } from "./supabase";
import "./style.css";

const WA = (import.meta.env.VITE_WHATSAPP_NUMBER || "8095903750").replace(/\D/g, "");
const areas = ["All North Bangalore", "Thanisandra", "Manyata Tech Park", "Hebbal", "Yelahanka", "Jakkur", "Hennur", "Nagawara", "Kalyan Nagar"];
const money = n => n ? `₹${Number(n).toLocaleString("en-IN")}` : "Price on request";

function App() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("All North Bangalore");
  const [beds, setBeds] = useState("Any");
  const [maxRent, setMaxRent] = useState("");
  const [selected, setSelected] = useState(null);
  const [page, setPage] = useState("home");
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({title:"", description:"", property_type:"Apartment", bedrooms:2, bathrooms:2, rent:"", deposit:"", area:"Thanisandra", address:"", furnishing:"Semi-furnished"});
  const [photo, setPhoto] = useState(null);

  async function loadProperties() {
    if (!supabase) { setLoading(false); setNotice("Add your Supabase publishable key in the .env file to connect the live database."); return; }
    setLoading(true);
    const { data, error } = await supabase.from("properties").select("*, property_images(image_url)").eq("status","available").order("created_at",{ascending:false});
    if (error) setNotice(error.message); else setProperties(data || []);
    setLoading(false);
  }
  useEffect(() => {
    loadProperties();
    if (!supabase) return;
    supabase.auth.getSession().then(({data}) => setSession(data.session));
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_e,s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    async function getProfile() {
      if (!session?.user) { setProfile(null); return; }
      const {data} = await supabase.from("profiles").select("role,email").eq("id",session.user.id).maybeSingle();
      setProfile(data);
    }
    getProfile();
  }, [session]);

  const filtered = useMemo(() => properties.filter(p => {
    const q = search.toLowerCase();
    const matchesText = !q || [p.title,p.area,p.address,p.description].filter(Boolean).join(" ").toLowerCase().includes(q);
    const matchesArea = area === "All North Bangalore" || (p.area || "").toLowerCase().includes(area.toLowerCase());
    const matchesBeds = beds === "Any" || Number(p.bedrooms) === Number(beds);
    const matchesRent = !maxRent || Number(p.rent) <= Number(maxRent);
    return matchesText && matchesArea && matchesBeds && matchesRent;
  }), [properties,search,area,beds,maxRent]);

  async function login(e) {
    e.preventDefault(); setNotice("");
    if (!supabase) return setNotice("Supabase configuration is missing.");
    const {error} = await supabase.auth.signInWithPassword({email,password});
    if (error) setNotice(error.message); else {setPage("admin"); setPassword("");}
  }
  async function logout() { await supabase.auth.signOut(); setPage("home"); }
  async function addProperty(e) {
    e.preventDefault(); setNotice("");
    const payload = {...form, bedrooms:Number(form.bedrooms), bathrooms:Number(form.bathrooms), rent:Number(form.rent), deposit:form.deposit ? Number(form.deposit) : null, verified:false, status:"available"};
    const {data,error} = await supabase.from("properties").insert(payload).select().single();
    if (error) return setNotice(error.message);
    if (photo && data) {
      const ext = photo.name.split(".").pop();
      const path = `${data.id}/${crypto.randomUUID()}.${ext}`;
      const upload = await supabase.storage.from("property-images").upload(path,photo);
      if (upload.error) setNotice("Property saved, but photo upload failed: "+upload.error.message);
      else {
        const {data:publicData} = supabase.storage.from("property-images").getPublicUrl(path);
        const img = await supabase.from("property_images").insert({property_id:data.id,image_url:publicData.publicUrl});
        if (img.error) setNotice("Property saved, but image record failed: "+img.error.message);
      }
    }
    setNotice("Property saved successfully."); setForm({title:"",description:"",property_type:"Apartment",bedrooms:2,bathrooms:2,rent:"",deposit:"",area:"Thanisandra",address:"",furnishing:"Semi-furnished"}); setPhoto(null); loadProperties();
  }
  async function sendEnquiry(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload = {property_id:selected?.id || null, customer_name:fd.get("name"), phone:fd.get("phone"), email:fd.get("email") || null, message:fd.get("message") || "Interested in this property"};
    if (supabase) {
      const {error} = await supabase.from("enquiries").insert(payload);
      if (error) return setNotice("Enquiry could not be submitted: "+error.message);
    }
    const msg = encodeURIComponent(`GoRent enquiry\nProperty: ${selected?.title || "General enquiry"}\nName: ${payload.customer_name}\nPhone: ${payload.phone}\nMessage: ${payload.message}`);
    window.open(`https://wa.me/${WA}?text=${msg}`,"_blank");
    setNotice("Your enquiry is ready on WhatsApp."); e.currentTarget.reset();
  }

  return <><header className="top"><a className="brand" href="#" onClick={()=>{setPage("home");setSelected(null)}}><span className="mark">G</span><span>GoRent<span className="dot">.in</span><small>FIND YOUR HOME</small></span></a><nav><a onClick={()=>setPage("home")}>Home</a><a href="#listings">Rent a home</a><a href="#areas">Locations</a></nav><div className="topActions"><a className="phone" href={`tel:${WA}`}><Phone size={16}/> Call</a>{session && profile?.role==="admin" ? <button className="outline" onClick={()=>setPage("admin")}>Admin</button> : <button className="outline" onClick={()=>setPage("login")}><LogIn size={16}/> Admin</button>}</div></header>
  {notice && <div className="notice"><span>{notice}</span><button onClick={()=>setNotice("")}><X size={16}/></button></div>}
  {page==="home" && <>
    <section className="hero"><div className="heroText"><span className="eyebrow">NORTH BANGALORE RENTALS</span><h1>Find a place<br/><em>to call home.</em></h1><p>Discover apartments and homes around Manyata Tech Park and North Bangalore.</p><div className="searchBox"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search area, apartment or landmark"/><button onClick={()=>document.getElementById("listings").scrollIntoView({behavior:"smooth"})}>Search homes</button></div><div className="trust"><span>✓ Rental homes</span><span>✓ Local assistance</span><span>✓ Easy WhatsApp enquiries</span></div></div><div className="heroArt"><div className="sun"></div><div className="building b1"></div><div className="building b2"></div><div className="building b3"></div><div className="plant">⌂</div><div className="artLabel">YOUR NEXT ADDRESS</div></div></section>
    <section className="stats"><div><b>North Bangalore</b><span>Focused local coverage</span></div><div><b>1, 2 & 3 BHK</b><span>Homes for different needs</span></div><div><b>Easy enquiries</b><span>Call or WhatsApp our team</span></div></section>
    <section className="content" id="listings"><div className="sectionHead"><div><span className="eyebrow">EXPLORE HOMES</span><h2>Available rental properties</h2><p>Find a home that fits your budget and lifestyle.</p></div><span className="count">{filtered.length} homes</span></div>
    <div className="filters"><select value={area} onChange={e=>setArea(e.target.value)}>{areas.map(a=><option key={a}>{a}</option>)}</select><select value={beds} onChange={e=>setBeds(e.target.value)}><option>Any</option><option value="1">1 BHK</option><option value="2">2 BHK</option><option value="3">3 BHK</option></select><input type="number" placeholder="Max rent (₹)" value={maxRent} onChange={e=>setMaxRent(e.target.value)}/></div>
    {loading ? <p className="empty">Loading properties…</p> : filtered.length ? <div className="cards">{filtered.map(p=><article className="property" key={p.id} onClick={()=>setSelected(p)}><div className="photo">{p.property_images?.[0]?.image_url ? <img src={p.property_images[0].image_url}/> : <div className="photoPlaceholder"><Home size={44}/><span>GoRent home</span></div>}<span className="tag">{p.verified?"Verified listing":"Rental listing"}</span></div><div className="propertyInfo"><div className="rent">{money(p.rent)}<small>/ month</small></div><h3>{p.title}</h3><p><MapPin size={14}/>{p.area}{p.address ? ` · ${p.address}` : ""}</p><div className="meta"><span><BedDouble size={15}/>{p.bedrooms || "—"} BHK</span><span>{p.furnishing || "Furnishing not specified"}</span></div><button className="cardButton">View details</button></div></article>)}</div> : <div className="empty"><Home size={32}/><h3>No properties found yet</h3><p>New GoRent listings will appear here. Please check back soon.</p></div>}</section>
    <section className="areas" id="areas"><span className="eyebrow">POPULAR LOCATIONS</span><h2>Explore North Bangalore</h2><div className="areaChips">{areas.slice(1).map(a=><button key={a} onClick={()=>{setArea(a);document.getElementById("listings").scrollIntoView({behavior:"smooth"})}}>{a}</button>)}</div></section>
    <section className="cta"><div><span className="eyebrow">NEED HELP FINDING A HOME?</span><h2>Tell us what you're looking for.</h2><p>Our team can help you explore rental options in North Bangalore.</p></div><a className="primary" href={`https://wa.me/${WA}?text=${encodeURIComponent("Hi GoRent, I am looking for a rental home in North Bangalore.")}`}><MessageCircle/> Chat on WhatsApp</a></section>
  </>}
  {page==="login" && <main className="loginWrap"><form className="loginCard" onSubmit={login}><span className="eyebrow">FOUNDER ACCESS</span><h2>Admin sign in</h2><p>Sign in with your GoRent founder account.</p><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><button className="primary full">Sign in</button><button type="button" className="textButton" onClick={()=>setPage("home")}>Back to website</button></form></main>}
  {page==="admin" && <main className="content admin"><div className="sectionHead"><div><span className="eyebrow">FOUNDER WORKSPACE</span><h2>GoRent Admin</h2><p>Manage rental listings from one place.</p></div><button className="outline" onClick={logout}><LogOut size={16}/> Sign out</button></div>{session && profile?.role!=="admin" ? <div className="empty">This account does not have the admin role in profiles.</div> : <><form className="addForm" onSubmit={addProperty}><h3><Plus/> Add a property</h3><div className="formGrid"><label>Property title<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="2 BHK near Manyata"/></label><label>Area<select value={form.area} onChange={e=>setForm({...form,area:e.target.value})}>{areas.slice(1).map(a=><option>{a}</option>)}</select></label><label>Monthly rent (₹)<input required type="number" value={form.rent} onChange={e=>setForm({...form,rent:e.target.value})}/></label><label>Deposit (₹)<input type="number" value={form.deposit} onChange={e=>setForm({...form,deposit:e.target.value})}/></label><label>BHK<select value={form.bedrooms} onChange={e=>setForm({...form,bedrooms:e.target.value})}><option value="1">1 BHK</option><option value="2">2 BHK</option><option value="3">3 BHK</option></select></label><label>Bathrooms<input type="number" value={form.bathrooms} onChange={e=>setForm({...form,bathrooms:e.target.value})}/></label><label>Furnishing<select value={form.furnishing} onChange={e=>setForm({...form,furnishing:e.target.value})}><option>Unfurnished</option><option>Semi-furnished</option><option>Fully furnished</option></select></label><label>Full address<input value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label><label className="wide">Description<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><label className="wide">First property photo<input type="file" accept="image/*" onChange={e=>setPhoto(e.target.files?.[0] || null)}/></label></div><button className="primary">Save property</button></form><h3 className="adminListTitle">Current available listings ({properties.length})</h3><div className="adminRows">{properties.map(p=><div key={p.id}><span><b>{p.title}</b><small>{p.area} · {money(p.rent)}</small></span><button className="danger" onClick={async()=>{if(confirm("Mark this property inactive?")){const {error}=await supabase.from("properties").update({status:"inactive"}).eq("id",p.id);setNotice(error?.message || "Property marked inactive.");loadProperties();}}}>Deactivate</button></div>)}</div></>}</main>}
  {selected && <div className="modalBackdrop" onClick={()=>setSelected(null)}><div className="modal" onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setSelected(null)}><X/></button><div className="modalImage">{selected.property_images?.[0]?.image_url ? <img src={selected.property_images[0].image_url}/> : <div className="photoPlaceholder"><Home size={44}/></div>}</div><div className="modalBody"><span className="rent">{money(selected.rent)}<small>/ month</small></span><h2>{selected.title}</h2><p><MapPin size={15}/>{selected.area} · {selected.address}</p><p>{selected.bedrooms} BHK · {selected.bathrooms} bathrooms · {selected.furnishing}</p><p>{selected.description}</p><form className="enquiryForm" onSubmit={sendEnquiry}><h3>Request a callback</h3><input name="name" placeholder="Your name" required/><input name="phone" placeholder="Phone number" required/><input name="email" type="email" placeholder="Email (optional)"/><textarea name="message" placeholder="Your message"/><button className="primary full">Send enquiry on WhatsApp</button></form></div></div></div>}
  <footer><div className="brand footerBrand"><span className="mark">G</span><span>GoRent<span className="dot">.in</span><small>NORTH BANGALORE RENTALS</small></span></div><p>Find your next home with GoRent.</p><p>© {new Date().getFullYear()} GoRent. All rights reserved.</p></footer>
  <a className="floatingWA" href={`https://wa.me/${WA}`} aria-label="WhatsApp"><MessageCircle/></a></>;
}
createRoot(document.getElementById("root")).render(<App/>);
