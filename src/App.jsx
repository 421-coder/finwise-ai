import { useState, useEffect, useRef } from 'react';

const USER_KEY = 'finwise_user';
const ACCOUNTS_KEY = 'finwise_accounts';
const DATA_KEY = 'finwise_data';

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

const INITIAL_DATA = {
  income: 65000,
  liquidSavings: 110000,
  expenses: [
    { id: 1, title: 'PG / Apartment Rent & Bills', category: 'Housing & Bills', amount: 18000, recurring: true },
    { id: 2, title: 'Groceries & Daily Meals', category: 'Food & Dining', amount: 8500, recurring: true },
    { id: 3, title: 'Metro & Cab Commute', category: 'Transport', amount: 3500, recurring: true },
    { id: 4, title: 'Online Course & Books', category: 'Education', amount: 2500, recurring: false },
    { id: 5, title: 'Weekend Dining & Shopping', category: 'Shopping', amount: 8000, recurring: false },
  ],
  goals: [
    { id: 1, name: 'Emergency Safety Fund', target: 180000, current: 110000 },
    { id: 2, name: 'Laptop & Certification Fund', target: 50000, current: 22000 },
  ],
  advice: [
    {
      id: 1,
      title: 'Automate 25% Monthly Savings on Salary Day',
      why: 'Your current savings rate is strong—automating transfers protects it from impulse weekend spending.',
      voted: null,
    },
    {
      id: 2,
      title: 'Cap Discretionary Shopping at ₹6,000/mo',
      why: 'Shopping is your highest variable category this month; trimming ₹2,000 speeds up your goal by 3 weeks.',
      voted: null,
    },
  ],
};

function formatINR(num) {
  const val = Math.round(num);
  return (val < 0 ? '-₹' : '₹') + Math.abs(val).toLocaleString('en-IN');
}

