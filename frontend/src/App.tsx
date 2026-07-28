import React, { useState, useEffect, useRef } from "react";
import { 
  Home, 
  Compass, 
  ShoppingCart, 
  Calendar, 
  Bookmark, 
  MessageSquare, 
  User as UserIcon, 
  FileText, 
  Search, 
  ArrowRight, 
  MapPin, 
  Star, 
  X, 
  CheckCircle, 
  FileCheck,
  TrendingUp,
  Sliders,
  DollarSign,
  Sparkles,
  HelpCircle
} from "lucide-react";
import L from "leaflet";

// API URL Prefix — use VITE_API_URL env var for production, fallback to "/api" for local dev
const API_BASE = import.meta.env.VITE_API_URL || "/api";

interface UserProfile {
  founderName: string;
  startupName: string;
  stage: string;
  sector: string;
  locationCity: string;
  dpiitRecognized: boolean;
  dpiitNumber?: string;
  role: string;
}

interface Scheme {
  id: string;
  title: string;
  provider: string;
  category: string;
  description: string;
  amountLimit: string | null;
  interestRate: number | null;
  eligibilityCriteria: string;
  targetSectors: string;
  targetStages: string;
  maxIncorporationAgeYears: number | null;
  isDpiitRequired: boolean;
  websiteUrl: string;
  similarityScore?: number;
}

interface Incubator {
  id: string;
  name: string;
  organization: string;
  locationCity: string;
  latitude: number;
  longitude: number;
  rating: number;
  reviewsCount: number;
  services: string;
  websiteUrl: string;
  similarityScore?: number;
}

interface CartItem {
  id: string;
  itemType: "SCHEME" | "INCUBATOR";
  itemId: string;
  details: Scheme | Incubator;
}

interface Deadline {
  id: string;
  title: string;
  description: string | null;
  date: string;
  entityType: string | null;
}

interface Application {
  id: string;
  entityType: string;
  entityId: string;
  status: "DRAFT" | "APPLIED" | "APPROVED" | "REJECTED";
  appliedDate: string | null;
  notes: string | null;
  details: Scheme | Incubator;
}

