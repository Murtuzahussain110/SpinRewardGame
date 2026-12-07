import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, updateProfile, signOut, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';

const cfg = {
  apiKey: "AIzaSyCkRtYjOum--sO3146rdJyTRKP0P3DMyV0",
  authDomain: "sweet-kingdom-e4976.firebaseapp.com",
  projectId: "sweet-kingdom-e4976",
  storageBucket: "sweet-kingdom-e4976.firebasestorage.app",
  messagingSenderId: "141106152022",
  appId: "1:141106152022:web:7bd770b1637faa0448b1f7",
  measurementId: "G-ZXK2BE2FP2"
};
const $ = id => document.getElementById(id);
let auth, db, mode = 'login', currentUser = null;
const status = message => { if ($('authStatus')) $('authStatus').textContent = message; };
const go = screen => { if (typeof window.sqGo === 'function') window.sqGo(screen); };

function setMode(next) {
  mode = next;
  const signup = mode === 'signup';
  if ($('authTitle')) $('authTitle').textContent = signup ? 'Create your account' : 'Login to your kingdom';
  if ($('authSubmit')) $('authSubmit').innerHTML = (signup ? 'CREATE ACCOUNT' : 'LOGIN') + ' <span>›</span>';
  if ($('authNameWrap')) $('authNameWrap').style.display = signup ? 'flex' : 'none';
  if ($('authPassword')) $('authPassword').autocomplete = signup ? 'new-password' : 'current-password';
  if ($('loginTab')) $('loginTab').classList.toggle('active', !signup);
  if ($('signupTab')) $('signupTab').classList.toggle('active', signup);
  status(signup ? 'Create an account to save your progress across devices.' : 'Welcome back! Login to continue your sweet adventure.');
}
function showError(error) {
  const code = error?.code || '';
  const map = {
    'auth/unauthorized-domain': 'Firebase Authorized domains mein raw.githack.com add karein.',
    'auth/operation-not-allowed': 'Firebase mein Email/Password provider enable karein.',
    'auth/email-already-in-use': 'Is email ka account pehle se hai. Login tab use karein.',
    'auth/invalid-credential': 'Email ya password ghalat hai.',
    'auth/user-not-found': 'Account nahi mila. Pehle Sign Up karein.',
    'auth/wrong-password': 'Password ghalat hai.',
    'auth/weak-password': 'Password kam az kam 6 characters ka hona chahiye.',
    'auth/invalid-email': 'Email address sahi enter karein.',
    'auth/network-request-failed': 'Internet connection check karein.',
    'auth/too-many-requests': 'Bohat zyada attempts hue. Thori dair baad try karein.'
  };
  status(map[code] || ('Firebase error: ' + (error?.message || code || 'Unknown error')));
  console.error('Sugar Quest auth error:', error);
}
async function writeProfile(user, name) {
  const ref = doc(db, 'players', user.uid);
  try {
    await setDoc(ref, { name: user.displayName || name || 'Candy Hero', email: user.email || '', updatedAt: serverTimestamp() }, { merge: true });
  } catch (error) {
    console.warn('Firestore profile write failed; Authentication still succeeded:', error);
    status('Account/login successful. Cloud save abhi Firestore rules ka wait kar raha hai.');
  }
  return ref;
}
function attachHandlers() {
  $('loginTab')?.addEventListener('click', () => setMode('login'));
  $('signupTab')?.addEventListener('click', () => setMode('signup'));
  $('showPassword')?.addEventListener('click', () => {
    const input = $('authPassword');
    input.type = input.type === 'password' ? 'text' : 'password';
    $('showPassword').textContent = input.type === 'password' ? '◉' : '◎';
  });
  $('playGuest')?.addEventListener('click', () => {
    window.sqUser = { isGuest: true };
    status('Guest mode · Progress saved on this device.');
    go('home');
  });
  ['googleLogin', 'facebookLogin', 'appleLogin'].forEach(id => $(id)?.addEventListener('click', () => status('Social sign-in abhi connected nahi. Email/Password use karein.')));
  $('authSubmit')?.addEventListener('click', async () => {
    const email = $('authEmail')?.value.trim() || '';
    const password = $('authPassword')?.value || '';
    const name = $('authName')?.value.trim() || '';
    if (!email || !password) return status('Email aur password enter karein.');
    if (password.length < 6) return status('Password kam az kam 6 characters ka hona chahiye.');
    if (mode === 'signup' && !name) return status('Player name enter karein.');
    const button = $('authSubmit');
    const old = button.innerHTML;
    button.disabled = true;
    button.textContent = mode === 'signup' ? 'CREATING ACCOUNT...' : 'LOGGING IN...';
    try {
      let result;
      if (mode === 'signup') {
        result = await createUserWithEmailAndPassword(auth, email, password);
        try { await updateProfile(result.user, { displayName: name }); } catch (error) { console.warn(error); }
      } else {
        result = await signInWithEmailAndPassword(auth, email, password);
      }
      window.sqUser = result.user;
      status(mode === 'signup' ? 'Account created! Opening your kingdom...' : 'Login successful! Opening your kingdom...');
      go('home');
      await writeProfile(result.user, name);
    } catch (error) {
      showError(error);
    } finally {
      button.disabled = false;
      button.innerHTML = old;
    }
  });
  $('authForgot')?.addEventListener('click', async () => {
    const email = $('authEmail')?.value.trim() || '';
    if (!email) return status('Pehle email enter karein.');
    try { await sendPasswordResetEmail(auth, email); status('Password reset link email kar diya. Inbox/Spam check karein.'); }
    catch (error) { showError(error); }
  });
  $('accountAction')?.addEventListener('click', async () => {
    if (!currentUser) return go('account');
    if (!confirm('Log out of Sugar Quest?')) return;
    try { await signOut(auth); go('start'); } catch (error) { showError(error); }
  });
  setMode('login');
}
async function boot() {
  try {
    const app = initializeApp(cfg);
    auth = getAuth(app);
    db = getFirestore(app);
    await setPersistence(auth, browserLocalPersistence);
    attachHandlers();
    status('Firebase ready. Sign Up ya Login karein.');
    onAuthStateChanged(auth, async user => {
      currentUser = user || null;
      window.sqUser = user || null;
      if (!user) {
        window.sqCloudSave = null;
        if ($('accountName')) $('accountName').textContent = 'Guest Player';
        if ($('accountState')) $('accountState').textContent = 'Guest progress · This device only';
        if ($('accountAction')) $('accountAction').textContent = 'SIGN IN';
        if ($('welcomeTitle')) $('welcomeTitle').textContent = 'Welcome, Candy Hero!';
        return;
      }
      if ($('accountName')) $('accountName').textContent = user.displayName || 'Candy Hero';
      if ($('accountState')) $('accountState').textContent = (user.email || 'Signed in') + ' · Account connected';
      if ($('accountAction')) $('accountAction').textContent = 'LOG OUT';
      if ($('welcomeTitle')) $('welcomeTitle').textContent = 'Welcome, ' + (user.displayName || 'Candy Hero') + '!';
      const ref = await writeProfile(user, user.displayName || '');
      try {
        const snap = await getDoc(ref);
        if (snap.exists() && window.sqApplyCloudData) window.sqApplyCloudData(snap.data());
      } catch (error) { console.warn('Cloud profile read failed:', error); }
      window.sqCloudSave = async data => {
        await setDoc(ref, { name: user.displayName || 'Candy Hero', email: user.email || '', coins: data.coins, level: data.level, stars: data.stars, lives: data.lives, boosters: data.boosters, theme: data.theme, lastGift: data.lastGift, dailyDay: data.dailyDay, updatedAt: serverTimestamp() }, { merge: true });
        if ($('accountState')) $('accountState').textContent = (user.email || 'Signed in') + ' · Progress synced ✓';
      };
      status('Logged in as ' + (user.email || 'player') + '.');
      if ($('progressText')) $('progressText').textContent = 'Signed in: ' + user.email;
      go('home');
    });
  } catch (error) {
    status('Firebase load error: ' + (error?.message || error));
    console.error('Firebase boot failed:', error);
    $('authSubmit')?.addEventListener('click', () => status('Firebase SDK load nahi hua. Internet check karein.'));
  }
}
boot();
