const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'frontend', 'src', 'App.tsx');
let content = fs.readFileSync(appPath, 'utf8');

// 1. Add Auth import
if (!content.includes("import Auth from './Auth'")) {
  content = content.replace(
    /import { [\s\S]*? } from 'lucide-react';/,
    `$&
import Auth from './Auth';`
  );
}

// 2. Add Token state
if (!content.includes('const [token, setToken] = useState<string | null>(localStorage.getItem("token"));')) {
  content = content.replace(
    /export default function App\(\) {[\s\S]*?\/\/ Navigation & General UI State/,
    `export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  
  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken(null);
  };

  // Navigation & General UI State`
  );
}

// 3. Add early return for Auth
if (!content.includes('if (!token) return <Auth setToken={setToken} />;')) {
  content = content.replace(
    /  \/\/ ==========================================\n  \/\/ EFFECTS & DATA FETCHING\n  \/\/ ==========================================/g,
    `  if (!token) return <Auth setToken={setToken} />;\n\n  // ==========================================\n  // EFFECTS & DATA FETCHING\n  // ==========================================`
  );
}

// 4. Update fetch headers globally.
// Find all fetch(`${API_BASE}...`) and add Authorization header.
// A simpler way: create a helper `fetchWithAuth` right inside the component and replace all `fetch(` with `fetchWithAuth(`.

if (!content.includes('const fetchWithAuth = async (url: string, options: any = {}) => {')) {
  content = content.replace(
    /  \/\/ ==========================================\n  \/\/ EFFECTS & DATA FETCHING\n  \/\/ ==========================================/g,
    `  const fetchWithAuth = async (url: string, options: any = {}) => {
    const headers = {
      ...options.headers,
      "Authorization": \`Bearer \${token}\`
    };
    return fetch(url, { ...options, headers });
  };

  // ==========================================
  // EFFECTS & DATA FETCHING
  // ==========================================`
  );
}

// 5. Replace `fetch(` with `fetchWithAuth(` ONLY for API_BASE calls
content = content.replace(/fetch\(`\$\{API_BASE\}/g, 'fetchWithAuth(`${API_BASE}');

// 6. Add Logout button to navigation
if (!content.includes('Log Out')) {
  content = content.replace(
    /<a className={`nav-item \${activeTab === "profile" \? "active" : ""}`} onClick={\(\) => setActiveTab\("profile"\)}>\n            <User size={20} className="icon" \/>\n            <span>Profile<\/span>\n          <\/a>\n        <\/nav>/g,
    `<a className={\`nav-item \${activeTab === "profile" ? "active" : ""}\`} onClick={() => setActiveTab("profile")}>
            <User size={20} className="icon" />
            <span>Profile</span>
          </a>
          <div style={{ marginTop: 'auto', paddingTop: '20px' }}>
             <button onClick={handleLogout} className="secondary-button" style={{ width: '100%', justifyContent: 'center' }}>
               <span>Log Out</span>
             </button>
          </div>
        </nav>`
  );
}

fs.writeFileSync(appPath, content);
console.log("App.tsx updated successfully for Auth");
