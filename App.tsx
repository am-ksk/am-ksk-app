import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken, 
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  onSnapshot, 
  updateDoc,
  setDoc
} from 'firebase/firestore';
import { 
  Landmark, 
  Wallet, 
  BookOpen, 
  Rocket, 
  AlertTriangle, 
  CheckCircle2, 
  Circle, 
  Users, 
  Calendar,
  Menu,
  X,
  Moon,
  Loader2,
  Database,
  ExternalLink
} from 'lucide-react';

// --- CONFIGURATION FIREBASE ---
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'association-ksk-default';

// Types
type Category = 'admin' | 'mosquee' | 'dawa' | 'ramadan' | 'futur';
type Priority = 'normal' | 'high' | 'urgent' | 'future';

interface Task {
  id: string;
  category: Category;
  title: string;
  details?: string;
  isCompleted: boolean;
  priority: Priority;
  assignee?: string;
}

const INITIAL_TASKS: Omit<Task, 'id'>[] = [
  { category: 'admin', title: 'Séparation des Caisses', details: 'Séparer strictement la caisse officielle de la caisse arabe.', isCompleted: false, priority: 'high' },
  { category: 'admin', title: 'Suivi Cotisations', details: 'Rappel de la cotisation mensuelle (1000f).', isCompleted: false, priority: 'high' },
  { category: 'mosquee', title: 'Vidange Fosse', details: 'URGENT : Fosse bouchée.', isCompleted: false, priority: 'urgent' },
  { category: 'ramadan', title: 'Planning Imams', details: 'Tarawih et Qiyam Layl.', isCompleted: false, priority: 'high' },
  { category: 'ramadan', title: 'Organisation Ndogou', details: 'Pain, dattes, café, eau.', isCompleted: false, priority: 'normal' },
  { category: 'ramadan', title: 'Séminaire Femmes', details: '1ère quinzaine.', isCompleted: false, priority: 'high', assignee: 'Amiira' },
];

const App = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<Category>('ramadan');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error("Auth error", err);
        setError("Erreur de connexion Cloud.");
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const tasksCollection = collection(db, 'artifacts', appId, 'public', 'data', 'tasks');
    const unsubscribe = onSnapshot(tasksCollection, 
      (snapshot) => {
        const tasksData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Task[];
        setTasks(tasksData);
        setLoading(false);
      },
      (err) => {
        console.error("Firestore error:", err);
        setError("Erreur de synchronisation.");
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [user]);

  const toggleTask = async (taskId: string, currentStatus: boolean) => {
    if (!user) return;
    try {
      const taskRef = doc(db, 'artifacts', appId, 'public', 'data', 'tasks', taskId);
      await updateDoc(taskRef, { isCompleted: !currentStatus });
    } catch (err) {
      console.error("Update error:", err);
    }
  };

  const initializeData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      for (const task of INITIAL_TASKS) {
        const newDocRef = doc(collection(db, 'artifacts', appId, 'public', 'data', 'tasks'));
        await setDoc(newDocRef, task);
      }
    } catch (err) {
      setError("Erreur d'initialisation.");
    }
    setLoading(false);
  };

  const categories = [
    { id: 'admin', label: 'Admin', icon: Wallet, color: 'bg-emerald-600' },
    { id: 'mosquee', label: 'Mosquée', icon: Landmark, color: 'bg-blue-600' },
    { id: 'dawa', label: 'Dawa', icon: BookOpen, color: 'bg-amber-600' },
    { id: 'ramadan', label: 'Ramadan', icon: Moon, color: 'bg-indigo-600' },
    { id: 'futur', label: '2027', icon: Rocket, color: 'bg-purple-600' },
  ];

  const filteredTasks = tasks.filter(t => t.category === activeTab);
  const progress = tasks.length > 0 ? Math.round((tasks.filter(t => t.isCompleted).length / tasks.length) * 100) : 0;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-10">
      <header className="bg-white border-b sticky top-0 z-30 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 h-16 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-2 rounded-xl text-white shadow-lg">
              <Database size={20} />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-none">AM-KSK Cloud</h1>
              <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest">Live Sync</span>
            </div>
          </div>
          
          <div className="hidden sm:flex items-center gap-4">
            <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500" style={{ width: `${progress}%` }}></div>
            </div>
            <span className="font-bold text-emerald-600">{progress}%</span>
          </div>

          <button className="md:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-8">
        <div className="hidden md:flex gap-2 mb-8">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveTab(cat.id as Category)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                activeTab === cat.id ? `${cat.color} text-white shadow-lg -translate-y-0.5` : 'bg-white border text-slate-500 hover:bg-slate-50'
              }`}
            >
              <cat.icon size={16} /> {cat.label}
            </button>
          ))}
        </div>

        {tasks.length === 0 ? (
          <div className="bg-white border-2 border-dashed rounded-3xl p-12 text-center">
            <Database size={40} className="mx-auto text-slate-300 mb-4" />
            <h2 className="text-xl font-bold mb-2">Base de données vide</h2>
            <button onClick={initializeData} className="bg-emerald-600 text-white px-6 py-2 rounded-xl font-bold mt-4 shadow-md">
              Initialiser les données
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTasks.map(task => (
              <div key={task.id} className={`bg-white p-5 rounded-2xl border transition-all ${task.isCompleted ? 'opacity-60 bg-slate-50' : 'shadow-sm'}`}>
                <div className="flex justify-between items-start mb-4">
                  <div className={`p-2 rounded-lg ${task.priority === 'urgent' ? 'bg-red-50 text-red-600' : 'bg-slate-100'}`}>
                    {task.category === 'ramadan' ? <Moon size={18} /> : <Calendar size={18} />}
                  </div>
                  <button onClick={() => toggleTask(task.id, task.isCompleted)}>
                    {task.isCompleted ? <CheckCircle2 className="text-emerald-500" size={28} /> : <Circle className="text-slate-200" size={28} />}
                  </button>
                </div>
                <h3 className={`font-bold mb-1 ${task.isCompleted ? 'line-through text-slate-400' : ''}`}>{task.title}</h3>
                <p className="text-xs text-slate-500 mb-4">{task.details}</p>
                <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <span>{task.assignee || 'BUREAU'}</span>
                  {task.priority === 'urgent' && <span className="text-red-500">URGENT</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <div className="max-w-5xl mx-auto px-4 mt-12">
        <div className="bg-slate-900 rounded-3xl p-6 text-white flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-center md:text-left">
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-1">Prêt pour Vercel</p>
            <p className="text-sm opacity-80 italic">Liez ce code à GitHub pour un hébergement gratuit.</p>
          </div>
          <button className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl text-xs font-bold transition-all border border-white/10">
            <ExternalLink size={14} /> Documentation Vercel
          </button>
        </div>
      </div>
    </div>
  );
};

export default App;
