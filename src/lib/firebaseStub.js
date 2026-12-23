// UI-only static stub for firebase/database, firebase/auth, and firebase/app.
// Zero network calls, zero keys, zero real backend connections.

const emptySnap = {
  exists: () => false,
  val: () => null
};

export const ref = (_db, path = "") => ({ path });
export const query = (r) => r;
export const orderByChild = () => ({});
export const equalTo = () => ({});

export const onValue = (_r, cb) => {
  if (typeof cb === "function") {
    setTimeout(() => cb(emptySnap), 0);
  }
  return () => {};
};

export const get = async () => emptySnap;
export const set = async () => {};
export const update = async () => {};
export const push = async () => ({ key: "ui-preview-id" });
export const remove = async () => {};

export const onAuthStateChanged = (_auth, cb) => {
  if (typeof cb === "function") setTimeout(() => cb(null), 0);
  return () => {};
};
export const signInWithEmailAndPassword = async () => ({ user: null });
export const signOut = async () => {};

export const initializeApp = () => ({});
export const getApps = () => [];
export const getDatabase = () => ({});
export const getAuth = () => ({});