interface Compliance {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  status: "PENDING" | "SUBMITTED" | "VERIFIED";
  documentUrl: string | null;
  entityDetails: Scheme | null;
}

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  
  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken(null);
  };

  // Navigation & General UI State
  const [activeTab, setActiveTab] = useState<string>("home");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [isSemanticSearching, setIsSemanticSearching] = useState<boolean>(false);
  const [semanticResults, setSemanticResults] = useState<Scheme[] | null>(null);
  const searchTimeoutRef = useRef<any>(null);
  
  // Data States
  const [profile, setProfile] = useState<UserProfile>({
    founderName: "Jayaty",
    startupName: "Founder in progress",
    stage: "IDEATION",
    sector: "IT & Software",
    locationCity: "Mumbai",
    dpiitRecognized: false,
    role: "ENTREPRENEUR"
  });
  
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [incubators, setIncubators] = useState<Incubator[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [complianceList, setComplianceList] = useState<Compliance[]>([]);
  
  // Interactive UI detail selectors
  const [selectedItemDetail, setSelectedItemDetail] = useState<any>(null);
  const [detailType, setDetailType] = useState<"scheme" | "incubator" | null>(null);
  const [selectedIncubator, setSelectedIncubator] = useState<Incubator | null>(null);
  const [showProfileEdit, setShowProfileEdit] = useState<boolean>(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Map Refs
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapObjRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  // Toast Helper
  const triggerToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 4000);
  };

  // Initial Fetching
  useEffect(() => {
    fetchProfile();
    fetchSchemes();
    fetchIncubators();
    fetchCart();
    fetchDeadlines();
    fetchApplications();
    fetchCompliance();
  }, []);

  // Fetch functions
  const fetchProfile = async () => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/auth/profile`);
      if (res.ok) {
        const data = await res.json();
        if (data.profile) setProfile(data.profile);
      }
    } catch (e) {
      console.error("Error fetching profile:", e);
    }
  };

  const fetchSchemes = async (query?: string) => {
    try {
      const url = query ? `${API_BASE}/schemes?search=${encodeURIComponent(query)}` : `${API_BASE}/schemes`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (query) {
          setSemanticResults(data);
        } else {
          setSchemes(data);
        }
      }
    } catch (e) {
      console.error("Error fetching schemes:", e);
    }
  };

  const fetchIncubators = async () => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/incubators`);
      if (res.ok) {
        const data = await res.json();
        setIncubators(data);
        if (data.length > 0 && !selectedIncubator) {
          setSelectedIncubator(data[0]); // default selected
        }
      }
    } catch (e) {
      console.error("Error fetching incubators:", e);
    }
  };

  const fetchCart = async () => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/cart`);
      if (res.ok) {
        const data = await res.json();
        setCart(data);
      }
    } catch (e) {
      console.error("Error fetching cart:", e);
    }
  };

  const fetchDeadlines = async () => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/deadlines`);
      if (res.ok) {
        const data = await res.json();
        setDeadlines(data);
      }
    } catch (e) {
      console.error("Error fetching deadlines:", e);
    }
  };

  const fetchApplications = async () => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/applications`);
      if (res.ok) {
        const data = await res.json();
        setApplications(data);
      }
    } catch (e) {
      console.error("Error fetching applications:", e);
    }
  };

  const fetchCompliance = async () => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/compliance`);
      if (res.ok) {
        const data = await res.json();
        setComplianceList(data);
      }
    } catch (e) {
      console.error("Error fetching compliance:", e);
    }
  };

  // Profile Save
  const handleSaveProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const updateBody = {
      founderName: formData.get("founderName"),
      startupName: formData.get("startupName"),
      sector: formData.get("sector"),
      stage: formData.get("stage"),
      locationCity: formData.get("locationCity"),
      dpiitRecognized: formData.get("dpiitRecognized") === "on",
      dpiitNumber: formData.get("dpiitNumber")
    };

    try {
      const res = await fetchWithAuth(`${API_BASE}/auth/profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateBody)
      });
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile);
        setShowProfileEdit(false);
        triggerToast("Profile updated successfully!");
        // Re-fetch categories / schemes as matches might update
        fetchSchemes();
      }
    } catch (e) {
      console.error("Profile save failed:", e);
    }
  };

  // Cart operations
  const handleAddToCart = async (itemId: string, itemType: "SCHEME" | "INCUBATOR") => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/cart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, itemType })
      });
      if (res.ok) {
        fetchCart();
        triggerToast("Added to your Startup Cart!");
      } else {
        const err = await res.json();
        triggerToast(err.error || "Failed to add to cart");
      }
    } catch (e) {
      console.error("Add to cart failed:", e);
    }
  };

  const handleRemoveFromCart = async (cartId: string) => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/cart/${cartId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        fetchCart();
        triggerToast("Removed from cart.");
      }
    } catch (e) {
      console.error("Remove failed:", e);
    }
  };

  const handleCheckoutCart = async () => {
    if (cart.length === 0) return;
    try {
      const res = await fetchWithAuth(`${API_BASE}/applications/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      if (res.ok) {
        fetchCart();
        fetchApplications();
        fetchCompliance();
        triggerToast("Successfully created Application Tracks and compliance milestones!");
        setActiveTab("applications");
      }
    } catch (e) {
      console.error("Checkout failed:", e);
    }
  };

  // Update Application status
  const handleUpdateAppStatus = async (appId: string, status: string) => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/applications/${appId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchApplications();
        fetchCompliance();
        triggerToast(`Application updated to ${status}`);
      }
    } catch (e) {
      console.error("App status update failed:", e);
    }
  };

  // Submit compliance
  const handleSubmitCompliance = async (compId: string) => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/compliance/${compId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "SUBMITTED", documentUrl: "https://startnest.io/uploads/compliance_doc.pdf" })
      });
      if (res.ok) {
        fetchCompliance();
        triggerToast("Compliance documentation uploaded successfully!");
      }
    } catch (e) {
      console.error("Compliance failed:", e);
    }
  };

  // Render Leaflet Map
  useEffect(() => {
    if (activeTab === "home" || activeTab === "explore") {
      if (mapContainerRef.current && !mapObjRef.current) {
        // Initialize Map
        mapObjRef.current = L.map(mapContainerRef.current, {
          zoomControl: false,
          scrollWheelZoom: false
        }).setView([19.0234, 72.8564], 11);
        
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '&copy; OpenStreetMap'
        }).addTo(mapObjRef.current);

        // Add custom zoom control at bottom-right
        L.control.zoom({ position: "bottomright" }).addTo(mapObjRef.current);
      }

      // Refresh markers based on current state of incubators
      if (mapObjRef.current && incubators.length > 0) {
        // Clear old markers
        markersRef.current.forEach(m => m.remove());
        markersRef.current = [];

        // Custom icon styling for premium theme
        const activeIcon = L.divIcon({
          className: "custom-map-marker",
          html: `<div style="background-color:#6366f1; width:12px; height:12px; border-radius:50%; border:2px solid white; box-shadow:0 0 10px rgba(99,102,241,0.5);"></div>`,
          iconSize: [12, 12]
        });

        incubators.forEach(inc => {
          const marker = L.marker([inc.latitude, inc.longitude], { icon: activeIcon })
            .addTo(mapObjRef.current)
            .bindPopup(`<strong style="font-family:'Outfit'; font-size:13px;">${inc.name}</strong><br/><span style="font-size:11px;color:#6b7280;">${inc.organization}</span>`);
          
          marker.on("click", () => {
            setSelectedIncubator(inc);
          });
          
          markersRef.current.push(marker);
        });

        // Pan to selected incubator
        if (selectedIncubator) {
          mapObjRef.current.setView([selectedIncubator.latitude, selectedIncubator.longitude], 13);
        }
      }
    }
  }, [activeTab, incubators, selectedIncubator]);

  // Debounced semantic search trigger
  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (searchQuery.trim().length >= 2) {
      setIsSemanticSearching(true);
      searchTimeoutRef.current = setTimeout(async () => {
        await fetchSchemes(searchQuery);
        setIsSemanticSearching(false);
      }, 500);
    } else {
      setSemanticResults(null);
      setIsSemanticSearching(false);
    }
    return () => { if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current); };
  }, [searchQuery]);

  // Search filter — use semantic results when available, fallback to local filter
  const filteredSchemes = (() => {
    let base = semanticResults && searchQuery.trim().length >= 2 ? semanticResults : schemes;
    
    // Category match
    if (selectedCategory !== "All") {
      base = base.filter(s => {
        if (selectedCategory === "Grants") return s.category === "GRANT";
        if (selectedCategory === "Loans") return s.category === "LOAN";
        if (selectedCategory === "Seed Funds") return s.category === "SEED_FUND";
        if (selectedCategory === "Tax Benefits") return s.category === "TAX_BENEFIT";
        if (selectedCategory === "Equity") return s.category === "EQUITY";
        return true;
      });
    }
    return base;
  })();

  const isSemanticActive = semanticResults !== null && searchQuery.trim().length >= 2;

  return (
    <div className="app-container">
      {/* Toast Alert */}
      {successToast && (
        <div style={{
          position: "fixed",
          top: "24px",
          right: "24px",
          backgroundColor: "#1e1b4b",
          color: "white",
          padding: "1rem 1.5rem",
          borderRadius: "14px",
          boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
          zIndex: 10000,
          display: "flex",
          alignItems: "center",
          gap: "0.8rem",
          fontSize: "0.85rem",
          border: "1px solid rgba(255,255,255,0.1)",
          animation: "modalEnter 0.2s ease-out"
        }}>
          <CheckCircle size={18} color="#10b981" />
          <span>{successToast}</span>
        </div>
      )}

      {/* LEFT SIDEBAR */}
      <aside className="sidebar">
        <div className="logo-section">
          <div className="logo-icon">
            <Sparkles size={28} strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="logo-text">StartNest</h1>
            <p className="logo-subtext">Single-Window Navigator</p>
          </div>
        </div>

        <nav className="nav-links">
          <a className={`nav-item ${activeTab === "home" ? "active" : ""}`} onClick={() => setActiveTab("home")}>
            <Home size={18} />
            <span>Home</span>
          </a>
          <a className={`nav-item ${activeTab === "explore" ? "active" : ""}`} onClick={() => setActiveTab("explore")}>
            <Compass size={18} />
            <span>Explore</span>
          </a>
          <a className={`nav-item ${activeTab === "cart" ? "active" : ""}`} onClick={() => setActiveTab("cart")}>
            <ShoppingCart size={18} />
            <span>My Cart</span>
            {cart.length > 0 && <span className="cart-badge">{cart.length}</span>}
          </a>
          <a className={`nav-item ${activeTab === "applications" ? "active" : ""}`} onClick={() => setActiveTab("applications")}>
            <FileText size={18} />
            <span>Applications</span>
            {applications.length > 0 && (
              <span className="cart-badge" style={{ backgroundColor: "#10b981" }}>
                {applications.filter(a => a.status === "APPLIED").length}
              </span>
            )}
          </a>
          <a className={`nav-item ${activeTab === "compliance" ? "active" : ""}`} onClick={() => setActiveTab("compliance")}>
            <FileCheck size={18} />
            <span>Saved Compliance</span>
          </a>
          <a className={`nav-item ${activeTab === "profile" ? "active" : ""}`} onClick={() => setActiveTab("profile")}>
            <UserIcon size={18} />
            <span>Profile</span>
          </a>
        </nav>

        {/* Sidebar Promo Box */}
        <div className="promo-card">
          <h4 className="promo-title">From idea to impact, we're with you every step.</h4>
          <p className="promo-quote">"The best way to predict the future is to build it."<br/>— Peter Drucker</p>
        </div>

        {/* Sidebar Profile Badge */}
        <div className="sidebar-profile" style={{ cursor: "pointer" }} onClick={() => setShowProfileEdit(true)}>
          <img 
            src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=150&auto=format&fit=crop" 
            alt="Jayaty Avatar" 
            className="profile-avatar"
          />
          <div className="profile-info">
            <span className="profile-name">{profile.founderName}</span>
            <span className="profile-role">{profile.startupName}</span>
          </div>
        </div>
      </aside>

      {/* CENTER & RIGHT DASHBOARD AREA */}
      <main className="dashboard-content">
        
        {/* VIEW 1: HOME PAGE */}
        {activeTab === "home" && (
          <>
            {/* HOME LEFT COLUMN */}
            <div className="dashboard-left">
              {/* HERO SECTION */}
              <section className="welcome-hero">
                <div className="hero-text-wrapper">
                  <span className="hero-subtitle">Hey {profile.founderName} 👋</span>
                  <h2 className="hero-title">Your startup journey starts here.</h2>
                  <p className="hero-desc">
                    Access the right resources, connect with the right people and build without limits.
                  </p>
                  
                  {/* Search Bar */}
                  <div className="search-box-container">
                    {isSemanticSearching ? <Sparkles size={20} color="#a78bfa" className="search-spinner" /> : <Search size={20} color="#9ca3af" />}
                    <input 
                      type="text" 
                      placeholder="AI-powered search: describe what you need..." 
                      className="search-input"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <button className="search-btn" onClick={() => setActiveTab("explore")}>
                      <ArrowRight size={18} />
                    </button>
                  </div>
                  {isSemanticActive && (
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "6px" }}>
                      <Sparkles size={13} color="#a78bfa" />
                      <span style={{ fontSize: "0.7rem", color: "#a78bfa", fontWeight: 500 }}>AI-Powered Semantic Search Active — showing most relevant results</span>
                    </div>
                  )}

                  <div className="popular-searches">
                    <span className="popular-label">Popular Searches:</span>
                    <span className="popular-tag" onClick={() => { setSearchQuery("Mudra Loan"); setSelectedCategory("Loans"); }}>Mudra Loan</span>
                    <span className="popular-tag" onClick={() => { setSearchQuery("Welingkar"); setSelectedCategory("All"); }}>Welingkar Incubator</span>
                    <span className="popular-tag" onClick={() => { setSearchQuery("DPIIT"); setSelectedCategory("All"); }}>Startup India</span>
                    <span className="popular-tag" onClick={() => { setSearchQuery("Women"); setSelectedCategory("Grants"); }}>Women Grant</span>
                  </div>
                </div>

                <img 
                  src="https://img.freepik.com/free-vector/telecommuting-concept-illustration_114360-1610.jpg" 
                  alt="illustration" 
                  className="hero-image"
                />
              </section>

              {/* QUICK ACCESS GRID */}
              <section className="quick-access-section">
                <h3 className="section-title">Quick Access</h3>
                <div className="quick-grid">
                  <div className="quick-card" onClick={() => { setSelectedCategory("Loans"); setActiveTab("explore"); }}>
                    <div className="quick-icon-wrapper color-funding">
                      <DollarSign size={20} />
                    </div>
                    <span className="quick-label">Funding & Loans</span>
                  </div>

                  <div className="quick-card" onClick={() => { setSelectedCategory("Tax Benefits"); setActiveTab("explore"); }}>
                    <div className="quick-icon-wrapper color-gov">
                      <FileCheck size={20} />
                    </div>
                    <span className="quick-label">Government Schemes</span>
                  </div>

                  <div className="quick-card" onClick={() => { setActiveTab("explore"); setSearchQuery(""); }}>
                    <div className="quick-icon-wrapper color-incubator">
                      <Compass size={20} />
                    </div>
                    <span className="quick-label">Incubators & Labs</span>
                  </div>

                  <div className="quick-card" onClick={() => triggerToast("Mentors portal coming soon!")}>
                    <div className="quick-icon-wrapper color-mentor">
                      <UserIcon size={20} />
                    </div>
                    <span className="quick-label">Mentors & Experts</span>
                  </div>

                  <div className="quick-card" onClick={() => { setSelectedCategory("Grants"); setActiveTab("explore"); }}>
                    <div className="quick-icon-wrapper color-competition">
                      <Star size={20} />
                    </div>
                    <span className="quick-label">Competitions & Grants</span>
                  </div>

                  <div className="quick-card" onClick={() => setActiveTab("compliance")}>
                    <div className="quick-icon-wrapper color-legal">
                      <FileText size={20} />
                    </div>
                    <span className="quick-label">Legal & Compliance</span>
                  </div>
                </div>
              </section>

              {/* EXPLORE INCUBATORS MAP */}
              <section className="incubator-section">
                <div className="section-title">
                  <span>Explore Incubators Near You</span>
                  <div style={{ display: "flex", gap: "0.5rem", fontSize: "0.8rem" }}>
                    <MapPin size={16} color="#6366f1" />
                    <span>{profile.locationCity}</span>
                  </div>
                </div>

                <div className="incubator-split">
                  {/* List on the left */}
                  <div className="incubator-list">
                    {incubators.map((inc) => (
                      <div 
                        key={inc.id} 
                        className={`incubator-item ${selectedIncubator?.id === inc.id ? "selected" : ""}`}
                        onClick={() => setSelectedIncubator(inc)}
                      >
                        <div className="inc-info-left">
                          <div className="inc-icon-bg">
                            <Compass size={16} />
                          </div>
                          <div className="inc-meta">
                            <span className="inc-name">{inc.name}</span>
                            <span className="inc-city">{inc.locationCity}</span>
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                          <span className="inc-distance">1.2 km</span>
                          <button className="inc-btn-go">
                            <ArrowRight size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Map on the right */}
                  <div className="map-wrapper">
                    <div ref={mapContainerRef} className="map-container-element"></div>
                    {/* Detail Card Overlay */}
                    {selectedIncubator && (
                      <div className="map-details-card">
                        <div className="map-card-header">
                          <div>
                            <h4 className="map-card-title">{selectedIncubator.name}</h4>
                            <span className="map-card-subtitle">{selectedIncubator.organization}</span>
                          </div>
                          <span className="map-card-rating">
                            <Star size={12} fill="#d97706" color="#d97706" />
                            {selectedIncubator.rating}
                          </span>
                        </div>
                        <div className="map-card-services">
                          {selectedIncubator.services.split(",").map((serv, index) => (
                            <span key={index} className="map-card-service-item">
                              <CheckCircle size={10} color="#10b981" />
                              {serv.trim()}
                            </span>
                          ))}
                        </div>
                        <button 
                          className="map-card-btn"
                          onClick={() => handleAddToCart(selectedIncubator.id, "INCUBATOR")}
                        >
                          Add to Startup Cart
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </div>

            {/* HOME RIGHT COLUMN */}
            <div className="dashboard-right">
              
              {/* HANDPICKED FOR YOU */}
              <section className="handpicked-section">
                <h3 className="section-title">Handpicked for you 🪄</h3>
                <div className="handpicked-grid">
                  {schemes.slice(0, 4).map((s, idx) => {
                    let badgeClass = "badge-grant";
                    let badgeLabel = "Grant";
                    if (s.category === "LOAN") { badgeClass = "badge-loan"; badgeLabel = "Loan"; }
                    else if (s.category === "TAX_BENEFIT") { badgeClass = "badge-recog"; badgeLabel = "Recognition"; }
                    else if (s.category === "SEED_FUND") { badgeClass = "badge-recog"; badgeLabel = "Seed Fund"; }

                    return (
                      <div key={s.id} className="handpicked-card">
                        <div className="card-top-meta">
                          <span className={`card-badge ${badgeClass}`}>{badgeLabel}</span>
                          <button className="bookmark-btn" onClick={() => handleAddToCart(s.id, "SCHEME")}>
                            <ShoppingCart size={15} />
                          </button>
                        </div>
                        <div className="card-main">
                          <h4 className="card-title">{s.title}</h4>
                          <span className="card-provider">{s.provider}</span>
                        </div>
                        <div className="card-footer">
                          <div>
                            <span className="card-val-label">Benefits: </span>
                            <div className="card-val">{s.amountLimit || "Tax Exemption"}</div>
                          </div>
                          <button 
                            className="card-arrow-btn"
                            onClick={() => { setSelectedItemDetail(s); setDetailType("scheme"); }}
                          >
                            <ArrowRight size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* MY STARTUP CART (Matching mockup) */}
              <section className="cart-section">
                <div className="cart-header">
                  <div className="cart-title-wrapper">
                    <ShoppingCart size={20} />
                    <h3 className="cart-section-title">My Startup Cart</h3>
                    <span className="cart-section-count">({cart.length})</span>
                  </div>
                  <HelpCircle size={16} opacity={0.7} />
                </div>

                <div className="cart-list">
                  {cart.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "1.5rem", fontSize: "0.8rem", opacity: 0.7 }}>
                      Your cart is empty. Add schemes or incubators to track them.
                    </div>
                  ) : (
                    cart.map(item => (
                      <div key={item.id} className="cart-row-item">
                        <div className="cart-row-left">
                          <div className="cart-row-icon">
                            {item.itemType === "SCHEME" ? <FileText size={16} /> : <Compass size={16} />}
                          </div>
                          <div className="cart-row-details">
                            <span className="cart-row-name">{(item.details as any).title || (item.details as any).name}</span>
                            <span className="cart-row-type">{item.itemType}</span>
                          </div>
                        </div>
                        <button className="cart-delete-btn" onClick={() => handleRemoveFromCart(item.id)}>
                          <X size={14} />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {cart.length > 0 && (
                  <button className="cart-checkout-btn" onClick={handleCheckoutCart}>
                    <span>Review & Proceed</span>
                    <ArrowRight size={16} />
                  </button>
                )}
              </section>

              {/* UPCOMING DEADLINES */}
              <section className="deadlines-widget">
                <div className="deadlines-header">
                  <h3 className="deadlines-title">
                    <Calendar size={18} color="#6366f1" />
                    <span>Upcoming Deadlines</span>
                  </h3>
                </div>

                <div className="deadlines-list">
                  {deadlines.map((dl, idx) => {
                    let borderClass = "funding";
                    if (idx === 1) borderClass = "awards";
                    if (idx === 2) borderClass = "hackathon";
                    return (
                      <div key={dl.id} className={`deadline-row ${borderClass}`}>
                        <div className="deadline-row-left">
                          <span className="deadline-row-title">{dl.title}</span>
                          <span className="deadline-row-desc">{dl.description || "General deadline."}</span>
                        </div>
                        <span className="deadline-row-date">
                          {new Date(dl.date).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* SECTION: GENERAL SCHEME LIST WITH HORIZONTAL SCROLL & FILTER CATEGORIES */}
              <section className="funding-list-section">
                <div className="section-title">
                  <span>Funding & Loans Catalog</span>
                  <a style={{ fontSize: "0.75rem", color: "#6366f1", cursor: "pointer" }} onClick={() => setActiveTab("explore")}>View all</a>
                </div>

                <div className="funding-filters">
                  {["All", "Loans", "Grants", "Equity", "Seed Funds"].map(cat => (
                    <button 
                      key={cat} 
                      className={`filter-btn ${selectedCategory === cat ? "active" : ""}`}
                      onClick={() => setSelectedCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="horizontal-scroll-list">
                  {filteredSchemes.map(s => (
                    <div key={s.id} className="scroll-card">
                      <div className="scroll-card-top">
                        <div className="scroll-card-icon">
                          <DollarSign size={16} />
                        </div>
                        <h4 className="scroll-card-title">{s.title}</h4>
                        <span className="scroll-card-provider">{s.provider}</span>
                      </div>
                      <div className="scroll-card-footer">
                        <div>
                          <span className="card-val-label">Benefits:</span>
                          <div className="card-val" style={{ fontSize: "0.75rem" }}>{s.amountLimit || "Tax Exemption"}</div>
                        </div>
                        <button 
                          className="card-arrow-btn"
                          onClick={() => { setSelectedItemDetail(s); setDetailType("scheme"); }}
                        >
                          <ArrowRight size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </>
        )}

        {/* VIEW 2: EXPLORE SEARCH DIRECTORY */}
        {activeTab === "explore" && (
          <div style={{ gridColumn: "span 2", display: "flex", flexDirection: "column", gap: "2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
              <h2 className="logo-text" style={{ fontSize: "1.8rem" }}>Directory Explorer</h2>
              
              <div className="search-box-container" style={{ flexGrow: 1, maxWidth: "500px", margin: "0 2rem", position: "relative" }}>
                {isSemanticSearching ? <Sparkles size={18} color="#a78bfa" className="search-spinner" /> : <Search size={18} color="#9ca3af" />}
                <input 
                  type="text" 
                  placeholder="Describe what you need — AI will find the best match..." 
                  className="search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="funding-filters">
                {["All", "Loans", "Grants", "Equity", "Seed Funds", "Tax Benefits"].map(cat => (
                  <button 
                    key={cat} 
                    className={`filter-btn ${selectedCategory === cat ? "active" : ""}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* AI Semantic Search Banner */}
            {isSemanticActive && (
              <div style={{
                display: "flex", alignItems: "center", gap: "10px",
                background: "linear-gradient(135deg, rgba(139,92,246,0.08), rgba(99,102,241,0.06))",
                border: "1px solid rgba(139,92,246,0.2)",
                borderRadius: "14px", padding: "12px 20px"
              }}>
                <div style={{
                  background: "linear-gradient(135deg, #8b5cf6, #6366f1)",
                  borderRadius: "10px", padding: "6px 8px", display: "flex", alignItems: "center"
                }}>
                  <Sparkles size={16} color="white" />
                </div>
                <div>
                  <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#1e1b4b" }}>AI-Powered Semantic Search</span>
                  <span style={{ fontSize: "0.72rem", color: "#6b7280", marginLeft: "8px" }}>
                    Showing {filteredSchemes.length} results ranked by relevance to "{searchQuery}"
                  </span>
                </div>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1.5rem" }}>
              {filteredSchemes.map(s => {
                let badgeClass = "badge-grant";
                if (s.category === "LOAN") badgeClass = "badge-loan";
                else if (s.category === "TAX_BENEFIT") badgeClass = "badge-recog";
                else if (s.category === "SEED_FUND") badgeClass = "badge-recog";

                const matchPercent = s.similarityScore ? Math.round(s.similarityScore * 100) : 0;
                const isHighMatch = isSemanticActive && matchPercent >= 40;

                return (
                  <div key={s.id} className="handpicked-card" style={{
                    minHeight: "220px",
                    border: isHighMatch ? "1.5px solid rgba(139,92,246,0.35)" : undefined,
                    boxShadow: isHighMatch ? "0 0 20px rgba(139,92,246,0.08)" : undefined
                  }}>
                    <div className="card-top-meta">
                      <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                        <span className={`card-badge ${badgeClass}`}>{s.category}</span>
                        {isSemanticActive && matchPercent > 0 && (
                          <span style={{
                            display: "inline-flex", alignItems: "center", gap: "4px",
                            padding: "2px 8px", borderRadius: "20px", fontSize: "0.65rem", fontWeight: 600,
                            background: matchPercent >= 40
                              ? "linear-gradient(135deg, #8b5cf6, #6366f1)"
                              : "rgba(139,92,246,0.1)",
                            color: matchPercent >= 40 ? "white" : "#8b5cf6"
                          }}>
                            <Sparkles size={10} />
                            {matchPercent}% match
                          </span>
                        )}
                      </div>
                      <button className="bookmark-btn" onClick={() => handleAddToCart(s.id, "SCHEME")}>
                        <ShoppingCart size={15} />
                      </button>
                    </div>
                    <div className="card-main" style={{ margin: "1rem 0" }}>
                      <h4 className="card-title" style={{ fontSize: "1rem" }}>{s.title}</h4>
                      <span className="card-provider" style={{ fontSize: "0.8rem" }}>{s.provider}</span>
                      <p style={{ fontSize: "0.75rem", color: "#6b7280", marginTop: "0.5rem", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                        {s.description}
                      </p>
                    </div>
                    <div className="card-footer">
                      <div>
                        <span className="card-val-label">Funding Limit</span>
                        <div className="card-val">{s.amountLimit || "Varies"}</div>
                      </div>
                      <button 
                        className="card-arrow-btn"
                        onClick={() => { setSelectedItemDetail(s); setDetailType("scheme"); }}
                      >
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Empty State */}
            {filteredSchemes.length === 0 && isSemanticActive && (
              <div style={{
                textAlign: "center", padding: "3rem",
                background: "rgba(99,102,241,0.03)",
                borderRadius: "20px", border: "1px dashed rgba(99,102,241,0.2)"
              }}>
                <Search size={40} color="#c7d2fe" />
                <p style={{ marginTop: "1rem", color: "#6b7280", fontSize: "0.9rem" }}>No schemes matched your query. Try a broader description.</p>
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: CART PAGE */}
        {activeTab === "cart" && (
          <div style={{ gridColumn: "span 2", maxWidth: "800px", margin: "0 auto", width: "100%", padding: "2rem" }}>
            <h2 className="logo-text" style={{ fontSize: "2rem", marginBottom: "1.5rem" }}>Review Startup Cart</h2>
            
            <div style={{ backgroundColor: "white", border: "1px solid var(--color-border)", borderRadius: "24px", padding: "2rem", boxShadow: "var(--shadow-sm)" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem", marginBottom: "2rem" }}>
                {cart.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "3rem" }}>
                    <ShoppingCart size={48} color="#9ca3af" style={{ marginBottom: "1rem" }} />
                    <p style={{ color: "#6b7280" }}>Your cart is empty. Browse the Schemes Directory to save items here.</p>
                  </div>
                ) : (
                  cart.map(item => (
                    <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "1.2rem", borderBottom: "1px solid #f3f4f6" }}>
                      <div>
                        <span className="card-badge badge-grant" style={{ marginBottom: "0.5rem", display: "inline-block" }}>{item.itemType}</span>
                        <h4 style={{ fontWeight: 750, fontSize: "1.05rem" }}>{(item.details as any).title || (item.details as any).name}</h4>
                        <span style={{ fontSize: "0.8rem", color: "#6b7280" }}>{(item.details as any).provider || (item.details as any).organization}</span>
                      </div>
                      <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                        <button 
                          className="modal-action-btn modal-action-secondary"
                          style={{ padding: "0.5rem 1rem", fontSize: "0.75rem", width: "auto" }}
                          onClick={() => { setSelectedItemDetail(item.details); setDetailType(item.itemType.toLowerCase() as any); }}
                        >
                          View Details
                        </button>
                        <button 
                          style={{ border: "none", background: "none", color: "#ef4444", cursor: "pointer" }}
                          onClick={() => handleRemoveFromCart(item.id)}
                        >
                          <X size={18} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {cart.length > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <h5 style={{ fontWeight: 700 }}>Total Items Saved: {cart.length}</h5>
                    <p style={{ fontSize: "0.75rem", color: "#6b7280" }}>Proceeding will create draft application workflows and calendar timelines.</p>
                  </div>
                  <button className="cart-checkout-btn" style={{ width: "auto", padding: "1rem 2rem" }} onClick={handleCheckoutCart}>
                    Apply for All Saved items
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 4: APPLICATIONS TRACKER */}
        {activeTab === "applications" && (
          <div style={{ gridColumn: "span 2", padding: "1rem" }}>
            <h2 className="logo-text" style={{ fontSize: "2rem", marginBottom: "1.5rem" }}>Active Applications Workspace</h2>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1.2rem" }}>
              {/* Kanban columns */}
              {["DRAFT", "APPLIED", "APPROVED", "REJECTED"].map(status => (
                <div key={status} style={{ backgroundColor: "#f3f4f6", padding: "1.2rem", borderRadius: "20px", display: "flex", flexDirection: "column", gap: "1rem", minHeight: "500px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #e5e7eb", paddingBottom: "0.5rem" }}>
                    <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>{status}</span>
                    <span className="cart-badge" style={{ backgroundColor: status === "APPROVED" ? "#10b981" : "#6b7280" }}>
                      {applications.filter(a => a.status === status).length}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem", overflowY: "auto" }}>
                    {applications.filter(a => a.status === status).map(app => (
                      <div key={app.id} style={{ backgroundColor: "white", padding: "1rem", borderRadius: "14px", border: "1px solid var(--color-border)", display: "flex", flexDirection: "column", gap: "0.8rem" }}>
                        <div>
                          <h5 style={{ fontWeight: 700, fontSize: "0.85rem", lineHeight: 1.3 }}>{(app.details as any).title || (app.details as any).name}</h5>
                          <span style={{ fontSize: "0.7rem", color: "#6b7280" }}>{(app.details as any).provider || (app.details as any).organization}</span>
                        </div>

                        <div style={{ display: "flex", gap: "0.3rem" }}>
                          {status === "DRAFT" && (
                            <button 
                              className="modal-action-btn modal-action-primary" 
                              style={{ padding: "0.3rem", fontSize: "0.7rem" }}
                              onClick={() => handleUpdateAppStatus(app.id, "APPLIED")}
                            >
                              Mark Applied
                            </button>
                          )}
                          {status === "APPLIED" && (
                            <>
                              <button 
                                className="modal-action-btn modal-action-primary" 
                                style={{ padding: "0.3rem", fontSize: "0.7rem", backgroundColor: "#10b981" }}
                                onClick={() => handleUpdateAppStatus(app.id, "APPROVED")}
                              >
                                Approve
                              </button>
                              <button 
                                className="modal-action-btn modal-action-secondary" 
                                style={{ padding: "0.3rem", fontSize: "0.7rem", backgroundColor: "#fecaca", color: "#ef4444" }}
                                onClick={() => handleUpdateAppStatus(app.id, "REJECTED")}
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VIEW 5: COMPLIANCE MANAGER */}
        {activeTab === "compliance" && (
          <div style={{ gridColumn: "span 2", maxWidth: "900px", margin: "0 auto", width: "100%", padding: "2rem" }}>
            <h2 className="logo-text" style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>Post-Funding Compliance Portal</h2>
            <p style={{ color: "#6b7280", marginBottom: "2rem", fontSize: "0.9rem" }}>Automatic tracking of reporting and filing obligations scheduled after grant approval.</p>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
              {complianceList.length === 0 ? (
                <div style={{ textAlign: "center", padding: "3rem", backgroundColor: "white", borderRadius: "20px", border: "1px solid var(--color-border)" }}>
                  <FileCheck size={48} color="#9ca3af" style={{ marginBottom: "1rem" }} />
                  <p style={{ color: "#6b7280" }}>No current post-funding compliance tasks. Add approved schemes to track duties.</p>
                </div>
              ) : (
                complianceList.map(comp => (
                  <div key={comp.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "white", borderRadius: "16px", padding: "1.5rem", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-sm)" }}>
                    <div>
                      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginBottom: "0.5rem" }}>
                        <span className={`card-badge ${comp.status === "PENDING" ? "badge-loan" : "badge-recog"}`}>{comp.status}</span>
                        <span style={{ fontSize: "0.75rem", color: "#ef4444", fontWeight: 600 }}>Due: {new Date(comp.dueDate).toLocaleDateString()}</span>
                      </div>
                      <h4 style={{ fontWeight: 750, fontSize: "1.05rem" }}>{comp.title}</h4>
                      <p style={{ fontSize: "0.8rem", color: "#6b7280", marginTop: "0.3rem" }}>{comp.description}</p>
                    </div>

                    <div>
                      {comp.status === "PENDING" ? (
                        <button 
                          className="modal-action-btn modal-action-primary"
                          style={{ padding: "0.6rem 1.2rem", fontSize: "0.8rem", width: "auto" }}
                          onClick={() => handleSubmitCompliance(comp.id)}
                        >
                          Upload Report
                        </button>
                      ) : (
                        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#10b981", fontSize: "0.85rem", fontWeight: 600 }}>
                          <CheckCircle size={16} />
                          <span>Submitted</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* VIEW 6: PROFILE */}
        {activeTab === "profile" && (
          <div style={{ gridColumn: "span 2", maxWidth: "600px", margin: "0 auto", width: "100%", padding: "2rem" }}>
            <h2 className="logo-text" style={{ fontSize: "2rem", marginBottom: "1.5rem" }}>Profile Information</h2>
            
            <div style={{ backgroundColor: "white", border: "1px solid var(--color-border)", borderRadius: "24px", padding: "2rem", boxShadow: "var(--shadow-sm)", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
                <img 
                  src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=150&auto=format&fit=crop" 
                  alt="Jayaty Avatar" 
                  style={{ width: "80px", height: "80px", borderRadius: "50%", border: "3px solid var(--color-primary)" }}
                />
                <div>
                  <h3 style={{ fontSize: "1.4rem", fontWeight: 800 }}>{profile.founderName}</h3>
                  <span style={{ fontSize: "0.85rem", color: "#6b7280" }}>{profile.role} | {profile.startupName}</span>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "1rem", marginTop: "1rem" }}>
                <div style={{ border: "1px solid var(--color-border)", padding: "1rem", borderRadius: "14px" }}>
                  <span style={{ fontSize: "0.75rem", color: "#6b7280" }}>Startup Stage</span>
                  <div style={{ fontWeight: 700, marginTop: "0.2rem" }}>{profile.stage}</div>
                </div>
                <div style={{ border: "1px solid var(--color-border)", padding: "1rem", borderRadius: "14px" }}>
                  <span style={{ fontSize: "0.75rem", color: "#6b7280" }}>Industry Sector</span>
                  <div style={{ fontWeight: 700, marginTop: "0.2rem" }}>{profile.sector || "General"}</div>
                </div>
                <div style={{ border: "1px solid var(--color-border)", padding: "1rem", borderRadius: "14px" }}>
                  <span style={{ fontSize: "0.75rem", color: "#6b7280" }}>Base Location</span>
                  <div style={{ fontWeight: 700, marginTop: "0.2rem" }}>{profile.locationCity}</div>
                </div>
                <div style={{ border: "1px solid var(--color-border)", padding: "1rem", borderRadius: "14px" }}>
                  <span style={{ fontSize: "0.75rem", color: "#6b7280" }}>DPIIT Recognized Status</span>
                  <div style={{ fontWeight: 700, marginTop: "0.2rem", color: profile.dpiitRecognized ? "#10b981" : "#d97706" }}>
                    {profile.dpiitRecognized ? `Recognized (${profile.dpiitNumber})` : "Not Recognized"}
                  </div>
                </div>
              </div>

              <button 
                className="modal-action-btn modal-action-primary"
                onClick={() => setShowProfileEdit(true)}
                style={{ marginTop: "1rem" }}
              >
                Modify Navigator Settings
              </button>
            </div>
          </div>
        )}
      </main>

      {/* DETAIL MODAL POPUP */}
      {selectedItemDetail && (
        <div className="modal-overlay" onClick={() => setSelectedItemDetail(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setSelectedItemDetail(null)}>
              <X size={20} />
            </button>
            
            <div className="modal-header">
              <span className="card-badge badge-grant modal-tag">
                {detailType === "scheme" ? selectedItemDetail.category : "INCUBATOR"}
              </span>
              <h3 className="modal-title">{selectedItemDetail.title || selectedItemDetail.name}</h3>
              <span className="modal-provider">{selectedItemDetail.provider || selectedItemDetail.organization}</span>
            </div>

            <p className="modal-desc">{selectedItemDetail.description || `Offers premium workspace, mentoring classes, networking opportunities, and startup infrastructure.`}</p>

            <div className="modal-details-grid">
              {detailType === "scheme" ? (
                <>
                  <div className="modal-detail-box">
                    <div className="modal-detail-label">Benefits Limit</div>
                    <div className="modal-detail-val">{selectedItemDetail.amountLimit || "Varies"}</div>
                  </div>
                  <div className="modal-detail-box">
                    <div className="modal-detail-label">Interest Rate</div>
                    <div className="modal-detail-val">{selectedItemDetail.interestRate ? `${selectedItemDetail.interestRate}%` : "N/A"}</div>
                  </div>
                  <div className="modal-detail-box" style={{ gridColumn: "span 2" }}>
                    <div className="modal-detail-label">Eligibility Criteria</div>
                    <div className="modal-detail-val" style={{ fontWeight: 400, fontSize: "0.75rem", color: "#374151" }}>{selectedItemDetail.eligibilityCriteria}</div>
                  </div>
                </>
              ) : (
                <>
                  <div className="modal-detail-box">
                    <div className="modal-detail-label">City Location</div>
                    <div className="modal-detail-val">{selectedItemDetail.locationCity}</div>
                  </div>
                  <div className="modal-detail-box">
                    <div className="modal-detail-label">Outreach Services</div>
                    <div className="modal-detail-val" style={{ fontSize: "0.75rem", fontWeight: 400 }}>{selectedItemDetail.services}</div>
                  </div>
                </>
              )}
            </div>

            <div className="modal-btn-row">
              <button 
                className="modal-action-btn modal-action-primary"
                onClick={() => {
                  handleAddToCart(selectedItemDetail.id, detailType === "scheme" ? "SCHEME" : "INCUBATOR");
                  setSelectedItemDetail(null);
                }}
              >
                Add to Cart
              </button>
              <a 
                href={selectedItemDetail.websiteUrl} 
                target="_blank" 
                rel="noreferrer" 
                className="modal-action-btn modal-action-secondary"
                style={{ textDecoration: "none" }}
              >
                Visit Portal
              </a>
            </div>
          </div>
        </div>
      )}

      {/* USER PROFILE MODIFY MODAL */}
      {showProfileEdit && (
        <div className="modal-overlay" onClick={() => setShowProfileEdit(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setShowProfileEdit(false)}>
              <X size={20} />
            </button>
            
            <div className="modal-header">
              <h3 className="modal-title">Configure Navigator Filters</h3>
              <p style={{ fontSize: "0.8rem", color: "#6b7280" }}>Tailor StartNest recommendations based on your current startup stage.</p>
            </div>

            <form onSubmit={handleSaveProfile} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                <label style={{ fontSize: "0.75rem", fontWeight: 600 }}>Founder Name</label>
                <input 
                  type="text" 
                  name="founderName" 
                  defaultValue={profile.founderName} 
                  required
                  style={{ padding: "0.6rem", borderRadius: "8px", border: "1px solid var(--color-border)", outline: "none" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                <label style={{ fontSize: "0.75rem", fontWeight: 600 }}>Startup Entity Name</label>
                <input 
                  type="text" 
                  name="startupName" 
                  defaultValue={profile.startupName} 
                  required
                  style={{ padding: "0.6rem", borderRadius: "8px", border: "1px solid var(--color-border)", outline: "none" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "1rem" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                  <label style={{ fontSize: "0.75rem", fontWeight: 600 }}>Startup Stage</label>
                  <select 
                    name="stage" 
                    defaultValue={profile.stage}
                    style={{ padding: "0.6rem", borderRadius: "8px", border: "1px solid var(--color-border)" }}
                  >
                    <option value="IDEATION">Ideation</option>
                    <option value="VALIDATION">Validation</option>
                    <option value="EARLY_TRACTION">Early Traction</option>
                    <option value="SCALING">Scaling</option>
                  </select>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                  <label style={{ fontSize: "0.75rem", fontWeight: 600 }}>Industry Sector</label>
                  <input 
                    type="text" 
                    name="sector" 
                    defaultValue={profile.sector} 
                    style={{ padding: "0.6rem", borderRadius: "8px", border: "1px solid var(--color-border)" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "1rem" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                  <label style={{ fontSize: "0.75rem", fontWeight: 600 }}>Primary City</label>
                  <input 
                    type="text" 
                    name="locationCity" 
                    defaultValue={profile.locationCity} 
                    style={{ padding: "0.6rem", borderRadius: "8px", border: "1px solid var(--color-border)" }}
                  />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                  <label style={{ fontSize: "0.75rem", fontWeight: 600 }}>DPIIT Recognition Number</label>
                  <input 
                    type="text" 
                    name="dpiitNumber" 
                    defaultValue={profile.dpiitNumber || ""} 
                    placeholder="e.g. DPIIT12345"
                    style={{ padding: "0.6rem", borderRadius: "8px", border: "1px solid var(--color-border)" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "0.5rem" }}>
                <input 
                  type="checkbox" 
                  name="dpiitRecognized" 
                  id="dpiitRecognized"
                  defaultChecked={profile.dpiitRecognized}
                />
                <label htmlFor="dpiitRecognized" style={{ fontSize: "0.8rem", fontWeight: 500 }}>Is your startup DPIIT Recognized?</label>
              </div>

              <div className="modal-btn-row" style={{ marginTop: "1rem" }}>
                <button type="submit" className="modal-action-btn modal-action-primary">Save Settings</button>
                <button type="button" className="modal-action-btn modal-action-secondary" onClick={() => setShowProfileEdit(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