export default function App() {
  // Auth state
  const [user, setUser] = useState(() => readStorage(USER_KEY, null));
  const [authMode, setAuthMode] = useState('signin');
  const [loginEmail, setLoginEmail] = useState('harsh.pal@kiet.edu');
  const [loginPass, setLoginPass] = useState('finwise123');
  const [showPass, setShowPass] = useState(false);
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPass, setSignupPass] = useState('');
  const [authError, setAuthError] = useState('');

  // App state
  const [activeTab, setActiveTab] = useState('dashboard');
  const [persona, setPersona] = useState('developer');
  const [income, setIncome] = useState(INITIAL_DATA.income);
  const [liquidSavings, setLiquidSavings] = useState(INITIAL_DATA.liquidSavings);
  const [expenses, setExpenses] = useState(INITIAL_DATA.expenses);
  const [goals, setGoals] = useState(INITIAL_DATA.goals);
  const [goalBoostAmount, setGoalBoostAmount] = useState(2000);
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newGoalCurrent, setNewGoalCurrent] = useState('0');
  const [advice, setAdvice] = useState(INITIAL_DATA.advice);
  const [helpfulVotes, setHelpfulVotes] = useState(4);
  const [totalVotes, setTotalVotes] = useState(4);
  const [toasts, setToasts] = useState([]);

  // Expense form & receipt parser
  const [receiptText, setReceiptText] = useState('');
  const [expTitle, setExpTitle] = useState('');
  const [expCat, setExpCat] = useState('Food & Dining');
  const [expAmt, setExpAmt] = useState('');
  const [expRec, setExpRec] = useState(false);

  // Simulator state
  const [simMode, setSimMode] = useState('afford');
  const [affordName, setAffordName] = useState('New Laptop');
  const [affordPrice, setAffordPrice] = useState(48000);
  const [affordType, setAffordType] = useState('emi6');
  const [customEmiMonths, setCustomEmiMonths] = useState(18);
  const [extraSave, setExtraSave] = useState(5000);

  // Chat state
  const [chatLang, setChatLang] = useState('en');
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      text: 'Hello! I have analyzed your monthly income, expenses, and savings goals. Ask me anything about your budget!',
    },
  ]);
  const [dataReady, setDataReady] = useState(false);

  const donutRef = useRef(null);
  const barRef = useRef(null);
  const chatEndRef = useRef(null);

  const showToast = (msg, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 2600);
  };

  // Load saved user on start
  useEffect(() => {
    if (user?.id) {
      const data = readStorage(DATA_KEY, {})[user.id];
      if (data) {
        if (Number.isFinite(data.income)) setIncome(data.income);
        if (Number.isFinite(data.liquidSavings)) setLiquidSavings(data.liquidSavings);
        if (Array.isArray(data.expenses)) setExpenses(data.expenses);
        if (Array.isArray(data.goals)) setGoals(data.goals);
        if (Array.isArray(data.advice)) setAdvice(data.advice);
        if (Number.isFinite(data.helpfulVotes)) setHelpfulVotes(data.helpfulVotes);
        if (Number.isFinite(data.totalVotes)) setTotalVotes(data.totalVotes);
        if (data.persona) setPersona(data.persona);
      }
    }
    setDataReady(true);
  }, []);

  useEffect(() => {
    if (!user?.id || !dataReady) return;
    try {
      const saved = readStorage(DATA_KEY, {});
      localStorage.setItem(DATA_KEY, JSON.stringify({ ...saved, [user.id]: { income, liquidSavings, expenses, goals, advice, helpfulVotes, totalVotes, persona } }));
    } catch {
      showToast('Could not save data in this browser. Check available storage.', 'warning');
    }
  }, [user, dataReady, income, liquidSavings, expenses, goals, advice, helpfulVotes, totalVotes, persona]);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Derived summary
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const fixedExpenses = expenses.filter((e) => e.recurring).reduce((s, e) => s + e.amount, 0);
  const variableExpenses = totalExpenses - fixedExpenses;
  const surplus = income - totalExpenses;
  const savingsRate = income > 0 ? Math.max(0, (surplus / income) * 100) : 0;
  const runwayMonths = totalExpenses > 0 ? liquidSavings / totalExpenses : 0;

  let score = 50;
  if (surplus < 0) score -= 30;
  else if (savingsRate >= 30) score += 25;
  else if (savingsRate >= 15) score += 15;
  else score += 5;

  if (runwayMonths >= 2.5) score += 15;
  else if (runwayMonths >= 1) score += 7;
  else score -= 10;
  score = Math.max(10, Math.min(100, Math.round(score)));

  // Draw Dashboard Canvas Charts
  useEffect(() => {
    if (!user || activeTab !== 'dashboard') return;

    const drawCharts = () => {
      // Donut
      const dc = donutRef.current;
      if (dc && dc.parentElement) {
        const rect = dc.parentElement.getBoundingClientRect();
        if (rect.width > 0) {
          const dpr = window.devicePixelRatio || 1;
          dc.width = rect.width * dpr;
          dc.height = rect.height * dpr;
          const ctx = dc.getContext('2d');
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, rect.width, rect.height);

          const catMap = {};
          expenses.forEach((e) => {
            catMap[e.category] = (catMap[e.category] || 0) + e.amount;
          });
          const palette = ['#4f46e5', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];
          const entries = Object.entries(catMap);
          const total = entries.reduce((sum, [, v]) => sum + v, 0);

          const cx = rect.width / 2;
          const cy = rect.height / 2;
          const r = Math.min(cx, cy) - 8;

          let angle = -Math.PI / 2;
          entries.forEach(([, val], idx) => {
            const slice = total > 0 ? (val / total) * Math.PI * 2 : 0;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, r, angle, angle + slice);
            ctx.closePath();
            ctx.fillStyle = palette[idx % palette.length];
            ctx.fill();
            angle += slice;
          });

          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.6, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();

          ctx.fillStyle = '#0f172a';
          ctx.font = '700 12px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(formatINR(total), cx, cy + 4);
        }
      }

      // Bar Chart
      const bc = barRef.current;
      if (bc && bc.parentElement) {
        const rect = bc.parentElement.getBoundingClientRect();
        if (rect.width > 0) {
          const dpr = window.devicePixelRatio || 1;
          bc.width = rect.width * dpr;
          bc.height = rect.height * dpr;
          const ctx = bc.getContext('2d');
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, rect.width, rect.height);

          const months = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
          const expSeries = [
            Math.round(totalExpenses * 0.94),
            Math.round(totalExpenses * 1.03),
            Math.round(totalExpenses * 0.91),
            Math.round(totalExpenses * 1.06),
            Math.round(totalExpenses * 0.98),
            totalExpenses,
          ];
          const maxVal = Math.max(income, ...expSeries) * 1.15;
          const padL = 42, padB = 24, padT = 12, padR = 12;
          const w = rect.width - padL - padR;
          const h = rect.height - padT - padB;

          ctx.strokeStyle = '#e2e8f0';
          ctx.fillStyle = '#64748b';
          ctx.font = '10px Inter, sans-serif';
          ctx.textAlign = 'right';
          for (let i = 0; i <= 2; i++) {
            const y = padT + (h / 2) * i;
            const labelVal = Math.round((maxVal * (1 - i / 2)) / 1000);
            ctx.beginPath();
            ctx.moveTo(padL, y);
            ctx.lineTo(padL + w, y);
            ctx.stroke();
            ctx.fillText(`₹${labelVal}k`, padL - 6, y + 3);
          }

          const slotW = w / months.length;
          const barW = Math.min(18, slotW * 0.28);

          months.forEach((m, i) => {
            const cx = padL + slotW * i + slotW / 2;
            const incH = (income / maxVal) * h;
            const expH = (expSeries[i] / maxVal) * h;

            ctx.fillStyle = '#6366f1';
            ctx.fillRect(cx - barW - 2, padT + h - incH, barW, incH);

            ctx.fillStyle = '#fb7185';
            ctx.fillRect(cx + 2, padT + h - expH, barW, expH);

            ctx.fillStyle = '#475569';
            ctx.textAlign = 'center';
            ctx.fillText(m, cx, rect.height - 6);
          });
        }
      }
    };

    drawCharts();
    window.addEventListener('resize', drawCharts);
    return () => window.removeEventListener('resize', drawCharts);
  }, [user, activeTab, expenses, income, totalExpenses]);

  // Handlers
  const enterApp = (name, role, accountId = name.trim().toLowerCase()) => {
    const u = { id: accountId, name: name.trim(), role };
    try { localStorage.setItem(USER_KEY, JSON.stringify(u)); } catch { showToast('Browser storage is unavailable.', 'warning'); }
    setUser(u);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const raw = loginEmail.trim().toLowerCase();
    if (!raw || !loginPass) { setAuthError('Enter your email or roll number and password.'); return; }
    const account = readStorage(ACCOUNTS_KEY, {})[raw];
    if (account && account.password !== loginPass) { setAuthError('The password is incorrect.'); return; }
    if (!account && !(raw.includes('harsh') && loginPass === 'finwise123')) { setAuthError('No local account found. Create an account or use the demo login below.'); return; }
    const name = account?.name || 'Harsh Kumar Pal';
    setAuthError('');
    enterApp(name, account?.role || 'Demo Member', account ? raw : 'demo');
    showToast(`Welcome back, ${name}!`, 'success');
  };

  const handleSignup = (e) => {
    e.preventDefault();
    const email = signupEmail.trim().toLowerCase();
    if (!signupName.trim() || !email || signupPass.length < 4) { setAuthError('Enter your name, email, and a password with at least 4 characters.'); return; }
    const accounts = readStorage(ACCOUNTS_KEY, {});
    if (accounts[email]) { setAuthError('An account with this email already exists. Sign in instead.'); return; }
    accounts[email] = { name: signupName.trim(), password: signupPass, role: 'New Member' };
    try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts)); } catch { setAuthError('Could not create account: browser storage is unavailable.'); return; }
    setAuthError('');
    enterApp(signupName.trim(), 'New Member', email);
    showToast(`Account created for ${signupName.trim()}!`, 'success');
  };

  const logout = () => {
    try { localStorage.removeItem(USER_KEY); } catch { /* In-memory logout still works. */ }
    setUser(null);
    showToast('Logged out successfully', 'info');
  };

  const loadPersona = (type) => {
    setPersona(type);
    if (type === 'student') {
      setIncome(18000);
      setLiquidSavings(24000);
      setExpenses([
        { id: 1, title: 'Hostel / PG Rent', category: 'Housing & Bills', amount: 6500, recurring: true },
        { id: 2, title: 'Canteen & Mess Food', category: 'Food & Dining', amount: 4200, recurring: true },
        { id: 3, title: 'Metro & Bus Pass', category: 'Transport', amount: 1200, recurring: true },
        { id: 4, title: 'Books & Printouts', category: 'Education', amount: 1300, recurring: false },
      ]);
      showToast('Switched to College Student preset', 'info');
    } else if (type === 'developer') {
      setIncome(INITIAL_DATA.income);
      setLiquidSavings(INITIAL_DATA.liquidSavings);
      setExpenses(INITIAL_DATA.expenses);
      showToast('Switched to Junior Dev preset', 'info');
    } else {
      setIncome(30000);
      setLiquidSavings(16000);
      setExpenses([
        { id: 1, title: 'Rent & Electricity', category: 'Housing & Bills', amount: 13500, recurring: true },
        { id: 2, title: 'Food & Groceries', category: 'Food & Dining', amount: 7500, recurring: true },
        { id: 3, title: 'Bike Fuel & Commute', category: 'Transport', amount: 3500, recurring: true },
        { id: 4, title: 'Phone EMI & Shopping', category: 'Shopping', amount: 4000, recurring: true },
      ]);
      showToast('Switched to Tight Budget preset', 'warning');
    }
  };

  const parseReceipt = (textToParse = receiptText) => {
    const txt = textToParse.trim();
    if (!txt) return;
    const amtMatch = txt.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i);
    const amount = amtMatch ? Math.round(parseFloat(amtMatch[1].replace(/,/g, ''))) : 350;
    const low = txt.toLowerCase();
    let title = 'UPI Payment';
    let cat = 'Shopping';
    if (low.includes('zomato') || low.includes('swiggy') || low.includes('food')) {
      title = 'Zomato Order';
      cat = 'Food & Dining';
    } else if (low.includes('rrts') || low.includes('metro') || low.includes('uber')) {
      title = 'Namo Bharat RRTS / Metro';
      cat = 'Transport';
    } else if (low.includes('amazon') || low.includes('flipkart')) {
      title = 'Amazon Purchase';
      cat = 'Shopping';
    }
    setExpTitle(title);
    setExpAmt(String(amount));
    setExpCat(cat);
    showToast(`Extracted ${title} (${formatINR(amount)})`, 'success');
  };

  const loadSampleReceipt = (key) => {
    const samples = {
      zomato: 'Paid Rs. 480.00 to ZOMATO FOOD ORDER via UPI Ref 54829103.',
      rrts: 'UPI Debit Rs. 160.00 to NAMO BHARAT RRTS TICKET via Paytm UPI.',
      amazon: 'Alert: INR 9,500.00 debited for AMAZON ELECTRONICS PURCHASE.',
    };
    const text = samples[key] || '';
    setReceiptText(text);
    parseReceipt(text);
  };

  const addExpense = (e) => {
    e.preventDefault();
    const amount = parseFloat(expAmt) || 0;
    if (!expTitle.trim() || amount <= 0) return;
    setExpenses([{ id: Date.now(), title: expTitle.trim(), category: expCat, amount, recurring: expRec }, ...expenses]);
    setExpTitle('');
    setExpAmt('');
    setExpRec(false);
    showToast(`Added ${expTitle.trim()}`, 'success');
  };

  const deleteExpense = (id) => {
    setExpenses(expenses.filter((e) => e.id !== id));
    showToast('Expense removed', 'info');
  };

  const boostGoal = (id) => {
    setGoals(goals.map((g) => (g.id === id ? { ...g, current: Math.min(g.target, g.current + goalBoostAmount) } : g)));
    const target = goals.find((g) => g.id === id);
    if (target) showToast(`Boosted "${target.name}" by +${formatINR(goalBoostAmount)}!`, 'success');
  };

  const addGoal = (event) => {
    event.preventDefault();
    const name = newGoalName.trim();
    const target = Number(newGoalTarget);
    const current = Number(newGoalCurrent) || 0;
    if (!name || !Number.isFinite(target) || target <= 0 || current < 0) return;
    setGoals((prev) => [...prev, { id: Date.now(), name, target, current }]);
    setNewGoalName('');
    setNewGoalTarget('');
    setNewGoalCurrent('0');
    showToast(`Added goal "${name}"`, 'success');
  };

  const voteAdvice = (id, helpful) => {
    const item = advice.find((a) => a.id === id);
    if (item && item.voted === null) {
      setAdvice(advice.map((a) => (a.id === id ? { ...a, voted: helpful } : a)));
      setTotalVotes((v) => v + 1);
      if (helpful) setHelpfulVotes((v) => v + 1);
      showToast('Feedback recorded!', 'success');
    }
  };

  const askAI = async (question) => {
  if (!question.trim()) return;
  setMessages((prev) => [...prev, { role: 'user', text: question }]);

  // Give purchase questions a direct, numbers-based answer instead of relying
  // on the chat service to infer affordability from the user's finances.
  const normalizedQuestion = question.toLowerCase().replace(/,/g, '');
  const purchaseIntent = /\b(buy|purchase|afford|affordable|lena|kharid|kharidu|खरीद|लेना|खरीदना)\b/.test(normalizedQuestion);
  const amountMatch = normalizedQuestion.match(/(?:₹|rs\.?\s*|rupees?\s*)?(\d+(?:\.\d+)?)\s*(k| हजार|हजार)?/i);
  if (purchaseIntent && amountMatch) {
    const amount = Number(amountMatch[1]) * (/^k$/i.test((amountMatch[2] || '').trim()) ? 1000 : 1);
    const safeReserve = totalExpenses * 3;
    const canBuyNow = liquidSavings - amount >= safeReserve;
    let reply;
    if (chatLang === 'hi') {
      reply = canBuyNow
        ? `${formatINR(amount)} की चीज़ अभी खरीदना ठीक है। खरीदने के बाद भी आपके पास 3 महीने के खर्च जितनी बचत रहेगी।`
        : `अभी ${formatINR(amount)} की चीज़ खरीदना सुरक्षित नहीं है। आपकी बचत ${formatINR(liquidSavings)} है; खरीदने के बाद 3 महीने के खर्च जितनी रकम नहीं बचेगी। हर महीने ${formatINR(Math.max(0, surplus))} बचाकर करीब ${Math.ceil(Math.max(0, amount - Math.max(0, liquidSavings - safeReserve)) / Math.max(1, surplus))} महीने में खरीद सकते हैं।`;
    } else if (chatLang === 'hinglish') {
      reply = canBuyNow
        ? `${formatINR(amount)} ka purchase abhi theek hai. Iske baad bhi 3 months ke expenses jitni savings bachegi.`
        : `${formatINR(amount)} ka purchase abhi safe nahi hai. Aapki savings ${formatINR(liquidSavings)} hai; khareedne ke baad 3 months ke expenses jitna backup nahi bachega. Har month ${formatINR(Math.max(0, surplus))} save karke lagbhag ${Math.ceil(Math.max(0, amount - Math.max(0, liquidSavings - safeReserve)) / Math.max(1, surplus))} months mein le sakte hain.`;
    } else {
      reply = canBuyNow
        ? `Yes, you can afford ${formatINR(amount)} now. You would still have at least 3 months of expenses saved.`
        : `Not safely right now. You have ${formatINR(liquidSavings)} saved, and buying this would leave less than 3 months of expenses as backup. You save about ${formatINR(Math.max(0, surplus))} each month, so you could buy it in about ${Math.ceil(Math.max(0, amount - Math.max(0, liquidSavings - safeReserve)) / Math.max(1, surplus))} months.`;
    }
    setMessages((prev) => [...prev, { role: 'ai', text: reply }]);
    return;
  }

  const langMap = {
    en: 'Reply in very simple English. Answer the exact question first. For a purchase, clearly say yes or no and use the supplied savings and monthly surplus. Do not give generic advice instead of answering.',
    hinglish: 'Reply in very simple, friendly Hinglish. Answer the exact question first. For a purchase, clearly say yes or no and use the supplied savings and monthly surplus. Do not give generic advice instead of answering.',
    hi: 'Reply in very simple Hindi using Devanagari. Answer the exact question first. For a purchase, clearly say yes or no and use the supplied savings and monthly surplus. Do not give generic advice instead of answering.',
  };

  const prompt = `${langMap[chatLang]} User stats: Income ${formatINR(income)}, Expenses ${formatINR(totalExpenses)}, Surplus ${formatINR(surplus)}, Savings Rate ${savingsRate.toFixed(1)}%, Liquid Savings ${formatINR(liquidSavings)} (${runwayMonths.toFixed(1)} months runway). Question: ${question}. Keep reply concise (under 70 words).`;

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });

    if (!res.ok) throw new Error('API unavailable');
    const data = await res.json();
    if (!data.reply) throw new Error('Empty reply');

    setMessages((prev) => [...prev, { role: 'ai', text: data.reply }]);
  } catch {
    let fallback = '';
    if (chatLang === 'hi') {
      fallback = `आपकी मासिक आय ${formatINR(income)} और बचत ${formatINR(surplus)} (${savingsRate.toFixed(1)}%) है। आपका इमरजेंसी फंड ${runwayMonths.toFixed(1)} महीने के खर्च कवर करता है। हर महीने वेतन मिलते ही 20% बचत अलग रखें।`;
    } else if (chatLang === 'hinglish') {
      fallback = `Aapki monthly income ${formatINR(income)} hai aur surplus ${formatINR(surplus)} (${savingsRate.toFixed(1)}%) bach raha hai. Emergency fund ${runwayMonths.toFixed(1)} months ka backup deta hai—salary aate hi savings auto-transfer karein!`;
    } else {
      fallback = `Based on your ${formatINR(income)} income and ${formatINR(totalExpenses)} expenses, your monthly surplus is ${formatINR(surplus)} (${savingsRate.toFixed(1)}% savings rate) with a ${runwayMonths.toFixed(1)}-month emergency runway. Automating transfers right after payday will keep your goals on track.`;
    }
    setMessages((prev) => [...prev, { role: 'ai', text: fallback }]);
  }
};

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast('Voice input is supported in Chrome/Edge browsers.', 'warning');
      return;
    }
    const rec = new SR();
    rec.lang = chatLang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      setChatInput(text);
      askAI(text);
    };
    rec.start();
    showToast('Listening...', 'info');
  };

  // Simulator math
  const price = parseFloat(affordPrice) || 0;
  let monthlyHit = 0;
  let oneTimeHit = 0;
  if (affordType === 'emi6') monthlyHit = price / 6;
  else if (affordType === 'emi12') monthlyHit = price / 12;
  else if (affordType === 'customEmi') monthlyHit = price / Math.max(1, Number(customEmiMonths) || 1);
  else if (affordType === 'sub') monthlyHit = price;
  else oneTimeHit = price;

  const afterSurplus = surplus - monthlyHit;
  const overBudget = afterSurplus < 0 || oneTimeHit > liquidSavings;
  const delayMonths = surplus > 0 ? ((monthlyHit * 6 + oneTimeHit) / Math.max(1, surplus)).toFixed(1) : '0';

  const r = 0.08 / 12;
  const fv1Yr = extraSave * ((Math.pow(1 + r, 12) - 1) / r);
  const fv3Yr = extraSave * ((Math.pow(1 + r, 36) - 1) / r);

  // Category legend entries
  const catMap = {};
  expenses.forEach((e) => {
    catMap[e.category] = (catMap[e.category] || 0) + e.amount;
  });
  const palette = ['#4f46e5', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];
  const catEntries = Object.entries(catMap);
  const avgExp = expenses.length > 0 ? totalExpenses / expenses.length : 0;

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-slate-200/80 p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto shadow-md">
              <i className="fa-solid fa-wallet text-xl"></i>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">FinWise AI</h1>
            <p className="text-xs sm:text-sm text-slate-500">
              AI-Powered Financial Decision &amp; Financial Health Companion
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl border border-slate-200/70">
            <button
              type="button"
              onClick={() => setAuthMode('signin')}
              className={`py-2 text-xs sm:text-sm font-bold rounded-lg transition ${
                authMode === 'signin' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('signup')}
              className={`py-2 text-xs sm:text-sm font-bold rounded-lg transition ${
                authMode === 'signup' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Create Account
            </button>
          </div>

          {authMode === 'signin' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Email or Roll Number
                </label>
                <input
                  id="login-email"
                  type="text"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPass ? 'text' : 'password'}
                    required
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500 focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 text-xs"
                  >
                    <i className={`fa-solid ${showPass ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-md transition"
              >
                Sign In to Dashboard
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  placeholder="e.g., Harsh Kumar Pal"
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={signupPass}
                  onChange={(e) => setSignupPass(e.target.value)}
                  placeholder="Create password"
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-md transition"
              >
                Create Account &amp; Enter
              </button>
            </form>
          )}

          {authError && <p role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">{authError}</p>}

          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <button
              type="button"
              onClick={() => {
                enterApp('Harsh Kumar Pal', 'MCA Student • KIET', 'demo');
                showToast('Signed in as Harsh Kumar Pal', 'success');
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition flex items-center justify-center gap-2"
            >
              <i className="fa-solid fa-bolt"></i> Demo Login as Harsh Kumar Pal
            </button>
            <p className="text-[11px] text-center text-slate-400">
              MSE-1 Project • Chirag, Harsh, Harshit &amp; Vishal
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <i className="fa-solid fa-wallet text-base"></i>
            </div>
            <div>
              <h1 className="font-bold text-base sm:text-lg text-slate-900 leading-tight">FinWise AI</h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">Personal Financial Health Companion</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200/70">
              {[
                ['student', 'College Student'],
                ['developer', 'Junior Dev'],
                ['tight', 'Tight Budget'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => loadPersona(key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                    persona === key ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <span className="text-xs font-bold text-slate-800 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
                {user.name}
              </span>
              <button
                onClick={logout}
                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 text-xs font-semibold transition flex items-center gap-1.5"
              >
                <i className="fa-solid fa-right-from-bracket"></i>
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="bg-slate-50 border-t border-slate-200/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center gap-1.5 overflow-x-auto py-2">
            {[
              ['dashboard', 'Dashboard'],
              ['expenses', 'Expenses & Receipt AI'],
              ['simulator', 'What-If Simulator'],
              ['goals', 'Goals & Advice'],
              ['assistant', 'AI Assistant'],
              ['project', 'Project Info'],
            ].map(([id, label]) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  activeTab === id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </nav>
      </header>

      {/* Toasts */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold text-white ${
              t.type === 'success' ? 'bg-emerald-600' : t.type === 'warning' ? 'bg-amber-600' : 'bg-slate-900'
            }`}
          >
            {t.msg}
          </div>
        ))}
      </div>

      {/* Main Views */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {activeTab === 'dashboard' && (
          <section className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1">
                  <span>Monthly Income</span>
                  <i className="fa-solid fa-pen-to-square text-indigo-500"></i>
                </div>
                <div className="flex items-center gap-1 mt-1">
                  <span className="text-xl font-extrabold text-slate-400">₹</span>
                  <input
                    type="number"
                    value={income}
                    min={1000}
                    step={500}
                    onChange={(e) => setIncome(Math.max(1000, Number(e.target.value) || 1000))}
                    className="w-full text-2xl font-extrabold text-slate-900 bg-transparent border-b border-dashed border-slate-300 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <p className="text-xs text-slate-500 mt-2">Click amount above to edit</p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">Total Expenses</p>
                <h3 className="text-2xl font-extrabold text-slate-900 mt-1">{formatINR(totalExpenses)}</h3>
                <p className="text-xs text-slate-500 mt-2">
                  Fixed {formatINR(fixedExpenses)} + Variable {formatINR(variableExpenses)}
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">Monthly Surplus</p>
                <h3 className={`text-2xl font-extrabold mt-1 ${surplus >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {formatINR(surplus)}
                </h3>
                <p className="text-xs text-emerald-700 font-medium mt-2">
                  Savings Rate: {savingsRate.toFixed(1)}%
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-500">Health Score</p>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      score >= 75
                        ? 'bg-emerald-100 text-emerald-700'
                        : score >= 50
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {score >= 75 ? 'Excellent' : score >= 50 ? 'Good' : 'Needs Attention'}
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <h3 className="text-2xl font-extrabold text-slate-900">{score}</h3>
                  <span className="text-xs text-slate-400 font-semibold">/ 100</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full mt-2.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      score >= 75 ? 'bg-emerald-500' : score >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${score}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5">
                <div>
                  <h2 className="font-bold text-base text-slate-900">Expense &amp; Budget Breakdown</h2>
                  <p className="text-xs text-slate-500">50-30-20 rule check &amp; spending categories</p>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <span className="text-slate-700">Needs (Rent, Bills &amp; Essentials)</span>
                      <span className="text-slate-900">
                        {formatINR(fixedExpenses)} ({Math.min(100, Math.round((fixedExpenses / income) * 100))}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${Math.min(100, Math.round((fixedExpenses / income) * 100))}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <span className="text-slate-700">Wants (Food, Travel &amp; Shopping)</span>
                      <span className="text-slate-900">
                        {formatINR(variableExpenses)} ({Math.min(100, Math.round((variableExpenses / income) * 100))}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div className="bg-amber-500 h-full rounded-full" style={{ width: `${Math.min(100, Math.round((variableExpenses / income) * 100))}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <span className="text-slate-700">Net Monthly Savings</span>
                      <span className="text-emerald-700">
                        {formatINR(Math.max(0, surplus))} ({Math.max(0, Math.round(savingsRate))}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${Math.max(0, Math.round(savingsRate))}%` }} />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div className="relative w-full h-44 flex items-center justify-center">
                    <canvas ref={donutRef}></canvas>
                  </div>
                  <div className="space-y-2 text-xs">
                    {catEntries.map(([cat, val], idx) => (
                      <div key={cat} className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-slate-600">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ background: palette[idx % palette.length] }} />
                          {cat}
                        </span>
                        <span className="font-bold text-slate-800">{formatINR(val)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-bold text-base text-slate-900">6-Month Cash Flow Trend</h2>
                    <p className="text-xs text-slate-500">Monthly income vs. expenses</p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-semibold">
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" /> Income</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-rose-400" /> Expenses</span>
                  </div>
                </div>

                <div className="relative w-full h-48">
                  <canvas ref={barRef}></canvas>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Smart Insights &amp; Alerts</h3>
                  <div className={`p-3 rounded-xl border text-xs font-medium ${surplus < 0 ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}`}>
                    {surplus < 0
                      ? `Your expenses exceed income by ${formatINR(Math.abs(surplus))}. Trim non-essential spending immediately.`
                      : `You are saving ${formatINR(surplus)}/month (${savingsRate.toFixed(1)}% of income).`}
                  </div>
                  <div className={`p-3 rounded-xl border text-xs font-medium ${runwayMonths >= 2 ? 'bg-indigo-50 border-indigo-200 text-indigo-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
                    Emergency savings ({formatINR(liquidSavings)}) cover {runwayMonths.toFixed(1)} months of expenses.
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'expenses' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-sm sm:text-base text-slate-900">Smart Receipt / UPI SMS Parser</h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700">Phase 3 AI</span>
                </div>
                <p className="text-xs text-slate-500">Test auto-extraction using sample UPI alerts or paste your own:</p>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => loadSampleReceipt('zomato')} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-xs font-medium border border-slate-200 transition">Zomato Order</button>
                  <button type="button" onClick={() => loadSampleReceipt('rrts')} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-xs font-medium border border-slate-200 transition">Namo Bharat RRTS</button>
                  <button type="button" onClick={() => loadSampleReceipt('amazon')} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-xs font-medium border border-slate-200 transition">Amazon Purchase</button>
                </div>
                <textarea
                  rows={2}
                  value={receiptText}
                  onChange={(e) => setReceiptText(e.target.value)}
                  placeholder="Paste UPI debit SMS or receipt text here..."
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                />
                <button type="button" onClick={() => parseReceipt()} className="w-full py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold transition">
                  Extract &amp; Fill Expense Form
                </button>
              </div>

              <form onSubmit={addExpense} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
                <h2 className="font-bold text-sm sm:text-base text-slate-900">Add Expense</h2>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Title / Merchant</label>
                  <input type="text" required value={expTitle} onChange={(e) => setExpTitle(e.target.value)} placeholder="e.g., Zomato Lunch" className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                    <select value={expCat} onChange={(e) => setExpCat(e.target.value)} className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500">
                      <option value="Housing & Bills">Housing &amp; Bills</option>
                      <option value="Food & Dining">Food &amp; Dining</option>
                      <option value="Transport">Transport</option>
                      <option value="Shopping">Shopping</option>
                      <option value="Education">Education</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹)</label>
                    <input type="number" required min={1} value={expAmt} onChange={(e) => setExpAmt(e.target.value)} placeholder="450" className="w-full px-3 py-2 text-sm font-bold bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500" />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input type="checkbox" checked={expRec} onChange={(e) => setExpRec(e.target.checked)} className="rounded text-indigo-600" />
                  <span>Recurring monthly expense</span>
                </label>
                <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold transition">+ Save Expense</button>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-bold text-base text-slate-900">Expense Log</h2>
                  <p className="text-xs text-slate-500">Automatically flags spikes &gt;2x category average</p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">Total: {formatINR(totalExpenses)}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase">
                      <th className="py-2.5 px-2">Expense</th>
                      <th className="py-2.5 px-2">Category</th>
                      <th className="py-2.5 px-2">Amount</th>
                      <th className="py-2.5 px-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expenses.map((exp) => {
                      const isSpike = exp.amount > avgExp * 2 && !exp.recurring;
                      return (
                        <tr key={exp.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-2 font-semibold text-slate-800">
                            {exp.title}
                            {isSpike && <span className="ml-1.5 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">&gt;2x avg</span>}
                          </td>
                          <td className="py-2.5 px-2 text-slate-500">{exp.category}</td>
                          <td className="py-2.5 px-2 font-bold text-slate-900">{formatINR(exp.amount)}</td>
                          <td className="py-2.5 px-2 text-right">
                            <button onClick={() => deleteExpense(exp.id)} className="text-slate-400 hover:text-rose-600 px-2 py-1" title="Delete">
                              <i className="fa-solid fa-trash-can"></i>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'simulator' && (
          <section className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="font-bold text-base sm:text-lg text-slate-900">What-If Decision Simulator</h2>
                <p className="text-xs text-slate-500">Check purchase affordability or see how saving extra grows your wealth</p>
              </div>
              <div className="flex p-1 bg-slate-100 rounded-xl border border-slate-200/70">
                <button type="button" onClick={() => setSimMode('afford')} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${simMode === 'afford' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
                  Can I Afford This?
                </button>
                <button type="button" onClick={() => setSimMode('save')} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${simMode === 'save' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
                  What If I Save More?
                </button>
              </div>
            </div>

            {simMode === 'afford' ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Purchase / Plan Name</label>
                    <input type="text" value={affordName} onChange={(e) => setAffordName(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Price (₹)</label>
                      <input type="number" value={affordPrice} min={500} step={500} onChange={(e) => setAffordPrice(e.target.value)} className="w-full px-3.5 py-2 text-sm font-bold bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Type</label>
                      <select value={affordType} onChange={(e) => setAffordType(e.target.value)} className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500">
                        <option value="emi6">6-Month No-Cost EMI</option>
                        <option value="emi12">12-Month EMI</option>
                        <option value="customEmi">Custom EMI (choose months)</option>
                        <option value="onetime">One-Time Cash</option>
                        <option value="sub">Monthly Subscription</option>
                      </select>
                    </div>
                  </div>
                  {affordType === 'customEmi' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">EMI Duration (months)</label>
                      <input aria-label="Custom EMI duration in months" type="number" min="1" max="120" step="1" value={customEmiMonths} onChange={(e) => setCustomEmiMonths(Math.min(120, Math.max(1, Number(e.target.value) || 1)))} className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500" />
                      <p className="mt-1 text-[11px] text-slate-500">Choose any duration from 1 to 120 months.</p>
                    </div>
                  )}
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-500">Simulation Result</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${overBudget ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {overBudget ? 'Over Budget' : 'Affordable'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="p-3 bg-white rounded-xl border border-slate-200/80">
                      <p className="text-[11px] text-slate-500">Before Monthly Surplus</p>
                      <p className="text-lg font-extrabold text-slate-900 mt-0.5">{formatINR(surplus)}</p>
                    </div>
                    <div className="p-3 bg-white rounded-xl border border-indigo-200">
                      <p className="text-[11px] text-indigo-600 font-medium">After Monthly Surplus</p>
                      <p className="text-lg font-extrabold text-indigo-700 mt-0.5">{formatINR(afterSurplus)}</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200/70">
                    {overBudget
                      ? 'This purchase exceeds your safe monthly cash flow or savings cushion.'
                      : <>Your savings goals shift by roughly <strong>+{delayMonths} months</strong>, while keeping a healthy surplus.</>}
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-700">Extra Monthly Savings</label>
                    <span className="text-lg font-extrabold text-indigo-600">{formatINR(extraSave)} / mo</span>
                  </div>
                  <input type="range" min={500} max={15000} step={500} value={extraSave} onChange={(e) => setExtraSave(Number(e.target.value))} className="w-full" />
                  <p className="text-xs text-slate-500">Assumes a modest 8% annual return (e.g., recurring deposit / index SIP).</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                    <p className="text-xs font-semibold text-emerald-800">In 1 Year (12 Months)</p>
                    <p className="text-2xl font-extrabold text-emerald-700 mt-1">{formatINR(fv1Yr)}</p>
                    <p className="text-[11px] text-emerald-700 mt-1">Extra wealth built</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200">
                    <p className="text-xs font-semibold text-indigo-800">In 3 Years (36 Months)</p>
                    <p className="text-2xl font-extrabold text-indigo-700 mt-1">{formatINR(fv3Yr)}</p>
                    <p className="text-[11px] text-indigo-700 mt-1">Compounded growth</p>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {activeTab === 'goals' && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
              <div>
                <h2 className="font-bold text-base text-slate-900">Savings Goals</h2>
                <p className="text-xs text-slate-500">Track progress and boost goals with</p>
                <label className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                  Boost amount
                  <span className="text-slate-400">₹</span>
                  <input aria-label="Goal boost amount" type="number" min="0" step="100" value={goalBoostAmount} onChange={(e) => setGoalBoostAmount(Math.max(0, Number(e.target.value) || 0))} className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800" />
                </label>
              </div>
              <div className="space-y-3">
                {goals.map((g) => {
                  const pct = Math.min(100, Math.round((g.current / g.target) * 100));
                  return (
                    <div key={g.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-2 items-center text-xs">
                        <input aria-label="Goal name" value={g.name} onChange={(e) => setGoals(goals.map((goal) => goal.id === g.id ? { ...goal, name: e.target.value } : goal))} className="min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-bold text-slate-800" />
                        <div className="flex items-center justify-end gap-1 font-semibold text-slate-600">
                          <span>₹</span><input aria-label={`${g.name} current savings`} type="number" min="0" value={g.current} onChange={(e) => setGoals(goals.map((goal) => goal.id === g.id ? { ...goal, current: Math.max(0, Number(e.target.value) || 0) } : goal))} className="w-20 rounded-lg border border-slate-200 bg-white px-1.5 py-1.5 text-right" />
                          <span>/ ₹</span><input aria-label={`${g.name} target savings`} type="number" min="1" value={g.target} onChange={(e) => setGoals(goals.map((goal) => goal.id === g.id ? { ...goal, target: Math.max(1, Number(e.target.value) || 1) } : goal))} className="w-20 rounded-lg border border-slate-200 bg-white px-1.5 py-1.5 text-right" />
                          <span>({pct}%)</span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex justify-end">
                        <button onClick={() => boostGoal(g.id)} className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white text-[11px] font-bold transition">
                          +{formatINR(goalBoostAmount)} Boost
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <form onSubmit={addGoal} className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-800">Add a savings goal</h3>
                <input aria-label="New goal name" required maxLength={60} value={newGoalName} onChange={(e) => setNewGoalName(e.target.value)} placeholder="Goal name (e.g. Vacation)" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400" />
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[11px] text-slate-600">Target (₹)
                    <input aria-label="New goal target" required type="number" min="1" step="1" value={newGoalTarget} onChange={(e) => setNewGoalTarget(e.target.value)} placeholder="50000" className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-800" />
                  </label>
                  <label className="text-[11px] text-slate-600">Already saved (₹)
                    <input aria-label="Amount already saved for new goal" type="number" min="0" step="1" value={newGoalCurrent} onChange={(e) => setNewGoalCurrent(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-800" />
                  </label>
                </div>
                <button type="submit" className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-indigo-700">+ Add goal</button>
              </form>
            </div>

            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-base text-slate-900">Explainable AI Advice</h2>
                  <p className="text-xs text-slate-500">Every suggestion includes why it was generated</p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                  {Math.round((helpfulVotes / totalVotes) * 100)}% Helpful
                </span>
              </div>
              <div className="space-y-3">
                {advice.map((a) => (
                  <div key={a.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900">{a.title}</h3>
                    <p className="text-xs text-slate-600"><strong className="text-indigo-600">Why?</strong> {a.why}</p>
                    <div className="flex items-center gap-2 pt-1">
                      <button onClick={() => voteAdvice(a.id, true)} className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${a.voted === true ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-emerald-50'}`}>
                        Helpful 👍
                      </button>
                      <button onClick={() => voteAdvice(a.id, false)} className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${a.voted === false ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-rose-50'}`}>
                        Not Relevant 👎
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {activeTab === 'assistant' && (
          <section className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="font-bold text-base text-slate-900">FinWise AI Assistant</h2>
                <p className="text-xs text-slate-500">Ask questions in English, Hinglish, or हिंदी using text or voice</p>
              </div>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/70 text-xs">
                {[['en', 'English'], ['hinglish', 'Hinglish'], ['hi', 'हिंदी']].map(([code, label]) => (
                  <button key={code} type="button" onClick={() => setChatLang(code)} className={`px-2.5 py-1 rounded-lg font-bold ${chatLang === code ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600'}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {['How can I increase my monthly savings?', 'Is my emergency fund big enough?', 'Summarize my current financial health'].map((q) => (
                <button key={q} type="button" onClick={() => askAI(q)} className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-xs font-semibold transition">
                  {q}
                </button>
              ))}
            </div>

            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 min-h-[220px] max-h-[340px] overflow-y-auto space-y-3 text-xs sm:text-sm">
              {messages.map((m, i) => (
                <div key={i} className={`p-3 rounded-xl ${m.role === 'user' ? 'bg-indigo-600 text-white ml-8' : 'bg-white border border-slate-200 text-slate-700 mr-8'}`}>
                  <strong className={m.role === 'ai' ? 'text-indigo-600' : ''}>{m.role === 'user' ? 'You: ' : 'FinWise AI: '}</strong>
                  {m.text}
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                askAI(chatInput);
                setChatInput('');
              }}
              className="flex gap-2"
            >
              <button type="button" onClick={startVoice} className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-600 border border-slate-200 transition" title="Speak your question">
                <i className="fa-solid fa-microphone"></i>
              </button>
              <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Ask a question about your finances..." className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500" />
              <button type="submit" className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold transition">Send</button>
            </form>
          </section>
        )}

        {activeTab === 'project' && (
          <section className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="font-bold text-base sm:text-lg text-slate-900">FinWise AI — MSE-1 Project Overview</h2>
                <p className="text-xs text-slate-500">AI Fundamentals &amp; Python Programming • System Architecture &amp; Team</p>
              </div>
              <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 cursor-pointer">
                <input type="checkbox" defaultChecked onChange={() => showToast('On-Device Privacy Mode updated', 'success')} className="rounded text-emerald-600" />
                <span>Local Privacy Mode Active</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-center text-xs">
              {[
                ['1. User Input', 'Income, Expenses & UPI SMS'],
                ['2. Python Logic', 'Surplus, Ratios & Z-Score'],
                ['3. AI Layer', 'LLM Explanations & Voice'],
                ['4. Decision Support', 'What-If Simulator & Alerts'],
                ['5. Feedback Loop', 'User Ratings & Evaluation'],
              ].map(([title, desc]) => (
                <div key={title} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="font-bold text-indigo-600">{title}</p>
                  <p className="text-[11px] text-slate-500 mt-1">{desc}</p>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Project Team Members</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-800">
                  Chirag Garg <span className="block text-[11px] font-normal text-slate-500">Team Leader</span>
                </div>
                <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 font-bold text-indigo-900">
                  Harsh Kumar Pal <span className="block text-[11px] font-normal text-indigo-600">Roll 0254 • Member</span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-800">
                  Harshit Saharan <span className="block text-[11px] font-normal text-slate-500">Team Member</span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-800">
                  Vishal Kumar <span className="block text-[11px] font-normal text-slate-500">Team Member</span>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
