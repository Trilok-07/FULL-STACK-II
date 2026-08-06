import React, { useState, useEffect, useMemo, useCallback, memo, createContext, useContext, useReducer } from 'react';
import {
  Calendar as CalendarIcon,
  Edit3,
  Save,
  Trash2,
  Send,
  LogOut,
  AlertCircle,
  CheckCircle2,
  User,
  Lock,
  Twitter,
  Facebook,
  Linkedin,
  Menu,
  X,
  LayoutDashboard
} from 'lucide-react';

const PLATFORM_CONSTRAINTS = {
  twitter: { name: 'Twitter', limit: 280, icon: Twitter, color: 'text-blue-400' },
  facebook: { name: 'Facebook', limit: 63206, icon: Facebook, color: 'text-blue-600' },
  linkedin: { name: 'LinkedIn', limit: 3000, icon: Linkedin, color: 'text-blue-700' }
};

const MOCK_USERS = {
  'admin@demo.com': { password: 'password', role: 'Admin', name: 'Alice (Admin)' },
  'editor@demo.com': { password: 'password', role: 'Editor', name: 'Bob (Editor)' },
  'viewer@demo.com': { password: 'password', role: 'Viewer', name: 'Charlie (Viewer)' }
};

const AppContext = createContext<any>(null);

const initialState = {
  auth: {
    user: JSON.parse(localStorage.getItem('user') || 'null'),
    token: localStorage.getItem('token') || null,
    isAuthenticated: !!localStorage.getItem('token')
  },
  posts: {
    items: JSON.parse(localStorage.getItem('posts') || '[]')
  }
};

