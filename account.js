// Accounts, share links and rewards. Sign-in is Google; the data lives in Firebase (see ../order-link/SETUP.md).
// The real checks are in firestore.rules on Google's side. This file only shows the right thing.
(() => {
  const conf = (window.BODGE || {}).firebase, SDK = "https://www.gstatic.com/firebasejs/12.9.0/";
  const listeners = new Set();
  const state = { status: conf ? "loading" : "off", user: null, shared: false, rewards: [], friends: 0, link: "" };
  const set = patch => { Object.assign(state, patch); listeners.forEach(f => f(state)); };

  // A friend's link looks like https://site/?ref=THEIR_ID. Remember it until this person signs in.
  const ref = new URLSearchParams(location.search).get("ref");
  try { if (ref && /^[A-Za-z0-9]{10,64}$/.test(ref)) localStorage.setItem("bodgeRef", ref); } catch {}
  const friend = () => { try { return localStorage.getItem("bodgeRef"); } catch { return null; } };

  let A, F, auth, db;
  async function start() {
    const app = await import(SDK + "firebase-app.js");
    [A, F] = await Promise.all([import(SDK + "firebase-auth.js"), import(SDK + "firebase-firestore.js")]);
    const a = app.initializeApp(conf); auth = A.getAuth(a); db = F.getFirestore(a);
    A.onAuthStateChanged(auth, u => load(u).catch(e => { console.error(e); set({ status: "error" }); }));
  }

  async function load(u) {
    if (!u) return set({ status: "out", user: null, shared: false, rewards: [], friends: 0, link: "" });
    const me = F.doc(db, "users", u.uid); let snap = await F.getDoc(me);
    if (!snap.exists()) {
      const create = by => {
        const b = F.writeBatch(db); b.set(me, { shared: false, createdAt: F.serverTimestamp() });
        if (by) b.set(F.doc(db, "referrals", u.uid), { by, used: null, createdAt: F.serverTimestamp() });
        return b.commit();
      };
      const by = friend();
      if (by && by !== u.uid) await create(by).catch(e => { if (e.code !== "permission-denied") throw e; return create(null); });  // dead link: still let them in
      else await create(null);
      snap = await F.getDoc(me);
    }
    try { localStorage.removeItem("bodgeRef"); } catch {}
    const refs = await F.getDocs(F.query(F.collection(db, "referrals"), F.where("by", "==", u.uid)));
    set({ status: "in", user: { uid: u.uid, email: u.email, name: u.displayName || "" }, shared: snap.data().shared,
      friends: refs.size, rewards: refs.docs.filter(d => !d.data().used).map(d => d.id), link: `${location.origin}${location.pathname.replace(/index\.html$/, "")}?ref=${u.uid}` });
  }

  window.BodgeAccount = {
    state, onChange: f => { listeners.add(f); f(state); },
    signIn: () => A.signInWithPopup(auth, new A.GoogleAuthProvider()),
    signOut: () => A.signOut(auth),
    /** Opens the phone's share sheet, or copies the link. Returns "shared", "copied" or null if they backed out. */
    async share() {
      let how = "shared";
      const touch = matchMedia("(pointer: coarse)").matches;
      if (touch && navigator.share) { try { await navigator.share({ title: "Bodge", text: "Simple hardware, cheap. Here's my link:", url: state.link }); } catch (e) { if (e.name === "AbortError") return null; throw e; } }
      else { await navigator.clipboard.writeText(state.link); how = "copied"; }
      if (!state.shared) { await F.updateDoc(F.doc(db, "users", state.user.uid), { shared: true }); set({ shared: true }); }
      return how;
    },
    /** Saves the order. A reward is spent in the same step, so it can never be used twice. */
    async order(data) {
      const reward = state.rewards[0] || null, doc = F.doc(F.collection(db, "orders")), b = F.writeBatch(db);
      b.set(doc, { uid: state.user.uid, email: state.user.email, data: JSON.stringify(data), discount: reward ? 15 : 0, reward, createdAt: F.serverTimestamp() });
      if (reward) b.update(F.doc(db, "referrals", reward), { used: doc.id });
      await b.commit();
      set({ rewards: state.rewards.slice(1) });
      return doc.id;
    },
    reload: () => load(auth.currentUser),
  };
  if (conf) start().catch(e => { console.error(e); set({ status: "error" }); });
})();