function appReducer(state: any, action: any) {
  switch (action.type) {
    case 'LOGIN': {
      const authState = {
        user: action.payload.user,
        token: action.payload.token,
        isAuthenticated: true
      };
      localStorage.setItem('user', JSON.stringify(action.payload.user));
      localStorage.setItem('token', action.payload.token);
      return { ...state, auth: authState };
    }
    case 'LOGOUT': {
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      return { ...state, auth: { user: null, token: null, isAuthenticated: false } };
    }
    case 'SAVE_POST': {
      let updatedItems;
      const index = state.posts.items.findIndex((p: any) => p.id === action.payload.id);
      if (index !== -1) {
        updatedItems = [...state.posts.items];
        updatedItems[index] = action.payload;
      } else {
        updatedItems = [...state.posts.items, action.payload];
      }
      localStorage.setItem('posts', JSON.stringify(updatedItems));
      return { ...state, posts: { items: updatedItems } };
    }
    case 'DELETE_POST': {
      const filteredItems = state.posts.items.filter((p: any) => p.id !== action.payload);
      localStorage.setItem('posts', JSON.stringify(filteredItems));
      return { ...state, posts: { items: filteredItems } };
    }
    default:
      return state;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  return useContext(AppContext);
}

let toastCounter = 0;
const ToastContainer = ({ toasts, removeToast }: any) => (
  <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
    {toasts.map((toast: any) => (
      <div
        key={toast.id}
        className={`flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-white transition-all ${
          toast.type === 'error' ? 'bg-red-500' : toast.type === 'success' ? 'bg-green-500' : 'bg-blue-500'
        }`}>
        {toast.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
        <span className="text-sm font-medium">{toast.message}</span>
        <button onClick={() => removeToast(toast.id)} className="ml-4 opacity-75 hover:opacity-100">
          <X size={16} />
        </button>
      </div>
    ))}
  </div>
);

const LoginView = ({ addToast }: any) => {
  const { dispatch } = useAppContext();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = MOCK_USERS[email as keyof typeof MOCK_USERS];
    if (user && user.password === password) {
      const mockHeader = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
      const mockPayload = btoa(JSON.stringify({ email, role: user.role, exp: Date.now() + 3600000 }));
      const mockSignature = btoa('mock-signature');
      const fakeJwt = `${mockHeader}.${mockPayload}.${mockSignature}`;

      dispatch({ type: 'LOGIN', payload: { user: { email, name: user.name, role: user.role }, token: fakeJwt } });
      addToast('success', `Welcome back, ${user.name}!`);
    } else {
      addToast('error', 'Invalid credentials. Use admin@demo.com / password');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-slate-100">
        <div className="flex justify-center mb-6">
          <div className="bg-blue-600 p-3 rounded-xl">
            <Lock className="text-white" size={28} />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-center text-slate-800 mb-2">System Login</h2>
        <p className="text-center text-slate-500 mb-8 text-sm">Enter your credentials to access the workspace.</p>
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              placeholder="admin@demo.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition-colors flex justify-center items-center gap-2">
            Sign In
          </button>
        </form>
        <div className="mt-6 p-4 bg-blue-50 rounded-lg text-xs text-blue-800 font-mono">
          <p className="font-bold mb-1">Demo Accounts (Password: password):</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>admin@demo.com (Full Access)</li>
            <li>editor@demo.com (Can Create/Edit)</li>
            <li>viewer@demo.com (Read Only)</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

const PostComposer = ({ addToast, editingPost, setEditingPost }: any) => {
  const { dispatch } = useAppContext();
  const [content, setContent] = useState('');
  const [platforms, setPlatforms] = useState({ twitter: true, facebook: false, linkedin: false });
  const [scheduleDate, setScheduleDate] = useState('');

  useEffect(() => {
    if (editingPost) {
      setContent(editingPost.content);
      setPlatforms(editingPost.platforms || { twitter: true, facebook: false, linkedin: false });
      setScheduleDate(editingPost.scheduleDate || '');
    } else {
      setContent('');
      setPlatforms({ twitter: true, facebook: false, linkedin: false });
      setScheduleDate('');
    }
  }, [editingPost]);

  const validation = useMemo(() => {
    const limits = Object.keys(platforms)
      .filter(p => platforms[p as keyof typeof platforms])
      .map(p => ({ platform: p, ...PLATFORM_CONSTRAINTS[p as keyof typeof PLATFORM_CONSTRAINTS] }));

    let isValid = content.trim().length > 0 && limits.length > 0;
    const errors: string[] = [];

    limits.forEach(({ platform, limit, name }) => {
      if (content.length > limit) {
        isValid = false;
        errors.push(`${name} limit exceeded by ${content.length - limit} chars.`);
      }
    });

    return { isValid, limits, errors };
  }, [content, platforms]);

  const handleSave = (status: 'draft' | 'scheduled') => {
    if (!validation.isValid) {
      addToast('error', 'Please fix validation errors before saving.');
      return;
    }
    if (status === 'scheduled' && !scheduleDate) {
      addToast('error', 'Please select a date to schedule.');
      return;
    }

    const post = {
      id: editingPost?.id || Date.now().toString(),
      content,
      platforms,
      status,
      scheduleDate: status === 'scheduled' ? scheduleDate : null,
      updatedAt: new Date().toISOString()
    };

    dispatch({ type: 'SAVE_POST', payload: post });
    addToast('success', `Post ${status === 'draft' ? 'saved as draft' : 'scheduled'} successfully!`);
    setEditingPost(null);
    setContent('');
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col h-full">
      <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
        <Edit3 className="text-blue-600" size={24} /> {editingPost ? 'Edit Post' : 'Compose New Post'}
      </h2>
      <div className="mb-4">
        <label className="block text-sm font-semibold text-slate-700 mb-2">Select Platforms</label>
        <div className="flex gap-4">
          {Object.entries(PLATFORM_CONSTRAINTS).map(([key, data]) => (
            <label
              key={key}
              className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-all ${
                platforms[key as keyof typeof platforms] ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'
              }`}>
              <input
                type="checkbox"
                checked={platforms[key as keyof typeof platforms]}
                onChange={e => setPlatforms(prev => ({ ...prev, [key]: e.target.checked }))}
                className="hidden"
              />
              <data.icon size={20} className={platforms[key as keyof typeof platforms] ? data.color : 'text-slate-400'} />
              <span className={`font-medium ${platforms[key as keyof typeof platforms] ? 'text-blue-800' : 'text-slate-600'}`}>
                {data.name}
              </span>
            </label>
          ))}
        </div>
      </div>
      <div className="flex-grow flex flex-col mb-4">
        <textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="What do you want to share?"
          className="w-full flex-grow p-4 border border-slate-200 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all min-h-[150px]"
        />
        <div className="flex flex-wrap gap-4 mt-3">
          {validation.limits.map(({ platform, limit, name }) => {
            const isOver = content.length > limit;
            return (
              <div
                key={platform}
                className={`text-xs font-medium px-2 py-1 rounded-md flex items-center gap-1 ${
                  isOver ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'
                }`}>
                {name}: {content.length} / {limit}
                {isOver && <AlertCircle size={12} />}
              </div>
            );
          })}
        </div>
        {validation.errors.map((err, i) => (
          <p key={i} className="text-red-500 text-sm mt-2 flex items-center gap-1">
            <AlertCircle size={14} /> {err}
          </p>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4 justify-between border-t border-slate-100 pt-4">
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={scheduleDate}
            onChange={e => setScheduleDate(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 outline-none focus:border-blue-500"
          />
          <button
            onClick={() => handleSave('scheduled')}
            disabled={!validation.isValid || !scheduleDate}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-all">
            <CalendarIcon size={18} /> Schedule
          </button>
        </div>
        <div className="flex items-center gap-2">
          {editingPost && (
            <button
              onClick={() => setEditingPost(null)}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium transition-all">
              Cancel
            </button>
          )}
          <button
            onClick={() => handleSave('draft')}
            disabled={!validation.isValid}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-400 text-white rounded-lg font-medium transition-all">
            <Save size={18} /> {editingPost?.status === 'draft' ? 'Update Draft' : 'Save Draft'}
          </button>
        </div>
      </div>
    </div>
  );
};

const DraftManager = ({ setEditingPost, addToast }: any) => {
  const { state, dispatch } = useAppContext();
  const drafts = useMemo(() => state.posts.items.filter((post: any) => post.status === 'draft'), [state.posts.items]);

  const handleDelete = (id: string) => {
    dispatch({ type: 'DELETE_POST', payload: id });
    addToast('success', 'Draft deleted successfully.');
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col h-full max-h-[500px]">
      <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
        <Save className="text-slate-600" size={24} /> Saved Drafts
      </h2>
      <div className="overflow-y-auto flex-grow pr-2 space-y-3">
        {drafts.length === 0 ? (
          <div className="text-center text-slate-400 py-8 flex flex-col items-center">
            <Edit3 size={32} className="mb-2 opacity-50" />
            <p>No drafts saved yet.</p>
          </div>
        ) : (
          drafts.map((draft: any) => (
            <div key={draft.id} className="p-4 border border-slate-100 rounded-lg hover:border-blue-200 hover:shadow-md transition-all group bg-slate-50">
              <p className="text-slate-800 text-sm line-clamp-2 mb-3">{draft.content}</p>
              <div className="flex justify-between items-center">
                <div className="flex gap-1.5">
                  {Object.entries(draft.platforms).map(([k, v]: any) => {
                    if (!v) return null;
                    const Icon = PLATFORM_CONSTRAINTS[k as keyof typeof PLATFORM_CONSTRAINTS].icon;
                    return <Icon key={k} size={14} className={PLATFORM_CONSTRAINTS[k as keyof typeof PLATFORM_CONSTRAINTS].color} />;
                  })}
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => setEditingPost(draft)} className="p-1.5 bg-white text-blue-600 rounded shadow-sm hover:bg-blue-50">
                    <Edit3 size={14} />
                  </button>
                  <button onClick={() => handleDelete(draft.id)} className="p-1.5 bg-white text-red-600 rounded shadow-sm hover:bg-red-50">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const CalendarDay = memo(({ date, isCurrentMonth, posts, onEditPost, onDeletePost }: any) => {
  return (
    <div className={`min-h-[100px] border border-slate-100 p-2 ${isCurrentMonth ? 'bg-white' : 'bg-slate-50 text-slate-400'}`}>
      <span className={`text-xs font-semibold ${isCurrentMonth ? 'text-slate-700' : 'text-slate-400'}`}>{date.getDate()}</span>
      <div className="mt-1 flex flex-col gap-1">
        {posts.map((post: any) => (
          <div key={post.id} className="text-[10px] p-1.5 rounded bg-blue-50 border border-blue-100 text-blue-800 group relative">
            <p className="truncate font-medium">{post.content}</p>
            <div className="absolute right-0 top-0 bottom-0 bg-blue-50 px-1 items-center hidden group-hover:flex gap-1 shadow-sm">
              <button onClick={() => onEditPost(post)} className="text-blue-600 hover:text-blue-800">
                <Edit3 size={10} />
              </button>
              <button onClick={() => onDeletePost(post.id)} className="text-red-500 hover:text-red-700">
                <Trash2 size={10} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});

const CalendarView = ({ setEditingPost, addToast }: any) => {
  const { state, dispatch } = useAppContext();
  const scheduledPosts = useMemo(() => state.posts.items.filter((post: any) => post.status === 'scheduled'), [state.posts.items]);
  const [currentDate, setCurrentDate] = useState(new Date());

  const calendarGrid = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days: any[] = [];
    for (let i = 0; i < firstDay; i++) {
      const d = new Date(year, month, -firstDay + i + 1);
      days.push({ date: d, isCurrentMonth: false });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }
    const remaining = 35 - days.length;
    for (let i = 1; i <= remaining; i++) {
      days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
    }
    return days;
  }, [currentDate]);

  const postsByDate = useMemo(() => {
    const map: Record<string, any[]> = {};
    scheduledPosts.forEach((post: any) => {
      if (post.scheduleDate) {
        if (!map[post.scheduleDate]) map[post.scheduleDate] = [];
        map[post.scheduleDate].push(post);
      }
    });
    return map;
  }, [scheduledPosts]);

  const handleDelete = useCallback(
    (id: string) => {
      dispatch({ type: 'DELETE_POST', payload: id });
      addToast('success', 'Scheduled post deleted.');
    },
    [dispatch, addToast]
  );

  const handleEdit = useCallback(
    (post: any) => {
      setEditingPost(post);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [setEditingPost]
  );

  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <CalendarIcon className="text-blue-600" size={24} /> Schedule Calendar
        </h2>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))}
            className="p-1 hover:bg-slate-100 rounded text-slate-600">
            ←
          </button>
          <span className="font-semibold text-slate-700 min-w-[120px] text-center">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </span>
          <button
            onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))}
            className="p-1 hover:bg-slate-100 rounded text-slate-600">
            →
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-px bg-slate-200 rounded-lg overflow-hidden border border-slate-200">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="bg-slate-50 py-2 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">
            {day}
          </div>
        ))}
        {calendarGrid.map((cell, i) => {
          const dateStr = cell.date.toLocaleDateString('en-CA');
          const dayPosts = postsByDate[dateStr] || [];
          return (
            <CalendarDay
              key={i}
              date={cell.date}
              isCurrentMonth={cell.isCurrentMonth}
              posts={dayPosts}
              onEditPost={handleEdit}
              onDeletePost={handleDelete}
            />
          );
        })}
      </div>
    </div>
  );
};

const Dashboard = ({ addToast }: any) => {
  const { state, dispatch } = useAppContext();
  const { user } = state.auth;
  const [editingPost, setEditingPost] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('compose');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    dispatch({ type: 'LOGOUT' });
    addToast('success', 'Logged out successfully.');
  };

  const canCompose = user?.role === 'Admin' || user?.role === 'Editor';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <div className="md:hidden flex items-center justify-between p-4 bg-slate-900 text-white">
        <div className="flex items-center gap-2">
          <Send size={20} className="text-blue-400" />
          <span className="font-bold">SocialSync</span>
        </div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2">
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
      <aside
        className={`${isMobileMenuOpen ? 'flex' : 'hidden'} md:flex w-full md:w-64 bg-slate-900 text-white flex-col absolute md:relative z-40 min-h-screen md:min-h-0`}>
        <div className="hidden md:flex p-6 items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <Send size={20} />
          </div>
          <span className="font-bold text-xl tracking-tight">SocialSync</span>
        </div>
        <div className="px-6 py-4 bg-slate-800/50 mb-6 border-y border-slate-800">
          <p className="text-sm font-medium text-slate-300">Logged in as</p>
          <div className="flex items-center gap-2 mt-1">
            <User size={16} className="text-blue-400" />
            <span className="font-bold truncate">{user?.name}</span>
          </div>
          <div className="mt-2 text-xs inline-block px-2 py-1 bg-blue-900/50 text-blue-300 rounded-md border border-blue-800/50">
            Role: {user?.role}
          </div>
        </div>
        <nav className="flex-grow px-4 space-y-2">
          {canCompose && (
            <button
              onClick={() => {
                setActiveTab('compose');
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                activeTab === 'compose' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}>
              <LayoutDashboard size={18} /> Compose
            </button>
          )}
          <button
            onClick={() => {
              setActiveTab('calendar');
              setIsMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTab === 'calendar' || (!canCompose && activeTab === 'compose')
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}>
            <CalendarIcon size={18} /> Calendar View
          </button>
        </nav>
        <div className="p-4 mt-auto">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-slate-800 hover:bg-red-600/90 text-slate-300 hover:text-white rounded-lg transition-colors">
            <LogOut size={18} /> Sign Out
          </button>
        </div>
      </aside>
      <main className="flex-grow p-4 md:p-8 overflow-y-auto">
        <header className="mb-8 hidden md:block">
          <h1 className="text-3xl font-bold text-slate-800">Workspace</h1>
          <p className="text-slate-500 mt-1">Manage your multi-platform content efficiently.</p>
        </header>
        {(!canCompose && activeTab === 'compose') ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-xl flex flex-col md:flex-row items-center gap-4 text-center md:text-left">
            <Lock size={32} />
            <div>
              <h3 className="font-bold text-lg">Access Denied</h3>
              <p>Your current role ({user?.role}) does not have permissions to compose or edit posts. Please use the Calendar view.</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {activeTab === 'compose' && canCompose && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 order-2 lg:order-1">
                  <PostComposer addToast={addToast} editingPost={editingPost} setEditingPost={setEditingPost} />
                </div>
                <div className="lg:col-span-1 order-1 lg:order-2">
                  <DraftManager setEditingPost={setEditingPost} addToast={addToast} />
                </div>
              </div>
            )}
            {(activeTab === 'calendar' || (!canCompose && activeTab === 'compose')) && (
              <div className="w-full">
                <CalendarView setEditingPost={setEditingPost} addToast={addToast} />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

const RootApp = () => {
  const { state } = useAppContext();
  const [toasts, setToasts] = useState<any[]>([]);

  const addToast = useCallback((type: string, message: string) => {
    const id = ++toastCounter;
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <>
      {state.auth.isAuthenticated ? <Dashboard addToast={addToast} /> : <LoginView addToast={addToast} />}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </>
  );
};

export default function App() {
  return (
    <AppProvider>
      <RootApp />
    </AppProvider>
  );
}
